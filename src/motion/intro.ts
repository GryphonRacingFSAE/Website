import { ref } from "vue";

// Flips to true once the opening chequered flag has crossed the screen (or was skipped),
// so page sections can time their entrance animations after it.
export const introDone = ref(false);
