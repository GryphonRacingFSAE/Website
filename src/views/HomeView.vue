<script setup lang="ts">
import { ref, watch } from "vue";
import { RouterLink } from "vue-router";
import { useGsap, gsap } from "@/motion";
import { introDone } from "@/motion/intro";

const hero = ref<HTMLElement | null>(null);
const about = ref<HTMLElement | null>(null);
const cars = ref<HTMLElement | null>(null);

const recentCars = [
    {
        id: 26,
        image: "/current_cars/grc26_driver.webp",
        srcset: "/current_cars/grc26_driver_900.webp 900w, /current_cars/grc26_driver.webp 1624w",
        alt: "GRC26 Driver",
        text: "GRC26 marks the team's first internal combustion entry to competition since GRC19, built around a CBR600RR engine. The car debuts a full aerodynamics package for the first time in team history, including a front wing, sidepods, a rear wing, and a floor, giving the team its most aggressive aero platform to date.",
    },
    {
        id: 22,
        image: "/current_cars/grc22_our_cars.webp",
        alt: "GRC22 Car Portrait",
        text: "GRC22 marks a major milestone for Gryphon Racing as our first fully electric car, featuring an advanced aerodynamic design and countless hours of dedicated development into a custom gearbox, differential, and custom Vehicle Control Unit.",
    },
];

// Section headings rise out of a mask the first time they scroll into view
function riseHeading(heading: Element | null) {
    if (!heading) return;
    gsap.from(heading.querySelector("span"), { yPercent: 110, duration: 0.9, ease: "expo.out", scrollTrigger: { trigger: heading, start: "top 85%", once: true } });
    gsap.from(heading, { "--bar": 0, duration: 0.6, ease: "power3.out", scrollTrigger: { trigger: heading, start: "top 85%", once: true } });
}

useGsap(about, reduced => {
    if (reduced) return;
    riseHeading(about.value?.querySelector(".section-title") ?? null);
    gsap.from(".about-copy p", { y: 30, opacity: 0, duration: 0.7, stagger: 0.12, ease: "power3.out", scrollTrigger: { trigger: ".about-copy", start: "top 75%", once: true } });

    // A red panel sweeps across and pulls the photo out from under it
    gsap.set(".reveal", { "--sweep": 0, "--clear": 0 });
    gsap.set(".reveal img", { opacity: 0 });
    gsap.timeline({ scrollTrigger: { trigger: ".reveal", start: "top 75%", once: true } })
        .to(".reveal", { "--sweep": 1, duration: 0.55, ease: "power3.in" })
        .set(".reveal img", { opacity: 1 })
        .to(".reveal", { "--clear": 1, duration: 0.6, ease: "power3.out" });

    // Then drifts slower than the page
    gsap.fromTo(".reveal img", { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".about-media", start: "top bottom", end: "bottom top", scrub: true } });
});

useGsap(cars, reduced => {
    if (reduced) return;
    riseHeading(cars.value?.querySelector(".section-title") ?? null);
    gsap.utils.toArray<HTMLElement>(".car").forEach((car, i) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: car, start: "top 80%", once: true } });
        tl.from(car.querySelector(".car-media"), { xPercent: i % 2 ? 12 : -12, opacity: 0, duration: 0.9, ease: "expo.out" })
            .from(car.querySelector(".ghost-num"), { xPercent: i % 2 ? -20 : 20, opacity: 0, duration: 1.1, ease: "expo.out" }, "<")
            .from(car.querySelectorAll(".car-name, p, .car-link"), { y: 24, opacity: 0, duration: 0.6, stagger: 0.08, ease: "power3.out" }, "<0.25");
    });
});

useGsap(hero, reduced => {
    // Slow parallax on the team photo as the page scrolls away
    if (!reduced) {
        gsap.to(".hero-bg", {
            yPercent: 18,
            ease: "none",
            scrollTrigger: { trigger: hero.value, start: "top top", end: "bottom top", scrub: true },
        });
    }
    if (reduced) return;

    // Lights out: the title launches in, held until the opening flag has cleared
    // so nothing animates underneath it. The rest only slides up, no fade, so it's
    // painted (under the flag) from the first frame and doesn't hold back LCP.
    const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
    tl.from(".hero-title > span", { xPercent: -40, skewX: 18, opacity: 0, duration: 0.9, stagger: 0.08 }).from(
        ".hero-copy .eyebrow, .hero-sub, .hero-crest",
        { y: 16, duration: 0.6, stagger: 0.06 },
        "<0.15",
    );

    if (introDone.value) tl.play();
    else {
        const stop = watch(introDone, done => {
            if (!done) return;
            stop();
            tl.play();
        });
    }
});
</script>

