<script setup>
import api from '@/services/api';
import AssetList from '../assets/AssetList.vue';

const isShown = defineModel('visible');
const { videoId } = defineProps(['videoId']);

const addAsset = async (asset) => {
    try {
        await api.post("/api/videos/modifyAsset", {
            video: videoId,
            mode: asset.exists_in_video ? "remove" : "add",
            asset: asset.id
        })

        asset.exists_in_video = !asset.exists_in_video;

        window.$emitter.emit('refresh_assets', "video-assets")
    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    }
}

</script>

<template>
    <Dialog v-model:visible="isShown" modal header="Add assets"
        :style="{ maxWidth: '60rem', width: '100%' }">
        
        <AssetList :has-load-more="true" :limit="50" :filterable="true" :sortable="true" :searchable="true" :video="videoId" mode="include">
            <template #actions="{ asset }">
                <Button size="small" severity="secondary" outlined icon-only v-tooltip="`${asset.exists_in_video ? 'Remove from video' : 'Add to video'}`" @click="addAsset(asset)">
                    <span class="material-symbols-outlined">{{ asset.exists_in_video ? 'remove' : 'add' }}</span>
                </Button>
            </template>
        </AssetList>

        <Button severity="secondary" outlined @click="isShown = false" class="mt-4">
            <span class="material-symbols-outlined">close</span>
            Close
        </Button>
    </Dialog>
</template>
