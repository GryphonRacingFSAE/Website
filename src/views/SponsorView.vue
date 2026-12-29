<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import SponsorCar3D, { type SceneDecal } from "@/components/SponsorCar3D.vue";
import LogoTicker from "@/components/LogoTicker.vue";
import { useGsap, gsap, prefersReducedMotion, ScrollTrigger } from "@/motion";

interface Sponsor {
    name: string;
    logo: string;
    url: string;
    // White logos need a dark backing to be seen
    dark?: boolean;
    // Where its sticker sits on the 3D car
    spot: SceneDecal["spot"];
}

const tiers: { name: string; sponsors: Sponsor[] }[] = [
    {
        name: "Platinum",
        sponsors: [
            { name: "Lab Fund", logo: "/sponsors/lab_fund.webp", url: "https://www.uoguelph.ca/engineering/", spot: "rearPlate" },
            {
                name: "Van Voorst Engineering",
                logo: "/sponsors/van-voorst-engineering.webp",
                url: "https://www.linkedin.com/in/mark-van-voorst-p-eng-14322b20",
                spot: "nose",
            },
            { name: "Siemens", logo: "/sponsors/siemens.webp", url: "https://www.siemens.com/", spot: "sidepod" },
            { name: "Specsavers", logo: "/sponsors/specsavers.webp", url: "https://www.specsavers.com/", spot: "engine" },
        ],
    },
    {
        name: "Gold",
        sponsors: [
            { name: "VR3", logo: "/sponsors/vr3.webp", url: "https://vr3.ca/", spot: "noseTop" },
            { name: "Summit Laser", logo: "/sponsors/summit_laser.webp", url: "https://www.summitlaser.ca/", spot: "frontPlate" },
            { name: "Schnell Engineering", logo: "/sponsors/schnell_engineering.webp", url: "https://schnell-engineering.com/", spot: "rearPlateLow" },
        ],
    },
    {
        name: "Silver",
        sponsors: [
            { name: "UOG Engineering", logo: "/sponsors/uog_eng.webp", url: "https://www.uoguelph.ca/engineering/", spot: "podTopFront" },
            { name: "In House Solutions", logo: "/sponsors/in_house_solutions.webp", url: "https://www.inhousesolutions.com/", dark: true, spot: "podTopBack" },
            { name: "AOC Formulations", logo: "/sponsors/aoc_formulation.webp", url: "https://aocformulations.com/en-amr/home/", dark: true, spot: "skirt1" },
            { name: "Easy Composites", logo: "/sponsors/easy_composites.webp", url: "https://easycomposites.co.uk", spot: "skirt2" },
            { name: "True Gear", logo: "/sponsors/true_gear.webp", url: "https://true-gear.com/", spot: "skirt3" },
            { name: "Altium", logo: "/sponsors/Altium.webp", url: "https://www.altium.com/", spot: "skirt4" },
        ],
    },
    {
        name: "Bronze",
        sponsors: [
            { name: "Shakespeare Arms", logo: "/sponsors/shakespeare_arms.webp", url: "https://theshakespearearms.com/", dark: true, spot: "wingOuter" },
            { name: "Melitron", logo: "/sponsors/melitron.webp", url: "https://www.melitron.com/", spot: "wingInner" },
        ],
    },
];

