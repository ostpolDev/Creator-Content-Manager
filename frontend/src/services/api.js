import router from "@/router";
import { useAuthStore } from "@/stores/auth";
import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    withCredentials: true
})

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            const authStore = useAuthStore();
            authStore.logout();

            if (router.currentRoute.value.path !== '/login') {
                router.push('/login');
            }
        }
        window?.$emitter?.emit('toast', { severity: "error", error });
        return Promise.reject(error);
    }
)

export default api;
