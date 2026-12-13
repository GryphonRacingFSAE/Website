<script setup lang="ts">
import { ref } from "vue";
import { useGsap, gsap } from "@/motion";

const docs = [
    { name: "Constitution", file: "/media/club_docs/Constitution.pdf" },
    { name: "Individual Responsibility Signoff", file: "/media/club_docs/Individual_Responsibility_Signoff.pdf" },
    { name: "Leadership Code of Conduct", file: "/media/club_docs/Leadership_Code_of_Conduct.pdf" },
    { name: "Vehicle Usage Procedure", file: "/media/club_docs/Vehicle_Usage_Procedure.pdf" },
];

const page = ref<HTMLElement | null>(null);

useGsap(page, reduced => {
    if (reduced) return;

    gsap.timeline({ delay: 0.15 })
        .from(".info .title > span", { yPercent: 110, duration: 0.9, ease: "expo.out" })
        .from(".info .title", { "--bar": 0, duration: 0.5, ease: "power3.out" }, "<")
        .from(".info .block", { y: 24, opacity: 0, duration: 0.6, stagger: 0.1, ease: "power3.out" }, "<0.2");

    // A red panel sweeps across and leaves the map behind it
    gsap.set(".map-frame", { "--sweep": 0, "--clear": 0 });
    gsap.set(".map-frame iframe", { opacity: 0 });
    gsap.timeline({ delay: 0.35 })
        .to(".map-frame", { "--sweep": 1, duration: 0.55, ease: "power3.in" })
        .set(".map-frame iframe", { opacity: 1 })
        .to(".map-frame", { "--clear": 1, duration: 0.6, ease: "power3.out" });

    const tl = gsap.timeline({ scrollTrigger: { trigger: ".docs", start: "top 80%", once: true } });
    tl.from(".docs .title > span", { yPercent: 110, duration: 0.9, ease: "expo.out" })
        .from(".docs .title", { "--bar": 0, duration: 0.5, ease: "power3.out" }, "<")
        .from(".doc-list > li", { y: 20, opacity: 0, duration: 0.6, stagger: 0.08, ease: "power3.out", clearProps: "transform,opacity" }, "<0.2");
});
</script>

<template>
    <div ref="page" class="info-view">
        <section class="contact container" aria-labelledby="location-title">
            <div class="info">
                <h1 id="location-title" class="title"><span>Location</span></h1>

                <address class="block address">
                    University of Guelph<br />
                    Physical Resources Building<br />
                    50 Stone Rd E, Guelph, ON N1G 2W1
                </address>

                <p class="block join">Join our team as <span class="members">members</span>, <span class="sponsors">sponsors</span> or <span class="advisors">advisors</span></p>

                <ul class="block reach">
                    <li>
                        <a href="mailto:ugracing@uoguelph.ca">ugracing@uoguelph.ca</a>
                    </li>
                    <li>
                        <a href="tel:+15198244120,52698">(519) 824-4120 ext 52698</a>
                    </li>
                </ul>
            </div>

            <div class="map-frame">
                <iframe
                    src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d21842.523643301887!2d-80.23692987083086!3d43.530101771774326!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x882b9b28ceea7401%3A0xa48ca79ad3a559a6!2sGRYPHON%20RACING!5e0!3m2!1sen!2sca!4v1690415587608!5m2!1sen!2sca"
                    title="Map showing Gryphon Racing's location"
                    loading="lazy"
                    allowfullscreen
                    referrerpolicy="no-referrer-when-downgrade"
                ></iframe>
            </div>
        </section>

        <section class="docs container" aria-labelledby="docs-title">
            <h2 id="docs-title" class="title"><span>Club Documents</span></h2>
            <ul class="doc-list">
                <li v-for="doc in docs" :key="doc.file">
                    <a :href="doc.file" target="_blank" rel="noopener">
                        {{ doc.name }}
                        <span class="sr-only">(PDF, opens in a new tab)</span>
                    </a>
                </li>
            </ul>
        </section>
    </div>
