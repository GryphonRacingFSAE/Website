<script setup lang="ts">
import { onMounted, ref } from "vue";
import { introDone } from "@/motion/intro";
import { playFlagTransition } from "@/motion/flagTransition";

const visible = ref(true);
const canvas = ref<HTMLCanvasElement | null>(null);

// The static flag placeholder from index.html, shown until the animated flag is drawn.
function removeCover() {
    document.documentElement.classList.remove("flag-cover");
}

function finish() {
    removeCover();
    visible.value = false;
    introDone.value = true;
}

onMounted(async () => {
    if (!canvas.value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        finish();
        return;
    }
    try {
        await playFlagTransition(canvas.value, removeCover);
    } catch (err) {
        // No WebGL2 (old device, disabled GPU): the site just appears without the flag.
        console.warn("Flag intro skipped:", err);
    }
    finish();
});
</script>

<template>
    <!-- Purely decorative: hidden from screen readers and never blocks clicks or scrolling -->
    <canvas v-if="visible" ref="canvas" class="flag-wave" aria-hidden="true"></canvas>
</template>

<style scoped>
.flag-wave {
    position: fixed;
    inset: 0;
    width: 100vw;
    height: 100vh;
    z-index: 3000;
    pointer-events: none;
}
</style>
