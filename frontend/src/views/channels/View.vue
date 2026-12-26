<script setup>
import QuickBreadcrumb from '@/components/QuickBreadcrumb.vue';
import Tier from '@/components/users/Tier.vue';
import api from '@/services/api';
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Duration } from 'luxon';
import RouterIconButton from '@/components/RouterIconButton.vue';
import ChannelInfoPanel from '@/components/channels/ChannelInfoPanel.vue';

const baseBreadcrumb = [
    { icon: "home", url: "/" },
    { icon: "account_circle", url: "/channels", label: "Channels" }
]

const breadcrumb = ref([...baseBreadcrumb]);

const router = useRouter();

const isLoading = ref(false);
const channel = ref(null);

const loadChannel = async () => {
    isLoading.value = true;

    try {

        const id = router.currentRoute.value.params.id;
        const res = await api.get(`/api/channels/fullinfo/${encodeURIComponent(id)}`);

        channel.value = res.data.channel;

        breadcrumb.value = [...baseBreadcrumb, {
            icon: "account_circle", url: `/channels/view/${encodeURIComponent(channel.value.handle || channel.value.id)}`, label: channel.value.name
        }]

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const createDuration = (seconds) => {
    let  a = Duration.fromObject({ seconds: seconds || 0 }).shiftTo('hours', 'minutes', 'seconds').toHuman();
    console.log(a);
    return a;
}

const deleteChannel = () => {

}

const refreshChannel = () => {

}

watch(() => router.currentRoute.value.params.id, () => {
    loadChannel();
}, { immediate: true })

</script>

<template>
    <QuickBreadcrumb v-model="breadcrumb" />

    <div v-if="isLoading || !channel">
        <Skeleton height="auto" style="aspect-ratio: 5 / 1;" class="mb-2" />
        <Skeleton height="24px" class="mb-2" />
        <Skeleton />
    </div>

    <section v-else>
        <div class="headerImage" :style="`background-image: url('${channel.header_image_url}');`">
            <img :src="channel.image_url" class="channelImage" aria-hidden="true">
        </div>

        <div class="mt-15 flex gap-2 flex-wrap justify-evenly items-center mb-10">
            <Tier label="Subscribers" :number="channel.subscribers" />
            <Tier label="Views" :number="channel.views" />
            <Tier label="Videos" :number="channel.settings ? (parseInt(channel.settings.videoCount || 0)) : 0" />
            <Tier label="Registered videos" :number="channel.videoCount" />
            <Tier label="Total duration" :content="createDuration(channel.totalDuration)" :title="(channel.totalDuration || 0).toLocaleString()" />
        </div>

        <div class="wrapper">
            <main>
                <h1 class="text-2xl">{{ channel.name }}</h1>
                <p class="text-xs text-gray-500">{{ channel.handle }}</p>
        
                <pre v-if="channel.description" class="mt-2">{{ channel.description }}</pre>
                <p v-else class="mt-2 text-gray-500">No channel description</p>
            </main>
            <aside>
                <div class="flex flex-wrap gap-2 mb-3 justify-between">
                    <RouterIconButton :rounded="true" :outlined="true" severity="secondary" :iconOnly="true" icon="link" target="_BLANK" :route="`https://youtube.com/${channel.handle || channel.id}`" :is-external="true" />
                    <RouterIconButton v-tooltip="'Videos'" :rounded="true" :outlined="true" :iconOnly="true" severity="secondary" icon="videocam" :route="`/videos?channel=${encodeURIComponent(channel.id)}`" />
                    <RouterIconButton v-tooltip="'Resources'" :rounded="true" :outlined="true" :iconOnly="true" severity="secondary" icon="videocam" :route="`/resources?channel=${encodeURIComponent(channel.id)}`" />
                    <Button icon-only v-tooltip="'Delete'" rounded outlined severity="danger" v-if="channel.isAuthor" @click="deleteChannel()">
                        <span class="material-symbols-outlined">delete</span>
                    </Button>
                    <Button icon-only v-tooltip="'Refresh data'" rounded outlined severity="secondary" v-if="channel.isAuthor" @click="refreshChannel()">
                        <span class="material-symbols-outlined">refresh</span>
                    </Button>
                </div>
                <ChannelInfoPanel :info="channel" />
            </aside>
        </div>

    </section>

</template>

<style scoped>

.headerImage {
    display: block;
    position: relative;
    width: 100%;
    height: auto;
    aspect-ratio: 5 / 1;
    background-position: center;
    background-repeat: no-repeat;
    background-size: cover;
    border-radius: 6px;
}

.channelImage {
    display: block;
    position: absolute;
    bottom: -15%;
    left: 50%;
    max-width: 128px;
    aspect-ratio: 1 / 1;
    border-radius: 50%;
    transform: translateX(-50%);
}

pre {
    white-space: wrap;
}

.wrapper {
    display: grid;
    gap: 1em;
    grid-template-columns: 4fr 1fr;

    > * {
        overflow: hidden;
    }
}

</style>
