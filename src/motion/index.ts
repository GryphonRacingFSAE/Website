import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { nextTick, onMounted, onUnmounted, type Ref } from "vue";
import type { Router } from "vue-router";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

export function prefersReducedMotion(): boolean {
    return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Client-only: starts smooth scrolling and keeps GSAP ScrollTrigger in sync with it.
export function initMotion(router: Router) {
    if (!prefersReducedMotion()) {
        lenis = new Lenis({ lerp: 0.1, anchors: true });
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(time => lenis?.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
    }

    // Every new page starts at the grid: top of the page, triggers re-measured.
    // Query-only changes (like picking a car) stay where they are.
    router.afterEach(async (to, from) => {
        if (to.path === from.path && from.matched.length) return;
        if (lenis) lenis.scrollTo(0, { immediate: true });
        else window.scrollTo(0, 0);
        await nextTick();
        ScrollTrigger.refresh();
    });
}

export function getLenis() {
    return lenis;
}

// Runs `setup` once the component is mounted, scoped to `scope` so selectors only
// match inside it, and reverts every tween/ScrollTrigger it made on unmount.
export function useGsap(scope: Ref<HTMLElement | null | undefined>, setup: (reduced: boolean) => void) {
    let ctx: gsap.Context | null = null;

    onMounted(() => {
        ctx = gsap.context(() => setup(prefersReducedMotion()), scope.value ?? undefined);
    });

    onUnmounted(() => ctx?.revert());
}

export { gsap, ScrollTrigger };
