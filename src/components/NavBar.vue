<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { useWindowScroll } from "@vueuse/core";
import { getLenis } from "@/motion";

const links = [
    { to: "/", label: "Home" },
    { to: "/team", label: "Team" },
    { to: "/cars", label: "Our Cars" },
    { to: "/sponsors", label: "Sponsors" },
    { to: "/info", label: "Info" },
];

const route = useRoute();
const menuOpen = ref(false);
const menuButton = ref<HTMLButtonElement | null>(null);
const menu = ref<HTMLElement | null>(null);

// SSR-safe scroll position (stays 0 while the page is pre-rendered)
const { y } = useWindowScroll();
const scrolled = ref(false);
const tucked = ref(false);

// Solid bar once off the top; slides away while scrolling down and returns on the way up.
watch(y, (now, before) => {
    scrolled.value = now > 24;
    tucked.value = now > 320 && now > before;
});

function setMenu(open: boolean) {
    menuOpen.value = open;
    const lenis = getLenis();
    if (open) lenis?.stop();
    else lenis?.start();
    document.documentElement.classList.toggle("menu-open", open);
    nextTick(() => {
        if (open) menu.value?.querySelector<HTMLElement>("a")?.focus();
        else menuButton.value?.focus();
    });
}

watch(
    () => route.path,
    () => {
        if (menuOpen.value) setMenu(false);
    },
);

// Keep keyboard focus inside the open menu, and let Escape close it.
function onMenuKey(event: KeyboardEvent) {
    if (event.key === "Escape") {
        setMenu(false);
        return;
    }
    if (event.key !== "Tab" || !menu.value) return;
    const focusable = [menuButton.value, ...Array.from(menu.value.querySelectorAll<HTMLElement>("a"))].filter(Boolean) as HTMLElement[];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
}
</script>

<template>
    <header class="navbar" :class="{ scrolled: scrolled || menuOpen, tucked: tucked && !menuOpen }" @keydown="menuOpen && onMenuKey($event)">
        <RouterLink to="/" class="brand" aria-label="Gryphon Racing home">
            <img src="/media/banner.svg" alt="" width="200" height="50" />
        </RouterLink>

        <nav class="nav-links" aria-label="Main">
            <RouterLink v-for="(link, i) in links" :key="link.to" :to="link.to" class="nav-link">
                <span class="num mono" aria-hidden="true">{{ String(i + 1).padStart(2, "0") }}</span>
                {{ link.label }}
            </RouterLink>
        </nav>

        <button ref="menuButton" class="menu-button" type="button" :aria-expanded="menuOpen" aria-controls="site-menu" @click="setMenu(!menuOpen)">
            <span class="sr-only">{{ menuOpen ? "Close menu" : "Open menu" }}</span>
            <span class="burger" :class="{ open: menuOpen }" aria-hidden="true"><span></span><span></span><span></span></span>
        </button>

        <Transition name="menu">
            <nav v-show="menuOpen" id="site-menu" ref="menu" class="menu" aria-label="Main">
                <ol class="menu-links">
                    <li v-for="(link, i) in links" :key="link.to" :style="{ '--i': i }">
                        <RouterLink :to="link.to" class="menu-link">
                            <span class="num mono" aria-hidden="true">{{ String(i + 1).padStart(2, "0") }}</span>
                            {{ link.label }}
                        </RouterLink>
                    </li>
                </ol>
                <div class="menu-stripe livery-stripe" aria-hidden="true"></div>
            </nav>
        </Transition>
    </header>
</template>

<style scoped>
.navbar {
    --nav-h: 72px;
    position: fixed;
    inset: 0 0 auto;
    z-index: 1000;
    height: var(--nav-h);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-inline: var(--gutter);
    border-bottom: 1px solid transparent;
    transition:
        transform var(--dur-med) var(--ease-launch),
        background-color var(--dur-med) ease,
        border-color var(--dur-med) ease;
}

.navbar.scrolled {
    background-color: var(--gr-black);
    border-bottom-color: var(--line);
}

/* Never hide the bar from someone tabbing through it */
.navbar.tucked:not(:focus-within) {
    transform: translateY(-100%);
}

.brand {
    position: relative;
    z-index: 2;
    display: flex;
    align-items: center;
    height: 100%;
}

