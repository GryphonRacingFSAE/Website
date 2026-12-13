<script setup lang="ts">
import { ref } from "vue";

export interface TickerLogo {
    name: string;
    logo: string;
    // White logos sit on a dark decal instead of a light one
    dark?: boolean;
}

// Endless scrolling band of logos. The moving copy is decorative; `label` and the
// screen-reader list give the same names once. Anyone can stop it with the pause button.
const props = defineProps<{ logos: TickerLogo[]; label: string; reverse?: boolean; speed?: number }>();

const paused = ref(false);
const duration = `${(props.speed ?? 3.2) * props.logos.length}s`;
</script>

<template>
    <div class="ticker" :class="{ paused, reverse }">
        <ul class="sr-only" :aria-label="label">
            <li v-for="logo in logos" :key="logo.name">{{ logo.name }}</li>
        </ul>
        <div class="viewport" aria-hidden="true">
            <div class="track" :style="{ animationDuration: duration }">
                <!-- Two copies so the loop is seamless -->
                <template v-for="copy in 2" :key="copy">
                    <span v-for="logo in logos" :key="`${copy}-${logo.name}`" class="chip" :class="{ dark: logo.dark, copy: copy == 2 }">
                        <img :src="logo.logo" alt="" loading="lazy" decoding="async" />
                    </span>
                </template>
            </div>
        </div>
        <button type="button" class="pause mono" :aria-pressed="paused" @click="paused = !paused">
            <span aria-hidden="true">{{ paused ? "▶" : "❚❚" }}</span>
            <span class="sr-only">{{ paused ? "Play" : "Pause" }} {{ label }} ticker</span>
        </button>
    </div>
</template>

<style scoped>
.ticker {
    position: relative;
    display: flex;
    align-items: center;
    background: var(--surface-1);
    border-block: 1px solid var(--line);
}

.viewport {
    flex: 1;
    overflow: hidden;
    mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
}

.track {
    display: flex;
    gap: 14px;
    width: max-content;
    padding-block: 14px;
    animation: scroll linear infinite;
}

.reverse .track {
    animation-direction: reverse;
}

/* Stops while hovered or tabbed into, and whenever the pause button is on */
.ticker:hover .track,
.ticker:focus-within .track,
.paused .track {
    animation-play-state: paused;
}

@keyframes scroll {
    to {
        transform: translateX(calc(-50% - 7px));
    }
}

.chip {
    display: grid;
    place-items: center;
    width: 150px;
    height: 64px;
    padding: 10px 16px;
    background: var(--gr-white);
    clip-path: polygon(var(--cut-sm) 0, 100% 0, calc(100% - var(--cut-sm)) 100%, 0 100%);
}

.chip.dark {
    background: var(--surface-3);
}

.chip img {
    width: 100%;
    height: 100%;
    min-height: 0;
    object-fit: contain;
}

.pause {
    flex: none;
    width: var(--tap);
    height: var(--tap);
    margin-inline: 8px;
    padding: 0;
    font-size: 0.8rem;
    color: var(--text);
    background: var(--gr-black);
    border: 1px solid var(--line);
    cursor: pointer;
}

.pause:hover {
    border-color: var(--gr-red);
}

/* Reduced motion: a still row you can swipe through instead */
@media (prefers-reduced-motion: reduce) {
    .viewport {
        overflow-x: auto;
        mask-image: none;
    }

    .track {
        animation: none;
        padding-inline: 16px;
    }

    .pause,
    .chip.copy {
        display: none;
    }
}
</style>
