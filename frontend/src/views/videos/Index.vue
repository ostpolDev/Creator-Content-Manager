<script setup>
import QuickBreadcrumb from '@/components/QuickBreadcrumb.vue';
import RouterIconButton from '@/components/RouterIconButton.vue';
import AddVideoDialog from '@/components/videos/AddVideoDialog.vue';
import VideoList from '@/components/videos/VideoList.vue';
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const channel = ref("");
const videoCount = ref(-1);
const showAddVideo = ref(false);

const breadcrumb = ref([
    { icon: "home", url: "/" },
    { icon: "videocam", url: "/videos", label: "Videos" }
])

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

watch(() => router.currentRoute.value.query.focus, (val) => {
    showAddVideo.value = val == 'add';
}, { immediate: true })

</script>

<template>
    <AddVideoDialog v-model:visible="showAddVideo" @created="(id) => router.push(`/videos/view/${encodeURIComponent(id)}`)" />

    <QuickBreadcrumb v-model="breadcrumb" />

    <h1 class="text-2xl">Videos</h1>
    <Skeleton height="12px" v-if="videoCount < 0" />
    <p class="text-xs text-gray-400" v-else>There are <span :title="videoCount">{{ videoCount.toLocaleString() }}</span> video{{ videoCount != 1 ? 's' : '' }} registered across your channels.</p>

    <div class="my-4 flex gap-2">
        <Button outlined @click="showAddVideo = !showAddVideo">
            <span class="material-symbols-outlined">add</span>
            Add a new video
        </Button>
        <RouterIconButton outlined severity="secondary" icon="calendar_month" label="Release schedule" route="/videos/calendar" />
    </div>

    <VideoList :channel="channel" :has-channel-select="true" />
</template>
