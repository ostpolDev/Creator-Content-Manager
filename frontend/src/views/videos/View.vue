<script setup>
import AssetList from '@/components/assets/AssetList.vue';
import Comments from '@/components/Comments.vue';
import QuickBreadcrumb from '@/components/QuickBreadcrumb.vue';
import AddAssetDialog from '@/components/videos/AddAssetDialog.vue';
import AddVideoDialog from '@/components/videos/AddVideoDialog.vue';
import VideoInfoPanel from '@/components/videos/VideoInfoPanel.vue';
import modifyQueryParameter from '@/modules/routerHelpers';
import { DEFAULT_TITLE } from '@/router';
import api from '@/services/api';
import { useConfirm } from 'primevue/useconfirm';
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const confirm = useConfirm();

const video = ref(null);
const isLoading = ref(true);

const TABS = ["description", "assets", "comments", "game"];
const currentTab = ref(0);

const baseBreadcrumb = [
    { icon: "home", url: "/" },
    { icon: "videocam", url: "/videos", label: "Videos" }
]

const breadcrumb = ref([...baseBreadcrumb]);
const showAddAssets = ref(false);
const showVideoEdit = ref(false);

const loadVideo = async () => {
    isLoading.value = true;

    try {

        const res = await api.get(`/api/videos/fullinfo/${encodeURIComponent(router.currentRoute.value.params.id)}`);
        video.value = res.data.video;

        breadcrumb.value = [
            { icon: "home", url: "/" },
            { icon: "account_circle", url: "/channels", label: "Channels" },
            { icon: "account_circle", url: `/channels/view/${encodeURIComponent(video.value.channel)}`, label: video.value.channel_name },
            { icon: "videocam", url: "/videos", label: "Videos" },
            { icon: "videocam", url: `/videos/view/${encodeURIComponent(video.value.id)}`, label: video.value.title }
        ]

        document.title = `${DEFAULT_TITLE} - ${video.value.title}`;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const removeAsset = async (id) => {
    try {

        await api.post("/api/videos/modifyAsset", {
            video: video.value.id,
            mode: "remove",
            asset: id
        })

        window.$emitter.emit('refresh_assets', "video-assets")

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    }
}

const refreshVideo = async () => {
    isLoading.value = true;
    try {

        await api.post("/api/videos/refresh", { id: video.value.id });
        loadVideo();

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
        isLoading.value = false;
    }
}

const deleteVideo = () => {
    confirm.require({
        message: "Deleting a video cannot be undone!",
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
            if (!video.value || !video.value.id) {
                window?.$emitter?.emit('toast', { severity: "error", msg: "No video id was found!" });
                return;
            }
            isLoading.value = true;
            try {

                await api.post("/api/videos/delete", {
                    video: video.value.id
                })

                router.push({ name: "Videos" });
            } catch (e) {
                window?.$emitter?.emit('toast', { error: e });
            } finally {
                isLoading.value = false;
            }
        }
    })
}

watch(() => router.currentRoute.value.params.id, () => {
    loadVideo();
}, { immediate: true })

watch(() => router.currentRoute.value.query.tab, (val) => {
    const i = TABS.indexOf(val);
    currentTab.value = Math.max(0, Math.min(i, TABS.length - 1));
}, { immediate: true });

</script>

<template>
    <QuickBreadcrumb v-model="breadcrumb" />
    
    <div v-if="isLoading || !video">
        <Skeleton height="24px" class="mb-2" />
        <Skeleton />
    </div>

    <section v-else class="wrapper">
        <AddVideoDialog v-model:visible="showVideoEdit" v-model:video="video" />

        <section>
            <h1 class="text-2xl">{{ video.title }}</h1>
            <p class="text-xs text-gray-500" v-if="video.members">
            <p v-if="video.members.findIndex(x => x.isStarring) != -1">Starring: <span class="links">
                    <RouterLink v-for="member in video.members.filter(x => x.isStarring)"
                        :to="`/users/view/${encodeURIComponent(member.username)}`" :key="member.id">
                        {{ member.display_name }}</RouterLink>
                </span></p>
            <p v-if="video.members.findIndex(x => x.isEditor) != -1">Edited by: <span class="links">
                    <RouterLink v-for="member in video.members.filter(x => x.isEditor)"
                        :to="`/users/view/${encodeURIComponent(member.username)}`" :key="member.id">
                        {{ member.display_name }}</RouterLink>
                </span></p>
            </p>

            <div v-if="video.youtube_id">
                <iframe class="my-4 w-full h-auto aspect-video" :src="`https://youtube.com/embed/${encodeURIComponent(video.youtube_id)}`" frameborder="0"></iframe>
    
                <div class="flex gap-2 flex-wrap justify-evenly items-center mb-10">
                    <Tier label="Views" :number="video.views" />
                    <Tier label="Likes" :number="video.likes" />
                    <Tier label="Comments" :number="video.comments" />
                </div>

            </div>

            <Tabs lazy :value="currentTab" @update:value="(e) => modifyQueryParameter(router, 'tab', TABS[e])">
                <TabList>
                    <Tab :value="0" class="flex items-center">
                        <span class="material-symbols-outlined">description</span> Description
                    </Tab>
                    <Tab :value="1" class="flex items-center">
                        <span class="material-symbols-outlined">folder</span> Assets <span v-if="video.assetCount != 0">({{ video.assetCount.toLocaleString() }})</span>
                    </Tab>
                    <Tab :value="2" class="flex items-center">
                        <span class="material-symbols-outlined">comment</span> Comments <span v-if="video.assetCount != 0">({{ video.commentCount.toLocaleString() }})</span>
                    </Tab>
                    <Tab :value="3" class="flex items-center">
                        <span class="material-symbols-outlined">sports_esports</span> Game
                    </Tab>
                </TabList>
                <TabPanels unstyled>
                    <TabPanel :value="0" class="p-2">
                        <p v-if="!video.rendered_description" class="text-gray-500">This video does not have a description</p>
                        <pre v-else style="white-space: wrap;" v-html="video.rendered_description" />

                        <div class="flex items-center gap-2 mt-4 flex-wrap" v-if="video.tags">
                            <span class="material-symbols-outlined">tag</span>
                            <Tag severity="secondary" v-for="tag in video.tags.split(',').map(x => x.trim())">
                                {{ tag }}
                            </Tag>
                        </div>
                    </TabPanel>
                    <TabPanel :value="1" class="p-2">
                        <AddAssetDialog v-model:visible="showAddAssets" :video-id="video.id" />
                        <Button outlined class="my-2" @click="showAddAssets = !showAddAssets">
                            <span class="material-symbols-outlined">add</span>
                            Add assets
                        </Button>
                        <AssetList :has-load-more="true" :limit="50" :filterable="true" :sortable="true" :searchable="true" :video="video.id" uid="video-assets">
                            <template #actions="{ asset }">
                                <Button icon-only size="small" severity="secondary" outlined @click="removeAsset(asset.id)" v-tooltip="'Remove from video'">
                                    <span class="material-symbols-outlined">remove</span>
                                </Button>
                            </template>
                        </AssetList>
                    </TabPanel>
                    <TabPanel :value="2" class="p-2">
                        <Comments :target="`V:${video.id}`" />
                    </TabPanel>
                    <TabPanel :value="3" class="p-2">
                        <p>GAME</p>
                    </TabPanel>
                </TabPanels>
            </Tabs>

        </section>
        <aside>
            <div class="flex flex-wrap gap-2 mb-3 justify-between">
                <RouterIconButton v-if="video.youtube_id" :rounded="true" :outlined="true" severity="secondary" :iconOnly="true" icon="link" target="_BLANK" :route="`https://youtube.com/watch?v=${video.youtube_id}`" :is-external="true" />
                <RouterIconButton :rounded="true" :outlined="true" severity="secondary" :iconOnly="true" icon="folder" :route="`/channels/view/${encodeURIComponent(video.channel)}`" :is-external="true" />
                <Button icon-only rounded outlined severity="danger" v-if="video.isAuthor" @click="deleteVideo">
                    <span class="material-symbols-outlined">delete</span>
                </Button>
                <Button icon-only v-tooltip="'Refresh data'" rounded outlined severity="secondary" v-if="video.isAuthor" @click="refreshVideo()" :disabled="!video.canUpdate">
                    <span class="material-symbols-outlined">refresh</span>
                </Button>
                <Button icon-only v-tooltip="'Edit'" rounded outlined severity="secondary" v-if="video.isAuthor" @click="showVideoEdit = !showVideoEdit">
                    <span class="material-symbols-outlined">edit</span>
                </Button>
            </div>
            <VideoInfoPanel :video="video" />
        </aside>
    </section>
</template>

<style scoped>
.links > *:not(:last-child)::after {
    content: ", ";
}
.links > a:hover {
    text-decoration: underline;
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
