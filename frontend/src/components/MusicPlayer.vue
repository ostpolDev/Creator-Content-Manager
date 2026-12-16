<script setup>
import { formatTime } from '@/modules/helpers';
import { onMounted, onUnmounted, ref, watch } from 'vue';
import RouterIconButton from './RouterIconButton.vue';
import api from '@/services/api';

const asset = ref({ name: "", id: "", duration: 100, progress: 0, paused: true });
const isLoading = ref(false);
const isShown = ref(false);

/**
 * @type {HTMLAudioElement}
 */
let audio;

const loadAsset = async (id) => {

    isLoading.value = true;

    try {

        const res = await api.get(`/api/assets/info/${encodeURIComponent(id)}?author=true`);
        asset.value = { ...res.data.asset, progress: 0, duration: 0, paused: true };
        loadMusic();

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }

}

const loadMusic = () => {
    audio.oncanplay = () => {
        asset.value.duration = audio.duration;
        audio.play();
    }
    audio.ontimeupdate = () => {
        asset.value.progress = audio.currentTime;
    }
    audio.onpause = () => {
        asset.value.paused = true;
    }
    audio.onplay = () => {
        asset.value.paused = false;
    }
    audio.src = `/api/assets/get/${encodeURIComponent(asset.value.id)}`;
}

const sliderInput = (e) => {
    if (!audio?.paused)
        audio?.pause();
}

const slideEnded = (e) => {
    if (e.originalEvent.type == "blur") return;
    
    audio.currentTime = e.value;

    if (audio?.paused)
        audio?.play();
}

onMounted(() => {
    audio = document.createElement("audio");

    window.$emitter.on('show_music_player', (id) => {
        asset.value = { duration: 0, progress: 0 };
        isShown.value = true;
        loadAsset(id);
    })
})

onUnmounted(() => {
    audio?.remove();
})

watch(isShown, (val) => {
    if (!val) {
        audio?.pause();
    }
})

</script>

<template>
    <Panel class="fixed bottom-2 w-full left-[50%] z-50 max-w-[70%] translate-x-[-50%] max-h-40" :pt="{ header: { style: 'display: none' } }" v-if="isShown">
        <div class="wrapper">
            <Skeleton height="5rem" width="5rem" v-if="isLoading" />
            <img :src="`/api/batches/cover/${encodeURIComponent(asset.batch_id)}`" :alt="asset.name" v-else-if="asset.batch_image_url">
            <div>
                <Skeleton height="1rem" v-if="isLoading" />
                <p class="font-bold" v-else><RouterLink :to="`/assets/view/${encodeURIComponent(asset.id)}`">{{ asset.name }}</RouterLink></p>
                <Skeleton height="0.75rem" class="mt-1" v-if="isLoading" />
                <p class="text-xs" v-else-if="asset.batch_type != 'album'"><span style="text-transform: capitalize;">{{ asset.type }}</span> asset uploaded by <RouterLink :to="`/users/view/${encodeURIComponent(asset.author_username)}`">{{ asset.author_display_name }}</RouterLink></p>
                <p class="text-xs" v-else><RouterLink :to="`/assets/batches/view/${encodeURIComponent(asset.batch_id)}`">{{ asset.batch_name }}</RouterLink> uploaded by <RouterLink :to="`/users/view/${encodeURIComponent(asset.author_username)}`">{{ asset.author_display_name }}</RouterLink></p>
                <div class="mt-2 flex gap-4 items-center">
                    <span>{{ formatTime(asset.progress) }}</span>
                    <Slider v-model="asset.progress" :min="0" :max="asset.duration" @change="sliderInput" @slideend="slideEnded" />
                    <span>{{ formatTime(asset.duration) }}</span>
                </div>
                <div class="flex mt-1 gap-2 items-center justify-center">
                    <Button icon-only outlined rounded severity="secondary" size="small" @click="audio?.paused ? audio?.play() : audio?.pause()">
                        <span class="material-symbols-outlined">{{ asset.paused ? 'play_arrow' : 'pause' }}</span>
                    </Button>
                    <RouterIconButton :route="`/assets/view/${encodeURIComponent(asset.id)}`" icon="link" severity="secondary" rounded outlined icon-only size="small" />
                    <Button icon-only outlined rounded severity="secondary" size="small" @click="isShown = false">
                        <span class="material-symbols-outlined">close</span>
                    </Button>
                </div>
            </div>
        </div>
    </Panel>
</template>

<style scoped>

.wrapper {
    display: grid;
    grid-template-columns: 1fr 10fr;
    gap: 0.5rem;
    margin-top: 1rem;
}

.wrapper:not(:has(img)) {
    grid-template-columns: auto;
}

img {
    display: block;
    max-height: 5rem;
    width: auto;
    aspect-ratio: 1 / 1;
}

</style>
