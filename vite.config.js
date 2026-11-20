import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [sveltekit()],
	server: {
		// Les salles tournent dans `wrangler dev` (pnpm dev:server), port 8787.
		proxy: { "/parties": { target: "http://localhost:8787", ws: true } },
	},
	test: {
		include: ["src/**/*.test.js", "server/**/*.test.js"],
	},
});
