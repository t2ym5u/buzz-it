<script>
import { onMount } from "svelte";
import LangSwitch from "#lib/components/LangSwitch.svelte";
import { ROOM_CODE } from "#lib/constants.js";
import { t } from "#lib/i18n/index.svelte.js";
import { applyTheme, DEFAULT_THEME } from "#lib/themes.js";
import { goto } from "$app/navigation";

onMount(() => {
	applyTheme(DEFAULT_THEME); // en revenant d'une partie
	// Lien du QR code (/?s=CODE) : directement à l'étape « Rejoindre ».
	const s = new URLSearchParams(location.search).get("s")?.toUpperCase();
	if (s && ROOM_CODE.test(s)) goto(`/join?code=${s}`, { replaceState: true });
});
</script>

<LangSwitch />

<div class="screen active">
  <div class="home-grid">
    <div class="home-title">
      <span class="title-buzz">BUZZ</span>
      <span class="title-sub">{t("home.tagline")}</span>
    </div>

    <nav class="home-form" aria-label={t("home.start")}>
      <a class="btn-primary choice-main" href="/join">{t("home.join")}</a>
      <a class="btn-secondary choice-main" href="/create">{t("home.create")}</a>
    </nav>
  </div>
</div>

<style>
  .choice-main {
    display: block;
    text-align: center;
    text-decoration: none;
    font-family: var(--font-display);
    font-size: 1.1rem;
    padding: 1.1rem 1rem;
  }
</style>