<template>
    <div class="home">
        <section ref="hero" class="hero" aria-labelledby="hero-title">
            <div class="hero-bg" aria-hidden="true"></div>
            <div class="hero-inner container">
                <div class="hero-copy">
                    <p class="eyebrow">University of Guelph · Formula SAE</p>
                    <h1 id="hero-title" class="hero-title"><span>Gryphon</span> <span>Racing</span></h1>
                    <p class="hero-sub">Student-designed, student-built race cars since 2002.</p>
                    <img class="hero-crest" src="/media/crest.svg" width="88" height="88" alt="Gryphon Racing crest" />
                </div>
            </div>
        </section>
        <section ref="about" class="about container" aria-labelledby="about-title">
            <div class="about-copy">
                <h2 id="about-title" class="section-title"><span>About Us</span></h2>
                <p>
                    Gryphon Racing is a student-led engineering team at the University of Guelph that designs and builds race cars for Formula Student competitions. The team provides students with
                    real-world engineering experience by working hands-on to design, build, test, and troubleshoot a high-performance vehicle. Through this process, members are able to explore and
                    pursue their passion for engineering in a practical, team-based environment.
                </p>
                <p>
                    Founded in <strong class="figure">2002</strong>, Gryphon Racing has built <strong class="figure">19 cars</strong> and competed in events such as Formula Michigan and the Toronto
                    Shootout. Over the years, the team has evolved from producing small-displacement, gas-powered vehicles to developing electric vehicles featuring advanced aerodynamics and
                    custom-designed systems.
                </p>
            </div>
            <div class="about-media">
                <div class="reveal">
                    <img src="/media/grc22_showcase.webp" width="1000" height="667" alt="Gryphon Racing 2024" loading="lazy" decoding="async" />
                </div>
            </div>
        </section>

        <section ref="cars" class="cars container" aria-labelledby="cars-title">
            <h2 id="cars-title" class="section-title"><span>Recent Cars</span></h2>
            <ul class="car-list">
                <li v-for="car in recentCars" :key="car.id" class="car">
                    <div class="media-wrap">
                        <RouterLink :to="`/cars?car=${car.id}`" class="car-media">
                            <img
                                :src="car.image"
                                :srcset="car.srcset"
                                sizes="(max-width: 900px) 100vw, 640px"
                                width="1000"
                                height="667"
                                :alt="car.alt"
                                loading="lazy"
                                decoding="async"
                            />
                        </RouterLink>
                        <span class="ghost-num" aria-hidden="true">{{ car.id }}</span>
                    </div>
                    <h3 class="car-name">GRC{{ car.id }}</h3>
                    <p>{{ car.text }}</p>
                    <RouterLink :to="`/cars?car=${car.id}`" class="car-link"> More on GRC{{ car.id }} <span aria-hidden="true">→</span> </RouterLink>
                </li>
            </ul>
        </section>
    </div>
</template>

<style scoped>
.hero {
    position: relative;
    min-height: 100vh;
    min-height: 100svh;
    display: flex;
    align-items: center;
    overflow: hidden;
    isolation: isolate;
}

/* Team photo, darkened toward the text side so the copy stays readable */
.hero-bg {
    position: absolute;
    inset: -10% 0 0;
    z-index: -1;
    background:
        linear-gradient(90deg, rgb(0 0 0 / 0.85) 0%, rgb(0 0 0 / 0.45) 55%, rgb(0 0 0 / 0.2) 100%),
        linear-gradient(0deg, var(--gr-black) 0%, transparent 35%),
        url("/media/grc26_michigan_team.webp") center / cover no-repeat;
}

.hero-inner {
    padding-block: calc(5em + 24px) 48px;
}

.hero-title {
    margin: 0.2em 0 0.25em;
    font-size: clamp(3rem, 1.6rem + 7vw, 8.5rem);
    line-height: 0.88;
    letter-spacing: -0.01em;
}

.hero-title > span {
    display: block;
    font-style: italic;
}

.hero-title > span:last-child {
    color: var(--gr-red);
}

.hero-sub {
    margin: 0;
    max-width: 30ch;
    font-size: var(--step-1);
    line-height: 1.35;
    color: var(--text);
}

.hero-crest {
    display: block;
    width: clamp(64px, 6vw, 88px);
    height: auto;
    margin-top: 1.6em;
}

