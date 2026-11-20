<script>
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import QrCode from "$lib/components/QrCode.svelte";
import ThemePicker from "$lib/components/ThemePicker.svelte";
import Toast from "$lib/components/Toast.svelte";
import { makeRoomCode, ROOM_CODE } from "$lib/constants.js";
import { hostAction } from "$lib/hostAction.js";
import { seconds, t } from "$lib/i18n/index.svelte.js";
import { RoomConnection } from "$lib/net/room.svelte.js";
import { applyTheme, DEFAULT_THEME } from "$lib/themes.js";
import { keepScreenOn } from "$lib/wakelock.js";

let conn = $state(null);
let joinUrl = $state("");

onMount(() => {
	let code = new URLSearchParams(location.search).get("code")?.toUpperCase() ?? "";
	if (!ROOM_CODE.test(code)) {
		// Même page : le composant reste monté, on continue avec le nouveau code.
		code = makeRoomCode();
		goto(`/host?code=${code}`, { replaceState: true });
	}
	joinUrl = `${location.origin}/?s=${code}`;
	conn = new RoomConnection({ code, role: "host" });
	const release = keepScreenOn();
	return () => {
		release();
		conn.close();
	};
});

// Le thème est choisi par le pilote et diffusé à tous par le serveur.
$effect(() => applyTheme(conn?.state?.theme ?? DEFAULT_THEME));

let phase = $derived(conn?.state?.phase ?? "lobby");
let players = $derived(conn?.state?.players ?? []);
let round = $derived(conn?.state?.round ?? null);
let online = $derived(conn?.status === "online");
let byId = $derived(new Map(players.map((p) => [p.id, p])));

let ranking = $derived.by(() => {
	if (round?.status !== "done" || round.buzzes.length === 0) return [];
	const first = round.buzzes[0].sinceOpen;
	return round.buzzes.map((b) => ({
		...b,
		player: byId.get(b.playerId),
		gap: b.sinceOpen - first,
	}));
});
let winner = $derived(ranking[0]?.player ?? null);

/** Action principale de l'écran : la même pour le bouton et la barre d'espace. */
let mainAction = $derived.by(() => {
	const action = online ? hostAction(conn.state) : null;
	return action && { label: t(`action.${action.kind}`), run: () => conn[action.kind]() };
});

function onKeydown(e) {
	if (e.code !== "Space" || e.repeat || !mainAction) return;
	e.preventDefault();
	mainAction.run();
}

let toastMsg = $state("");
async function copyLink() {
	try {
		await navigator.clipboard.writeText(joinUrl);
		toastMsg = t("host.copied");
	} catch {
		toastMsg = joinUrl;
	}
	setTimeout(() => (toastMsg = ""), 2500);
}
</script>

<svelte:window onkeydown={onKeydown} />

<div class="screen active">
  {#if conn?.status === "rejected"}
    <div class="lobby-wrap">
      <div class="lobby-status">{t(`error.${conn.error}`)}</div>
      <a class="btn-primary" href="/host" data-sveltekit-reload>{t("host.another")}</a>
    </div>
  {:else}
    <div class="host-wrap">
      <header class="host-header">
        <span class="small-label">{t("game.room")} <strong>{conn?.code ?? ""}</strong></span>
        {#if phase === "playing"}<span class="small-label">{t("game.round", { n: round.n })}</span>{/if}
        <span class="small-label">
          {#if conn?.status === "offline"}{t("game.reconnecting")}{:else if !online}{t("game.connecting")}{:else}{t("game.players", { n: players.filter((p) => p.connected).length })}{/if}
        </span>
      </header>

      {#if phase === "lobby"}
        <section class="join">
          {#if joinUrl}<QrCode text={joinUrl} size={220} />{/if}
          <div class="join-text">
            <span class="lobby-label">{t("host.scan", { url: joinUrl.replace(/^https?:\/\//, "").replace(/\/\?.*$/, "") })}</span>
            <div class="session-code">{conn?.code ?? ""}</div>
            <button class="btn-copy" onclick={copyLink}>{t("host.copy")}</button>
          </div>
        </section>
        {#if online}
          <ThemePicker current={conn.state?.theme} onPick={(id) => conn.setTheme(id)} />
        {/if}
      {:else if round.status === "done"}
        <section class="stage">
          {#if winner}
            <div class="result-badge" style:background={winner.color} style:box-shadow={`0 0 40px ${winner.color}`}></div>
            <div class="result-name" style:color={winner.color}>{winner.name}</div>
            <div class="result-delta">{t("host.after", { s: seconds(ranking[0].sinceOpen) })}</div>
          {:else}
            <div class="result-name">{t("host.nobody")}</div>
          {/if}
        </section>
      {:else}
        <section class="stage">
          <div class="stage-status" class:live={round.status !== "locked"}>
            {round.status === "locked" ? t("host.locked") : t("host.open")}
          </div>
        </section>
      {/if}

      {#if ranking.length > 1}
        <ol class="log-list ranking">
          {#each ranking.slice(1) as r, i (r.playerId)}
            <li class="log-entry">
              <span class="log-rank">#{i + 2}</span>
              <span class="log-dot" style:background={r.player?.color}></span>
              <span>{r.player?.name ?? "?"}</span>
              <span class="log-time">+{seconds(r.gap)} s</span>
            </li>
          {/each}
        </ol>
      {/if}

      <div class="lobby-peers">
        {#each players as p (p.id)}
          <div class="peer-chip" class:away={!p.connected} class:buzzed={round?.buzzedIds.includes(p.id)}>
            <span class="peer-dot" style:background={p.color}></span>{p.name}
          </div>
        {:else}
          <div class="lobby-status">{t("host.waiting")}</div>
        {/each}
      </div>

      {#if mainAction}
        <button class="btn-primary main" onclick={mainAction.run}>
          {mainAction.label} <span class="key">{t("host.space")}</span>
        </button>
      {/if}
    </div>
  {/if}
</div>

<Toast msg={toastMsg} />

<style>
  .host-wrap {
    width: 100%;
    max-width: 960px;
    min-height: 100%;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }
  .host-header {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
  }
  .host-header strong {
    color: var(--accent);
    letter-spacing: 0.2em;
  }
  .join {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 2rem;
    margin: auto 0;
  }
  .join-text {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .session-code {
    font-size: clamp(3rem, 10vw, 5rem);
  }
  .stage {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    text-align: center;
  }
  .stage .result-name {
    font-size: clamp(3rem, 12vw, 8rem);
  }
  .stage-status {
    font-family: var(--font-display);
    font-size: clamp(2rem, 8vw, 4.5rem);
    color: var(--text-muted);
  }
  .stage-status.live {
    color: var(--accent);
    animation: pulse 1s ease-in-out infinite alternate;
  }
  @keyframes pulse {
    to {
      opacity: 0.5;
    }
  }
  .ranking {
    align-self: center;
    min-width: 240px;
  }
  .lobby-peers {
    justify-content: center;
  }
  .peer-chip {
    transition: opacity 0.2s, border-color 0.2s;
  }
  .peer-chip.away {
    opacity: 0.35;
  }
  .peer-chip.buzzed {
    border-color: var(--accent);
  }
  .main {
    align-self: center;
    min-width: min(100%, 360px);
  }
  .key {
    font-size: 0.6rem;
    opacity: 0.5;
    margin-left: 0.5rem;
  }
  a.btn-primary {
    text-align: center;
    text-decoration: none;
  }
</style>
