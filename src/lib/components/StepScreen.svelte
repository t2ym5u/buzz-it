<script>
import { onMount } from "svelte";
import LangSwitch from "#lib/components/LangSwitch.svelte";
import { t } from "#lib/i18n/index.svelte.js";
import { applyTheme, DEFAULT_THEME } from "#lib/themes.js";

/** Écran d'une étape de l'accueil : titre, lien de retour et contenu. */
let { title, back, children } = $props();

onMount(() => applyTheme(DEFAULT_THEME)); // en revenant d'une partie
</script>

<LangSwitch>
  {#snippet before()}
    <a class="btn-ghost back" href={back}>{t("step.back")}</a>
  {/snippet}
</LangSwitch>

<div class="screen active">
  <div class="home-grid">
    <div class="step-head">
      <h1 class="step-title">{title}</h1>
    </div>
    {@render children()}
  </div>
</div>

<style>
  .step-head {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }
  .back {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    text-decoration: none;
  }
  .step-title {
    font-family: var(--font-display);
    font-weight: normal;
    font-size: clamp(2rem, 9vw, 2.75rem);
    line-height: 1;
    color: var(--accent);
    text-shadow: var(--title-shadow);
  }
</style>
