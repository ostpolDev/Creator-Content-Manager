<script setup>
import api from '@/services/api';
import { onMounted, ref } from 'vue';

const isShown = ref(false);
const isLoading = ref(false);
const assetInfo = ref({});

const showModal = async (id) => {
    isLoading.value = true;
    isShown.value = true;

    try {

        const res = await api.get(`/api/assets/info/${encodeURIComponent(id)}?type=none`);
        assetInfo.value = res.data.asset;
        
    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    window.$emitter.on("asset_playlist_dialogue", (asset_id) => {
        showModal(asset_id);
    })
    window.$emitter.on("asset_playlist_dialogue_close", () => {
        isShown.value = false;
    })
})

</script>

<template>
    <Dialog v-model:visible="isShown" modal header="Add asset to playlist"  :style="{maxWidth: '50rem', width: '100%'}">
        <Skeleton v-if="isLoading" height="16px" />
        <div v-else>
            <p>Select a playlist to add "<strong>{{ assetInfo.name }}</strong>" to.</p>
        </div>
    </Dialog>
</template>
