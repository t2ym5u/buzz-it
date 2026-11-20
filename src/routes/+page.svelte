<script>
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import { COLORS, makeRoomCode, ROOM_CODE } from "$lib/constants.js";
import { loadProfile, saveProfile } from "$lib/profile.js";

let name = $state("");
let color = $state(COLORS[0]);
let code = $state("");

onMount(() => {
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

    <button class="btn-ghost" type="button" onclick={host}>CRÉER UNE PARTIE — ÉCRAN ANIMATEUR</button>
  </div>
</div>
