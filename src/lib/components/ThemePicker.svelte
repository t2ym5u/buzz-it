<script>
import { THEMES } from "$lib/themes.js";

let { current, onPick } = $props();
</script>

<div class="theme-picker" role="group" aria-label="Thème">
  {#each THEMES as t (t.id)}
    <button
      type="button"
      class="theme-opt"
      class:selected={current === t.id}
      aria-pressed={current === t.id}
      onclick={() => onPick(t.id)}
    >
      <span
        class="theme-swatch"
        style:background={`linear-gradient(135deg, ${t.preview[0]} 50%, ${t.preview[1]} 50%)`}
      ></span>
      {t.label}
    </button>
  {/each}
</div>

<style>
  .theme-picker {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
  }
  .theme-opt {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 44px;
    padding: 0.4rem 0.9rem;
    background: var(--surface);
    color: var(--text);
    border: var(--border-width) solid var(--border);
    border-radius: var(--chip-radius);
    font-family: var(--font-mono);
    font-size: 0.8rem;
    cursor: pointer;
  }
  .theme-opt.selected {
    border-color: var(--accent);
    box-shadow: 0 0 0 2px var(--accent);
  }
  .theme-swatch {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 1px solid var(--border);
    flex-shrink: 0;
  }
</style>
