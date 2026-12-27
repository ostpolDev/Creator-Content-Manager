<script setup>
import VideoList from '@/components/VideoList.vue';
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const channel = ref("");
const videoCount = ref(-1);

const loadVideoCount = async () => {
    try {

        const res = await api.get("/api/videos/count");
        videoCount.value = res.data.count;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    }
}

onMounted(() => {
    loadVideoCount();
})

watch(() => router.currentRoute.value.query.channel, (val) => {
    channel.value = val;
}, { immediate: true })

</script>

<template>
    <h1 class="text-2xl">Videos</h1>
    <Skeleton height="12px" v-if="videoCount < 0" />
    <p class="text-xs text-gray-400" v-else>There are <span :title="videoCount">{{ videoCount.toLocaleString() }}</span> video{{ videoCount != 1 ? 's' : '' }} registered across your channels.</p>

    <div class="my-4"></div>

    <VideoList :channel="channel" :has-channel-select="true" />
</template>
