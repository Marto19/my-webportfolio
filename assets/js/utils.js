/**
 * UI helpers (no GSAP required)
 * Footer year, "roll" hover links, toast messages and the Konami code easter egg.
 */
(function () {
    'use strict';

    const Portfolio = (window.Portfolio = window.Portfolio || {});

    /* ---------- toast ---------- */

    let toastTimer;

    function toast(message, duration = 3200) {
        const el = document.getElementById('toast');
        if (!el) return;
        el.textContent = message;
        el.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('is-visible'), duration);
    }

    /* ---------- footer year ---------- */

    function initYear() {
        const el = document.getElementById('year');
        if (el) el.textContent = String(new Date().getFullYear());
    }

    /* ---------- roll links: text slides up and is replaced by a mono copy ---------- */

    function initRollLinks() {
        document.querySelectorAll('.roll').forEach((el) => {
            const text = el.textContent.trim();
            el.textContent = '';
            const mask = document.createElement('span');
            mask.className = 'roll-mask';
            const a = document.createElement('span');
            a.textContent = text;
            const b = document.createElement('span');
            b.textContent = text;
            b.setAttribute('aria-hidden', 'true');
            mask.append(a, b);
            el.append(mask);
        });
    }

    /* ---------- Konami code ---------- */

    const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];

    function konami() {
        const root = document.documentElement;
        root.classList.add('rainbow');
        toast('KONAMI CODE ACTIVATED // rainbow mode enabled');
        setTimeout(() => root.classList.remove('rainbow'), 5000);
    }

    function initKonami() {
        let sequence = [];
        document.addEventListener('keydown', (e) => {
            sequence = sequence.concat(e.code).slice(-KONAMI.length);
            if (sequence.join(',') === KONAMI.join(',')) {
                sequence = [];
                konami();
            }
        });
    }

    /* ---------- public ---------- */

    Portfolio.toast = toast;
    Portfolio.konami = konami;
    Portfolio.initUI = function () {
        initRollLinks();
        initYear();
        initKonami();
    };
})();
