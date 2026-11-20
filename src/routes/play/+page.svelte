<script>
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { playBuzzSound, vibrate } from "$lib/audio.js";
import QrCode from "$lib/components/QrCode.svelte";
import ThemePicker from "$lib/components/ThemePicker.svelte";
import { ROOM_CODE } from "$lib/constants.js";
import { hostAction } from "$lib/hostAction.js";
import { ordinal, t } from "$lib/i18n/index.svelte.js";
import { localNow } from "$lib/net/clock.js";
import { RoomConnection } from "$lib/net/room.svelte.js";
import { loadProfile } from "$lib/profile.js";
import { applyTheme, DEFAULT_THEME } from "$lib/themes.js";
import { keepScreenOn } from "$lib/wakelock.js";

let conn = $state(null);
let pilot = $state(false); // ce téléphone a créé la partie et la pilote
let joinUrl = $state("");
let armedRound = $state(null); // manche dont l'heure d'ouverture est passée
let pressedRound = $state(null); // manche où l'on a déjà appuyé

onMount(() => {
	const code = new URLSearchParams(location.search).get("code")?.toUpperCase() ?? "";
	const profile = loadProfile();
	if (!ROOM_CODE.test(code) || !profile.name) {
		goto(`/join?code=${code}`, { replaceState: true });
		return;
	}
	pilot = new URLSearchParams(location.search).get("pilot") === "1";
	joinUrl = `${location.origin}/?s=${code}`;
	conn = new RoomConnection({ code, role: "player", ...profile, control: pilot });
	const release = keepScreenOn();
	return () => {
		release();
		conn.close();
	};
});

// Le thème est choisi par le pilote et diffusé à tous par le serveur.
$effect(() => applyTheme(conn?.state?.theme ?? DEFAULT_THEME));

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
	if (!conn || conn.status === "connecting") return t("game.connecting");
	if (conn.status === "offline") return t("game.reconnecting");
	if (!conn.state?.hostConnected) return t("play.hostAway");
	if (conn.state.phase === "lobby") return pilot ? "" : t("play.waitStart");
	if (round.status === "locked") return t("play.waitOpen");
	if (hasBuzzed) return t("play.buzzed");
	if (canBuzz) return t("play.go");
	return "";
});

let action = $derived(pilot && conn?.status === "online" ? hostAction(conn.state) : null);
let inLobby = $derived(conn?.state?.phase === "lobby");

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
      <div class="lobby-status">{t(`error.${conn.error}`)}</div>
      <a class="btn-primary" href="/">{t("play.back")}</a>
    </div>
  {:else}
    <div class="game-wrap">
      <div class="game-info">
        <span class="small-label">{t("game.room")} {conn?.code ?? ""}</span>
        {#if me}
          <span class="small-label me">
            <span class="peer-dot" style:background={me.color}></span>{me.name}
          </span>
        {/if}
        {#if round}<span class="small-label">{t("game.round", { n: round.n })}</span>{/if}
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
              {winner.id === conn.playerId ? t("play.won") : winner.name}
            </div>
            {#if myRank > 1}
              <div class="result-delta">{t("play.rank", { rank: ordinal(myRank) })}</div>
            {:else if myRank === 0}
              <div class="result-delta">{t("play.noBuzz")}</div>
            {/if}
          </div>
        </div>
      {/if}

      {#if pilot && inLobby}
        <div class="pilot-lobby">
          <QrCode text={joinUrl} size={150} />
          <div class="session-code">{conn.code}</div>
          <div class="lobby-peers">
            {#each players as p (p.id)}
              <div class="peer-chip"><span class="peer-dot" style:background={p.color}></span>{p.name}</div>
            {/each}
          </div>
          <ThemePicker current={conn.state?.theme} onPick={(id) => conn.setTheme(id)} />
        </div>
      {:else}
        <button
          class="buzz-btn"
          class:pressed
          class:disabled={!canBuzz}
          onpointerdown={press}
          onclick={press}
        >
          <span class="buzz-label">BUZZ</span>
        </button>
      {/if}

      <div class="game-controls">
        {#if action}
          <button class="btn-primary pilot-btn" onclick={() => conn[action.kind]()}>{t(`action.${action.kind}`)}</button>
        {:else}
          <span class="small-label">{hint}</span>
        {/if}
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
  .pilot-lobby {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
  }
  .pilot-lobby .lobby-peers {
    justify-content: center;
  }
  /* Au-dessus du résultat, pour enchaîner les manches. */
  .game-controls {
    z-index: 20;
    padding: 0 1rem;
  }
  .pilot-btn {
    width: 100%;
    max-width: 360px;
  }
  a.btn-primary {
    text-align: center;
    text-decoration: none;
  }
</style>
