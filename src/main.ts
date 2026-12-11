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
        }
    },
);
