import assert from "node:assert/strict";
import test from "node:test";
import { nextDrop, PLAYER_SPEED } from "../src/scripts/arcade.ts";

test("shorter gaps and faster falls keep increasing past the old 48 second cap", () => {
	const waves = [0, 10, 25, 50, 75, 120].map((t) => nextDrop(t, 0.5, 0.8));
	assert.ok(waves[0].gap < 1 && waves[0].speed > 0.4);
	for (let i = 1; i < waves.length; i++) {
		assert.ok(waves[i].speed > waves[i - 1].speed);
		assert.ok(waves[i].gap < waves[i - 1].gap);
	}
	assert.ok(waves[2].gap < 0.5);
	assert.ok(waves[3].gap < 0.32 && waves[3].speed >= 1);
	assert.ok(waves[5].gap > 0.19 && waves[5].speed < 1.7);
});

test("even extreme left/right sequences remain reachable with the keyboard", () => {
	let previous = nextDrop(0, 0.5, 0);
	assert.equal(previous.x, 0.5);
	for (let t = previous.gap; t < 300; t += previous.gap) {
		const drop = nextDrop(t, previous.x, previous.x < 0.5 ? 0.999999 : 0);
		const timeBetweenCatches =
			previous.gap + 0.8 / drop.speed - 0.8 / previous.speed;
		assert.ok(drop.x >= 0.079 && drop.x <= 0.921);
		assert.ok(
			Math.abs(drop.x - previous.x) < timeBetweenCatches * PLAYER_SPEED,
		);
		assert.ok(Math.abs(drop.x - previous.x) > 0.15);
		previous = drop;
	}
});
