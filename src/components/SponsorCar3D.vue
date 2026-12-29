<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import { prefersReducedMotion, ScrollTrigger } from "@/motion";
import { introDone } from "@/motion/intro";
import type { SceneDecal, SponsorScene } from "@/three/sponsorScene";

export type { SceneDecal };

// The car on a turntable, wearing every current sponsor. three.js only loads in the browser,
// and if WebGL isn't available the real car's photo stands in.
const props = defineProps<{ decals: SceneDecal[]; highlight: string | null }>();
const emit = defineEmits<{ hover: [name: string | null] }>();

const stage = ref<HTMLElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
const status = ref<"loading" | "ready" | "failed">("loading");
const spinning = ref(true);

let scene: SponsorScene | null = null;
let trigger: ScrollTrigger | null = null;
let stopIntroWatch: (() => void) | null = null;
let unmounted = false;

onMounted(async () => {
    const reduced = prefersReducedMotion();
    spinning.value = !reduced;
    // No point downloading three.js on a device that can't run it, show the photo straight away
    if (!document.createElement("canvas").getContext("webgl2")) {
        status.value = "failed";
        return;
    }
    try {
        const { createSponsorScene } = await import("@/three/sponsorScene");
        if (unmounted || !canvas.value) return;
        scene = await createSponsorScene(canvas.value, props.decals, { reduced, onHover: name => emit("hover", name) });
    } catch {
        status.value = "failed";
        return;
    }
    if (unmounted) return scene.dispose();
    status.value = "ready";

    // Drives in once the flag intro is out of the way and the stage is on screen
    const play = () => {
        trigger = ScrollTrigger.create({ trigger: stage.value, start: "top 75%", once: true, onEnter: () => scene?.reveal() });
    };
    if (introDone.value || reduced) play();
    else stopIntroWatch = watch(introDone, done => done && (stopIntroWatch?.(), play()));
});

onUnmounted(() => {
    unmounted = true;
    trigger?.kill();
    stopIntroWatch?.();
    scene?.dispose();
});

watch(
    () => props.highlight,
    name => scene?.setHighlight(name),
);

function toggleSpin() {
    spinning.value = !spinning.value;
    scene?.setSpin(spinning.value);
}
</script>

<template>
    <div ref="stage" class="stage">
        <div class="view">
            <canvas v-show="status != 'failed'" ref="canvas" role="img" aria-label="3D race car model on a turntable, wearing the logos of our current sponsors"></canvas>
            <img
                v-if="status == 'failed'"
                src="/current_cars/grc26_driver.webp"
                srcset="/current_cars/grc26_driver_900.webp 900w, /current_cars/grc26_driver.webp 1624w"
                sizes="(max-width: 1320px) 100vw, 1320px"
                alt="GRC26 Driver"
                class="fallback"
            />
            <p v-if="status == 'loading'" class="loading mono" aria-hidden="true">Warming up the tyres…</p>
        </div>

        <div v-if="status == 'ready'" class="controls">
            <button type="button" class="ctl" @click="scene?.nudge(-1)">
                <span aria-hidden="true">↺</span>
                <span class="sr-only">Turn the car left</span>
            </button>
            <button type="button" class="ctl wide mono" :aria-pressed="!spinning" @click="toggleSpin">
                <span aria-hidden="true">{{ spinning ? "❚❚" : "▶" }}</span>
                {{ spinning ? "Stop spin" : "Spin" }}
            </button>
            <button type="button" class="ctl" @click="scene?.nudge(1)">
                <span aria-hidden="true">↻</span>
                <span class="sr-only">Turn the car right</span>
            </button>
            <p class="hint mono" aria-hidden="true">Drag to turn · hover a logo to find it</p>
        </div>
    </div>
</template>

<style scoped>
.stage {
    position: relative;
}

.view {
    position: relative;
    height: clamp(360px, 48vw, 640px);
}

/* Red glow and floor haze behind the turntable */
.view::before {
    content: "";
    position: absolute;
    inset: 10% 8% 0;
    z-index: -1;
    background: radial-gradient(50% 45% at 50% 62%, rgb(229 25 55 / 0.28), transparent 70%), radial-gradient(70% 30% at 50% 90%, rgb(255 255 255 / 0.05), transparent 70%);
    pointer-events: none;
}

canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: grab;
    /* Sideways drags turn the car, up and down still scrolls the page */
    touch-action: pan-y;
}

canvas:active {
    cursor: grabbing;
}

.fallback {
    width: 100%;
    height: 100%;
    object-fit: cover;
    clip-path: polygon(0 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% 100%, 0 100%);
}

.loading {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    font-size: 0.8rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-dim);
    animation: blink 1.2s steps(2) infinite;
}

@keyframes blink {
    50% {
        opacity: 0.35;
    }
}

.controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 8px;
}

.ctl {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5em;
    min-width: var(--tap);
    height: var(--tap);
    padding: 0 0.9em;
    font-size: 1.1rem;
    color: var(--text);
    background: var(--surface-1);
    border: 1px solid var(--line);
    cursor: pointer;
    transition:
        border-color var(--dur-fast) ease,
        background var(--dur-fast) ease;
}

.ctl.wide {
    font-size: 0.75rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
}

.ctl:hover {
    border-color: var(--gr-red);
    background: var(--surface-2);
}

.hint {
    flex-basis: 100%;
    margin: 0.3em 0 0;
    font-size: 0.72rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-dim);
    text-align: center;
}

@media (prefers-reduced-motion: reduce) {
    .loading {
        animation: none;
    }
}
</style>
