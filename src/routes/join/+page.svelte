<script>
import { onMount } from "svelte";
import { goto } from "$app/navigation";
import ProfileFields from "$lib/components/ProfileFields.svelte";
import StepScreen from "$lib/components/StepScreen.svelte";
import { COLORS, ROOM_CODE } from "$lib/constants.js";
import { t } from "$lib/i18n/index.svelte.js";
import { loadProfile, saveProfile } from "$lib/profile.js";

let name = $state("");
let color = $state(COLORS[0]);
let code = $state("");

onMount(() => {
	({ name, color } = loadProfile());
	const c = new URLSearchParams(location.search).get("code")?.toUpperCase();
	if (c && ROOM_CODE.test(c)) code = c;
});

let canJoin = $derived(name.trim() !== "" && ROOM_CODE.test(code));

function onCodeInput(e) {
	code = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function join(e) {
	e.preventDefault();
	if (!canJoin) return;
	saveProfile({ name: name.trim(), color });
	goto(`/play?code=${code}`);
}
</script>

<StepScreen title={t("join.title")} back="/">
  <form class="home-form" onsubmit={join}>
    <div class="field">
      <label for="input-code">{t("join.code")}</label>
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

    <ProfileFields bind:name bind:color />

    <button class="btn-primary" type="submit" disabled={!canJoin}>{t("join.submit")}</button>
  </form>
</StepScreen>
