<script>
let { visible, sessionId, peers, isHost, animatorQueue, onToggleAnimator, onStart, onCopyLink } =
	$props();

let peerCount = $derived(peers.size);
let statusText = $derived(
	peerCount <= 1
		? "En attente de joueurs…"
		: `${peerCount} joueur${peerCount > 1 ? "s" : ""} connecté${peerCount > 1 ? "s" : ""}`,
);
</script>

<div class="screen" class:active={visible}>
  <div class="lobby-wrap">
    <div class="lobby-header">
      <span class="lobby-label">SESSION</span>
      <div class="session-code">{sessionId ?? '------'}</div>
      <button class="btn-copy" onclick={onCopyLink}>COPIER LE LIEN</button>
    </div>

    <div class="lobby-peers">
      {#each [...peers.entries()] as [id, profile] (id)}
        {@const animIdx = animatorQueue.indexOf(id)}
        {@const isAnim = animIdx !== -1}
        <div class="peer-chip" class:peer-anim={isAnim}>
          <span class="peer-dot" style:background={profile.color}></span>
          <span class="peer-name">{profile.name}</span>
          {#if isHost}
            <button
              class="anim-toggle"
              class:anim-on={isAnim}
              onclick={() => onToggleAnimator(id)}
              title={isAnim ? 'Retirer de la rotation' : 'Ajouter comme animateur'}
            >
              {isAnim ? `★ ${animIdx + 1}` : '☆'}
            </button>
          {:else if isAnim}
            <span class="anim-badge">★ {animIdx + 1}</span>
          {/if}
        </div>
      {/each}
    </div>

    {#if animatorQueue.length > 0}
      <div class="anim-hint">
        {animatorQueue.length} animateur{animatorQueue.length > 1 ? 's' : ''} — rotation à chaque round
      </div>
    {/if}

    <div class="lobby-status">{statusText}</div>

    {#if isHost}
      <button class="btn-primary" onclick={onStart}>LANCER LA PARTIE</button>
    {/if}
  </div>
</div>

<style>
  .peer-chip {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .peer-name {
    flex: 1;
  }

  .anim-toggle {
    background: none;
    border: 1px solid currentColor;
    border-radius: 4px;
    padding: 2px 7px;
    font-size: 0.75rem;
    cursor: pointer;
    opacity: 0.35;
    transition: opacity 0.15s, background 0.15s, color 0.15s;
    color: inherit;
    font-family: inherit;
  }

  .anim-toggle:hover {
    opacity: 0.7;
  }

  .anim-toggle.anim-on {
    opacity: 1;
    background: #fff;
    color: #111;
    border-color: #fff;
  }

  .anim-badge {
    font-size: 0.75rem;
    opacity: 0.6;
    letter-spacing: 0.05em;
  }

  .anim-hint {
    font-size: 0.7rem;
    opacity: 0.5;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    margin-top: -0.25rem;
  }
</style>
