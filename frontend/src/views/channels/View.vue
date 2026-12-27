<script setup>
import QuickBreadcrumb from '@/components/QuickBreadcrumb.vue';
import Tier from '@/components/users/Tier.vue';
import api from '@/services/api';
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Duration } from 'luxon';
import RouterIconButton from '@/components/RouterIconButton.vue';
import ChannelInfoPanel from '@/components/channels/ChannelInfoPanel.vue';
import modifyQueryParameter from '@/modules/routerHelpers';
import VideoList from '@/components/videos/VideoList.vue';
import Comments from '@/components/Comments.vue';
import ChannelDescriptionPreset from '@/components/channels/ChannelDescriptionPreset.vue';
import ChannelMembers from '@/components/channels/ChannelMembers.vue';
import { useConfirm } from 'primevue/useconfirm';
import { DEFAULT_TITLE } from '@/router';

const baseBreadcrumb = [
    { icon: "home", url: "/" },
    { icon: "account_circle", url: "/channels", label: "Channels" }
]

const TABS = ["videos", "comments", "members", "description"];

const breadcrumb = ref([...baseBreadcrumb]);

const router = useRouter();
const confirm = useConfirm();

const isLoading = ref(false);
const channel = ref(null);
const currentTab = ref(0);

const loadChannel = async () => {
    isLoading.value = true;

    try {

        const id = router.currentRoute.value.params.id;
        const res = await api.get(`/api/channels/fullinfo/${encodeURIComponent(id)}`);

        channel.value = res.data.channel;

        breadcrumb.value = [...baseBreadcrumb, {
            icon: "account_circle", url: `/channels/view/${encodeURIComponent(channel.value.handle || channel.value.id)}`, label: channel.value.name
        }]

        document.title = `${DEFAULT_TITLE} - ${channel.value.title}`;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const createDuration = (seconds) => {
    return Duration.fromObject({ seconds: seconds || 0 }).shiftTo('hours', 'minutes', 'seconds').toHuman();
}

const deleteChannel = () => {
    confirm.require({
        message: "Deleting a channel cannot be undone!",
        header: "Are you sure?",
        rejectProps: {
            label: "Cancel",
            severity: "secondary",
            outlined: true
        },
        acceptProps: {
            label: "Delete",
            severity: "danger",
        },
        accept: async () => {
            if (!channel.value || !channel.value.id) {
                window?.$emitter?.emit('toast', { severity: "error", msg: "No channel id was found!" });
                return;
            }
            isLoading.value = true;
            try {

                await api.post("/api/channels/delete", {
                    channel: channel.value.id
                })

                router.push({ name: "Channels" });
            } catch (e) {
                window?.$emitter?.emit('toast', { error: e });
            } finally {
                isLoading.value = false;
            }
        }
    })
}

const refreshChannel = async () => {
    isLoading.value = true;
    try {

        await api.post("/api/channels/refresh", {
            channel: channel.value.id
        })

        await loadChannel();

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

watch(() => router.currentRoute.value.params.id, () => {
    loadChannel();
}, { immediate: true })

watch(() => router.currentRoute.value.query.tab, (val) => {
    if (!val) {
        currentTab.value = 0;
    }
    const index = TABS.indexOf(val);
    currentTab.value = Math.max(0, Math.min(index, TABS.length - 1));
}, { immediate: true });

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

                <Tabs lazy :value="currentTab" class="mt-4" @update:value="(e) => modifyQueryParameter(router, 'tab', TABS[e])">
                    <TabList>
                        <Tab :value="0" class="flex items-center">
                            <span class="material-symbols-outlined">videocam</span> Videos <span v-if="channel.videoCount">({{ channel.videoCount.toLocaleString() }})</span>
                        </Tab>
                        <Tab :value="1" class="flex items-center">
                            <span class="material-symbols-outlined">comment</span> Comments <span v-if="channel.commentCount != 0">({{ channel.commentCount.toLocaleString() }})</span>
                        </Tab>
                        <Tab :value="2" class="flex items-center">
                            <span class="material-symbols-outlined">people</span> Members <span v-if="channel.memberCount != 0">({{ channel.memberCount.toLocaleString() }})</span>
                        </Tab>
                        <Tab :value="3" class="flex items-center">
                            <span class="material-symbols-outlined">description</span> Description preset
                        </Tab>
                    </TabList>
                    <TabPanels unstyled>
                        <TabPanel :value="0" class="p-2">
                            <VideoList class="mt-2" :channel="channel.id" />
                        </TabPanel>
                        <TabPanel :value="1" class="p-2">
                            <Comments :target="`C:${channel.id}`" />
                        </TabPanel>
                        <TabPanel :value="2" class="p-2">
                            <ChannelMembers :channel-id="channel.id" />
                        </TabPanel>
                        <TabPanel :value="3" class="p-2">
                            <ChannelDescriptionPreset :channel-id="channel.id" />
                        </TabPanel>
                    </TabPanels>
                </Tabs>

            </main>
            <aside>
                <div class="flex flex-wrap gap-2 mb-3 justify-between">
                    <RouterIconButton :rounded="true" :outlined="true" severity="secondary" :iconOnly="true" icon="link" target="_BLANK" :route="`https://youtube.com/${channel.handle || channel.id}`" :is-external="true" />
                    <RouterIconButton v-tooltip="'Videos'" :rounded="true" :outlined="true" :iconOnly="true" severity="secondary" icon="videocam" :route="`/videos?channel=${encodeURIComponent(channel.id)}`" />
                    <RouterIconButton v-tooltip="'Resources'" :rounded="true" :outlined="true" :iconOnly="true" severity="secondary" icon="videocam" :route="`/resources?channel=${encodeURIComponent(channel.id)}`" />
                    <Button icon-only v-tooltip="'Delete'" rounded outlined severity="danger" v-if="channel.isAuthor" @click="deleteChannel">
                        <span class="material-symbols-outlined">delete</span>
                    </Button>
                    <Button icon-only v-tooltip="'Refresh data'" rounded outlined severity="secondary" v-if="channel.isAuthor" @click="refreshChannel()" :disabled="!channel.canUpdate">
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
