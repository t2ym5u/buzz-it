<script>
import { i18n, LANGS, setLang, t } from "$lib/i18n/index.svelte.js";
</script>

<div class="lang-switch" role="group" aria-label={t("lang.label")}>
  {#each LANGS as lang (lang)}
    <button
      type="button"
      class:selected={i18n.lang === lang}
      aria-pressed={i18n.lang === lang}
      lang={lang}
      onclick={() => setLang(lang)}
    >{lang.toUpperCase()}</button>
  {/each}
</div>

<style>
  .lang-switch {
    position: fixed;
    top: 0.75rem;
    right: 0.75rem;
    display: flex;
    gap: 0.25rem;
    z-index: 50;
  }
  button {
    min-width: 44px;
    min-height: 44px;
    background: transparent;
    color: var(--text-muted);
    border: var(--border-width) solid transparent;
    border-radius: var(--radius);
    font-family: var(--font-mono);
    font-size: 0.75rem;
    letter-spacing: 0.15em;
    cursor: pointer;
  }
  button.selected {
    color: var(--text);
    border-color: var(--border);
  }
</style>
