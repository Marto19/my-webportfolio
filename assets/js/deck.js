/**
 * Stack deck: flat gradient cards in a looping carousel, each one flips to show its stack.
 *
 * Carousel (full motion, needs ScrollTrigger + Draggable): the cards slide across in
 * an endless loop (after GSAP's "seamless loop" demo). The middle card is full size,
 * the others shrink and fade toward the edges. Move it by scrolling (the stage pins
 * and every stretch of scroll moves one card), by dragging/swiping, with Prev / Next
 * or the arrow keys. Click / tap / Enter flips the middle card; clicking a side card
 * brings it to the middle. A flipped card turns back once another card takes the middle.
 *
 * Reduced motion: a plain grid of cards that flip instantly (plus "Flip all").
 * Without GSAP: a static list (front and back stacked, see style.css).
 */
(function () {
    'use strict';

    const Portfolio = (window.Portfolio = window.Portfolio || {});
    const pad = (n) => String(n).padStart(2, '0');

    Portfolio.initDeck = function ({ motion = true } = {}) {
        const { gsap, ScrollTrigger, Draggable } = window;
        const deck = document.querySelector('.deck');
        if (!deck || !gsap) return;

        const carousel = Boolean(motion && ScrollTrigger && Draggable);
        const cards = gsap.utils.toArray('.tcard', deck).map((el) => card(el, { gsap, motion, standalone: !carousel }));

        deck.classList.add('is-live');
        document.documentElement.classList.add('js-deck'); // shows "Flip all" in grid mode

        if (carousel) {
            carouselDeck({ gsap, ScrollTrigger, Draggable }, deck, cards);
            return;
        }

        // grid mode: "Flip all" shows every back, or (if they're all showing) every front
        const allBtn = document.querySelector('.deck-all');
        if (!allBtn) return;
        const syncAll = () => allBtn.setAttribute('aria-pressed', String(cards.every((c) => c.flipped())));
        cards.forEach((c) => c.onChange(syncAll));
        allBtn.addEventListener('click', () => {
            const toBack = !cards.every((c) => c.flipped());
            cards.filter((c) => c.flipped() !== toBack).forEach((c) => c.flip(1));
        });
    };

    /* =========================================================
       Looping carousel
       ========================================================= */

    function carouselDeck({ gsap, ScrollTrigger, Draggable }, deck, cards) {
        const section = deck.closest('.section');
        const stage = deck.closest('.stack-stage') || section;
        const els = cards.map((c) => c.el);
        const n = els.length;
        const spacing = 1 / n; // each card's pass takes 1s, so with this spacing every card is used exactly once per loop
        const snapTime = gsap.utils.snap(spacing);
        // xPercent where a card enters (right) and leaves (left); tighter on phones so the
        // neighbours peek in from the edges
        const RANGE = window.innerWidth < 640 ? 260 : 340;

        section.classList.add('is-carousel');
        deck.classList.add('is-carousel');
        gsap.set(els, { xPercent: RANGE, autoAlpha: 0, scale: 0 });

        // one card's pass: slides from right to left, growing to full size in the middle
        const loop = buildSeamlessLoop(els, spacing, (el) => gsap.timeline()
            .fromTo(el, { scale: 0 }, { scale: 1, duration: 0.5, yoyo: true, repeat: 1, ease: 'none', immediateRender: false })
            .fromTo(el, { autoAlpha: 0, zIndex: 0 }, { autoAlpha: 1, zIndex: 100, duration: 0.5, yoyo: true, repeat: 1, ease: 'sine.in', immediateRender: false }, 0)
            .fromTo(el, { xPercent: RANGE }, { xPercent: -RANGE, duration: 1, ease: 'none', immediateRender: false }, 0));

        const wrapTime = gsap.utils.wrap(0, loop.duration());
        const playhead = { offset: -3 * spacing }; // starts a few cards back, spins into place on enter
        const counter = document.querySelector('.deck-count');
        let current = -1;

        const centerIndex = (offset) => gsap.utils.wrap(0, n, Math.round(offset / spacing));
        const markCenter = () => {
            const i = centerIndex(playhead.offset);
            if (i === current) return;
            current = i;
            cards.forEach((c, k) => {
                c.el.classList.toggle('is-center', k === i);
                if (k !== i && c.flipped()) c.unflip(); // only the middle card stays turned over
            });
            if (counter) counter.textContent = `${pad(i + 1)} / ${pad(n)}`;
        };

        // one reusable tween eases the playhead toward its target (scroll, drag, buttons)
        const scrub = gsap.to(playhead, {
            offset: playhead.offset,
            duration: 0.5,
            ease: 'power3',
            paused: true,
            onUpdate() {
                loop.time(wrapTime(playhead.offset));
                markCenter();
            },
        });
        // `target` is always a resting position (a whole card) except while dragging
        let target = playhead.offset;
        const goTo = (offset) => {
            target = offset;
            scrub.vars.offset = offset;
            scrub.invalidate().restart();
        };
        const step = (dir) => goTo(snapTime(target) + dir * spacing);
        const toIndex = (i) => {
            const cur = Math.round(target / spacing);
            let diff = gsap.utils.wrap(0, n, i - cur);
            if (diff > n / 2) diff -= n; // the short way round
            goTo((cur + diff) * spacing);
        };

        loop.time(wrapTime(playhead.offset));
        markCenter();

        // ---- buttons + keyboard ----
        const prev = document.querySelector('.deck-prev');
        const next = document.querySelector('.deck-next');
        if (prev) prev.addEventListener('click', () => step(-1));
        if (next) next.addEventListener('click', () => step(1));

        const press = (i, e) => {
            if (i === current) cards[i].flip(clickDir(e, els[i]));
            else toIndex(i);
        };
        els.forEach((el, i) => {
            el.addEventListener('focus', () => { if (i !== current) toIndex(i); });
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    press(i);
                } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    const to = gsap.utils.wrap(0, n, current + (e.key === 'ArrowRight' ? 1 : -1));
                    els[to].focus({ preventScroll: true }); // the focus handler centres it
                }
            });
        });

        // ---- scroll: the stage pins and scrolling walks through the cards ----
        // Only with a mouse / trackpad (where ScrollSmoother runs). On touch screens a pin
        // fights the native momentum scroll and holds the page up, so there the section
        // scrolls normally and the cards are browsed by swiping or with the buttons.
        // Scroll is accumulated separately and rounded to whole cards, so the deck always
        // comes to rest with a card exactly in the middle.
        let last = 0;
        let acc = 0;
        let accBase = target;
        const pinned = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        if (pinned) section.classList.add('is-pinned');
        if (pinned) ScrollTrigger.create({
            trigger: stage,
            start: 'top top',
            end: () => `+=${n * 300}`,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onRefresh: (self) => { last = self.progress; },
            onUpdate: (self) => {
                const delta = self.progress - last;
                last = self.progress;
                if (!delta) return;
                if (snapTime(target) !== snapTime(accBase + acc)) { accBase = snapTime(target); acc = 0; } // moved by drag / buttons since
                acc += delta * (n - 1) * spacing;
                const to = snapTime(accBase + acc);
                if (to !== target) goTo(to);
            },
        });

        // spin into place the first time the deck shows up
        ScrollTrigger.create({
            trigger: stage,
            start: 'clamp(top 65%)',
            once: true,
            onEnter: () => {
                goTo(snapTime(target + 3 * spacing));
                accBase = target;
                acc = 0;
            },
        });

        // ---- drag / swipe (a hidden proxy element is what actually gets dragged) ----
        const proxy = document.createElement('div');
        proxy.className = 'drag-proxy';
        document.body.appendChild(proxy);
        let pxPerCard = 1;

        Draggable.create(proxy, {
            type: 'x',
            trigger: deck,
            minimumMovement: 6,
            allowNativeTouchScrolling: true, // a vertical swipe on the cards scrolls the page as usual
            onPress() {
                this.startOffset = snapTime(target);
                // distance between two neighbouring cards on screen
                pxPerCard = (els[0].offsetWidth * (2 * RANGE)) / 100 / n;
                deck.classList.add('is-grabbing');
            },
            onDrag() {
                goTo(this.startOffset + ((this.startX - this.x) / pxPerCard) * spacing);
            },
            onRelease() {
                deck.classList.remove('is-grabbing');
            },
            onDragEnd() {
                goTo(snapTime(target));
            },
            onClick(e) {
                const ev = e || this.pointerEvent;
                const el = ev && ev.target && ev.target.closest ? ev.target.closest('.tcard') : null;
                const i = els.indexOf(el);
                if (i > -1) press(i, ev);
            },
        });
    }

    // spin away from the side that was clicked
    function clickDir(e, el) {
        if (!e || !e.clientX) return 1;
        const r = el.getBoundingClientRect();
        return e.clientX < r.left + r.width / 2 ? 1 : -1;
    }

    // Seamless loop (after GSAP's looping-carousel demo): a raw timeline with every card's
    // pass staggered by `spacing`, with extra copies on both ends, and a looping timeline
    // that scrubs exactly one period of its middle stretch (items × spacing long), so the
    // end lines up with the start. Loop time 0 = card 0 in the middle, k × spacing = card k.
    function buildSeamlessLoop(items, spacing, animateFunc) {
        const { gsap } = window;
        const overlap = Math.ceil(1 / spacing);
        const period = items.length * spacing;
        const startTime = period + 0.5; // card `items.length` (a copy of card 0) is in the middle here
        const rawSequence = gsap.timeline({ paused: true });
        const l = items.length + overlap * 2;

        for (let i = 0; i < l; i++) {
            rawSequence.add(animateFunc(items[i % items.length]), i * spacing);
        }

        rawSequence.time(startTime);
        return gsap.timeline({ paused: true, repeat: -1 })
            .fromTo(rawSequence, { time: startTime }, { time: startTime + period, duration: period, ease: 'none', immediateRender: false });
    }

    /* =========================================================
       One card: flip (+ its own click / keyboard in grid mode)
       ========================================================= */

    function card(el, { gsap, motion, standalone }) {
        const inner = el.querySelector('.tcard-inner');
        const listeners = [];

        let angle = 0; // resting rotationY, always a multiple of 180
        let lastDir = 1;
        const flipped = () => Math.abs(Math.round(angle / 180)) % 2 === 1;

        const spinTo = (to, duration = 0.9) => {
            angle = to;
            el.classList.toggle('is-flipped', flipped());
            el.setAttribute('aria-pressed', String(flipped()));
            gsap.to(inner, { rotationY: to, duration: motion ? duration : 0, ease: 'back.out(1.2)', overwrite: true });
            listeners.forEach((fn) => fn());
        };
        const flip = (dir = 1) => {
            lastDir = dir;
            spinTo(angle + 180 * dir);
        };
        // turn back the way it came
        const unflip = () => { if (flipped()) spinTo(angle - 180 * lastDir, 0.7); };

        el.setAttribute('role', 'button');
        el.setAttribute('aria-pressed', 'false');

        if (standalone) {
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    flip(1);
                }
            });
            el.addEventListener('click', (e) => flip(clickDir(e, el)));
        }

        return { el, inner, flip, unflip, flipped, onChange: (fn) => listeners.push(fn) };
    }
})();
