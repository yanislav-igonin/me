import { arcadeSky, type SkyState } from "./synthwave";

// Receive the canvas once. Only theme, visibility and motion changes cross
// the thread boundary. Rendering never waits for the game loop.
let update: ReturnType<typeof arcadeSky>;
self.onmessage = ({
	data,
}: MessageEvent<{ surface: OffscreenCanvas } | { state: SkyState }>) => {
	if ("surface" in data) {
		update = arcadeSky(data.surface);
		if (!update || typeof requestAnimationFrame !== "function")
			self.postMessage("fallback");
	} else {
		update?.(data.state);
	}
};
