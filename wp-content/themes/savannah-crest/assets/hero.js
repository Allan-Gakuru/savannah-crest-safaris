(function () {
	'use strict';

	const hero = document.querySelector('.scs-home-hero');
	const media = hero?.querySelector('[data-hero-images]');
	const controls = hero?.querySelector('[data-hero-controls]');
	if (!media || !controls) {
		return;
	}

	const dots = Array.from(controls.querySelectorAll('.scs-hero-dot'));
	const rotation = controls.querySelector('[data-hero-rotation]');
	const slides = [
		media.querySelector('[data-active]'),
		...Array.from(media.querySelectorAll('[data-hero-slide]'), (template) => template.content.firstElementChild.cloneNode(true))
	];
	const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
	const interval = 7000;
	let active = 0;
	let cursor = 0;
	let request = 0;
	let timer;
	let inView = true;
	let playing = !motion.matches;

	async function show(index) {
		const selection = ++request;
		const slide = slides[index];
		if (!slide.isConnected) {
			media.append(slide);
		}
		const image = slide.querySelector('img');
		try {
			await image.decode();
		} catch {
			// Keep the visible photo if the next source fails to load.
			return;
		}
		if (selection !== request || index === active) {
			return;
		}
		slides[active].removeAttribute('data-active');
		dots[active].removeAttribute('aria-current');
		slide.setAttribute('data-active', '');
		dots[index].setAttribute('aria-current', 'true');
		active = index;
	}

	function schedule() {
		window.clearTimeout(timer);
		if (playing && inView && !document.hidden) {
			timer = window.setTimeout(async () => {
				cursor = (cursor + 1) % slides.length;
				const next = show(cursor);
				const selection = request;
				await next;
				if (selection === request) {
					schedule();
				}
			}, interval);
		}
	}

	function setPlaying(enabled) {
		if (!enabled) {
			++request;
			cursor = active;
		}
		playing = enabled;
		rotation.toggleAttribute('data-paused', !playing);
		rotation.setAttribute('aria-label', playing ? rotation.dataset.pauseLabel : rotation.dataset.playLabel);
		schedule();
	}

	dots.forEach((dot, index) => {
		dot.addEventListener('click', () => {
			setPlaying(false);
			cursor = index;
			void show(index);
		});
	});
	rotation.addEventListener('click', () => setPlaying(!playing));
	hero.addEventListener('focusin', (event) => {
		if (playing && event.target.matches(':focus-visible')) {
			setPlaying(false);
		}
	});
	motion.addEventListener('change', (event) => {
		if (event.matches) {
			setPlaying(false);
		}
	});
	document.addEventListener('visibilitychange', schedule);
	const visibility = new IntersectionObserver(([entry]) => {
		inView = entry.isIntersecting;
		schedule();
	});
	visibility.observe(media);
	controls.hidden = false;
	setPlaying(playing);
})();
