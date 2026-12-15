// @ts-check

import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
	// tiny CSS: inline it so it never blocks first paint
	// nginx serves dirs at /page/ and 301s /page via http, so link the slash form
	trailingSlash: "always",
	redirects: { "/about": "/", "/projects": "/" },
	build: { inlineStylesheets: "always" },
	vite: {
		plugins: [tailwindcss()],
	},
});
