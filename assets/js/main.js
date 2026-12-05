/**
 * Main entry point
 * All scripts use `defer`, so they run in order after the HTML is parsed.
 *
 *   utils.js       Portfolio.initUI          roll links, footer year, konami
 *   overlay.js     Portfolio.ShapeOverlay    wave transition
 *   nav.js         Portfolio.initNav         menu + in-page transitions
 *   animations.js  Portfolio.initAnimations  GSAP motion
 *   deck.js        Portfolio.initDeck        stack flip cards
 */
(function () {
    'use strict';

    const Portfolio = window.Portfolio || {};
    const root = document.documentElement;

    if (Portfolio.initUI) Portfolio.initUI();

    // Wait for the web fonts so SplitText measures final glyphs (capped, never blocks for long).
    const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const timeout = new Promise((resolve) => setTimeout(resolve, 1500));
    Promise.race([fontsReady, timeout]).then(start);

    function start() {
        const { gsap, ScrollTrigger, ScrollSmoother, SplitText, ScrambleTextPlugin, Draggable } = window;

        if (!gsap || !ScrollTrigger) {
            root.classList.remove('js-anim');
            if (Portfolio.initNav) Portfolio.initNav({});
            return;
        }

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        // no js-anim class = reduced motion, or the 4s safety net already revealed the page
        const motion = !reduceMotion && root.classList.contains('js-anim');
        const useSmoother = Boolean(motion && ScrollSmoother);

        // Must happen before ScrollTrigger first reads the window scroller: it remembers
        // CSS `scroll-behavior: smooth` and re-applies it inline after every refresh,
        // which would make the native scroll glide underneath ScrollSmoother.
        if (useSmoother) root.classList.add('has-smoother');

        gsap.registerPlugin(...[ScrollTrigger, ScrollSmoother, SplitText, ScrambleTextPlugin, Draggable].filter(Boolean));
        window.__animReady = true;

        // phones resize the viewport whenever the address bar shows / hides while scrolling;
        // don't recalculate every trigger for that (it causes jumps mid-scroll)
        ScrollTrigger.config({ ignoreMobileResize: true });

        // Smooth scrolling first: ScrollTriggers must be created after it.
        let smoother = null;
        if (useSmoother) {
            smoother = ScrollSmoother.create({
                wrapper: '#smooth-wrapper',
                content: '#smooth-content',
                smooth: 1.25,
                effects: true,
                smoothTouch: false,
            });
        }

        const svg = document.querySelector('.shape-overlays');
        const overlay = motion && svg && Portfolio.ShapeOverlay ? new Portfolio.ShapeOverlay(svg) : null;

        Portfolio.smoother = smoother;
        Portfolio.overlay = overlay;

        Portfolio.initNav({ overlay, smoother, reduceMotion });

        // flip cards work with or without motion (instant flips when reduced)
        try {
            if (Portfolio.initDeck) Portfolio.initDeck({ motion });
        } catch (err) {
            console.error('[deck]', err);
        }

        let intro = null;
        try {
            ({ intro } = Portfolio.initAnimations({ motion }));
        } catch (err) {
            console.error('[animations]', err);
            root.classList.remove('js-anim');
            gsap.set('[data-hero], [data-reveal], [data-row-part], [data-row-rise], .row-line, .contact-row, .contact-links, .tcard, .review-stars span', { clearProps: 'all' });
            if (overlay) overlay.setRevealed();
            return;
        }

        if (motion && intro) intro.play();
        else root.classList.remove('js-anim');
    }
})();
