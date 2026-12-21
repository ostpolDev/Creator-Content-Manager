import { useAuthStore } from '@/stores/auth';
import { createRouter, createWebHistory } from 'vue-router'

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
            component: () => import("@/views/assets/Index.vue")
        },
        {
            path: "/assets/view/:id",
            name: "View asset",
            component: () => import("@/views/assets/View.vue")
        },
        {
            path: "/assets/batches",
            name: "Batches",
            component: () => import("@/views/batches/Index.vue")
        },
        {
            path: "/assets/batches/view/:id",
            name: "View batch",
            component: () => import("@/views/batches/View.vue")
        },
        {
            path: "/notes",
            name: "Notes",
            component: () => import("@/views/notes/Index.vue")
        },
        {
            path: "/users",
            name: "Users",
            component: () => import("@/views/users/Index.vue")
        },
        {
            path: "/users/view/:username",
            name: "Profile",
            component: () => import("@/views/users/View.vue")
        },

        {
            path: "/login",
            name: "Login",
            component: () => import("@/views/Login.vue"),
            meta: {
                isPublic: true
            }
        },
        { 
            path: '/:pathMatch(.*)*',
            name: "404",
            component: () => import('@/views/404.vue'),
            meta: { isPublic: true }
        }

    ],
})

router.beforeEach(async (to, from, next) => {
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


export default router
