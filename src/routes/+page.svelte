<script>
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { COLORS, makeRoomCode, ROOM_CODE } from "$lib/constants.js";
import { loadProfile, saveProfile } from "$lib/profile.js";
import { applyTheme, DEFAULT_THEME } from "$lib/themes.js";

let name = $state("");
let color = $state(COLORS[0]);
let code = $state("");

onMount(() => {
	applyTheme(DEFAULT_THEME); // en revenant d'une partie
	({ name, color } = loadProfile());
	const s = new URLSearchParams(location.search).get("s")?.toUpperCase();
	if (s && ROOM_CODE.test(s)) code = s;
});

let canJoin = $derived(name.trim() !== "" && ROOM_CODE.test(code));

function onCodeInput(e) {
	code = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function join() {
	if (!canJoin) return;
	saveProfile({ name: name.trim(), color });
	goto(`/jouer?code=${code}`);
}

function host() {
	goto(`/animer?code=${makeRoomCode()}`);
}

// Créer la partie depuis son téléphone et jouer aussi : il faut un pseudo.
function createAndPlay() {
	if (!name.trim()) return;
	saveProfile({ name: name.trim(), color });
	goto(`/jouer?code=${makeRoomCode()}&pilote=1`);
}
</script>

<div class="screen active">
  <div class="home-grid">
    <div class="home-title">
      <span class="title-buzz">BUZZ</span>
      <span class="title-sub">RÉEL · RAPIDE · SANS PITIÉ</span>
    </div>

    <form class="home-form" onsubmit={(e) => { e.preventDefault(); join(); }}>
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
          {#each COLORS as c}
            <button
              type="button"
              class="color-swatch"
              class:selected={color === c}
              style:background={c}
              aria-label={`Couleur ${c}`}
              onclick={() => (color = c)}
            ></button>
          {/each}
        </div>
      </div>

      <div class="field">
        <label for="input-code">CODE DE LA PARTIE</label>
        <input
          id="input-code"
          type="text"
          maxlength="6"
          placeholder="ABC234"
          autocomplete="off"
          style="text-transform:uppercase;letter-spacing:0.2em"
          value={code}
          oninput={onCodeInput}
        />
      </div>

      <button class="btn-primary" type="submit" disabled={!canJoin}>REJOINDRE</button>
    </form>

    <div class="create">
      <span class="field-label">OU CRÉER UNE PARTIE</span>
      <button class="btn-secondary" type="button" disabled={!name.trim()} onclick={createAndPlay}>
        JE JOUE ET J'ANIME
      </button>
      <button class="btn-ghost" type="button" onclick={host}>ÉCRAN ANIMATEUR (TÉLÉ, TABLETTE)</button>
    </div>
  </div>
</div>

<style>
  .create {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .create .field-label {
    font-size: 0.65rem;
    letter-spacing: 0.15em;
    color: var(--text-muted);
  }
  .create button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
</style>
