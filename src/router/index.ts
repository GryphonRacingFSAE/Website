// import HomeView from "@/views/HomeView.vue";

export const routes = [
    {
        path: "/",
        meta: { title: "Home" },
        component: () => import("@/views/HomeView.vue"),
    },
    {
        path: "/info",
        meta: { title: "Info" },
        component: () => import("@/views/InfoView.vue"),
    },
    {
        path: "/team",
        meta: { title: "Team" },
        component: () => import("@/views/TeamView.vue"),
    },
    {
        path: "/cars",
        meta: { title: "Our Cars" },
        component: () => import("@/views/CarsView.vue"),
    },
    {
        path: "/sponsors",
        meta: { title: "Sponsors" },
        component: () => import("@/views/SponsorView.vue"),
    },
];