</template>

<style scoped>
.info-view {
    padding: calc(72px + clamp(24px, 5vw, 64px)) 0 var(--section-gap);
}

/* Heading: masked text with a short red bar that shoots out first */
.title {
    --bar: 1;
    display: flex;
    align-items: center;
    gap: 0.5em;
    margin: 0 0 0.6em;
    font-style: italic;
    line-height: 1;
}

.title::before {
    content: "";
    flex: none;
    width: 0.9em;
    height: 0.16em;
    background: var(--gr-red);
    transform: skewX(var(--slant)) scaleX(var(--bar));
    transform-origin: left;
}

.title > span {
    display: inline-block;
    clip-path: inset(-0.2em -0.3em 0 -0.2em);
}

h1.title {
    font-size: var(--step-5);
}

h2.title {
    font-size: var(--step-4);
}

.contact {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr);
    align-items: center;
    gap: clamp(32px, 5vw, 80px);
}

.block {
    margin: 0 0 1.4em;
    font-size: var(--step-1);
    line-height: 1.6;
}

.address {
    padding-left: 1em;
    font-style: normal;
    color: var(--text-dim);
    border-left: 3px solid var(--gr-red);
}

.members,
.sponsors,
.advisors {
    font-weight: 700;
    font-style: italic;
}

.sponsors {
    color: var(--gr-red);
}

.advisors {
    color: var(--gr-gold);
}

.reach {
    display: grid;
    gap: 0.2em;
    padding: 0;
    list-style: none;
}

.reach a {
    display: inline-flex;
    align-items: center;
    min-height: var(--tap);
    color: var(--text);
    text-decoration: underline;
    text-decoration-color: var(--gr-red);
    text-decoration-thickness: 2px;
    text-underline-offset: 6px;
    transition: color var(--dur-fast) ease;
}

.reach a:hover {
    color: var(--gr-gold);
}

/* Map with a cut corner, revealed by the same red sweep as the home page photo */
.map-frame {
    --sweep: 1;
    --clear: 1;
    position: relative;
    aspect-ratio: 4 / 3;
    overflow: hidden;
    background: url("/media/maps_loading.webp") center / cover;
    clip-path: polygon(0 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% 100%, 0 100%);
}

.map-frame::after {
    content: "";
    position: absolute;
    inset: 0;
    background: var(--gr-red);
    transform-origin: left;
    transform: translateX(calc(var(--clear) * 101%)) scaleX(var(--sweep));
    pointer-events: none;
}

.map-frame iframe {
    display: block;
    width: 100%;
    height: 100%;
    border: 0;
}

.docs {
    max-width: calc(440px + var(--gutter) * 2);
    margin-top: var(--section-gap);
}

.docs .title {
    justify-content: center;
    font-size: var(--step-2);
}

/* The original list: links separated by gold-red-gold rules */
.doc-list {
    margin: 0;
    padding: 0;
    list-style: none;
}

.doc-list li {
    position: relative;
    padding-bottom: 3px;
}

.doc-list li::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 3px;
    border-radius: 50px;
    background: linear-gradient(to right, var(--gr-gold) 0%, var(--gr-red) 50%, var(--gr-gold) 100%);
}

.doc-list a {
    display: block;
    padding: 1em 0 0.4em 0.5em;
    font-size: var(--step-1);
    color: var(--text);
    text-decoration: none;
    transition:
        color 0.2s ease,
        translate 0.2s ease;
}

.doc-list a:hover {
    color: var(--gr-gold);
    translate: 8px;
}

@media (prefers-reduced-motion: reduce) {
    .doc-list a {
        transition: none;
    }

    .doc-list a:hover {
        translate: none;
    }
}

@media screen and (max-width: 900px) {
    .contact {
        grid-template-columns: minmax(0, 1fr);
    }
}
</style>
