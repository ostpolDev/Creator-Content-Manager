import { useAuthStore } from '@/stores/auth';
import { nextTick } from 'vue';
import { createRouter, createWebHistory } from 'vue-router'

export const DEFAULT_TITLE = "Creator Content Manager";

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: "/",
            name: "Home",
            component: () => import("@/views/Index.vue")
        },
        {
            path: "/assets",
            name: "Assets",
            component: () => import("@/views/assets/Index.vue"),
            meta: { title: "Assets" }
        },
        {
            path: "/assets/view/:id",
            name: "View asset",
            component: () => import("@/views/assets/View.vue")
        },
        {
            path: "/assets/batches",
            name: "Batches",
            component: () => import("@/views/batches/Index.vue"),
            meta: { title: "Asset batches" }
        },
        {
            path: "/assets/batches/view/:id",
            name: "View batch",
            component: () => import("@/views/batches/View.vue")
        },
        {
            path: "/notes",
            name: "Notes",
            component: () => import("@/views/notes/Index.vue"),
            meta: { title: "Notes" }
        },
        {
            path: "/users",
            name: "Users",
            component: () => import("@/views/users/Index.vue"),
            meta: { title: "Users" }
        },
        {
            path: "/users/view/:username",
            name: "Profile",
            component: () => import("@/views/users/View.vue")
        },
        {
            path: "/channels",
            name: "Channels",
            component: () => import("@/views/channels/Index.vue"),
            meta: { title: "Channels" }
        },
        {
            path: "/channels/view/:id",
            name: "View Channel",
            component: () => import("@/views/channels/View.vue")
        },
        {
            path: "/videos",
            name: "Videos",
            component: () => import("@/views/videos/Index.vue"),
            meta: { title: "Videos" }
        },
        {
            path: "/videos/view/:id",
            name: "View video",
            component: () => import("@/views/videos/View.vue")
        },
        {
            path: "/games",
            name: "Games",
            component: () => import("@/views/games/Index.vue"),
            meta: { title: "Games" }
        },
        // {
        //     path: "/games/view/:id",
        //     name: "View game",
        //     component: () => import("@/views/games/View.vue")
        // },

        {
            path: "/login",
            name: "Login",
            component: () => import("@/views/Login.vue"),
            meta: {
                isPublic: true,
                title: "Login"
            }
        },
        { 
            path: '/:pathMatch(.*)*',
            name: "404",
            component: () => import('@/views/404.vue'),
            meta: { isPublic: true, title: "Not found" }
        }

    ],
})

router.beforeEach(async (to, _, next) => {
    const authStore = useAuthStore();

    if (!authStore.isInitialized) {
        await authStore.fetchUser();
    }

    const isAuthenticated = authStore.isAuthenticated;

    if (!to.meta.isPublic && !isAuthenticated) {
        return next({ name: "Login", query: { redirect: to.fullPath } });
    }

    if (to.path == '/login' && isAuthenticated) {
        return next({ name: "Home" });
    }

    next();
})

router.afterEach((to, from) => {
    nextTick(() => {
        if (to.path != from.path) {
            document.title = to.meta.title ? `${DEFAULT_TITLE} - ${to.meta.title}` : DEFAULT_TITLE
        }
    })
})


export default router
