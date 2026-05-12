<script>
import { onMount } from "svelte";
import GameScreen from "$lib/components/GameScreen.svelte";
import HomeScreen from "$lib/components/HomeScreen.svelte";
import LobbyScreen from "$lib/components/LobbyScreen.svelte";
import Toast from "$lib/components/Toast.svelte";
import { sanitizeColor } from "$lib/constants.js";
import WebRTCAdapter from "$lib/network/WebRTCAdapter.js";

// ── Navigation ─────────────────────────────────────────────────
let screen = $state("home"); // 'home' | 'lobby' | 'game'

// ── Session ────────────────────────────────────────────────────
let isHost = $state(false);
let localId = $state(null);
let sessionId = $state(null);
let network = $state(null);
let peers = $state(new Map());

// ── Animateurs ─────────────────────────────────────────────────
let animatorQueue = $state([]); // IDs ordonnés pour la rotation
let animatorIndex = $state(0);
let isAnimator = $derived(
	animatorQueue.length > 0 && animatorQueue[animatorIndex % animatorQueue.length] === localId,
);
let currentAnimatorName = $derived(
	animatorQueue.length > 0
		? (peers.get(animatorQueue[animatorIndex % animatorQueue.length])?.name ?? "")
		: "",
);

// ── Game ───────────────────────────────────────────────────────
let gameActive = $state(false);
let buzzed = $state(false);
let roundStart = $state(null);
let buzzLog = $state([]);
let winner = $state(null); // { name, color, delta, ts } | null

// ── URL session code ───────────────────────────────────────────
let initialSessionCode = $state("");
onMount(() => {
	const s = new URLSearchParams(location.search).get("s");
	if (s?.length === 6) initialSessionCode = s.toUpperCase();
});

// ── Toast ──────────────────────────────────────────────────────
let toastMsg = $state("");
let toastTimer = null;
function showToast(msg, duration = 2500) {
	toastMsg = msg;
	clearTimeout(toastTimer);
	toastTimer = setTimeout(() => {
		toastMsg = "";
	}, duration);
}

// ── Wake Lock ──────────────────────────────────────────────────
let wakeLock = $state(null);

async function acquireWakeLock() {
	if (!("wakeLock" in navigator)) return;
	try {
		wakeLock = await navigator.wakeLock.request("screen");
		wakeLock.addEventListener("release", () => {
			document.addEventListener("visibilitychange", reacquireWakeLock, {
				once: true,
			});
		});
	} catch (_) {}
}

async function reacquireWakeLock() {
	if (document.visibilityState === "visible" && screen === "game") await acquireWakeLock();
}

function releaseWakeLock() {
	wakeLock?.release();
	wakeLock = null;
}

// ── Réseau ─────────────────────────────────────────────────────
function setupNetwork(adapter) {
	adapter.on("peer-joined", ({ id, name, color }) => {
		const next = new Map(peers);
		next.set(id, { name, color });
		peers = next;
	});

	adapter.on("peer-left", ({ id }) => {
		const next = new Map(peers);
		next.delete(id);
		peers = next;
	});

	adapter.on("start", ({ animatorQueue: q }) => startGame(q));
	adapter.on("buzz", (payload) => handleBuzz(payload));
	adapter.on("reset", ({ animatorIndex: idx }) => {
		animatorIndex = idx;
		resetRound();
	});
	adapter.on("reset-request", () => {
		// Seul le host reçoit ça ; il avance l'index et relaie le reset.
		const nextIndex = animatorQueue.length > 0 ? (animatorIndex + 1) % animatorQueue.length : 0;
		animatorIndex = nextIndex;
		network?.sendReset(nextIndex);
		resetRound();
	});
	adapter.on("error", ({ message }) => showToast(`Erreur réseau : ${message}`));
}

// ── Actions Home ───────────────────────────────────────────────
async function onCreate(profile) {
	isHost = true;
	const adapter = new WebRTCAdapter();
	setupNetwork(adapter);
	try {
		await adapter.create(profile);
		network = adapter;
		localId = adapter.localId;
		peers = new Map([[adapter.localId, profile]]);
		sessionId = adapter.sessionId;
		screen = "lobby";
	} catch (err) {
		console.error(err);
		showToast("Erreur de connexion — réessaie");
		adapter.destroy();
		isHost = false;
	}
}