// Former sponsors. Not shown on the site (they were commented out on the original page too).
// const pastPartners: TickerLogo[] = [
//     { name: "Musashi", logo: "/sponsors/musashi.webp" },
//     { name: "Tektronix", logo: "/sponsors/tektronix.webp", dark: true },
//     { name: "Denso", logo: "/sponsors/denso.webp" },
//     { name: "APT", logo: "/sponsors/apt.webp" },
//     { name: "Domino's", logo: "/sponsors/dominos.webp" },
//     { name: "Grain Farmers of Ontario", logo: "/sponsors/grain_farmers.webp" },
//     { name: "Rapid Harness", logo: "/sponsors/rapidharness.webp" },
//     { name: "Cambridge Heat Treating", logo: "/sponsors/cambridge_heat_treating.webp", dark: true },
//     { name: "Applied Precision", logo: "/sponsors/applied_precision.webp" },
//     { name: "Parker", logo: "/sponsors/parker.webp" },
//     { name: "Westex Coatings", logo: "/sponsors/westex.webp" },
//     { name: "JMP Solutions", logo: "/sponsors/jmp.webp" },
//     { name: "SKF", logo: "/sponsors/skf.webp" },
//     { name: "Agile Manufacturing", logo: "/sponsors/agile.webp" },
//     { name: "I-DIG Excavating", logo: "/sponsors/i-dig.webp" },
//     { name: "Linamar", logo: "/sponsors/linamar.webp" },
//     { name: "Vibrant Performance", logo: "/sponsors/vibrant.webp" },
//     { name: "Gryphon Technical Innovations", logo: "/sponsors/gryphon_technical.webp" },
//     { name: "Westview Realty", logo: "/sponsors/westview.webp" },
//     { name: "Composites Canada", logo: "/sponsors/composites_canada.webp" },
//     { name: "Evonik", logo: "/sponsors/evonik.webp" },
//     { name: "Grand River Sign Design", logo: "/sponsors/grand_river_sign_design.webp" },
//     { name: "Hoosier", logo: "/sponsors/hoosier.webp" },
//     { name: "Foam Geometrix", logo: "/sponsors/foam_geometrix.webp", dark: true },
//     { name: "Quaife", logo: "/sponsors/quaife.webp" },
//     { name: "Home Depot", logo: "/sponsors/home_depot.webp" },
//     { name: "Aurora Bearing", logo: "/sponsors/aurora_bearing.webp" },
//     { name: "Paradigm", logo: "/sponsors/paradigm.webp" },
// ];

const specialThanks = ["Barry Verspagen", "John Runciman", "Stephen Mattucci", "Abdallah Elsayed", "Mike Speagle"];

const current = computed(() => tiers.flatMap(t => t.sponsors));
const decals = computed<SceneDecal[]>(() => current.value.map(({ name, logo, dark, spot }) => ({ name, logo, dark, spot })));

// Hovering a sponsor lights up its decal on the car, and the other way round
const highlight = ref<string | null>(null);

