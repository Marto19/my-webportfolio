# Interactive Portfolio Website

Personal portfolio of Martin Trenkov, Junior Linux Engineer. An editorial, type-driven dark design in terminal green (`#00ff88`), with Geist for text and Geist Mono for accents, animated with [GSAP](https://gsap.com/).

Live at [www.martintrenkov.com](https://www.martintrenkov.com).

## 🚀 Features

- **Name scramble**: letters of the hero name within a small radius of the pointer scramble (ScrambleTextPlugin) and settle back; on touch screens a tap does it
- **Wave transitions**: a green shape overlay (based on Blake Bowen's GSAP shape overlays) opens the fullscreen menu and covers in-page jumps
- **Stack cards**: the tech stack is a looping carousel of playing cards (dark card, inset gradient outline, gradient type, title mirrored top and bottom; after GSAP's seamless-loop demo). With a mouse or trackpad the section pins and scrolling moves one card at a time (on touch screens it scrolls normally, so the page never gets held up); the cards can also be dragged/swiped or moved with Prev / Next and the arrow keys. Clicking the middle card flips it to show its technologies, and it turns back on its own when another card takes the middle. Clicking a side card brings it to the middle
- **Smooth scrolling**: ScrollSmoother with slow, parallax background glows (`data-speed`)
- **Type-led layout**: big headings and hairline-separated rows instead of boxes; the name lines drift apart as you scroll
- **Scroll motion**: masked word reveals on titles, an about statement that lights up word by word, rows that draw their line and rise in, and two marquee bands that speed up with scroll velocity
- **Hover details**: links roll over to a mono copy, sibling dimming on lists, gradient sweeps on company names
- **Accessible**: with `prefers-reduced-motion` there's no smooth scrolling, overlay or animation. There's a skip link and keyboard focus styles, and the content stays visible if GSAP fails to load

## 🛠 Technical Implementation

No build step: plain HTML, CSS and JavaScript. GSAP 3.13 (core, ScrollTrigger, ScrollSmoother, SplitText, ScrambleTextPlugin, Draggable) is loaded from jsDelivr; all of its plugins are free since 3.13.

Scripts are classic `defer` scripts (not ES modules), so the page also works when `index.html` is opened straight from disk.

| File | Purpose |
| --- | --- |
| `assets/js/main.js` | Entry point: waits for fonts, sets up ScrollSmoother, overlay, nav and animations, then plays the hero intro |
| `assets/js/overlay.js` | `ShapeOverlay`: the gradient wave transition (promise-based `cover()` / `reveal()`) |
| `assets/js/nav.js` | Fullscreen menu and wave-covered in-page jumps |
| `assets/js/animations.js` | Hero intro, name scramble and all scroll animations |
| `assets/js/deck.js` | Stack cards: looping carousel (scroll, Draggable, Prev / Next) and card flips |
| `assets/js/utils.js` | Roll links, footer year, toast, Konami code |
| `assets/css/style.css` | All styles (design tokens at the top) |

Fixed layers (grain, overlay, header, menu) sit outside `#smooth-wrapper`; everything that scrolls lives in `#smooth-content`.

### File Structure
```
my-webportfolio/
├── index.html          # Main portfolio page
├── blog.html           # Blog placeholder
├── CV-CS.pdf           # Downloadable CV
├── CNAME               # Custom domain for GitHub Pages
└── assets/
    ├── css/
    │   └── style.css
    └── js/
        ├── animations.js
        ├── deck.js
        ├── main.js
        ├── nav.js
        ├── overlay.js
        └── utils.js
```

Easter egg: the Konami code (↑ ↑ ↓ ↓ ← → ← → B A) works anywhere on the page.

## 🛠 Setup and Development

1. Clone the repository
2. Open `index.html` in a browser, or serve the folder with any static server (e.g. VS Code Live Server)
3. Edit content directly in `index.html`; styles in `assets/css/style.css`; motion in `assets/js/animations.js`

## 📄 License

All rights reserved. This project is private and confidential.

## 👤 Contact

Martin Trenkov
- Email: martintrenkov@protonmail.com
- LinkedIn: [martin-trenkov](https://www.linkedin.com/in/martin-trenkov/)
- Academia: [academic profile](https://independent.academia.edu/Trenkov)
