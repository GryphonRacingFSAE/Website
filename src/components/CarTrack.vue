<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import { useMediaQuery } from "@vueuse/core";
import { gsap, prefersReducedMotion } from "@/motion";

// The car history as a racetrack: oldest car at the start line, newest at the finish.
// Picking a car drives the little car marker along the track to it, camera following.
const props = defineProps<{ cars: { id: number; thumb?: string }[]; modelValue: number }>();
const emit = defineEmits<{ "update:modelValue": [id: number] }>();

const compact = useMediaQuery("(max-width: 700px)");
const geo = computed(() => {
    const spacing = compact.value ? 128 : 184;
    const height = compact.value ? 320 : 400;
    const pad = compact.value ? 96 : 160;
    return { spacing, height, pad, mid: height / 2, amp: compact.value ? 20 : 28, width: pad * 2 + (props.cars.length - 1) * spacing };
});

const trackY = (x: number) => geo.value.mid + geo.value.amp * Math.sin((2 * Math.PI * x) / (geo.value.spacing * 3.3));
const trackSlope = (x: number) => ((geo.value.amp * 2 * Math.PI) / (geo.value.spacing * 3.3)) * Math.cos((2 * Math.PI * x) / (geo.value.spacing * 3.3));
const nodeX = (i: number) => geo.value.pad + i * geo.value.spacing;

function pathTo(end: number) {
    let d = `M0 ${trackY(0).toFixed(1)}`;
    for (let x = 8; x < end; x += 8) d += ` L${x} ${trackY(x).toFixed(1)}`;
    return d + ` L${end.toFixed(1)} ${trackY(end).toFixed(1)}`;
}

const trackPath = computed(() => pathTo(geo.value.width));
const selectedIndex = computed(() =>
    Math.max(
        0,
        props.cars.findIndex(car => car.id === props.modelValue),
    ),
);

// Where the car marker currently is along the track (animated)
const marker = reactive({ x: 0 });
const markerTransform = computed(() => {
    const angle = (Math.atan(trackSlope(marker.x)) * 180) / Math.PI;
    return `translate(${marker.x.toFixed(1)} ${trackY(marker.x).toFixed(1)}) rotate(${angle.toFixed(1)}) scale(1.6)`;
});
const racingLine = computed(() => pathTo(Math.max(1, marker.x)));

const strip = ref<HTMLElement | null>(null);
let drive: gsap.core.Tween | null = null;

function centre(x: number, smooth: boolean) {
    if (!strip.value) return;
    strip.value.scrollTo({ left: x - strip.value.clientWidth / 2, behavior: smooth ? "smooth" : "auto" });
}

function driveTo(index: number, instant = false) {
    const x = nodeX(index);
    drive?.kill();
    if (instant || prefersReducedMotion()) {
        marker.x = x;
        centre(x, false);
        return;
    }
    const distance = Math.abs(x - marker.x) / geo.value.spacing;
    drive = gsap.to(marker, {
        x,
        duration: Math.min(1.8, 0.5 + distance * 0.14),
        ease: "power2.inOut",
        // Camera follows the car
        onUpdate: () => centre(marker.x, false),
    });
}

watch(selectedIndex, index => driveTo(index));
watch(geo, () => nextTick(() => driveTo(selectedIndex.value, true)));

onMounted(() => driveTo(selectedIndex.value, true));
onUnmounted(() => drive?.kill());

// Tabs: arrow keys move between cars, Home/End jump to the first and newest.
function select(index: number, focus = false) {
    const car = props.cars[Math.min(props.cars.length - 1, Math.max(0, index))];
    emit("update:modelValue", car.id);
    if (focus) nextTick(() => document.getElementById(`car-tab-${car.id}`)?.focus({ preventScroll: true }));
}

function onKey(event: KeyboardEvent) {
    const moves: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key in moves) select(selectedIndex.value + moves[event.key], true);
    else if (event.key === "Home") select(0, true);
    else if (event.key === "End") select(props.cars.length - 1, true);
    else return;
    event.preventDefault();
}

// Click-and-drag scrolling for mouse users; a drag never counts as picking a car.
let dragStart: { x: number; left: number } | null = null;
let dragged = false;
function onPointerDown(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !strip.value) return;
    dragStart = { x: event.clientX, left: strip.value.scrollLeft };
    dragged = false;
}
function onPointerMove(event: PointerEvent) {
    if (!dragStart || !strip.value) return;
    const dx = event.clientX - dragStart.x;
    if (Math.abs(dx) > 5) dragged = true;
    if (dragged) {
        drive?.kill();
        strip.value.scrollLeft = dragStart.left - dx;
    }
}
function onPointerUp() {
    dragStart = null;
}
function onTabClick(index: number) {
    if (!dragged) select(index);
}