async function onJoin(profile, code) {
	isHost = false;
	const adapter = new WebRTCAdapter();
	setupNetwork(adapter);
	try {
		await adapter.join(code, profile);
		network = adapter;
		localId = adapter.localId;
		peers = new Map([[adapter.localId, profile]]);
		sessionId = adapter.sessionId;
		screen = "lobby";
	} catch (err) {
		console.error(err);
		showToast("Erreur de connexion — réessaie");
		adapter.destroy();
	}
}

function onToggleAnimator(id) {
	if (animatorQueue.includes(id)) {
		animatorQueue = animatorQueue.filter((x) => x !== id);
	} else {
		animatorQueue = [...animatorQueue, id];
	}
}

// ── Actions Lobby ──────────────────────────────────────────────
function onStart() {
	network?.sendStart(animatorQueue);
	startGame(animatorQueue);
}

async function onCopyLink() {
	const url = `${location.origin}${location.pathname}?s=${sessionId}`;
	try {
		await navigator.clipboard.writeText(url);
		showToast("Lien copié !");
	} catch {
		showToast(url);
	}
}

// ── Game ───────────────────────────────────────────────────────
async function startGame(queue = []) {
	animatorQueue = queue;
	animatorIndex = 0;
	screen = "game";
	gameActive = true;
	buzzed = false;
	roundStart = Date.now();
	buzzLog = [];
	winner = null;
	await acquireWakeLock();
}

/**
 * Bug 1 fix — log animateur :
 *
 * L'ancienne version mettait gameActive=false AVANT d'alimenter le log,
 * ce qui rendait le log toujours vide (le guard `if (!gameActive) return`
 * bloquait tous les buzzes suivants).
 *
 * Nouvelle logique :
 *   - Animateur : log tous les buzzes ; affiche le gagnant seulement au 1er.
 *     gameActive reste à false après le 1er buzz, mais le handler continue
 *     de s'exécuter pour les buzzes suivants (pas de guard pour l'animateur).
 *   - Joueur normal : une seule entrée, guard classique.
 */
function handleBuzz(payload) {
	const color = sanitizeColor(payload.color);
	const delta = roundStart ? payload.ts - roundStart : null;
	const entry = { ...payload, color, delta };

	if (isAnimator) {
		buzzLog = [...buzzLog, entry];
		// Affiche le gagnant uniquement sur le premier buzz
		if (buzzLog.length === 1) {
			gameActive = false;
			winner = entry;
		}
		return;
	}

	if (!gameActive) return;
	gameActive = false;
	winner = entry;
}

function onBuzz() {
	if (!gameActive || buzzed) return;
	buzzed = true;
	network?.sendBuzz(Date.now());
}

function onReset() {
	if (isHost) {
		const nextIndex = animatorQueue.length > 0 ? (animatorIndex + 1) % animatorQueue.length : 0;
		animatorIndex = nextIndex;
		network?.sendReset(nextIndex);
		resetRound();
	} else if (isAnimator) {
		network?.sendReset(animatorIndex); // → reset-request vers le host
	}
}

function resetRound() {
	gameActive = true;
	buzzed = false;
	roundStart = Date.now();
	buzzLog = [];
	winner = null;
}

function onQuit() {
	network?.destroy();
	network = null;
	peers = new Map();
	sessionId = null;
	localId = null;
	isHost = false;
	animatorQueue = [];
	animatorIndex = 0;
	gameActive = false;
	buzzed = false;
	winner = null;
	buzzLog = [];
	releaseWakeLock();
	screen = "home";
}
</script>

<HomeScreen
  visible={screen === 'home'}
  {initialSessionCode}
  {onCreate}
  {onJoin}
/>

<LobbyScreen
  visible={screen === 'lobby'}
  {sessionId}
  {peers}
  {isHost}
  {animatorQueue}
  {onToggleAnimator}
  {onStart}
  {onCopyLink}
/>

<GameScreen
  visible={screen === 'game'}
  {sessionId}
  peerCount={peers.size}
  {isHost}
  {isAnimator}
  {currentAnimatorName}
  {gameActive}
  {buzzed}
  {winner}
  {buzzLog}
  {onBuzz}
  {onReset}
  {onQuit}
/>

<Toast msg={toastMsg} />
