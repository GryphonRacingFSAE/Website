<script setup lang="ts">
import { ref } from "vue";
import { RouterLink } from "vue-router";
import { useGsap, gsap } from "@/motion";

const socials = [
    { name: "LinkedIn", url: "https://www.linkedin.com/company/gryphon-racing", icon: "/social_media/linkedin.svg" },
    { name: "Instagram", url: "https://www.instagram.com/gryphonracing", icon: "/social_media/instagram.svg" },
    { name: "Discord", url: "https://discord.gg/jTW8CYar2H", icon: "/social_media/discord.svg" },
    { name: "GitHub", url: "https://github.com/GryphonRacingFSAE", icon: "/social_media/github.svg" },
];

const root = ref<HTMLElement | null>(null);

// The chequered strip runs in from the side, then the rest settles in behind it
useGsap(root, reduced => {
    if (reduced) return;
    const tl = gsap.timeline({ scrollTrigger: { trigger: root.value, start: "top 95%", once: true } });
    tl.from(".flag", { scaleX: 0, duration: 0.8, ease: "expo.out" }).from(
        ".banner, .contact > *, .socials li",
        { y: 20, opacity: 0, duration: 0.55, stagger: 0.05, ease: "power3.out", clearProps: "transform,opacity" },
        "<0.2",
    );
});
</script>

<template>
    <footer ref="root" class="footer">
        <div class="flag" aria-hidden="true">
            <div class="checker"></div>
            <div class="livery-stripe"></div>
        </div>

        <div class="inner container">
            <RouterLink to="/" class="banner-link">
                <img class="banner" src="/media/banner.svg" alt="Gryphon Racing home" width="500" height="163" />
            </RouterLink>

            <div class="contact">
                <h2>Contact us at:</h2>
                <address>
                    50 Stone Road East, Guelph, N1G2W1<br />
                    <a href="tel:+15198244120,52698">(519) 824-4120 ext 52698</a><br />
                    <a href="mailto:ugracing@uoguelph.ca">ugracing@uoguelph.ca</a>
                </address>
            </div>

            <ul class="socials" aria-label="Gryphon Racing on social media">
                <li v-for="social in socials" :key="social.name">
                    <a :href="social.url" class="social">
                        <img :src="social.icon" :alt="social.name" width="28" height="28" />
                    </a>
                </li>
            </ul>
        </div>
    </footer>
</template>

<style scoped>
.footer {
    position: relative;
    background: var(--surface-1);
    color: var(--text);
}

/* Chequered strip and livery stripe across the top, like a finish line */
.flag {
    transform-origin: left;
}

.flag .checker {
    --sq: 8px;
    height: 16px;
    opacity: 0.9;
}

.inner {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: clamp(24px, 4vw, 64px);
    padding-block: clamp(32px, 5vw, 56px);
}

.banner-link {
    display: block;
    width: clamp(200px, 22vw, 320px);
}

.banner {
    display: block;
    width: 100%;
    height: auto;
}

.contact h2 {
    display: flex;
    align-items: center;
    gap: 0.5em;
    margin: 0 0 0.5em;
    font-size: var(--step-1);
    font-style: italic;
}

.contact h2::before {
    content: "";
    width: 1.2em;
    height: 4px;
    background: var(--gr-red);
    transform: skewX(var(--slant));
}

address {
    font-style: normal;
    line-height: 1.9;
    color: var(--text-dim);
}

address a {
    color: var(--text);
    text-decoration: underline;
    text-decoration-color: var(--gr-red);
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
    transition: color var(--dur-fast) ease;
}

address a:hover {
    color: var(--gr-gold);
}

.socials {
    display: flex;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
}

/* Each icon sits on a cut-corner tile that fills red on hover */
.social {
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    background: var(--surface-2);
    clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
    transition:
        background var(--dur-fast) ease,
        transform var(--dur-med) var(--ease-launch);
}

.social img {
    width: 28px;
    height: 28px;
    filter: invert(92%);
}

.social:focus-visible {
    clip-path: none;
    outline: 3px solid var(--gr-gold);
    outline-offset: 3px;
}

@media (hover: hover) and (pointer: fine) {
    .social:hover {
        background: var(--gr-red);
        transform: translateY(-3px);
    }

    .social:hover img {
        filter: invert(100%);
    }
}

@media (prefers-reduced-motion: reduce) {
    .social,
    address a {
        transition: none;
    }
}

@media screen and (max-width: 900px) {
    .inner {
        grid-template-columns: minmax(0, 1fr);
        justify-items: center;
        text-align: center;
    }

    .contact h2 {
        justify-content: center;
    }
}
</style>
