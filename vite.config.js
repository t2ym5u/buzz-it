import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [
		// SvelteKit 3 : la configuration passe par le plugin (plus de svelte.config.js).
		sveltekit({
			adapter: adapter({
				pages: "build",
				assets: "build",
				fallback: "index.html",
				precompress: false,
			}),
		}),
	],
	server: {
		// Les salles tournent dans `wrangler dev` (pnpm dev:server), port 8787.
		proxy: { "/parties": { target: "http://localhost:8787", ws: true } },
	},
	test: {
		include: ["src/**/*.test.js", "server/**/*.test.js"],
	},
});
