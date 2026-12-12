<script setup lang="ts">
import { ref } from "vue";
import LeadProfile from "@/components/LeadProfile.vue";
import { useGsap, gsap } from "@/motion";

interface Member {
    title: string;
    name: string;
    linkedin?: string;
}

// The team lines up like a starting grid: captains on the front row, then leads, then senior members.
const groups: { heading: string; members: Member[] }[] = [
    {
        heading: "Team Captains",
        members: [
            { title: "Administrative", name: "Giuliana Koledin", linkedin: "https://www.linkedin.com/in/giuliana-koledin-234501323/" },
            { title: "Dynamics", name: "Anish Ganapathyraju", linkedin: "https://www.linkedin.com/in/anish-ganapathyraju-24aa8832a/" },
        ],
    },
    {
        heading: "Team Leads",
        members: [
            { title: "Aerodynamics", name: "Ian Castelino", linkedin: "https://www.linkedin.com/in/ian-castelino/" },
            { title: "Brakes", name: "Daniel Teasdale", linkedin: "https://www.linkedin.com/in/danielteasdale/" },
            { title: "Business", name: "Zohair Salman", linkedin: "https://www.linkedin.com/in/zohairsalman/" },
            { title: "Driveline", name: "Christian Alloway", linkedin: "https://www.linkedin.com/in/christian-alloway-9a939a201/" },
            { title: "Driveline", name: "Samuel Cherniak", linkedin: "https://www.linkedin.com/in/samuel-cherniak-90b2663a1/" },
            { title: "Driveline", name: "Zachary Caldwell" },
            { title: "Electrical", name: "Hasan Siddiqui", linkedin: "https://www.linkedin.com/in/hasan-siddiqui-88374a208/" },
            { title: "Electrical", name: "Ibraheem Baig", linkedin: "https://www.linkedin.com/in/ibraheem-baig-778727309/" },
            { title: "Frame", name: "Jonathan Mildon", linkedin: "https://www.linkedin.com/in/jonathan-mildon-1b4130399/" },
            { title: "Suspension", name: "Korab Islami", linkedin: "https://www.linkedin.com/in/korabislami/" },
        ],
    },
    {
        heading: "Senior Members/Advisors",
        members: [
            { title: "Brakes", name: "Sheel Sachdev", linkedin: "https://www.linkedin.com/in/sheel-sachdev-0648a023b/" },
            { title: "Dynamics", name: "Jasryan Binning", linkedin: "https://www.linkedin.com/in/jasryan-binning-2160432a1/" },
            { title: "Frame", name: "Julian Vanlandschoot" },
            { title: "Frame", name: "Jonathan Chung", linkedin: "https://www.linkedin.com/in/jonathan-chung-b05941242/" },
            { title: "Dynamics", name: "Jacob Dykstra", linkedin: "https://www.linkedin.com/in/jacob-dykstra-071889268/" },
            { title: "Electrical", name: "Evan Rutten", linkedin: "https://www.linkedin.com/in/evan-rutten/" },
            { title: "Embedded", name: "Riyan Noaman", linkedin: "https://www.linkedin.com/in/riyan-noaman-526744211/" },
            { title: "Embedded", name: "Khoa Tran", linkedin: "https://www.linkedin.com/in/khoanatran70/" },
        ],
    },
];

const page = ref<HTMLElement | null>(null);

useGsap(page, reduced => {
    if (reduced) return;
    gsap.from(".title > span", { yPercent: 110, duration: 0.9, stagger: 0.08, ease: "expo.out", delay: 0.2 });

    // Formation: each slot's grid box paints in, then its driver rolls up into it
    gsap.utils.toArray<HTMLElement>(".slot").forEach(slot => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: slot, start: "top 88%", once: true } });
        tl.from(slot, { "--paint": 0, duration: 0.5, ease: "power2.out" }).from(slot.querySelector(".card"), { y: 40, opacity: 0, duration: 0.6, ease: "power3.out" }, "<0.15");
    });
});
</script>

