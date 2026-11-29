<script setup>
import AssetList from '@/components/AssetList.vue';
import Video from '@/components/Video.vue';
import api from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const searchInput = ref("");
const hint = ref("");
const videos = ref([]);

const auth = useAuthStore();
const router = useRouter();

const performSearch = () => {
    router.push(`/assets?q=${encodeURIComponent(searchInput.value)}`);
}

const checkEnter = (e) => {
    if (e.key == "Enter") {
        performSearch();
    }
}

onMounted(() => {
    loadHint();
    loadVideos();
})

const loadHint = async () => {
    try {
        const res = await api.get("/api/general/hint");
        hint.value = res.data.hint;
    } catch (e) {
        console.error(e);
    }
}

const loadVideos = async () => {
    try {
        const res = await api.get("/api/videos/list?skip=0&limit=10");
        videos.value = res.data.items;
    } catch (e) {
        console.error(e);
    }
}

</script>

<template>
    <h1 class="text-2xl">Creator Content Manager</h1>
    <p>Welcome {{ auth.user.name || auth.user.display_name }}! This is your overview.</p>

    <InputGroup class="mt-4">
        <IconField>
            <InputText v-model="searchInput" placeholder="Search..." @keydown="checkEnter" />
            <InputIcon v-if="searchInput" class="cursor-pointer" @click="searchInput = ''">
                <span class="material-symbols-outlined">close</span>
            </InputIcon>
        </IconField>
        <InputGroupAddon>
            <Button severity="secondary" variant="text" icon-only @click="performSearch">
                <span class="material-symbols-outlined">search</span>
            </Button>
        </InputGroupAddon>
    </InputGroup>

    <Message severity="info" class="my-4" v-if="hint">
        <template #icon>
            <span class="material-symbols-outlined">info</span>
        </template>
        <p>
            <strong>Tip: </strong>
            <span>{{ hint }}</span>
        </p>
    </Message>

    <h2 class="text-xl">Latest videos</h2>
    <p class="text-gray-400 text-xs">The 10 latest videos across all of your channels</p>

    <div class="flex flex-wrap my-2">
        <Video v-for="video in videos" :video="video" :key="video.id" />
    </div>

    <Button severity="secondary" as-child v-slot="slotProps" variant="text">
        <RouterLink :to="'/videos'" :class="`${slotProps.class} flex-1`">
            <span class="material-symbols-outlined">videocam</span>
            View all videos
        </RouterLink>
    </Button>

    <h2 class="text-xl mt-4">Latest assets</h2>
    <p class="text-gray-400 text-xs">The 10 latest assets</p>

    <AssetList :limit="10" />
    <Button severity="secondary" as-child v-slot="slotProps" variant="text">
        <RouterLink :to="'/assets'" :class="`${slotProps.class} flex-1`">
            <span class="material-symbols-outlined">folder</span>
            View all assets
        </RouterLink>
    </Button>

</template>