@media screen and (max-width: 900px) {
    .hero {
        align-items: flex-start;
    }

    .hero-bg {
        background:
            linear-gradient(180deg, rgb(0 0 0 / 0.9) 0%, rgb(0 0 0 / 0.35) 40%, var(--gr-black) 100%),
            url("/media/grc22_background.webp") center / cover no-repeat;
    }

    .hero-crest {
        display: none;
    }
}

/* Section heading: masked text with a short red bar that shoots out first */
.section-title {
    --bar: 1;
    display: flex;
    align-items: center;
    gap: 0.5em;
    margin: 0 0 0.6em;
    font-size: var(--step-4);
    font-style: italic;
    line-height: 1;
}

.section-title::before {
    content: "";
    flex: none;
    width: 0.9em;
    height: 0.16em;
    background: var(--gr-red);
    transform: skewX(var(--slant)) scaleX(var(--bar));
    transform-origin: left;
}

.section-title > span {
    display: inline-block;
    clip-path: inset(-0.2em -0.3em 0 -0.2em);
}

.about {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    align-items: center;
    gap: clamp(32px, 5vw, 80px);
    padding-block: var(--section-gap);
}

.about-copy p {
    max-width: 60ch;
    margin: 0 0 1.1em;
    font-size: var(--step-1);
    line-height: 1.6;
    color: var(--text-dim);
}

.figure {
    font-family: "DM Mono", monospace;
    font-weight: 500;
    color: var(--gr-gold);
}

.about-media {
    overflow: hidden;
    clip-path: polygon(0 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% 100%, 0 100%);
}

/* --sweep slides the red panel in, --clear slides it out the other side */
.reveal {
    --sweep: 1;
    --clear: 1;
    position: relative;
}

.reveal::after {
    content: "";
    position: absolute;
    inset: 0;
    background: var(--gr-red);
    transform-origin: left;
    transform: translateX(calc(var(--clear) * 101%)) scaleX(var(--sweep));
}

.reveal img {
    display: block;
    width: 100%;
    height: auto;
    transform: scale(1.12);
}

.cars {
    padding-bottom: var(--section-gap);
    /* The photos slide in from the sides; don't let their start position widen the page */
    overflow-x: clip;
}

.car-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: clamp(32px, 5vw, 72px);
    margin: clamp(16px, 3vw, 40px) 0 0;
    padding: 0;
    list-style: none;
}

.car {
    position: relative;
    isolation: isolate;
}

.media-wrap {
    position: relative;
}

/* The car's number, huge and hollow, hanging off the photo's bottom corner */
.ghost-num {
    position: absolute;
    right: 0.12em;
    bottom: -0.42em;
    font-family: "Russo One", sans-serif;
    font-size: clamp(4.5rem, 10vw, 9rem);
    font-style: italic;
    line-height: 1;
    color: transparent;
    -webkit-text-stroke: 2px rgb(255 255 255 / 0.7);
    pointer-events: none;
    user-select: none;
}

.car-media {
    position: relative;
    display: block;
    overflow: hidden;
    clip-path: polygon(0 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% 100%, 0 100%);
}

/* Red bar that races along the bottom edge on hover */
.car-media::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 5px;
    background: var(--gr-red);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform var(--dur-med) var(--ease-launch);
}

.car-media img {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 3 / 2;
    object-fit: cover;
    transition: transform 0.8s var(--ease-launch);
}

.car-media:focus-visible {
    clip-path: none;
    outline: 3px solid var(--gr-gold);
    outline-offset: 3px;
}

.car-name {
    margin: 0.8em 0 0.3em;
    font-size: var(--step-3);
    font-style: italic;
}

.car p {
    margin: 0;
    font-size: var(--step-0);
    line-height: 1.6;
    color: var(--text-dim);
}

.car-link {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    min-height: var(--tap);
    margin-top: 0.4em;
    font-weight: 700;
    color: var(--gr-gold);
    text-decoration: none;
}

.car-link span {
    transition: transform var(--dur-fast) ease;
}

@media (hover: hover) and (pointer: fine) {
    .car-media:hover img {
        transform: scale(1.06);
    }

    .car-media:hover::after {
        transform: scaleX(1);
    }

    .car-link:hover {
        text-decoration: underline;
    }

    .car-link:hover span {
        transform: translateX(4px);
    }
}

@media (prefers-reduced-motion: reduce) {
    .car-media img,
    .car-media::after,
    .car-link span {
        transition: none;
    }
}

@media screen and (max-width: 900px) {
    .about {
        grid-template-columns: minmax(0, 1fr);
    }

    .car-list {
        grid-template-columns: minmax(0, 1fr);
    }
}
</style>
