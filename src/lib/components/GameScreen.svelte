<script>
import { playBuzzSound, vibrate } from "$lib/audio.js";

let {
	visible,
	sessionId,
	peerCount,
	isHost,
	isAnimator,
	currentAnimatorName = "",
	gameActive,
	buzzed,
	winner,
	buzzLog,
	onBuzz,
	onReset,
	onQuit,
} = $props();

let buzzPressed = $state(false);
let flashActive = $state(false);

// Déclenche l'animation de flash quand un gagnant apparaît
let prevWinner = $state(null);
$effect(() => {
	if (winner && winner !== prevWinner) {
		prevWinner = winner;
		flashActive = true;
		setTimeout(() => (flashActive = false), 1600);
	}
	if (!winner) prevWinner = null;
});

function handleBuzzPress() {
	if (!gameActive || buzzed) return;
	vibrate();
	playBuzzSound();
	buzzPressed = true;
	setTimeout(() => (buzzPressed = false), 200);
	onBuzz();
}

let canReset = $derived(isHost || isAnimator);
let peerLabel = $derived(`${peerCount} joueur${peerCount > 1 ? "s" : ""}`);

function scrollLogToBottom(node) {
	const obs = new MutationObserver(() => {
		node.scrollTop = node.scrollHeight;
	});
	obs.observe(node, { childList: true });
	return { destroy: () => obs.disconnect() };
}
</script>

<div class="screen" class:active={visible}>
  <div class="game-wrap">
    <div class="game-info">
      <span class="small-label">SESSION {sessionId}</span>
      <span class="small-label">{peerLabel}</span>
      {#if !isAnimator && currentAnimatorName}
        <span class="small-label">ANIMATEUR : {currentAnimatorName}</span>
      {/if}
    </div>

    {#if winner}
      <div class="result-overlay">
        <div class="result-inner">
          <div
            class="result-badge"
            style:background={winner.color}
            style:box-shadow={`0 0 40px ${winner.color}`}
          ></div>
          <div class="result-name" style:color={winner.color}>{winner.name}</div>
          {#if winner.delta !== null && isAnimator}
            <div class="result-delta">+{(winner.delta / 1000).toFixed(2)}s après le start</div>
          {/if}
        </div>
      </div>
    {/if}

    <button
      class="buzz-btn"
      class:pressed={buzzPressed}
      class:disabled={!gameActive}
      class:winner-flash={flashActive}
      onclick={handleBuzzPress}
      ontouchstart={(e) => { e.preventDefault(); handleBuzzPress(); }}
    >
      <span class="buzz-label">BUZZ</span>
    </button>

    {#if isAnimator}
      <div class="host-log" use:scrollLogToBottom>
        <div class="log-title">LOG ANIMATEUR</div>
        <ul class="log-list">
          {#each buzzLog as entry, i}
            <li class="log-entry">
              <span class="log-rank">#{i + 1}</span>
              <span class="log-dot" style:background={entry.color}></span>
              <span>{entry.name}</span>
              {#if entry.delta !== null}
                <span class="log-time">+{(entry.delta / 1000).toFixed(3)}s</span>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    <div class="game-controls">
      {#if canReset}
        <button class="btn-secondary" onclick={onReset}>RESET</button>
      {/if}
      <button class="btn-ghost" onclick={onQuit}>QUITTER</button>
    </div>
  </div>
</div>
