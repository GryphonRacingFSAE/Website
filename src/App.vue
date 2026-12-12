<script setup lang="ts">
import { RouterView } from "vue-router";
import NavBar from "@/components/NavBar.vue";
import NavFooter from "@/components/NavFooter.vue";
import FlagWave from "@/components/FlagWave.vue";
</script>

<template>
    <FlagWave />
    <a href="#main" class="skip-link">Skip to content</a>
    <NavBar />
    <main id="main" tabindex="-1">
        <RouterView />
    </main>
    <NavFooter v-if="$route.path != '/'" />
</template>

<style scoped>
main:focus {
    outline: none;
}
</style>
