<script>
import { COLORS } from "$lib/constants.js";
import { NAME_MAX_LENGTH } from "$lib/game/rules.js";
import { t } from "$lib/i18n/index.svelte.js";

let { name = $bindable(""), color = $bindable(COLORS[0]) } = $props();
</script>

<div class="field">
  <label for="input-name">{t("profile.name")}</label>
  <input
    id="input-name"
    type="text"
    maxlength={NAME_MAX_LENGTH}
    placeholder={t("profile.namePlaceholder")}
    autocomplete="off"
    bind:value={name}
  />
</div>

<div class="field">
  <span class="field-label">{t("profile.color")}</span>
  <div class="color-grid">
    {#each COLORS as c}
      <button
        type="button"
        class="color-swatch"
        class:selected={color === c}
        style:background={c}
        aria-label={t("profile.colorLabel", { color: c })}
        aria-pressed={color === c}
        onclick={() => (color = c)}
      ></button>
    {/each}
  </div>
</div>