<template>
    <div ref="page" class="team-view">
        <section class="hero" aria-labelledby="team-title">
            <div class="hero-bg" aria-hidden="true"></div>
            <div class="container hero-inner">
                <p class="eyebrow">The grid</p>
                <h1 id="team-title" class="title">
                    <span>Meet</span>
                    <span class="red">the</span>
                    <span class="gold">team.</span>
                </h1>
            </div>
        </section>

        <div class="container grid-area">
            <section v-for="(group, g) in groups" :key="group.heading" class="group" :aria-labelledby="`group-${g}`">
                <header class="group-head">
                    <h2 :id="`group-${g}`">{{ group.heading }}</h2>
                </header>
                <ol class="grid" :class="{ 'front-row': g == 0 }">
                    <li v-for="member in group.members" :key="member.name">
                        <LeadProfile :title="member.title" :name="member.name" :linkedin="member.linkedin" />
                    </li>
                </ol>
            </section>
        </div>
    </div>
</template>

<style scoped>
.hero {
    position: relative;
    min-height: 100vh;
    min-height: 100svh;
    display: flex;
    align-items: flex-end;
    overflow: hidden;
    isolation: isolate;
}

.hero-bg {
    position: absolute;
    inset: 0;
    z-index: -1;
    background:
        linear-gradient(180deg, rgb(0 0 0 / 0.65) 0%, transparent 22%),
        linear-gradient(0deg, var(--gr-black) 0%, rgb(0 0 0 / 0.55) 30%, transparent 60%),
        url("/media/grc26_team_photo.webp") center / cover no-repeat;
}

.hero-inner {
    padding-block: 0 clamp(32px, 6vw, 72px);
}

.title {
    display: flex;
    flex-wrap: wrap;
    gap: 0 0.25em;
    margin: 0.15em 0 0;
    font-size: clamp(3rem, 1.5rem + 7vw, 8rem);
    font-style: italic;
    line-height: 0.95;
}

/* Each word rises out of its own masked line */
.title > span {
    display: inline-block;
    clip-path: inset(-0.2em -0.2em 0 -0.2em);
}

.red {
    color: var(--gr-red);
}

.gold {
    color: var(--gr-gold);
}

.grid-area {
    padding-block: clamp(32px, 5vw, 64px) var(--section-gap);
}

.group + .group {
    margin-top: clamp(48px, 7vw, 96px);
}

.group-head {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 1em;
    padding-bottom: 0.6em;
    border-bottom: 1px solid var(--line);
}

.group-head h2 {
    margin: 0;
    overflow-wrap: anywhere;
    font-size: var(--step-3);
}

/* Staggered like a real grid: every other column sits half a box further back */
.grid {
    --cols: 6;
    display: grid;
    grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
    gap: 0 clamp(16px, 2.5vw, 40px);
    margin: 0;
    padding: 24px 0 0;
    list-style: none;
}

.grid > li {
    margin-bottom: clamp(20px, 3vw, 40px);
}

.grid > li:nth-child(even) {
    transform: translateY(clamp(40px, 6vw, 90px));
}

.grid > li:nth-last-child(-n + 2) {
    margin-bottom: clamp(40px, 6vw, 90px);
}

/* The front row is just the two captains, side by side in the middle */
.front-row {
    --cols: 2;
    max-width: 520px;
    margin-inline: auto;
}

.front-row > li:nth-child(even) {
    transform: none;
}

/* Both captain cards end level even when one name wraps */
.front-row > li,
.front-row :deep(.slot) {
    display: flex;
    flex-direction: column;
}

.front-row :deep(.slot),
.front-row :deep(.card) {
    flex: 1;
}

.front-row > li:nth-last-child(-n + 2) {
    margin-bottom: 0;
}

@media screen and (max-width: 1100px) {
    .grid {
        --cols: 4;
    }
}

@media screen and (max-width: 700px) {
    .grid {
        --cols: 2;
    }
}

@media screen and (max-width: 420px) {
    .grid {
        gap: 0 12px;
    }
}
</style>
