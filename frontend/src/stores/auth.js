import { defineStore } from "pinia";
import api from "@/services/api";
import { useRouter } from "vue-router";
import { computed, nextTick, ref } from "vue";

export const useAuthStore = defineStore('auth', () => {
    const user = ref(null);
    const isInitialized = ref(false);
    const isFetching = ref(false);
    const isLoggingOut = ref(false);

    const router = useRouter();

    const isAuthenticated = computed(() => !!user.value && !isLoggingOut.value);

    let proms = [];

    async function fetchUser() {
        try {
            if (isFetching.value) {
                await new Promise((res, rej) => {
                    proms.push({ res, rej });
                })
            } else {
                isFetching.value = true;
                const response = await api.get('/me');
                user.value = response.data.user;
            }
        } catch (e) {
            user.value = null;
            window.$emitter.emit('toast', { severity: "error", error: e });
        } finally {
            isInitialized.value = true;
            proms.forEach((prom) => {
                prom.res();
            })
            proms = [];
            isFetching.value = false;
        }
    }

    async function logout() {
        user.value = null;
    }

    async function logoutAPI() {
        isLoggingOut.value = true;
        await nextTick();
        user.value = null;
        await api.post('/users/logout');
        await fetchUser();
        isLoggingOut.value = false;
    }

    return { user, isInitialized, isAuthenticated, fetchUser, logout, logoutAPI, isFetching, isLoggingOut }

});
