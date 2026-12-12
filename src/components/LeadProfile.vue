<script setup lang="ts">
import { computed } from "vue";
const props = defineProps<{ title: string; name: string; linkedin?: string }>();

const known_names = new Set([
    "ayden_bourdeau",
    "owen_frey",
    "dallas_hart",
    "matt_aziz",
    "patrick_mcnutt",
    "rayne_van_voorst",
    "matt_verburg",
    "hayden_foley",
    "rajaee_mundle",
    "evan_rutten",
    "chris_walker",
    "jacob_dykstra",
    "bethany_hughes",
    "korab_islami",
    "jonathan_chung",
    "max_brown",
    "julian_vanlandschoot",
    "sheel_sachdev",
    "chloe_san_juan",
    "giuliana_koledin",
    "riyan_noaman",
    "christian_alloway",
    "ian_castelino",
    "maria_maldonado",
    "zohair_salman",
    "anish_ganapathyraju",
]);

// names to add: daniel_teasdale, samuel cherniak, zachary_caldwell, hasan_siddiqui, ibraheem_baig, jonathan_mildon, jasryan_binning, khoa_tran

const has_photo = computed(() => known_names.has(props.name.replaceAll(" ", "_").toLowerCase()));

const profile_picture_url = computed(() => {
    let cleaned_name = props.name.replaceAll(" ", "_").toLowerCase();
    if (!known_names.has(cleaned_name)) {
        console.warn(`Unknown name: ${props.name} : ${cleaned_name}}`);
        cleaned_name = "unknown";
    }

    return import.meta.env.BASE_URL + `media/team_members/${cleaned_name}.webp`;
});
</script>

<template>
    <!-- A painted grid slot: bracket lines on the tarmac, then the driver -->
    <article class="slot">
        <div class="card">
            <img :src="profile_picture_url" class="photo" :alt="has_photo ? `Headshot of ${props.name}` : ''" loading="lazy" decoding="async" width="400" height="400" />
            <div class="details">
                <h3 class="name">{{ props.name }}</h3>
                <p class="role mono">{{ props.title }}</p>
                <a v-if="linkedin" class="linkedin" :href="linkedin" target="_blank" rel="noopener">
                    LinkedIn <span aria-hidden="true">↗</span>
                    <span class="sr-only">: {{ props.name }} (opens in a new tab)</span>
                </a>
            </div>
        </div>
    </article>
</template>

<style scoped>
.slot {
    /* 0–1: how much of the grid box is painted (animated on the Team page) */
    --paint: 1;
    position: relative;
    padding-top: 30px;
}

/* Grid-box paint: a bracket open at the bottom, like the boxes on a starting grid */
.slot::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 20px;
    height: 34px;
    border: 3px solid var(--gr-white);
    border-bottom: 0;
    transform: scaleX(var(--paint));
    transform-origin: left;
    pointer-events: none;
}

.card {
    position: relative;
    margin: 12px 10px 0;
    background: var(--surface-1);
}

.photo {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    height: auto;
    object-fit: cover;
    filter: grayscale(0.35);
    transition: filter var(--dur-med) ease;
}

.details {
    padding: 0.8em 0.9em 1em;
    border-top: 3px solid var(--gr-red);
}

.name {
    margin: 0;
    overflow-wrap: anywhere;
    font-size: var(--step-0);
    line-height: 1.15;
}

.role {
    margin: 0.35em 0 0;
    font-size: 0.8rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--gr-gold);
}

.linkedin {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.35em;
    min-height: var(--tap);
    margin-top: 0.3em;
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--text);
    text-decoration: underline;
    text-decoration-color: var(--gr-red);
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
}

@media (hover: hover) and (pointer: fine) {
    .slot:hover .photo {
        filter: none;
    }

    .linkedin:hover {
        color: var(--gr-gold);
    }
}
</style>
