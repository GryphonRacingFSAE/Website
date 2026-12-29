<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import CarTrack from "@/components/CarTrack.vue";
import CarPhotos, { type CarPhoto } from "@/components/CarPhotos.vue";
import { gsap, prefersReducedMotion } from "@/motion";

type Photo = string | CarPhoto;
interface Car {
    id: number;
    // File names inside public/all_cars/grc<id>/, or full photos from elsewhere in public/
    images: Photo[];
    about?: string;
    stats?: Record<string, string>;
    results?: Record<string, Record<string, string>>;
}

const ourCars: Car[] = [
    {
        id: 26,
        images: ["front_view1", "front_view2", "rear_view", "noise_test", { src: "/current_cars/grc26_driver.webp" }],
        about: "GRC26 is the return of internal combustion car with advanced aerodynamics.",
        stats: undefined,
        results: {
            "Formula Michigan IC": {
                Overall: "78th / 111",
                "Design Event": "64th / 104",
                "Presentation Event": "47th / 131",
                "Cost Event": "52th / 104",
            },
        },
    },
    {
        id: 22,
        images: ["grc22", { src: "/current_cars/grc22_our_cars.webp" }, { src: "/current_cars/grc22.webp", contain: true }],
        about: "GRC22 is the first fully electric car and advanced aero design built by Gryphon Racing.",
        stats: undefined,
        // stats: {
        //   Weight: "Test",
        //   Length: "Test",
        //   Width: "Test",
        //   "Top Speed": "Test",
        //   Engine: "Test",
        // },
        results: {
            "Formula Hybrid + Electric": {
                Overall: "13th / 30",
            },
        },
    },

    {
        id: 19,
        images: ["backfire", "driving", "parking", "team_photo", "transport", { src: "/current_cars/grc19.webp" }],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "72th / 108",
                "Presentation Event": "60th / 107",
                "Design Event": "45th / 106",
                "Cost Event": "51st / 108",
                "Acceleration Event": "47th / 86",
                "Skid-Pad Event": "66th / 86",
                "Autocross Event": "86th / 86",
                Endurance: "46th / 58",
            },
            "Toronto Shootout 2023": {
                Overall: "12th / 14",
            },
        },
    },

    {
        id: 18,
        images: ["drifting", "assembly", "car_show", "frame", "thanks_sponsors", "transport", "unveiling"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "63rd / 114",
                "Presentation Event": "62nd / 114",
                "Design Event": "84th / 111",
                "Cost Event": "80th / 114",
                "Acceleration Event": "14th / 90",
                "Skid-Pad Event": "38th / 90",
                "Autocross Event": "66th / 80",
            },
        },
    },

    {
        id: 17,
        images: ["grc17", "team", "build", "naked", "ready"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "79th / 109",
                "Presentation Event": "69th / 110",
                "Design Event": "86th / 108",
                "Cost Event": "20th / 109",
                "Acceleration Event": "56th / 89",
                "Skid-Pad Event": "74th / 83",
                "Autocross Event": "76th / 88",
            },
        },
    },

    {
        id: 16,
        images: ["grc16", "team", "areo", "build", "driving", "fixing", "model"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "111th / 115",
                "Presentation Event": "84th / 115",
                "Design Event": "74th / 113",
                "Cost Event": "89th / 115",
                "Skid-Pad Event": "83rd / 83",
                "Autocross Event": "88th / 91",
            },
        },
    },

    {
        id: 15,
        images: ["team_photo", "autocross"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "72nd / 109",
                "Design Event": "57th / 108",
                "Cost Event": "9th / 110",
                "Autocross Event": "50th / 78",
            },
        },
    },

    {
        id: 14,
        images: ["grc14", "team", "team2", "parked", "model"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "86th / 107",
                "Presentation Event": "101st / 107",
                "Design Event": "97th / 105",
                "Cost Event": "14th / 108",
                "Autocross Event": "71st / 71",
            },
        },
    },

    {
        id: 13,
        images: ["grc13", "back", "frame", "build"],
        about: undefined,
        stats: undefined,
    },

    {
        id: 12,
        images: ["grc12"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "70th / 105",
                "Presentation Event": "78th / 102",
                "Design Event": "98th / 102",
                "Cost Event": "53rd /105th",
                "Acceleration Event": "18th / 75",
                "Skid-Pad Event": "65th / 74",
                "Autocross Event": "55th / 55",
            },
        },
    },

    {
        id: 11,
        images: [],
        about: undefined,
        stats: undefined,
        results: {
            "Formula California": {
                Overall: "52nd / 61",
                "Presentation Event": "34th / 60",
                "Design Event": "59th / 59",
                "Cost Event": "29th / 58",
                "Autocross Event": "38th / 38",
                Endurance: "30th / 30",
                Economy: "27th / 30",
            },
        },
    },

    {
        id: 9,
        images: [],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "58th / 91",
                "Presentation Event": "79th / 88",
                "Design Event": "50th / 89",
                "Cost Event": "25th / 91",
                "Acceleration Event": "51st / 64",
                "Skid-Pad Event": "66th/ 66",
                "Autocross Event": "45th / 66",
            },
        },
    },

    {
        id: 8,
        images: ["grc08", "nose"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "86th / 104",
                "Presentation Event": "45th / 104",
                "Design Event": "61st / 103",
                "Cost Event": "77th / 105",
                "Autocross Event": "75th / 75",
                Economy: "34th / 42",
            },
        },
    },

    {
        id: 7,
        images: [],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "96th / 106",
                "Presentation Event": "91st / 100",
                "Design Event": "94th / 104",
                "Cost Event": "82nd / 106",
                "Acceleration Event": "73rd / 106",
                "Skid-Pad Event": "76th/ 76",
                "Autocross Event": "80th / 90",
                Economy: "37.45th / 37.45nd",
            },
        },
    },

    {
        id: 5,
        images: ["team_photo", "grc05"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "61st / 120",
                "Presentation Event": "65th / 110",
                "Design Event": "43rd / 110",
                "Cost Event": "84th / 120",
                "Acceleration Event": "39th / 97",
                "Skid-Pad Event": "48th / 95",
                "Autocross Event": "39th / 99",
                Economy: "44th / 44",
            },
        },
    },

    {
        id: 4,
        images: ["team_photo", "grc04"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "17th / 134",
                "Presentation Event": "35th / 128",
                "Design Event": "48th / 129",
                "Cost Event": "102nd / 133",
                "Acceleration Event": "23rd / 100",
                "Skid-Pad Event": "53rd / 99",
                "Autocross Event": "7th / 103",
                Economy: "16th / 41",
            },
        },
    },

    {
        id: 3,
        images: ["team_photo", "grc03", "cad", "frame"],
        about: undefined,
        stats: undefined,
        results: {
            "Formula Michigan": {
                Overall: "47th / 123",
                "Presentation Event": "81st / 123",
                "Design Event": "43rd / 105",
                "Cost Event": "78th / 123",
                "Acceleration Event": "21st / 78",
                "Skid-Pad Event": "6th / 76",
                "Autocross Event": "38th / 87",
                Economy: "31st / 32",
            },
        },
    },
];

