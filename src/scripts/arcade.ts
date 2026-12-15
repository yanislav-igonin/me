export const PLAYER_SPEED = 2.15;

// All distances are fractions of the playfield. Keep the next catch reachable
// even when the previous hand was at the other edge of the screen.
export function nextDrop(seconds: number, previous: number, roll: number) {
	const gap = 0.205 + 0.68 * Math.exp(-seconds / 23);
	const speed = 0.48 + 1.14 * (1 - Math.exp(-seconds / 48));
	const reach = Math.min(0.84, gap * PLAYER_SPEED * 0.88);
	const min = Math.max(0.08, previous - reach);
	const max = Math.min(0.92, previous + reach);
	const x = seconds < 0.5 ? 0.5 : min + roll * (max - min);
	return { gap, speed, x };
}

export function initArcade() {
	const q = (selector: string) => {
		const element = document.querySelector<HTMLElement>(selector);
		if (!element) throw new Error(`Missing arcade element: ${selector}`);
		return element;
	};
	const root = q(".arc"),
		field = q("#field"),
		player = q("#player"),
		objects = q("#objects");
	const template = document
		.querySelector<HTMLTemplateElement>("#hand")
		?.content.querySelector("img");
	if (!template) return;
	const hand = template;
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const note = q("#note"),
		scoreLabel = q("#score"),
		bestLabel = q("#best"),
		hearts = root.querySelectorAll(".heart");
	const storageKey = "h0b0.arcade.best";
	let mode: "home" | "playing" | "paused" | "over" = "home";
	let score = 0,
		best = 0,
		lives = 3,
		x = 0.5,
		target = 0.5,
		left = false,
		right = false;
	let elapsed = 0,
		untilDrop = 0,
		previousX = 0.5,
		previousTime = 0,
		raf = 0;
	let width = 0,
		height = 0;
	const drops: { el: HTMLImageElement; x: number; y: number; speed: number }[] =
		[];
	const digits = (n: number) => String(n).padStart(6, "0");
	try {
		best = Number(localStorage.getItem(storageKey)) || 0;
	} catch {
		/* Storage may be disabled. */
	}
	function hud() {
		scoreLabel.textContent = digits(score);
		bestLabel.textContent = digits(best);
		hearts.forEach((el, i) => {
			el.classList.toggle("lost", i >= lives);
		});
		q(".lives").setAttribute("aria-label", `${lives} lives`);
	}
	function show(state: typeof mode) {
		mode = state;
		const home = state === "home",
			playing = state === "playing";
		root.classList.toggle("active", !home);
		field.hidden = home;
		field.inert = !playing;
		q("#curtain").hidden = home || playing;
		left = right = false;
		cancelAnimationFrame(raf);
		if (playing) {
			previousTime = 0;
			raf = requestAnimationFrame(frame);
		}
		if (home || playing) {
			(home ? q("#start") : root).focus({ preventScroll: true });
		} else {
			q("#reason").textContent = state === "paused" ? "PAUSED" : "GAME OVER";
			q("#result").textContent =
				`SCORE ${digits(score)}  /  BEST ${digits(best)}`;
			q("#again").textContent = state === "paused" ? "RESUME" : "PLAY AGAIN";
			q("#again").focus({ preventScroll: true });
		}
	}
	function placePlayer() {
		player.style.transform = `translate3d(${(x - 0.5) * width}px,0,0)`;
	}
	function reset() {
		objects.replaceChildren();
		drops.length = 0;
		score = 0;
		lives = 3;
		elapsed = 0;
		untilDrop = 0.25;
		target = x = previousX = 0.5;
		placePlayer();
		note.hidden = false;
		hud();
	}
	function start() {
		reset();
		show("playing");
	}
	function home() {
		reset();
		show("home");
	}
	function pause() {
		if (mode === "playing") show("paused");
	}
	q("#start").onclick = start;
	q("#pause").onclick = pause;
	q("#exit").onclick = q("#home").onclick = home;
	q("#again").onclick = () => (mode === "paused" ? show("playing") : start());
	function spin(element: HTMLElement, turns: number, ms: number) {
		if (reduced.matches) return;
		for (const anim of element.getAnimations()) anim.cancel();
		element.animate(
			[{ transform: "rotate(0)" }, { transform: `rotate(${turns}turn)` }],
			{ duration: ms, easing: "cubic-bezier(.2,.8,.2,1)" },
		);
	}
	const portrait = q(".face img"),
		avatar = q("#player img");
	q(".face").onclick = () => spin(portrait, 2, 1600);
	new ResizeObserver(([entry]) => {
		width = entry.contentRect.width;
		height = entry.contentRect.height;
		placePlayer();
		q("#keys").textContent =
			matchMedia("(pointer:coarse)").matches || width < 510
				? "DRAG TO MOVE"
				: "← →  /  MOVE MOUSE";
	}).observe(root);
	const clamp = (n: number) => Math.max(0.065, Math.min(0.935, n));
	function move(e: PointerEvent) {
		if (
			mode !== "playing" ||
			(e.target instanceof Element && e.target.closest("footer"))
		)
			return;
		target = clamp((e.clientX - field.getBoundingClientRect().left) / width);
	}
	field.addEventListener("pointerdown", (e) => {
		if (e.target instanceof Element && !e.target.closest("footer")) {
			field.setPointerCapture(e.pointerId);
			move(e);
		}
	});
	field.addEventListener("pointermove", move);
	window.addEventListener("keydown", (e) => {
		if (e.altKey || e.metaKey || e.ctrlKey) return;
		if (
			mode === "playing" &&
			(e.key === "ArrowLeft" || e.key === "ArrowRight")
		) {
			e.preventDefault();
			if (e.key === "ArrowLeft") left = true;
			else right = true;
		}
		if (e.repeat) return;
		if (e.key === "Escape") {
			if (mode === "playing") pause();
			else if (mode === "paused") show("playing");
			else if (mode === "over") home();
		}
		if (
			e.code === "Space" &&
			!(e.target instanceof Element && e.target.closest("button,a"))
		) {
			e.preventDefault();
			if (mode === "playing") pause();
			else if (mode === "paused") show("playing");
			else start();
		}
	});
	window.addEventListener("keyup", (e) => {
		if (e.key === "ArrowLeft") left = false;
		if (e.key === "ArrowRight") right = false;
	});
	window.addEventListener("blur", pause);
	document.addEventListener("visibilitychange", () => {
		if (document.hidden) pause();
	});
	function feedback(px: number, hit: boolean) {
		const el = document.createElement("span");
		el.className = "float";
		el.textContent = hit ? "+100" : "-1 ♥";
		el.style.left = `${Math.max(0.1, Math.min(0.9, px)) * 100}%`;
		if (!hit) el.style.color = "#ff6298";
		objects.append(el);
		setTimeout(() => el.remove(), 700);
	}
	function frame(t: number) {
		if (mode !== "playing") return;
		const dt = previousTime ? Math.min(0.05, (t - previousTime) / 1000) : 0;
		previousTime = t;
		elapsed += dt;
		if (elapsed > 1.15 && !note.hidden) note.hidden = true;
		if (left || right)
			target = clamp(x + (Number(right) - Number(left)) * dt * PLAYER_SPEED);
		x += Math.min(dt * PLAYER_SPEED, Math.max(-dt * PLAYER_SPEED, target - x));
		placePlayer();
		untilDrop -= dt;
		if (untilDrop <= 0) {
			const next = nextDrop(elapsed, previousX, Math.random());
			previousX = next.x;
			untilDrop += next.gap;
			const el = hand.cloneNode() as HTMLImageElement;
			el.style.left = `${next.x * 100}%`;
			objects.append(el);
			drops.push({ el, x: next.x, y: -0.08, speed: next.speed });
		}
		const portraitMode = height > width;
		for (let i = drops.length - 1; i >= 0; i--) {
			const d = drops[i];
			d.y += dt * d.speed;
			const angle = reduced.matches ? 0 : 15 * Math.sin(d.y * 9);
			d.el.style.transform = `translate3d(0,${d.y * height}px,0) rotate(${angle}deg)`;
			const hit =
				Math.abs(d.x - x) < (portraitMode ? 0.119 : 0.078) &&
				d.y >= (portraitMode ? 0.7 : 0.67) &&
				d.y <= 0.84;
			if (!hit && d.y < 0.92) continue;
			d.el.remove();
			drops.splice(i, 1);
			feedback(d.x, hit);
			if (hit) {
				score += 100;
				spin(avatar, 1, 275);
				if (score > best) {
					best = score;
					try {
						localStorage.setItem(storageKey, String(best));
					} catch {
						/* Keep the in-memory best. */
					}
				}
			} else lives--;
			hud();
			if (!lives) {
				show("over");
				return;
			}
		}
		raf = requestAnimationFrame(frame);
	}
	hud();
}
