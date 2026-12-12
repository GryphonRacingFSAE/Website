<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import { gsap, prefersReducedMotion } from "@/motion";

// Between pages a red-and-black livery panel sweeps across like a car passing the camera:
// it covers the screen, the new page swaps in underneath, then it carries on off the far side.
const router = useRouter();
const root = ref<HTMLElement | null>(null);
const label = ref("");

let cover: Promise<void> | null = null;
const cleanups: (() => void)[] = [];

function sweep(from: number, to: number) {
    return new Promise<void>(resolve => {
        gsap.fromTo(root.value, { xPercent: from }, { xPercent: to, duration: 0.55, ease: from < 0 ? "power3.in" : "power3.out", onComplete: resolve });
    });
}

onMounted(() => {
    // GSAP owns the transform; a CSS one would be baked in as a fixed pixel offset
    gsap.set(root.value, { xPercent: -115 });
    cleanups.push(
        router.beforeEach(async (to, from) => {
            if (!root.value || prefersReducedMotion() || to.path === from.path || !from.matched.length) return;
            label.value = (to.meta.title as string) ?? "";
            gsap.set(root.value, { visibility: "visible" });
            cover = sweep(-115, 0);
            await cover;
        }),
        router.afterEach(async () => {
            if (!cover) return;
            cover = null;
            await nextTick();
            // A frame for the new page to lay out before it's revealed
            await new Promise(requestAnimationFrame);
            await sweep(0, 115);
            gsap.set(root.value, { visibility: "hidden" });
        }),
        router.onError(() => {
            cover = null;
            gsap.set(root.value, { visibility: "hidden", xPercent: -115 });
        }),
    );
});

onUnmounted(() => cleanups.forEach(remove => remove()));
</script>

<template>
    <div ref="root" class="wipe" aria-hidden="true">
        <div class="slab red"></div>
        <div class="slab black">
            <span class="label">{{ label }}</span>
            <span class="flag checker"></span>
        </div>
    </div>
</template>

<style scoped>
.wipe {
    position: fixed;
    inset: 0 -50%;
    z-index: 2500;
    pointer-events: none;
    visibility: hidden;
}

.slab {
    position: absolute;
    inset: 0;
    transform: skewX(var(--slant));
}

/* The red leading edge runs slightly ahead of the black body */
.red {
    background: var(--gr-red);
    left: 4%;
}

.black {
    right: 4%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: clamp(16px, 3vw, 40px);
    /* Balances the red edge so the label sits in the middle of the viewport */
    padding-left: 4%;
    background: var(--gr-black);
}

.label {
    font-family: var(--font-display);
    font-size: var(--step-5);
    font-style: italic;
    text-transform: uppercase;
    color: var(--gr-white);
    transform: skewX(calc(var(--slant) * -1));
}

.flag {
    --sq: clamp(10px, 1.4vw, 16px);
    width: calc(var(--sq) * 6);
    height: calc(var(--sq) * 4);
    transform: skewX(calc(var(--slant) * -1));
}
</style>
