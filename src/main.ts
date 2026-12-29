import "@/assets/main.css";

import App from "@/App.vue";
import { ViteSSG } from "vite-ssg";
import { routes } from "@/router";

export const createApp = ViteSSG(
    App,
    {
        routes,
        base: import.meta.env.BASE_URL,
    },
    async ({ isClient, router }) => {
        // GSAP and Lenis touch `window`, so only load them in the browser, not during static generation.
        if (isClient) {
            const { initMotion } = await import("@/motion");
            initMotion(router);

            // Name the page in the tab, and start keyboard/screen-reader users at the new content
            router.afterEach((to, from) => {
                const title = to.meta.title as string | undefined;
                document.title = title && to.path != "/" ? `${title} · Gryphon Racing` : "Gryphon Racing";
                if (from.matched.length && to.path != from.path) document.getElementById("main")?.focus({ preventScroll: true });
            });
        }
    },
);