.brand img {
    width: auto;
    height: 46px;
}

.nav-links {
    display: flex;
    align-items: stretch;
    height: 100%;
}

.nav-link {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.5em;
    padding-inline: clamp(10px, 1.4vw, 22px);
    font-family: var(--font-display);
    font-size: 0.9rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    text-decoration: none;
    color: var(--text);
}

.num {
    font-size: 0.7rem;
    color: var(--text-dim);
    transition: color var(--dur-fast) ease;
}

/* Red sector marker under the current page, and under links on hover */
.nav-link::after {
    content: "";
    position: absolute;
    left: clamp(10px, 1.4vw, 22px);
    right: clamp(10px, 1.4vw, 22px);
    bottom: 16px;
    height: 3px;
    background: var(--gr-red);
    transform: skewX(var(--slant)) scaleX(0);
    transform-origin: left;
    transition: transform var(--dur-med) var(--ease-launch);
}

.nav-link[aria-current="page"]::after {
    transform: skewX(var(--slant)) scaleX(1);
}

.nav-link[aria-current="page"] .num {
    color: var(--gr-gold);
}

@media (hover: hover) and (pointer: fine) {
    .nav-link:hover::after {
        transform: skewX(var(--slant)) scaleX(1);
    }

    .nav-link:hover .num {
        color: var(--gr-gold);
    }
}

.menu-button {
    display: none;
    position: relative;
    z-index: 2;
    width: var(--tap);
    height: var(--tap);
    margin-right: -10px;
    padding: 0;
    background: none;
    border: 0;
    color: var(--text);
    cursor: pointer;
}

.burger {
    display: grid;
    gap: 6px;
    width: 26px;
    margin: auto;
}

.burger > span {
    display: block;
    height: 2px;
    background: currentColor;
    transition:
        transform var(--dur-med) var(--ease-launch),
        opacity var(--dur-fast) ease;
}

.burger > span:nth-child(2) {
    width: 70%;
    justify-self: end;
}

.burger.open > span:nth-child(1) {
    transform: translateY(8px) rotate(45deg);
}

.burger.open > span:nth-child(2) {
    opacity: 0;
}

.burger.open > span:nth-child(3) {
    transform: translateY(-8px) rotate(-45deg);
}

/* Full-screen menu: links race in from the right one after another */
.menu {
    position: fixed;
    inset: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: calc(var(--nav-h) + 16px) var(--gutter) 32px;
    background: var(--gr-black);
    overflow-y: auto;
}

.menu-links {
    list-style: none;
    margin: 0;
    padding: 0;
}

.menu-links li {
    border-bottom: 1px solid var(--line);
    transition:
        transform var(--dur-slow) var(--ease-launch),
        opacity var(--dur-med) ease;
    transition-delay: calc(var(--i) * 50ms + 80ms);
}

.menu-link {
    display: flex;
    align-items: baseline;
    gap: 0.6em;
    min-height: var(--tap);
    padding: 0.35em 0;
    font-family: var(--font-display);
    font-size: clamp(2rem, 1.2rem + 5vw, 3.5rem);
    font-style: italic;
    line-height: 1.1;
    text-transform: uppercase;
    text-decoration: none;
    color: var(--text);
}

.menu-link .num {
    font-size: 0.9rem;
    font-style: normal;
}

.menu-link[aria-current="page"] {
    color: var(--gr-red);
}

.menu-link[aria-current="page"] .num {
    color: var(--gr-gold);
}

.menu-stripe {
    margin-top: 32px;
    transition: transform var(--dur-slow) var(--ease-launch) 0.3s;
    transform-origin: left;
}

.menu-enter-active,
.menu-leave-active {
    transition: clip-path var(--dur-med) var(--ease-launch);
}

.menu-enter-from,
.menu-leave-to {
    clip-path: inset(0 0 0 100%);
}

.menu-enter-from li {
    transform: translateX(40%);
    opacity: 0;
}

.menu-enter-from .menu-stripe {
    transform: scaleX(0);
}

@media screen and (max-width: 860px) {
    .nav-links {
        display: none;
    }

    .menu-button {
        display: block;
    }

    .brand img {
        height: 40px;
    }
}

@media screen and (min-width: 861px) {
    .menu {
        display: none !important;
    }
}
</style>
