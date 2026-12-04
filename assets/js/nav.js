/**
 * Navigation: fullscreen menu + in-page transitions
 *
 * With the wave overlay available:
 *   - Menu opens with the waves rising, links slide up over the gradient.
 *   - Picking a link (or any in-page #link) covers the screen, jumps to the
 *     section behind the waves, then reveals it.
 *   - Links marked data-transition="smooth" just glide there instead.
 * Without it (no GSAP / reduced motion): a flat gradient menu and plain scrolling.
 */
(function () {
    'use strict';

    const Portfolio = (window.Portfolio = window.Portfolio || {});

    const MENU_WAVE = { duration: 0.8, delayPerPath: 0.18, delayPointsMax: 0.25 };
    const JUMP_WAVE = { duration: 0.7, delayPerPath: 0.15, delayPointsMax: 0.22 };

    Portfolio.initNav = function ({ overlay = null, smoother = null, reduceMotion = false } = {}) {
        const { gsap } = window;
        const root = document.documentElement;
        const header = document.querySelector('.header');
        const menu = document.getElementById('menu');
        const button = document.querySelector('.menu-btn');
        if (!menu || !button) return;

        const linkInners = Array.from(menu.querySelectorAll('.menu-link-inner'));
        const extras = Array.from(menu.querySelectorAll('[data-menu-fade], .menu-idx'));
        const animated = Boolean(overlay && gsap);

        let isOpen = false;
        let busy = false;

        if (!animated) menu.classList.add('is-fallback');

        const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

        function scrollToTarget(target, smooth) {
            if (smoother) {
                // smooth=false lands instantly (used behind the waves), true glides there
                smoother.scrollTo(target, smooth, 'top top');
                return;
            }
            const behavior = smooth && !reduceMotion ? 'smooth' : 'auto';
            if (target.id === 'top') window.scrollTo({ top: 0, behavior });
            else target.scrollIntoView({ behavior, block: 'start' });
        }

        function setOpenState(open) {
            isOpen = open;
            root.classList.toggle('menu-open', open);
            button.setAttribute('aria-expanded', String(open));
            menu.setAttribute('aria-hidden', String(!open));
            if (header) header.classList.remove('is-hidden');
            if (smoother) smoother.paused(open);
            else root.style.overflow = open ? 'hidden' : '';
        }

        async function openMenu() {
            if (busy || isOpen) return;
            busy = true;
            setOpenState(true);
            menu.classList.add('is-open');

            if (animated) {
                gsap.set(linkInners, { yPercent: 110 });
                gsap.set(extras, { autoAlpha: 0, y: 16 });

                const total = overlay.totalDuration(MENU_WAVE);
                const covered = overlay.cover(MENU_WAVE);
                gsap.delayedCall(total * 0.82, () => root.classList.add('menu-covered'));
                gsap.to(linkInners, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.055, delay: total * 0.55 });
                gsap.to(extras, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.04, delay: total * 0.7 });
                await covered;
            } else {
                root.classList.add('menu-covered');
            }

            busy = false;
            const first = menu.querySelector('.menu-link');
            if (first) first.focus({ preventScroll: true });
        }

        async function closeMenu(target) {
            if (busy || !isOpen) return;
            busy = true;

            if (animated) {
                await gsap.timeline()
                    .to(linkInners, { yPercent: -110, duration: 0.5, ease: 'power3.in', stagger: 0.03 }, 0)
                    .to(extras, { autoAlpha: 0, duration: 0.3 }, 0);

                setOpenState(false);
                menu.classList.remove('is-open');
                if (target) scrollToTarget(target, false);

                const total = overlay.totalDuration(MENU_WAVE);
                const revealed = overlay.reveal(MENU_WAVE);
                gsap.delayedCall(total * 0.8, () => root.classList.remove('menu-covered'));
                await revealed;
            } else {
                setOpenState(false);
                root.classList.remove('menu-covered');
                menu.classList.remove('is-open');
                if (target) scrollToTarget(target, true);
            }

            busy = false;
            if (!target) button.focus({ preventScroll: true });
        }

        async function jumpTo(target) {
            if (busy) return;
            if (!animated) {
                scrollToTarget(target, true);
                return;
            }
            busy = true;
            root.classList.add('is-transitioning');
            await overlay.cover(JUMP_WAVE);
            scrollToTarget(target, false);
            await wait(0.12); // let ScrollTrigger settle at the new position
            const revealed = overlay.reveal(JUMP_WAVE);
            await wait(overlay.totalDuration(JUMP_WAVE) * 0.5);
            root.classList.remove('is-transitioning');
            await revealed;
            busy = false;
        }

        button.addEventListener('click', () => (isOpen ? closeMenu() : openMenu()));

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && isOpen) closeMenu();
        });

        // every in-page link goes through here
        document.addEventListener('click', (e) => {
            const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
            if (!link || link.classList.contains('skip-link')) return;

            const hash = link.getAttribute('href');
            if (hash.length < 2) return;
            const target = document.querySelector(hash);
            if (!target) return;

            e.preventDefault();
            if (isOpen) closeMenu(target);
            else if (link.dataset.transition === 'smooth') scrollToTarget(target, true);
            else jumpTo(target);
        });
    };
})();