function photosOf(car: Car): CarPhoto[] {
    return car.images.map(image => (typeof image == "string" ? { src: `/all_cars/grc${car.id}/${image}.webp` } : image));
}

// Oldest first, the way the track runs
const lineage = computed(() => [...ourCars].sort((a, b) => a.id - b.id));
const trackCars = computed(() => lineage.value.map(car => ({ id: car.id, thumb: photosOf(car)[0]?.src })));

const route = useRoute();
const router = useRouter();
const selectedId = ref(ourCars[0].id);
const selected = computed(() => ourCars.find(car => car.id == selectedId.value) ?? ourCars[0]);
const position = computed(() => lineage.value.indexOf(selected.value));
const older = computed(() => lineage.value[position.value - 1]);
const newer = computed(() => lineage.value[position.value + 1]);

// The chosen car lives in the URL (/cars?car=19) so it can be linked to directly.
// Read after mounting: the pre-rendered page always shows the newest car, and swapping
// during hydration would leave mismatched markup behind.
function applyQuery() {
    const id = Number(route.query.car);
    if (ourCars.some(c => c.id == id)) selectedId.value = id;
}
watch(() => route.query.car, applyQuery);
onMounted(applyQuery);
watch(selectedId, id => {
    if (Number(route.query.car) != id) router.replace({ query: { car: id } });
});

