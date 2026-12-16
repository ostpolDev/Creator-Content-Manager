<script setup>
import { useRouter } from 'vue-router';
import Navigation from './components/Navigation.vue';
import { useAuthStore } from './stores/auth.js';
import { useToast } from 'primevue/usetoast';
import { defineAsyncComponent } from 'vue';

const auth = useAuthStore();
const router = useRouter();
const toast = useToast();

const AssetPlaylistDialog = defineAsyncComponent({
    loader: () => import("@/components/assets/AssetPlaylistDialog.vue"),
    delay: 200,
    timeout: 1000
})

const AssetPreviewDialog = defineAsyncComponent({
    loader: () => import("@/components/assets/AssetPreviewDialog.vue"),
    delay: 200,
    timeout: 1000
})

const MusicPlayer = defineAsyncComponent({
    loader: () => import("@/components/MusicPlayer.vue"),
    delay: 200,
    timeout: 1000
})

window.$emitter.on("toast", (data) => {
    if (data.error) {
        toast.add({ severity: "error", detail: data.error.message || data.message || data.msg || "Something went wrong...", life: data.life || 3000 });
        console.error(data.error);
        return;
    }
    if (data.json) {
        toast.add({ severity: "error", detail: data.json.msg || data.message || data.msg || "Something weng wrong...", life: data.life || 3000 });
        return;
    }
    toast.add({ severity: data.severity || "info", detail: data.msg || data.message || "", life: data.life || 3000 });
})


</script>

<template>
    <Toast />
    <ConfirmPopup />
    <section v-if="auth.isAuthenticated && !auth.isLoggingOut">
        <AssetPlaylistDialog />
        <AssetPreviewDialog />
        <MusicPlayer />
        <nav>
            <Navigation />
        </nav>
        <main class="width-full p-2">
            <RouterView />
        </main>
    </section>
    <section v-else class="flex justify-center">
        <RouterView v-if="router.currentRoute.value.path == '/login'" />
    </section>
</template>

<style scoped>

main {
    max-width: 1500px;
    margin-inline: auto;
    margin-top: 1em;
}

</style>
