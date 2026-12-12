<script setup lang="ts">
import { ref } from "vue";
import { prefersReducedMotion } from "@/motion";

export interface CarPhoto {
    src: string;
    // Renders with a transparent background are shown whole instead of cropped
    contain?: boolean;
}

// Swipeable photo reel: native scroll-snap does the swiping, thumbnails and arrows do the rest.
const props = defineProps<{ photos: CarPhoto[]; label: string }>();

const reel = ref<HTMLElement | null>(null);
const current = ref(0);

function onScroll() {
    if (!reel.value) return;
    current.value = Math.round(reel.value.scrollLeft / reel.value.clientWidth);
}

function show(index: number) {
    if (!reel.value) return;
    const i = (index + props.photos.length) % props.photos.length;
    reel.value.scrollTo({ left: i * reel.value.clientWidth, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    current.value = i;
}

const pad = (n: number) => String(n).padStart(2, "0");
</script>

<template>
    <div class="photos">
        <div class="frame">
            <div ref="reel" class="reel" tabindex="0" role="region" :aria-label="`${label} photos`" @scroll.passive="onScroll">
                <figure v-for="(photo, i) in photos" :key="photo.src" class="slide">
                    <img
                        :src="photo.src"
                        :alt="`${label}, photo ${i + 1} of ${photos.length}`"
                        :class="{ contain: photo.contain }"
                        :loading="i == 0 ? 'eager' : 'lazy'"
                        decoding="async"
                        width="1200"
                        height="800"
                    />
                </figure>
            </div>

            <div v-if="photos.length > 1" class="controls">
                <p class="count mono" aria-live="polite">
                    <span class="sr-only">Photo {{ current + 1 }} of {{ photos.length }}</span>
                    <span aria-hidden="true"
                        >{{ pad(current + 1) }} <span class="of">/ {{ pad(photos.length) }}</span></span
                    >
                </p>
                <button class="arrow" type="button" @click="show(current - 1)"><span class="sr-only">Previous photo</span><span aria-hidden="true">←</span></button>
                <button class="arrow" type="button" @click="show(current + 1)"><span class="sr-only">Next photo</span><span aria-hidden="true">→</span></button>
            </div>
        </div>

        <ol v-if="photos.length > 1" class="thumbs">
            <li v-for="(photo, i) in photos" :key="photo.src">
                <button type="button" class="thumb" :aria-current="i == current" @click="show(i)">
                    <span class="sr-only">Show photo {{ i + 1 }}</span>
                    <img :src="photo.src" alt="" loading="lazy" decoding="async" :class="{ contain: photo.contain }" />
                </button>
            </li>
        </ol>
    </div>
</template>

<style scoped>
.frame {
    position: relative;
    background: var(--surface-1);
    clip-path: polygon(0 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% 100%, 0 100%);
}

.reel {
    display: flex;
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
    overscroll-behavior-x: contain;
}

.reel::-webkit-scrollbar {
    display: none;
}

.reel:focus-visible {
    outline: 2px solid var(--gr-gold);
    outline-offset: -2px;
}

.slide {
    flex: 0 0 100%;
    margin: 0;
    aspect-ratio: 3 / 2;
    scroll-snap-align: start;
}

.slide img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

img.contain {
    object-fit: contain;
}

/* Counter and arrows sit on a black tab in the bottom-right corner of the photo */
.controls {
    position: absolute;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    background: var(--gr-black);
}

.count {
    margin: 0 0.9em;
    font-size: 0.95rem;
}

.of {
    color: var(--text-dim);
}

.arrow {
    width: var(--tap);
    height: var(--tap);
    padding: 0;
    font-size: 1.1rem;
    color: var(--text);
    background: none;
    border: 0;
    border-left: 1px solid var(--line);
    cursor: pointer;
    transition:
        background var(--dur-fast) ease,
        color var(--dur-fast) ease;
}

@media (hover: hover) and (pointer: fine) {
    .arrow:hover {
        background: var(--gr-red);
        color: var(--gr-white);
    }
}

.thumbs {
    display: flex;
    gap: 6px;
    margin: 6px 0 0;
    padding: 0;
    list-style: none;
    overflow-x: auto;
    scrollbar-width: thin;
}

.thumb {
    /* Keeps the hidden screen-reader label inside the scrolling strip instead of widening the page */
    position: relative;
    display: block;
    width: 84px;
    height: 56px;
    padding: 0;
    background: var(--surface-1);
    border: 0;
    border-bottom: 3px solid transparent;
    cursor: pointer;
    opacity: 0.55;
    transition:
        opacity var(--dur-fast) ease,
        border-color var(--dur-fast) ease;
}

.thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.thumb[aria-current="true"] {
    opacity: 1;
    border-bottom-color: var(--gr-red);
}

@media (hover: hover) and (pointer: fine) {
    .thumb:hover {
        opacity: 1;
    }
}
</style>