// "78th / 111" -> { place: "78", field: "111" }; anything unusual is shown as written
function parseResult(result: string) {
    const match = result.match(/^\s*(\d+(?:\.\d+)?)\D*\/\s*(\d+(?:\.\d+)?)/);
    return match ? { place: match[1], field: match[2] } : null;
}

const panel = ref<HTMLElement | null>(null);
watch(selectedId, () => {
    if (!panel.value || prefersReducedMotion()) return;
    const q = gsap.utils.selector(panel.value);
    gsap.fromTo(q(".big-number"), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.7, ease: "expo.out" });
    gsap.fromTo(q(".frame"), { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.7, ease: "power4.inOut" });
    gsap.fromTo(q(".info > *:not(.big-number), .sheet"), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: "power3.out", delay: 0.15 });
});
</script>

<template>
    <div class="cars-view">
        <header class="intro container">
            <p class="eyebrow">Gryphon Racing history</p>
            <h1>Our Cars</h1>
            <p class="lede">Pick a car on the track to see it up close.</p>
        </header>

        <CarTrack v-model="selectedId" :cars="trackCars" />

        <section id="car-panel" ref="panel" role="tabpanel" :aria-labelledby="`car-tab-${selected.id}`" class="panel container">
            <div class="top">
                <CarPhotos v-if="selected.images.length" :key="selected.id" :photos="photosOf(selected)" :label="`GRC ${selected.id}`" class="gallery" />
                <div v-else class="gallery no-photos mono">
                    <span>No photos of GRC {{ selected.id }} yet</span>
                </div>

                <div class="info">
                    <p class="big-number" aria-hidden="true"><span class="grc">GRC</span>{{ selected.id }}</p>
                    <h2 class="sr-only">GRC {{ selected.id }}</h2>
                    <p v-if="selected.about" class="about">{{ selected.about }}</p>

                    <table v-if="selected.stats" class="spec">
                        <caption class="sr-only">
                            GRC
                            {{
                                selected.id
                            }}
                            specifications
                        </caption>
                        <tr v-for="(stat, key) in selected.stats" :key="key">
                            <th scope="row">{{ key }}</th>
                            <td>{{ stat }}</td>
                        </tr>
                    </table>

                    <nav class="step-cars" aria-label="Neighbouring cars">
                        <button v-if="older" type="button" class="step" @click="selectedId = older.id">
                            <span class="dir mono" aria-hidden="true">← Older</span>
                            <span><span class="sr-only">Older car: </span>GRC {{ older.id }}</span>
                        </button>
                        <button v-if="newer" type="button" class="step next" @click="selectedId = newer.id">
                            <span class="dir mono" aria-hidden="true">Newer →</span>
                            <span><span class="sr-only">Newer car: </span>GRC {{ newer.id }}</span>
                        </button>
                    </nav>
                </div>
            </div>

            <div v-if="selected.results" class="sheets">
                <section v-for="(results, event) in selected.results" :key="event" class="sheet">
                    <h3 class="sheet-title">
                        <span>{{ event }}</span>
                        <span class="flag checker" aria-hidden="true"></span>
                    </h3>
                    <table class="timing">
                        <caption class="sr-only">
                            GRC
                            {{
                                selected.id
                            }}
                            results at
                            {{
                                event
                            }}
                        </caption>
                        <thead>
                            <tr>
                                <th scope="col">Event</th>
                                <th scope="col" class="num">Pos</th>
                                <th scope="col" class="num">Field</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="(result, name) in results" :key="name" :class="{ overall: name == 'Overall' }">
                                <th scope="row">{{ String(name).replace(/ Event$/, "") }}</th>
                                <template v-if="parseResult(result)">
                                    <td class="num pos mono">P{{ parseResult(result)!.place }}</td>
                                    <td class="num field mono">{{ parseResult(result)!.field }}</td>
                                </template>
                                <td v-else colspan="2" class="num mono">{{ result }}</td>
                            </tr>
                        </tbody>
                    </table>
                </section>
            </div>
            <p v-else class="no-results mono">No recorded results for GRC {{ selected.id }}.</p>
        </section>
    </div>
</template>

<style scoped>
.cars-view {
    padding: calc(72px + clamp(24px, 5vw, 64px)) 0 var(--section-gap);
    overflow-x: hidden;
}

