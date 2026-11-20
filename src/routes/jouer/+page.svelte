<script>
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { playBuzzSound, vibrate } from "$lib/audio.js";
import { ROOM_CODE } from "$lib/constants.js";
import { localNow } from "$lib/net/clock.js";
import { RoomConnection } from "$lib/net/room.svelte.js";
import { loadProfile } from "$lib/profile.js";
import { keepScreenOn } from "$lib/wakelock.js";

let conn = $state(null);
let armedRound = $state(null); // manche dont l'heure d'ouverture est passée
let pressedRound = $state(null); // manche où l'on a déjà appuyé

onMount(() => {
	const code = new URLSearchParams(location.search).get("code")?.toUpperCase() ?? "";
	const profile = loadProfile();
	if (!ROOM_CODE.test(code) || !profile.name) {
		goto(`/?s=${code}`, { replaceState: true });
		return;
	}
	conn = new RoomConnection({ code, role: "player", ...profile });
	const release = keepScreenOn();
	return () => {
		release();
		conn.close();
	};
});

let round = $derived(conn?.state?.round ?? null);
let players = $derived(conn?.state?.players ?? []);
let me = $derived(conn?.me);

// Le bouton s'active à l'heure d'ouverture fixée par le serveur, la même pour tous,
// et reste actif pendant la décision : c'est la fenêtre qui recueille les buzz
// partis avant le premier reçu mais arrivés après.
let accepting = $derived(round?.status === "open" || round?.status === "deciding");
$effect(() => {
	if (!accepting || round.openedAt === null) return;
	const n = round.n;
	const t = setTimeout(() => (armedRound = n), Math.max(0, round.openedAt - conn.clock.now()));
	return () => clearTimeout(t);
});

let hasBuzzed = $derived(
	round !== null && (pressedRound === round.n || round.buzzedIds.includes(conn?.playerId)),
);
let canBuzz = $derived(accepting && armedRound === round.n && !hasBuzzed);

let winner = $derived(
	round?.status === "done" ? players.find((p) => p.id === round.winnerId) : null,
);
let myRank = $derived(
	round?.status === "done" ? round.buzzes.findIndex((b) => b.playerId === conn?.playerId) + 1 : 0,
);

let hint = $derived.by(() => {
	if (!conn || conn.status === "connecting") return "CONNEXION…";
	if (conn.status === "offline") return "RECONNEXION…";
	if (!conn.state?.hostConnected) return "ANIMATEUR DÉCONNECTÉ";
	if (conn.state.phase === "lobby") return "EN ATTENTE DU LANCEMENT";
	if (round.status === "locked") return "ATTENDS L'OUVERTURE";
	if (hasBuzzed) return "BUZZÉ !";
	if (canBuzz) return "VAS-Y !";
	return "";
});

let pressed = $state(false);

function press(e) {
	if (!canBuzz) return;
	// e.timeStamp date le toucher lui-même, avant tout traitement de la page.
	const at = Math.min(localNow(), performance.timeOrigin + e.timeStamp);
	pressedRound = round.n;
	conn.buzz(at);
	vibrate();
	playBuzzSound();
	pressed = true;
	setTimeout(() => (pressed = false), 200);
}
</script>

<div class="screen active">
  {#if conn?.status === "rejected"}
    <div class="lobby-wrap">
      <div class="lobby-status">{conn.error}</div>
      <a class="btn-primary" href="/">RETOUR</a>
    </div>
  {:else}
    <div class="game-wrap">
      <div class="game-info">
        <span class="small-label">PARTIE {conn?.code ?? ""}</span>
        {#if me}
          <span class="small-label me">
            <span class="peer-dot" style:background={me.color}></span>{me.name}
          </span>
        {/if}
        {#if round}<span class="small-label">MANCHE {round.n}</span>{/if}
      </div>

      {#if winner}
        <div class="result-overlay">
          <div class="result-inner">
            <div
              class="result-badge"
              style:background={winner.color}
              style:box-shadow={`0 0 40px ${winner.color}`}
            ></div>
            <div class="result-name" style:color={winner.color}>
              {winner.id === conn.playerId ? "GAGNÉ !" : winner.name}
            </div>
            {#if myRank > 1}
              <div class="result-delta">TU ES {myRank}ᵉ</div>
            {:else if myRank === 0}
              <div class="result-delta">TU N'AS PAS BUZZÉ</div>
            {/if}
          </div>
        </div>
      {/if}

      <button
        class="buzz-btn"
        class:pressed
        class:disabled={!canBuzz}
        onpointerdown={press}
        onclick={press}
      >
        <span class="buzz-label">BUZZ</span>
      </button>

      <div class="game-controls">
        <span class="small-label">{hint}</span>
      </div>
    </div>
  {/if}
</div>

<style>
  .me {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  a.btn-primary {
    text-align: center;
    text-decoration: none;
  }
</style>
