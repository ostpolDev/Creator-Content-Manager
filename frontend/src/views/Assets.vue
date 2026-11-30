<script setup>
import AssetList from '@/components/AssetList.vue';
import bytesToSize from '@/modules/helpers';
import api from '@/services/api';
import { onMounted, ref } from 'vue';

const assetStats = ref({ size: 0, count: 0, success: false });

const isLoadingRandom = ref(false);
const isDownloadingRandom = ref(false);
const isLoadingPlayRandom = ref(false);
const isPlaying = ref(false);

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
    <h1 class="text-2xl">Assets</h1>
    <Skeleton height="12px" v-if="!assetStats.success" />
    <p class="text-xs text-gray-400" v-else>There are currently {{ assetStats.count.toLocaleString() }} assets registered, totaling <span :title="`${assetStats.size.toLocaleString()} B`">{{ bytesToSize(assetStats.size) }}</span> in size</p>

    <div class="mt-4 flex gap-2">
        <Button severity="secondary" as-child v-slot="slotProps">
            <RouterLink :to="'/assets/batches'" :class="`${slotProps.class} flex-1`">
                <span class="material-symbols-outlined">folder</span>
                Batches
            </RouterLink>
        </Button>
        <Button severity="secondary" as-child v-slot="slotProps">
            <RouterLink :to="'/assets/batches?type=album'" :class="`${slotProps.class} flex-1`">
                <span class="material-symbols-outlined">album</span>
                Albums
            </RouterLink>
        </Button>
        <Button severity="secondary" as-child v-slot="slotProps">
            <RouterLink :to="'/assets/playlists'" :class="`${slotProps.class} flex-1`">
                <span class="material-symbols-outlined">playlist_add</span>
                Playlists
            </RouterLink>
        </Button>
        <Button severity="secondary" as-child v-slot="slotProps" :disabled="isLoadingRandom" @click="viewRandom">
            <RouterLink :to="'/assets/random'" :class="`${slotProps.class} flex-1`">
                <span class="material-symbols-outlined animate-spin" v-if="isLoadingRandom">progress_activity</span>
                <span class="material-symbols-outlined" v-else>shuffle</span>
                View random
            </RouterLink>
        </Button>
        <Button severity="secondary" as-child v-slot="slotProps" :disabled="isDownloadingRandom" @click="downloadRandom">
            <RouterLink :to="'/assets/random'" :class="`${slotProps.class} flex-1`" @click="">
                <span class="material-symbols-outlined animate-spin" v-if="isDownloadingRandom">progress_activity</span>
                <span class="material-symbols-outlined" v-else>download</span>
                Download random
            </RouterLink>
        </Button>
        <Button severity="secondary" as-child v-slot="slotProps" :disabled="isLoadingPlayRandom" @click="playRandom">
            <RouterLink :to="'/assets/random'" :class="`${slotProps.class} flex-1`" @click="">
                <span class="material-symbols-outlined animate-spin" v-if="isLoadingPlayRandom">progress_activity</span>
                <span class="material-symbols-outlined" v-else>{{ isPlaying ? 'pause' : 'play_arrow' }}</span>
                Play random
            </RouterLink>
        </Button>
    </div>

    <Button severity="secondary" @click="uploadAssets" fluid class="mt-2">
        <span class="material-symbols-outlined">upload</span>
        Upload new assets
    </Button>

    <h2 class="text-xl mt-8">Asset search</h2>
    <p class="text-xs text-gray-400">Search through all of the existing assets here.</p>

    <AssetList :has-load-more="true" :limit="50" :filterable="true" :sortable="true" :searchable="true" />
</template>