.intro h1 {
    margin: 0.15em 0 0.2em;
    font-size: var(--step-5);
    font-style: italic;
    line-height: 0.95;
}

.lede {
    max-width: 52ch;
    margin: 0 0 clamp(8px, 2vw, 24px);
    color: var(--text-dim);
    font-size: var(--step-1);
    line-height: 1.4;
}

.panel {
    margin-top: clamp(16px, 3vw, 40px);
}

.top {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    gap: clamp(24px, 4vw, 56px);
    align-items: start;
}

.no-photos {
    display: grid;
    place-items: center;
    aspect-ratio: 3 / 2;
    color: var(--text-dim);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    background: repeating-linear-gradient(-45deg, var(--surface-1) 0 14px, var(--surface-2) 14px 28px);
    clip-path: polygon(0 0, calc(100% - var(--cut)) 0, 100% var(--cut), 100% 100%, 0 100%);
}

.info {
    overflow: hidden;
}

/* Race-number styling: hollow white digits with a small GRC prefix */
.big-number {
    display: flex;
    align-items: flex-start;
    gap: 0.12em;
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(5rem, 3rem + 9vw, 11rem);
    font-style: italic;
    line-height: 0.9;
    color: transparent;
    -webkit-text-stroke: 2px var(--gr-white);
}

.grc {
    margin-top: 0.35em;
    font-size: 0.22em;
    color: var(--gr-red);
    -webkit-text-stroke: 0;
}

.about {
    margin: 0.8em 0 0;
    font-size: var(--step-1);
    line-height: 1.45;
}

.spec {
    width: 100%;
    margin-top: 1.2em;
    border-collapse: collapse;
}

.spec th,
.spec td {
    padding: 0.5em 0;
    border-bottom: 1px solid var(--line);
    text-align: left;
}

.spec td {
    text-align: right;
}

.step-cars {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 1.6em;
}

.step {
    display: flex;
    flex-direction: column;
    gap: 0.2em;
    min-height: var(--tap);
    padding: 0.7em 1em;
    font-family: var(--font-display);
    font-size: 1.1rem;
    text-align: left;
    color: var(--text);
    background: var(--surface-1);
    border: 0;
    border-left: 3px solid var(--line);
    cursor: pointer;
    transition: border-color var(--dur-fast) ease;
}

.step.next {
    grid-column: 2;
    text-align: right;
    border-left: 0;
    border-right: 3px solid var(--line);
}

.dir {
    font-size: 0.72rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--text-dim);
}

@media (hover: hover) and (pointer: fine) {
    .step:hover {
        border-color: var(--gr-red);
    }
}

.sheets {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 380px), 1fr));
    gap: clamp(16px, 2.5vw, 32px);
    margin-top: clamp(32px, 5vw, 64px);
}

/* Each competition reads like an official timing sheet */
.sheet {
    background: var(--surface-1);
    border-top: 3px solid var(--gr-red);
}

.sheet-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1em;
    margin: 0;
    padding: 0.8em 1em;
    font-size: var(--step-1);
    line-height: 1.15;
}

.flag {
    --sq: 5px;
    flex: none;
    width: 30px;
    height: 20px;
}

.timing {
    width: 100%;
    border-collapse: collapse;
}

.timing th,
.timing td {
    padding: 0.6em 1em;
    text-align: left;
}

.timing thead th {
    padding-block: 0.4em;
    font-family: var(--font-mono);
    font-size: 0.7rem;
    font-weight: 400;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--text-dim);
    background: var(--surface-2);
}

.timing tbody th {
    font-weight: 500;
}

.timing tbody tr + tr {
    border-top: 1px solid var(--surface-2);
}

.timing .num {
    text-align: right;
    width: 1%;
    white-space: nowrap;
}

.pos {
    font-size: 1.05rem;
    font-weight: 500;
}

.field {
    color: var(--text-dim);
}

.overall th,
.overall .pos {
    color: var(--gr-gold);
}

.overall th {
    box-shadow: inset 3px 0 0 var(--gr-red);
}

.no-results {
    margin-top: 2em;
    color: var(--text-dim);
}

@media screen and (max-width: 900px) {
    .top {
        grid-template-columns: minmax(0, 1fr);
    }

    .info {
        order: -1;
    }

    .big-number {
        font-size: clamp(4.5rem, 2rem + 14vw, 7rem);
    }
}
</style>
