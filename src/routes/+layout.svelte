<script>
import { onMount } from "svelte";
import "../app.css";
import { i18n } from "$lib/i18n/index.svelte.js";

let { children } = $props();

onMount(() => {
	document.documentElement.lang = i18n.lang;
});
</script>

{@render children()}
