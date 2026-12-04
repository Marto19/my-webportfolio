/**
 * Shape overlay (wave transition)
 * Based on Blake Bowen's shape overlays pen (codepen.io/osublake/pen/BYwgBg) with GSAP gradients,
 * reworked into a reusable, promise-based class.
 *
 *   cover()  → waves rise from the bottom until the screen is filled
 *   reveal() → waves pull away upwards, uncovering the screen
 *
 * Each path is a row of `numPoints` points joined by bezier curves. Every point gets a random
 * delay, and each path starts a little after the previous one, which is what produces the
 * layered, liquid edge. Used by the fullscreen menu and section transitions.
 */
(function () {
    'use strict';

    const Portfolio = (window.Portfolio = window.Portfolio || {});

    class ShapeOverlay {
        constructor(svg, options = {}) {
            this.svg = svg;
            this.paths = Array.from(svg.querySelectorAll('.shape-overlays__path'));
            this.numPoints = options.numPoints || 10;
            this.duration = options.duration ?? 0.9;
            this.delayPointsMax = options.delayPointsMax ?? 0.3;
            this.delayPerPath = options.delayPerPath ?? 0.25;
            this.ease = options.ease || 'power2.inOut';

            this.isOpened = false;
            this.pointsDelay = [];
            this.allPoints = this.paths.map(() => new Array(this.numPoints).fill(100));
            this.tl = window.gsap.timeline({ paused: true, onUpdate: () => this.render() });

            document.documentElement.classList.add('has-overlay');
        }

        /** Instantly fully uncovered. */
        setRevealed() {
            this.tl.pause().clear();
            this.isOpened = false;
            this.allPoints.forEach((points) => points.fill(0));
            this.render();
        }

        cover(options) {
            return this.play(true, options);
        }

        reveal(options) {
            return this.play(false, options);
        }

        /** Total length of a cover/reveal with the given options, in seconds. */
        totalDuration(options = {}) {
            const duration = options.duration ?? this.duration;
            const delayPointsMax = options.delayPointsMax ?? this.delayPointsMax;
            const delayPerPath = options.delayPerPath ?? this.delayPerPath;
            return duration + delayPointsMax + delayPerPath * (this.paths.length - 1);
        }

        play(open, options = {}) {
            const duration = options.duration ?? this.duration;
            const delayPointsMax = options.delayPointsMax ?? this.delayPointsMax;
            const delayPerPath = options.delayPerPath ?? this.delayPerPath;
            const ease = options.ease || this.ease;
            const numPaths = this.paths.length;

            this.tl.pause().clear();
            this.isOpened = open;

            // every run starts from 100: "nothing yet" when covering, "everything" when revealing
            this.allPoints.forEach((points) => points.fill(100));

            for (let i = 0; i < this.numPoints; i++) {
                this.pointsDelay[i] = Math.random() * delayPointsMax;
            }

            for (let i = 0; i < numPaths; i++) {
                const points = this.allPoints[i];
                // covering: back path first; revealing: front path first
                const pathDelay = delayPerPath * (open ? i : numPaths - i - 1);
                for (let j = 0; j < this.numPoints; j++) {
                    this.tl.to(points, { [j]: 0, duration, ease }, this.pointsDelay[j] + pathDelay);
                }
            }

            this.render();

            return new Promise((resolve) => {
                this.tl.eventCallback('onComplete', resolve);
                this.tl.restart();
            });
        }

        render() {
            const step = 100 / (this.numPoints - 1);

            for (let i = 0; i < this.paths.length; i++) {
                const points = this.allPoints[i];
                let d = this.isOpened ? `M 0 0 V ${points[0]} C` : `M 0 ${points[0]} C`;

                for (let j = 0; j < this.numPoints - 1; j++) {
                    const p = (j + 1) * step;
                    const cp = p - step / 2;
                    d += ` ${cp} ${points[j]} ${cp} ${points[j + 1]} ${p} ${points[j + 1]}`;
                }

                d += this.isOpened ? ' V 100 H 0' : ' V 0 H 0';
                this.paths[i].setAttribute('d', d);
            }
        }
    }

    Portfolio.ShapeOverlay = ShapeOverlay;
})();
