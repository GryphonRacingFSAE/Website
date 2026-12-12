<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { getLenis, gsap, prefersReducedMotion } from "@/motion";

// Scroll speedometer: the arc fills with how far down the page you are, the readout shows
// how fast you're scrolling, and clicking it takes you back to the top.
const ARC = 270;
const RADIUS = 40;
const ARC_LENGTH = (2 * Math.PI * RADIUS * ARC) / 360;
const MAX_KMH = 320;
const ticks = Array.from({ length: 9 }, (_, i) => -135 + (i * ARC) / 8);

const visible = ref(false);
const progress = ref(0);
const kmh = ref(0);
const gear = ref("N");
// Pushes the dial up so it never sits on top of the footer links
const lift = ref(0);

let lastY = 0;
let lastT = 0;
let target = 0;

function onTick() {
    const y = window.scrollY;
    const t = performance.now();
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const dt = Math.max(t - lastT, 1);
    // px per second, scaled so a brisk flick reads like a straight-line top speed
    const instant = (Math.abs(y - lastY) / dt) * 1000 * 0.09;
    target = Math.min(MAX_KMH, instant > target ? instant : target * 0.9);
    kmh.value = Math.round(kmh.value + (target - kmh.value) * 0.25);
    // Rounding would otherwise stall the needle at a couple of km/h when stopped
    if (target < 1 && kmh.value < 4) kmh.value = 0;
    gear.value = kmh.value < 4 ? "N" : String(Math.min(6, 1 + Math.floor(kmh.value / 50)));
    progress.value = max > 0 ? Math.min(1, y / max) : 0;
    visible.value = y > window.innerHeight * 0.5;
    const footer = document.querySelector(".footer");
    lift.value = footer ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 0;
    lastY = y;
    lastT = t;
}

function backToTop() {
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { duration: 1.4 });
    else window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    document.getElementById("main")?.focus({ preventScroll: true });
}

onMounted(() => {
    lastY = window.scrollY;
    lastT = performance.now();
    gsap.ticker.add(onTick);
});

onUnmounted(() => gsap.ticker.remove(onTick));
</script>

<template>
    <Transition name="gauge">
        <button v-show="visible" class="gauge" type="button" :style="{ '--lift': `${lift}px` }" @click="backToTop">
            <span class="sr-only">Back to top</span>
            <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle class="track" cx="50" cy="50" :r="RADIUS" :stroke-dasharray="`${ARC_LENGTH} 999`" />
                <circle class="fill" cx="50" cy="50" :r="RADIUS" :stroke-dasharray="`${ARC_LENGTH * progress} 999`" />
                <line v-for="angle in ticks" :key="angle" class="tick" x1="50" y1="6" x2="50" y2="12" :transform="`rotate(${angle} 50 50)`" />
                <line class="needle" x1="50" y1="50" x2="50" y2="18" :transform="`rotate(${-135 + (kmh / MAX_KMH) * ARC} 50 50)`" />
                <circle class="hub" cx="50" cy="50" r="3.5" />
            </svg>
            <span class="readout" aria-hidden="true">
                <span class="speed mono">{{ kmh }}</span>
                <span class="units mono">km/h</span>
            </span>
            <span class="gear mono" aria-hidden="true">{{ gear }}</span>
            <span class="arrow" aria-hidden="true">↑</span>
        </button>
    </Transition>
</template>

<style scoped>
.gauge {
    --size: clamp(76px, 7vw, 96px);
    position: fixed;
    right: var(--gutter);
    bottom: calc(max(16px, env(safe-area-inset-bottom)) + var(--lift, 0px));
    z-index: 900;
    width: var(--size);
    height: var(--size);
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--gr-black);
    box-shadow: 0 0 0 1px var(--line);
    color: var(--text);
    cursor: pointer;
}

svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
}

/* Arcs start at the bottom-left (7:30) and sweep clockwise through 270° */
.track,
.fill {
    fill: none;
    stroke-width: 5;
    transform: rotate(135deg);
    transform-origin: 50px 50px;
}

.track {
    stroke: var(--surface-3);
}

.fill {
    stroke: var(--gr-red);
}

.tick {
    stroke: var(--text-dim);
    stroke-width: 1.5;
}

.needle {
    stroke: var(--gr-gold);
    stroke-width: 2.5;
    stroke-linecap: round;
}

.hub {
    fill: var(--gr-gold);
}

.readout {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 14%;
    display: flex;
    flex-direction: column;
    align-items: center;
    line-height: 1;
    transition: opacity var(--dur-fast) ease;
}

.speed {
    font-size: calc(var(--size) * 0.17);
    font-weight: 500;
}

.units {
    font-size: calc(var(--size) * 0.085);
    color: var(--text-dim);
}

.gear {
    position: absolute;
    top: 30%;
    right: 18%;
    font-size: calc(var(--size) * 0.11);
    color: var(--gr-gold);
}

/* On hover/focus the dial swaps its readout for an up arrow so the action is obvious */
.arrow {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 12%;
    font-family: var(--font-display);
    font-size: calc(var(--size) * 0.24);
    line-height: 1;
    text-align: center;
    color: var(--gr-white);
    opacity: 0;
    transition: opacity var(--dur-fast) ease;
}

.gauge:focus-visible .readout {
    opacity: 0;
}

.gauge:focus-visible .arrow {
    opacity: 1;
}

@media (hover: hover) and (pointer: fine) {
    .gauge:hover .readout {
        opacity: 0;
    }

    .gauge:hover .arrow {
        opacity: 1;
    }
}

.gauge-enter-active,
.gauge-leave-active {
    transition:
        transform var(--dur-med) var(--ease-launch),
        opacity var(--dur-med) ease;
}

.gauge-enter-from,
.gauge-leave-to {
    transform: translateY(24px) scale(0.85);
    opacity: 0;
}
</style>
