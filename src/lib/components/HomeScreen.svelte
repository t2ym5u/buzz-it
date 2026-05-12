<script>
import { COLORS } from "$lib/constants.js";

let { visible, initialSessionCode = "", onJoin, onCreate } = $props();

let name = $state("");
let color = $state(COLORS[0]);
let mode = $state("join");
let sessionCode = $state("");
let loading = $state(false);

$effect(() => {
	if (initialSessionCode) {
		sessionCode = initialSessionCode;
		mode = "join";
	}
});

function setMode(m) {
	mode = m;
}

function onSessionInput(e) {
	sessionCode = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

async function handleGo() {
	if (!name.trim()) return;
	loading = true;
	const profile = { name: name.trim(), color };
	try {
		if (mode === "create") {
			await onCreate(profile);
		} else {
			if (!sessionCode || sessionCode.length !== 6) {
				loading = false;
				return;
			}
			await onJoin(profile, sessionCode);
		}
	} finally {
		loading = false;
	}
}
</script>

<div class="screen" class:active={visible}>
  <div class="home-grid">
    <div class="home-title">
      <span class="title-buzz">BUZZ</span>
      <span class="title-sub">RÉEL · RAPIDE · SANS PITIÉ</span>
    </div>

    <div class="home-form">
      <div class="field">
        <label for="input-name">TON PSEUDO</label>
        <input
          id="input-name"
          type="text"
          maxlength="16"
          placeholder="Ex: Robert"
          autocomplete="off"
          bind:value={name}
        />
      </div>

      <div class="field">
        <span class="field-label">TA COULEUR</span>
        <div class="color-grid">
          {#each COLORS as c, i}
            <button
              class="color-swatch"
              class:selected={color === c}
              style:background={c}
              aria-label={`Couleur ${c}`}
              onclick={() => color = c}
            ></button>
          {/each}
        </div>
      </div>

      <div class="field">
        <span class="field-label">MODE</span>
        <div class="mode-toggle">
          <button
            class="mode-btn"
            class:active={mode === 'join'}
            onclick={() => setMode('join')}
          >REJOINDRE</button>
          <button
            class="mode-btn"
            class:active={mode === 'create'}
            onclick={() => setMode('create')}
          >CRÉER</button>
        </div>
      </div>

      {#if mode === 'join'}
        <div class="field">
          <label for="input-session">CODE SESSION</label>
          <input
            id="input-session"
            type="text"
            maxlength="6"
            placeholder="ABC123"
            autocomplete="off"
            style="text-transform:uppercase;letter-spacing:0.2em"
            value={sessionCode}
            oninput={onSessionInput}
          />
        </div>
      {/if}

      <button
        class="btn-primary"
        disabled={loading || !name.trim() || (mode === 'join' && sessionCode.length !== 6)}
        onclick={handleGo}
      >
        {loading ? 'CONNEXION…' : 'ENTRER DANS LA SALLE'}
      </button>
    </div>
  </div>
</div>