// Logo cards tilt toward a mouse pointer and catch the light
const canTilt = ref(false);
onMounted(() => (canTilt.value = !prefersReducedMotion() && matchMedia("(hover: hover) and (pointer: fine)").matches));
function tilt(e: PointerEvent) {
    if (!canTilt.value) return;
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--ry", `${(x - 0.5) * 16}deg`);
    el.style.setProperty("--rx", `${(0.5 - y) * 12}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
}
function untilt(e: PointerEvent) {
    const el = e.currentTarget as HTMLElement;
    el.style.removeProperty("--rx");
    el.style.removeProperty("--ry");
}

const page = ref<HTMLElement | null>(null);
useGsap(page, reduced => {
    if (reduced) return;

    gsap.timeline({ delay: 0.15 })
        .from(".intro .eyebrow", { x: -30, opacity: 0, duration: 0.5, ease: "power3.out" })
        .from(".intro h1 > span", { yPercent: 115, duration: 0.9, stagger: 0.09, ease: "expo.out" }, "<0.1");

    // Giant outlined word drifting behind the car as the page scrolls
    gsap.fromTo(".ghost", { xPercent: 8 }, { xPercent: -28, ease: "none", scrollTrigger: { trigger: ".showroom", start: "top bottom", end: "bottom top", scrub: true } });

    // Tickers lean into the scroll like they're being dragged along, then settle back
    const skew = gsap.quickTo(".lean", "skewX", { duration: 0.5, ease: "power3.out" });
    let settle: gsap.core.Tween | undefined;
    ScrollTrigger.create({
        onUpdate: self => {
            skew(gsap.utils.clamp(-8, 8, self.getVelocity() / -250));
            settle?.kill();
            settle = gsap.delayedCall(0.12, () => skew(0));
        },
    });

    // Each tier: the bar shoots out, the heading follows, then the logos slap on like stickers
    gsap.utils.toArray<HTMLElement>(".reveal-block").forEach(block => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: block, start: "top 85%", once: true } });
        tl.from(block.querySelector(".tier-name"), { "--bar": 0, duration: 0.45, ease: "power3.out" }).from(
            block.querySelector(".tier-label"),
            { x: -40, opacity: 0, duration: 0.5, ease: "power3.out" },
            "<0.15",
        );
        const cards = block.querySelectorAll(".logos > li, .names > li");
        if (cards.length)
            tl.from(
                cards,
                {
                    scale: 1.35,
                    rotation: () => gsap.utils.random(-8, 8),
                    opacity: 0,
                    duration: 0.5,
                    stagger: 0.06,
                    ease: "back.out(2.2)",
                    clearProps: "transform,opacity",
                },
                "<0.1",
            );
    });
});
</script>

<template>
    <div ref="page" class="sponsor-view">
        <header class="intro container">
            <p class="eyebrow">Partners</p>
            <h1><span>Our</span> <span class="red">Sponsors</span></h1>
        </header>

        <section class="showroom" aria-label="Our sponsors on the car">
            <p class="ghost" aria-hidden="true">Partners</p>
            <div class="container">
                <SponsorCar3D :decals="decals" :highlight="highlight" @hover="highlight = $event" />
            </div>
        </section>

        <LogoTicker :logos="current" label="Current sponsors" class="band lean" />

        <div class="container tiers">
            <section v-for="tier in tiers" :key="tier.name" class="tier reveal-block" :class="tier.name.toLowerCase()" :aria-labelledby="`tier-${tier.name}`">
                <h2 :id="`tier-${tier.name}`" class="tier-name">
                    <span class="tier-label">{{ tier.name }} Sponsors</span>
                </h2>
                <ul class="logos">
                    <li v-for="sponsor in tier.sponsors" :key="sponsor.name">
                        <a
                            :href="sponsor.url"
                            class="logo-card"
                            :class="{ dark: sponsor.dark, lit: highlight == sponsor.name }"
                            @pointermove="tilt"
                            @pointerleave="untilt"
                            @mouseenter="highlight = sponsor.name"
                            @mouseleave="highlight = null"
                            @focus="highlight = sponsor.name"
                            @blur="highlight = null"
                        >
                            <img :src="sponsor.logo" :alt="sponsor.name" loading="lazy" decoding="async" />
                        </a>
                    </li>
                </ul>
            </section>
        </div>

        <section class="thanks container reveal-block" aria-labelledby="thanks-title">
            <h2 id="thanks-title" class="tier-name">
                <span class="tier-label">Special Thanks</span>
            </h2>
            <ul class="names">
                <li v-for="name in specialThanks" :key="name">{{ name }}</li>
            </ul>
        </section>
    </div>
</template>

<style scoped>
.sponsor-view {
    padding: calc(72px + clamp(24px, 5vw, 64px)) 0 var(--section-gap);
    overflow-x: hidden;
}

.intro h1 {
    display: flex;
    flex-wrap: wrap;
    gap: 0 0.25em;
    margin: 0.15em 0 0.2em;
    font-size: var(--step-5);
    font-style: italic;
    line-height: 0.95;
}

/* Each word rises out of its own masked line */
.intro h1 > span {
    display: inline-block;
    clip-path: inset(-0.2em -0.3em 0 -0.2em);
}

.red {
    color: var(--gr-red);
}

.showroom {
    position: relative;
    isolation: isolate;
    margin-top: clamp(8px, 2vw, 24px);
}

.ghost {
    position: absolute;
    top: 4%;
    left: 0;
    z-index: -1;
    margin: 0;
    font-family: "Russo One", sans-serif;
    font-size: clamp(6rem, 22vw, 22rem);
    font-style: italic;
    line-height: 1;
    text-transform: uppercase;
    white-space: nowrap;
    color: transparent;
    -webkit-text-stroke: 1px rgb(255 255 255 / 0.08);
    pointer-events: none;
    user-select: none;
}

.band {
    margin-top: clamp(32px, 5vw, 64px);
}

.tiers {
    display: grid;
    gap: clamp(40px, 6vw, 72px);
    margin-top: clamp(40px, 6vw, 80px);
}

/* Section heading with a short coloured bar that shoots out first */
.tier-name {
    --bar: 1;
    display: flex;
    align-items: center;
    gap: 0.6em;
    margin: 0 0 0.8em;
    font-size: var(--step-2);
}

.tier-name::before {
    content: "";
    flex: none;
    width: 1.4em;
    height: 6px;
    background: var(--tier, var(--gr-red));
    transform: skewX(var(--slant)) scaleX(var(--bar));
    transform-origin: left;
}

.tier-label {
    display: inline-block;
    min-width: 0;
    overflow-wrap: anywhere;
}

.platinum {
    --tier: #e5e4e2;
    --cols: 4;
    --card-h: 150px;
}

.gold {
    --tier: var(--gr-gold);
    --cols: 3;
    --card-h: 130px;
}

.silver {
    --tier: #a6a6a6;
    --cols: 6;
    --card-h: 96px;
}

.bronze {
    --tier: #b87333;
    --cols: 6;
    --card-h: 96px;
}

.logos {
    display: grid;
    grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
    gap: clamp(8px, 1.2vw, 16px);
    margin: 0;
    padding: 0;
    list-style: none;
}

/* Each logo sits on its own decal panel that tilts toward the pointer */
.logo-card {
    --rx: 0deg;
    --ry: 0deg;
    --lift: 0px;
    position: relative;
    display: grid;
    place-items: center;
    height: var(--card-h);
    padding: 18px 22px;
    background: var(--gr-white);
    outline: 3px solid transparent;
    outline-offset: 3px;
    clip-path: polygon(0 0, calc(100% - var(--cut-sm)) 0, 100% var(--cut-sm), 100% 100%, 0 100%);
    transform: perspective(700px) translateY(var(--lift)) rotateX(var(--rx)) rotateY(var(--ry));
    transition:
        transform var(--dur-med) var(--ease-launch),
        outline-color var(--dur-fast) ease,
        box-shadow var(--dur-fast) ease;
}

/* A sheen that follows the pointer across the sticker */
.logo-card::after {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at var(--mx, 50%) var(--my, 50%), rgb(255 255 255 / 0.55), transparent 55%);
    mix-blend-mode: soft-light;
    opacity: 0;
    transition: opacity var(--dur-fast) ease;
    pointer-events: none;
}

.logo-card:hover::after {
    opacity: 1;
}

.logo-card:hover {
    transition:
        transform 120ms linear,
        outline-color var(--dur-fast) ease;
}

.logo-card.dark {
    background: var(--surface-2);
}

.logo-card img {
    width: 100%;
    height: 100%;
    min-height: 0;
    object-fit: contain;
}

.logo-card:focus-visible {
    clip-path: none;
    outline-color: var(--gr-gold);
}

.logo-card.lit {
    --lift: -6px;
    box-shadow: inset 0 -4px 0 var(--gr-gold);
}

.thanks {
    margin-top: var(--section-gap);
}

.names {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.names li {
    padding: 0.6em 1.1em;
    font-size: var(--step-1);
    font-weight: 500;
    background: var(--surface-1);
    border-left: 3px solid var(--gr-red);
    transition:
        background var(--dur-fast) ease,
        border-color var(--dur-fast) ease;
}

.names li:hover {
    background: var(--surface-2);
    border-color: var(--gr-gold);
}

@media screen and (max-width: 1000px) {
    .platinum,
    .gold {
        --cols: 2;
        --card-h: 120px;
    }

    .silver,
    .bronze {
        --cols: 3;
        --card-h: 88px;
    }
}

@media screen and (max-width: 520px) {
    .silver,
    .bronze {
        --cols: 2;
    }

    .logo-card {
        padding: 14px 16px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .logo-card,
    .logo-card:hover {
        transition: outline-color var(--dur-fast) ease;
    }
}
</style>
