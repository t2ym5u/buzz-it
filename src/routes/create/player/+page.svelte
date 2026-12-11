<script>
import { onMount } from "svelte";
import ProfileFields from "#lib/components/ProfileFields.svelte";
import StepScreen from "#lib/components/StepScreen.svelte";
import { COLORS, makeRoomCode } from "#lib/constants.js";
import { t } from "#lib/i18n/index.svelte.js";
import { loadProfile, saveProfile } from "#lib/profile.js";
import { goto } from "$app/navigation";

let name = $state("");
let color = $state(COLORS[0]);

onMount(() => {
	({ name, color } = loadProfile());
});

// Le téléphone crée la partie, la pilote et y joue.
function create(e) {
	e.preventDefault();
	if (!name.trim()) return;
	saveProfile({ name: name.trim(), color });
	goto(`/play?code=${makeRoomCode()}&pilot=1`);
}
</script>

<StepScreen title={t("create.player")} back="/create">
  <form class="home-form" onsubmit={create}>
    <ProfileFields bind:name bind:color />
    <button class="btn-primary" type="submit" disabled={!name.trim()}>{t("create.submit")}</button>
  </form>
</StepScreen>
