<script>
import StepScreen from "$lib/components/StepScreen.svelte";
import { t } from "$lib/i18n/index.svelte.js";
</script>

<StepScreen title={t("create.title")} back="/">
  <nav class="home-form" aria-label={t("create.kind")}>
    <a class="choice" href="/create/player">
      <span class="choice-title">{t("create.player")}</span>
      <span class="choice-text">{t("create.playerText")}</span>
    </a>
    <!-- /host tire lui-même un code de partie neuf. -->
    <a class="choice" href="/host">
      <span class="choice-title">{t("create.host")}</span>
      <span class="choice-text">{t("create.hostText")}</span>
    </a>
  </nav>
</StepScreen>

<style>
  .choice {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 1.1rem 1.2rem;
    background: var(--surface);
    border: var(--border-width) solid var(--border);
    border-radius: var(--radius);
    color: var(--text);
    text-decoration: none;
    transition: border-color 0.15s;
  }
  .choice:hover,
  .choice:focus-visible {
    border-color: var(--accent);
  }
  .choice-title {
    font-family: var(--font-display);
    font-size: 1.2rem;
    color: var(--accent);
  }
  .choice-text {
    font-size: 0.8rem;
    line-height: 1.4;
    color: var(--text-muted);
  }
</style>