function nudge(direction: number) {
    strip.value?.scrollBy({ left: direction * geo.value.spacing * 3, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}
</script>

<template>
    <div class="track-wrap">
        <button class="nudge left" type="button" @click="nudge(-1)"><span class="sr-only">Scroll track left</span><span aria-hidden="true">‹</span></button>
        <div ref="strip" class="strip" :class="{ dragging: dragStart && dragged }" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointerleave="onPointerUp">
            <div class="circuit" :style="{ width: `${geo.width}px`, height: `${geo.height}px` }">
                <svg class="tarmac" :width="geo.width" :height="geo.height" aria-hidden="true">
                    <path class="edge" :d="trackPath" />
                    <path class="asphalt" :d="trackPath" />
                    <path class="centre-line" :d="trackPath" />
                    <path class="racing-line" :d="racingLine" />
                    <!-- Start and finish lines -->
                    <g v-for="x in [geo.pad * 0.45, geo.width - geo.pad * 0.45]" :key="x" :transform="`translate(${x} ${trackY(x)}) rotate(${(Math.atan(trackSlope(x)) * 180) / Math.PI})`">
                        <rect v-for="n in 8" :key="n" :x="n % 2 ? -6 : 0" :y="-20 + Math.floor((n - 1) / 2) * 10" width="6" height="10" class="flag-sq" />
                        <rect v-for="n in 8" :key="`b${n}`" :x="n % 2 ? 0 : -6" :y="-20 + Math.floor((n - 1) / 2) * 10" width="6" height="10" class="flag-sq dark" />
                    </g>
                    <text :x="geo.pad * 0.45" :y="trackY(geo.pad * 0.45) + 40" class="track-label">Start</text>
                    <text :x="geo.width - geo.pad * 0.45" :y="trackY(geo.width - geo.pad * 0.45) + 40" class="track-label">Today</text>
                    <!-- Top-down car marker -->
                    <g class="marker" :transform="markerTransform">
                        <rect x="-13" y="-9" width="6" height="4" rx="1" class="tyre" />
                        <rect x="-13" y="5" width="6" height="4" rx="1" class="tyre" />
                        <rect x="7" y="-9" width="5" height="4" rx="1" class="tyre" />
                        <rect x="7" y="5" width="5" height="4" rx="1" class="tyre" />
                        <path d="M-14 -3 L-10 -5 L8 -3 L15 -1.2 L15 1.2 L8 3 L-10 5 L-14 3 Z" class="body" />
                        <rect x="13" y="-7" width="3" height="14" class="wing" />
                        <rect x="-16" y="-6" width="3" height="12" class="wing" />
                        <circle cx="-1" cy="0" r="2.2" class="helmet" />
                    </g>
                </svg>

                <div role="tablist" aria-label="Gryphon Racing cars, oldest to newest" class="stops" @keydown="onKey">
                    <button
                        v-for="(car, i) in cars"
                        :id="`car-tab-${car.id}`"
                        :key="car.id"
                        role="tab"
                        type="button"
                        class="stop"
                        :class="[i % 2 ? 'below' : 'above', { selected: car.id === modelValue }]"
                        :style="{ left: `${nodeX(i)}px`, '--track-y': `${trackY(nodeX(i))}px` }"
                        :aria-selected="car.id === modelValue"
                        aria-controls="car-panel"
                        :tabindex="car.id === modelValue ? 0 : -1"
                        @click="onTabClick(i)"
                    >
                        <span class="thumb">
                            <img v-if="car.thumb" :src="car.thumb" alt="" loading="lazy" decoding="async" draggable="false" />
                            <span v-else class="no-photo mono" aria-hidden="true">{{ car.id }}</span>
                        </span>
                        <span class="plate mono">GRC {{ car.id }}</span>
                    </button>
                </div>
            </div>
        </div>
        <button class="nudge right" type="button" @click="nudge(1)"><span class="sr-only">Scroll track right</span><span aria-hidden="true">›</span></button>
    </div>
</template>

<style scoped>
.track-wrap {
    position: relative;
}

.strip {
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
    cursor: grab;
    /* Track fades out at both screen edges */
    mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
}

.strip::-webkit-scrollbar {
    display: none;
}

.strip.dragging {
    cursor: grabbing;
    user-select: none;
}

.circuit {
    position: relative;
}

.tarmac {
    position: absolute;
    inset: 0;
    overflow: visible;
}

.tarmac path {
    fill: none;
    stroke-linecap: round;
}

.edge {
    stroke: var(--line);
    stroke-width: 40;
}

.asphalt {
    stroke: var(--surface-2);
    stroke-width: 34;
}

.centre-line {
    stroke: var(--surface-3);
    stroke-width: 2;
    stroke-dasharray: 14 12;
}

.racing-line {
    stroke: var(--gr-red);
    stroke-width: 3;
}

.flag-sq {
    fill: var(--gr-white);
}

.flag-sq.dark {
    fill: var(--gr-black);
}

.track-label {
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    text-anchor: middle;
    fill: var(--text-dim);
}

.tyre {
    fill: var(--gr-black);
    stroke: var(--text-dim);
    stroke-width: 0.8;
}

.body {
    fill: var(--gr-red);
}

.wing {
    fill: var(--gr-white);
}

.helmet {
    fill: var(--gr-gold);
}

.stops {
    position: absolute;
    inset: 0;
}

/* Each car is a stop on the circuit: photo + number plate, joined to the track by a marker line */
.stop {
    --thumb-w: 148px;
    --thumb-h: 96px;
    --gap: 34px;
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 0;
    background: none;
    border: 0;
    color: var(--text);
    cursor: pointer;
    transform: translateX(-50%);
}

.stop.above {
    flex-direction: column;
    bottom: calc(100% - var(--track-y) + var(--gap));
}

.stop.below {
    flex-direction: column-reverse;
    top: calc(var(--track-y) + var(--gap));
}

.stop::after {
    content: "";
    position: absolute;
    left: 50%;
    width: 2px;
    height: calc(var(--gap) - 18px);
    background: var(--line);
    transition: background var(--dur-fast) ease;
}

.stop.above::after {
    top: 100%;
}

.stop.below::after {
    bottom: 100%;
}

.thumb {
    display: block;
    width: var(--thumb-w);
    height: var(--thumb-h);
    overflow: hidden;
    background: var(--surface-2);
    outline: 2px solid transparent;
    outline-offset: 3px;
    clip-path: polygon(0 0, calc(100% - var(--cut-sm)) 0, 100% var(--cut-sm), 100% 100%, 0 100%);
    transition: outline-color var(--dur-fast) ease;
}

.thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: grayscale(1) brightness(0.7);
    transition:
        filter var(--dur-med) ease,
        transform var(--dur-med) var(--ease-launch);
}

.no-photo {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    font-size: 2rem;
    color: var(--text-dim);
    background: repeating-linear-gradient(-45deg, var(--surface-2) 0 10px, var(--surface-1) 10px 20px);
}

.plate {
    padding: 0.2em 0.6em;
    font-size: 0.8rem;
    font-weight: 500;
    letter-spacing: 0.08em;
    background: var(--surface-2);
    color: var(--text-dim);
    transition:
        background var(--dur-fast) ease,
        color var(--dur-fast) ease;
}

.stop.selected .thumb img {
    filter: none;
}

.stop.selected .plate {
    background: var(--gr-red);
    color: var(--gr-white);
}

.stop.selected::after {
    background: var(--gr-red);
}

.stop:focus-visible {
    outline: none;
}

.stop:focus-visible .thumb {
    outline-color: var(--gr-gold);
}

@media (hover: hover) and (pointer: fine) {
    .stop:hover .thumb img {
        filter: none;
        transform: scale(1.06);
    }

    .stop:hover .plate {
        color: var(--text);
    }
}

.nudge {
    position: absolute;
    top: 50%;
    z-index: 2;
    width: var(--tap);
    height: var(--tap);
    display: grid;
    place-items: center;
    padding: 0;
    font-family: var(--font-display);
    font-size: 1.6rem;
    line-height: 1;
    color: var(--text);
    background: var(--gr-black);
    border: 1px solid var(--line);
    cursor: pointer;
    transform: translateY(-50%);
    transition: border-color var(--dur-fast) ease;
}

.nudge.left {
    left: var(--gutter);
}

.nudge.right {
    right: var(--gutter);
}

@media (hover: hover) and (pointer: fine) {
    .nudge:hover {
        border-color: var(--gr-red);
    }
}

/* Touch screens swipe the track instead */
@media (pointer: coarse) {
    .nudge {
        display: none;
    }
}

@media screen and (max-width: 700px) {
    .stop {
        --thumb-w: 108px;
        --thumb-h: 70px;
        --gap: 30px;
    }
}
</style>
