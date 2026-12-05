/**
 * Animations (GSAP 3.13: ScrollTrigger, ScrollSmoother, SplitText, ScrambleText)
 *
 *   heroIntro()      the name rises letter by letter, details fade in
 *   heroScramble()   letters within a radius of the pointer scramble, then settle back
 *   heroScroll()     name lines drift apart while scrolling out of the hero
 *   blobs()          soft background glows drift slowly
 *   marquees()       tech marquee, pushed by scroll velocity
 *   titles()         section titles rise word by word out of masks
 *   rows()           list rows: hairline draws across, content rises in
 *   aboutWords()     the about statement lights up word by word while scrolling
 *   reviewStars()    the review's five stars pop in one by one
 *   header()         hide-on-scroll header
 */
(function () {
    'use strict';

    const Portfolio = (window.Portfolio = window.Portfolio || {});

    /* =========================================================
       Entry
       ========================================================= */

    Portfolio.initAnimations = function ({ motion = true } = {}) {
        const { gsap, ScrollTrigger, SplitText, ScrambleTextPlugin } = window;

        const fx = {
            gsap,
            ScrollTrigger,
            motion,
            split: SplitText ? (targets, vars) => SplitText.create(targets, vars) : null,
            scramble: Boolean(ScrambleTextPlugin),
        };

        // UI state, for everyone
        header(fx);

        if (!motion) return { intro: null };

        const { intro, chars } = heroIntro(fx);
        heroScramble(fx, chars);
        heroScroll(fx);
        blobs(fx);
        marquees(fx);
        titles(fx);
        rows(fx);
        aboutWords(fx);
        reviewStars(fx);
        reveals(fx);
        footer(fx);

        return { intro };
    };

    /* =========================================================
       Header
       ========================================================= */

    function header({ ScrollTrigger }) {
        const el = document.querySelector('.header');
        const root = document.documentElement;
        if (!el) return;

        const update = (y, direction) => {
            if (root.classList.contains('menu-open')) return;
            if (direction === 1 && y > 300) el.classList.add('is-hidden');
            else if (direction === -1 || y <= 300) el.classList.remove('is-hidden');
        };

        ScrollTrigger.create({
            start: 0,
            end: 'max',
            onUpdate: (self) => update(self.scroll(), self.direction),
        });
    }

    /* =========================================================
       Hero
       ========================================================= */

    // Fix each letter's width (in em, so it still scales with the vw-based font size).
    // Scrambled glyphs are wider or narrower than the real ones; without this the
    // rest of the word would jitter sideways while letters scramble.
    function lockWidths(chars) {
        const sizes = chars.map((el) => [el.getBoundingClientRect().width, parseFloat(getComputedStyle(el).fontSize) || 1]);
        chars.forEach((el, i) => {
            el.style.setProperty('--w', (sizes[i][0] / sizes[i][1]).toFixed(4));
            el.style.width = 'calc(var(--w) * 1em)';
            el.style.textAlign = 'center';
        });
    }

    function heroIntro({ gsap, split }) {
        const $ = (s) => document.querySelector(s);
        const headerEl = $('.header');
        const words = gsap.utils.toArray('.hero-word');
        const details = [$('.hero-lead')].filter(Boolean);
        const blob = $('.hero-blob-inner');

        const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
        const chars = [];

        if (blob) tl.fromTo(blob, { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 2.6, ease: 'power2.out' }, 0);

        words.forEach((word, i) => {
            const wordChars = split ? split(word, { type: 'chars' }).chars : [];
            if (wordChars.length) {
                lockWidths(wordChars); // measure before any transform is applied
                chars.push(...wordChars);
            }
            tl.set(word, { autoAlpha: 1 }, 0);
            tl.from(wordChars.length ? wordChars : word, { yPercent: 118, rotate: 7, duration: 1.6, stagger: 0.055 }, i * 0.18);
        });

        if (headerEl) tl.fromTo(headerEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.1 }, 0.45);
        if (details.length) tl.fromTo(details, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.1 }, 0.6);

        return { intro: tl, chars };
    }

    // Only the letters near the pointer scramble; moving keeps them scrambling,
    // and once the pointer leaves (or stops) each one settles back to its real letter.
    function heroScramble({ gsap, ScrollTrigger, scramble }, chars) {
        if (!scramble || !chars.length) return;

        chars.forEach((el) => { el.dataset.char = el.textContent; });

        // Scrambling letters are drawn in mono at SCRAMBLE_SIZE of the normal size (every
        // mono glyph has the same cell width, so this is measured once). Where that cell is
        // wider than the real letter's slot (i, t, r ...), the slot widens while it scrambles
        // (--w-scr, animated in CSS) instead of the glyph being squeezed or overlapping.
        const SCRAMBLE_SIZE = 0.82; // keep in sync with .is-scrambling font-size in style.css
        const word = chars[0].parentElement;
        const probe = document.createElement('span');
        probe.className = 'scramble-probe';
        probe.textContent = 'W';
        word.appendChild(probe);
        const cellEm = probe.getBoundingClientRect().width / (parseFloat(getComputedStyle(probe).fontSize) || 1);
        probe.remove();
        chars.forEach((el) => {
            const slotEm = parseFloat(el.style.getPropertyValue('--w')) || cellEm;
            // in the letter's own (smaller) em while scrambling
            el.style.setProperty('--w-scr', (Math.max(slotEm, cellEm * SCRAMBLE_SIZE * 1.04) / SCRAMBLE_SIZE).toFixed(4));
        });

        let radius = 0;
        const setRadius = () => { radius = gsap.utils.clamp(80, 170, window.innerWidth * 0.09); };
        setRadius();
        window.addEventListener('resize', setRadius);

        let active = true;
        ScrollTrigger.create({
            trigger: '.hero',
            start: 'top bottom',
            end: 'bottom top',
            onToggle: (self) => { active = self.isActive; },
        });

        const scrambleAround = (x, y) => {
            const rects = chars.map((el) => el.getBoundingClientRect()); // read everything first
            chars.forEach((el, i) => {
                const r = rects[i];
                const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
                if (d > radius) return;
                const closeness = 1 - d / radius;
                el.classList.add('is-scrambling'); // swaps the glyph style while it scrambles (see CSS)
                gsap.to(el, {
                    duration: 0.6 + closeness * 0.6,
                    overwrite: true,
                    ease: 'none',
                    onComplete: () => el.classList.remove('is-scrambling'),
                    scrambleText: {
                        text: el.dataset.char,
                        chars: 'upperAndLowerCase',
                        speed: 0.6,
                        revealDelay: 0.3 + closeness * 0.4,
                    },
                });
            });
        };

        let pending = null;
        window.addEventListener('pointermove', (e) => {
            if (!active || e.pointerType === 'touch') return;
            if (!pending) {
                requestAnimationFrame(() => {
                    scrambleAround(pending.x, pending.y);
                    pending = null;
                });
            }
            pending = { x: e.clientX, y: e.clientY };
        }, { passive: true });

        // touch screens have no hover: a tap scrambles around the finger instead
        window.addEventListener('pointerdown', (e) => {
            if (active && e.pointerType !== 'mouse') scrambleAround(e.clientX, e.clientY);
        }, { passive: true });
    }

    function heroScroll({ gsap }) {
        const scrub = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
        gsap.to('.hero-line--sans', { xPercent: -14, ease: 'none', scrollTrigger: { ...scrub } });
        gsap.to('.hero-line--mono', { xPercent: 9, ease: 'none', scrollTrigger: { ...scrub } });
        gsap.to('.hero-bottom', { y: -70, autoAlpha: 0, ease: 'none', scrollTrigger: { ...scrub, end: '65% top' } });
    }

    function blobs({ gsap }) {
        gsap.utils.toArray('.blob').forEach((blob) => {
            gsap.to(blob, {
                x: () => gsap.utils.random(-150, 150),
                y: () => gsap.utils.random(-100, 100),
                scale: () => gsap.utils.random(0.85, 1.25),
                duration: gsap.utils.random(5, 9),
                ease: 'sine.inOut',
                repeat: -1,
                yoyo: true,
                repeatRefresh: true,
            });
        });
    }

    /* =========================================================
       Marquee (scroll-velocity driven)
       ========================================================= */

    function marquees({ gsap, ScrollTrigger }) {
        const wrap = gsap.utils.wrap(-50, 0);
        const tracks = gsap.utils.toArray('.marquee').map((m) => {
            const dir = m.dataset.dir === 'right' ? 1 : -1;
            return {
                el: m.querySelector('.marquee-track'),
                dir,
                speed: parseFloat(m.dataset.speedPct) || 3,
                x: dir === 1 ? -50 : 0,
            };
        }).filter((t) => t.el);
        if (!tracks.length) return;

        let boost = 0;
        let scrollDir = 1;

        ScrollTrigger.create({
            start: 0,
            end: 'max',
            onUpdate: (self) => {
                boost = Math.min(Math.abs(self.getVelocity()) / 140, 16);
                if (self.direction) scrollDir = self.direction;
            },
        });

        gsap.ticker.add((time, deltaMs) => {
            const dt = Math.min(deltaMs, 50) / 1000;
            boost *= Math.pow(0.04, dt); // decays back to base speed in about a second
            tracks.forEach((t) => {
                t.x = wrap(t.x + t.dir * scrollDir * t.speed * (1 + boost) * dt);
                t.el.style.transform = `translate3d(${t.x}%, 0, 0)`;
            });
        });
    }

    /* =========================================================
       Sections
       ========================================================= */

    function titles({ gsap, split }) {
        if (!split) return;
        gsap.utils.toArray('[data-split]').forEach((el) => {
            const { words } = split(el, { type: 'words', mask: 'words', wordsClass: 'split-word' });
            gsap.from(words, {
                yPercent: 120,
                rotate: 5,
                duration: 1.5,
                ease: 'expo.out',
                stagger: 0.07,
                scrollTrigger: { trigger: el, start: 'clamp(top 86%)', once: true },
            });
        });
    }

    function rows({ gsap, ScrollTrigger }) {
        gsap.utils.toArray('[data-row]').forEach((row) => {
            const line = row.querySelector('.row-line');
            const rise = row.querySelectorAll('[data-row-rise]');
            const parts = row.querySelectorAll('[data-row-part]');

            if (line) gsap.set(line, { scaleX: 0 });
            if (rise.length) gsap.set(rise, { yPercent: 110 });
            if (parts.length) gsap.set(parts, { autoAlpha: 0, y: 30 });

            ScrollTrigger.create({
                trigger: row,
                start: 'clamp(top 88%)',
                once: true,
                onEnter: () => {
                    const tl = gsap.timeline();
                    if (line) tl.to(line, { scaleX: 1, duration: 1.6, ease: 'expo.inOut' }, 0);
                    if (rise.length) tl.to(rise, { yPercent: 0, duration: 1.4, ease: 'expo.out' }, 0.15);
                    if (parts.length) tl.to(parts, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.08 }, 0.25);
                },
            });
        });
    }

    function aboutWords({ gsap, split }) {
        const el = document.querySelector('.about-statement');
        if (!el || !split) return;
        const { words } = split(el, { type: 'words' });
        gsap.fromTo(words, { opacity: 0.12 }, {
            opacity: 1,
            ease: 'none',
            stagger: 0.1,
            scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 45%', scrub: true },
        });
    }

    // the five review stars pop in one after another
    function reviewStars({ gsap }) {
        const stars = gsap.utils.toArray('.review-stars span');
        if (!stars.length) return;
        gsap.from(stars, {
            scale: 0,
            rotate: -45,
            autoAlpha: 0,
            duration: 0.9,
            ease: 'back.out(2.6)',
            stagger: 0.12,
            clearProps: 'transform', // hand the transform back to the CSS hover wiggle
            scrollTrigger: { trigger: '.review-stars', start: 'clamp(top 85%)', once: true },
        });
    }

    function reveals({ gsap, ScrollTrigger }) {
        const items = gsap.utils.toArray('[data-reveal], .contact-row, .contact-links');
        if (!items.length) return;
        gsap.set(items, { autoAlpha: 0, y: 40 });
        const show = (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: 0.1, overwrite: true });
        ScrollTrigger.batch(items, { start: 'clamp(top 90%)', once: true, onEnter: show, onLeave: show });
    }

    function footer({ gsap }) {
        const giant = document.querySelector('.footer-giant span');
        if (!giant) return;
        gsap.fromTo(giant, { yPercent: 55 }, {
            yPercent: 0,
            ease: 'none',
            scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true },
        });
    }
})();
