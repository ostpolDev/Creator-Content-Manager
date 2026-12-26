<script setup>
import AssetForm from '@/components/assets/AssetForm.vue';
import AssetList from '@/components/assets/AssetList.vue';
import QuickBreadcrumb from '@/components/QuickBreadcrumb.vue';
import RouterIconButton from '@/components/RouterIconButton.vue';
import { bytesToSize } from '@/modules/helpers';
import api from '@/services/api';
import { onMounted, ref, withDirectives } from 'vue';
import { useRouter } from 'vue-router';

const assetStats = ref({ size: 0, count: 0, success: false });

const router = useRouter();

const isLoadingRandom = ref(false);
const isDownloadingRandom = ref(false);
const isLoadingPlayRandom = ref(false);
const isPlaying = ref(false);

const focus = ref(router.currentRoute.value.query.focus);
const query = ref(router.currentRoute.value.query.q);

const showUploadModal = ref(focus.value == 'add');
const uploadModalHeader = ref("Upload assets");

const breadcrumb = ref([
    { icon: "home", url: "/" },
    { icon: "folder", url: "/assets", label: "Assets" }
])

onMounted(() => {
    loadAssetStats();
})

const loadAssetStats = async () => {
    try {

        const stats = await api.get("/api/assets/stats");
        assetStats.value = stats.data;

    } catch (e) {
        console.error(e);
    }
}

const viewRandom = async () => {

}

const downloadRandom = async () => {

}

const playRandom = async () => {

}

</script>

<template>
    <Dialog v-model:visible="showUploadModal" modal :header="uploadModalHeader" :style="{maxWidth: '50rem', width: '100%'}">
        <AssetForm @uploaded="showUploadModal = false; loadAssetStats()" />
    </Dialog>

    <QuickBreadcrumb v-model="breadcrumb" />

    <h1 class="text-2xl">Assets</h1>
    <Skeleton height="12px" v-if="!assetStats.success" />
    <p class="text-xs text-gray-400" v-else>There are currently {{ assetStats.count.toLocaleString() }} assets registered, totaling <span :title="`${assetStats.size.toLocaleString()} B`">{{ bytesToSize(assetStats.size) }}</span> in size</p>

    <div class="mt-4 flex gap-2">
        <RouterIconButton btn-class="flex-1" severity="secondary" icon="folder" route="/assets/batches" label="Batches" />
        <RouterIconButton btn-class="flex-1" icon="album" route="/assets/batches?type=album" label="Albums" />
        <RouterIconButton btn-class="flex-1" icon="playlist_add" route="/assets/playlists" label="Playlists" />
        <RouterIconButton btn-class="flex-1" icon="shuffle" label="View random" :loading="isLoadingRandom" @click="viewRandom" />
        <RouterIconButton btn-class="flex-1" icon="download" label="Download random" :loading="isDownloadingRandom" @click="downloadRandom" />
        <RouterIconButton btn-class="flex-1" :icon="isPlaying ? 'pause' : 'play_arrow'" label="Play random" :loading="isLoadingPlayRandom" @click="playRandom" />
    </div>

    <Button severity="secondary" @click="showUploadModal = true" fluid class="mt-2">
        <span class="material-symbols-outlined">upload</span>
        Upload new assets
    </Button>

    <h2 class="text-xl mt-8" id="asset-search">Asset search</h2>
    <p class="text-xs text-gray-400">Search through all of the existing assets here.</p>

    <AssetList :has-load-more="true" :limit="50" :filterable="true" :sortable="true" :searchable="true" :autofocus-search="focus == 'search'" :searchParam="query" />
</template>
