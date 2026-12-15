<script setup>
import AssetInfoPanel from '@/components/assets/AssetInfoPanel.vue';
import AssetNotes from '@/components/assets/AssetNotes.vue';
import AssetPlaylists from '@/components/assets/AssetPlaylists.vue';
import AssetReferences from '@/components/assets/AssetReferences.vue';
import Comments from '@/components/Comments.vue';
import RouterIconButton from '@/components/RouterIconButton.vue';
import VideoList from '@/components/VideoList.vue';
import { openPlaylistModal, toURL } from '@/modules/helpers';
import modifyQueryParameter from '@/modules/routerHelpers';
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const router = useRouter();
const route = useRoute();

const res = ref(null);
const isLoading = ref(true);

const liked = ref({ isLiked: false, loading: true });

const baseBreadcrumb = [
    { icon: "home", url: "/" },
    { icon: "description", url: "/assets", label: "Assets" },
];

const breadcrumb = ref([...baseBreadcrumb])
const home = ref(null);
const getURL = ref("");

const fileContentState = ref("loading");
const fileContent = ref(null);
const fileContentType = ref("text");

const TABS = ["videos", "comments", "references", "playlists", "notes"];

const currentTabQuery = router.currentRoute.value.query.tab;
const currentTab = ref(currentTabQuery ? Math.max(0, TABS.indexOf(currentTabQuery)) : 0);

const loadAsset = async (id) => {
    isLoading.value = true;
    breadcrumb.value = [...baseBreadcrumb];

    try {

        const response = await api.get(`/api/assets/fullinfo/${encodeURIComponent(id)}`);
        res.value = response.data;

        if (response.data.asset.batch != response.data.asset.batch_name) { // Custom batch
            breadcrumb.value.push(
                {icon: "folder", label: "Batches", url: "/assets/batches"},
                {icon: "folder", label: response.data.asset.batch_name, url: `/assets/batches/view/${encodeURIComponent(response.data.asset.batch)}`},
            )
        }

        breadcrumb.value.push(
            { icon: "description", label: response.data.asset.name, url: `/assets/view/${encodeURIComponent(response.data.asset.id)}` }
        )

        getURL.value = toURL(`api/assets/get/${encodeURIComponent(res.value.asset.id)}`);  

        if (response.data.asset.type == "text") {
            loadFileContent();
        }

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const checkLiked = async () => {
    if (!res.value.asset || !res.value.asset.id) return;

    liked.value.loading = true;

    try {

        const response = await api.get(`/api/assets/isLiked/${encodeURIComponent(res.value.asset.id)}`);
        liked.value.isLiked = response.data.isLiked;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        liked.value.loading = false;
    }
}

const toggleLiked = async () => {
    if (!res.value.asset || !res.value.asset.id) return;

    liked.value.loading = true;
    
    try {

        const response = await api.post("/api/assets/like", { asset: res.value.asset.id });
        liked.value.isLiked = response.data.isLiked;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        liked.value.loading = false;
    }
}

const loadData = async () => {
    await loadAsset(router.currentRoute.value.params.id);
    checkLiked();
}

const loadFileContent = async () => {
    try {
        const info = await api.get(`/api/assets/info/${res.value.asset.id}?type=content`);
        
        if (info.data.success) {
            fileContent.value = info.data.content;
            fileContentType.value = "text";
        } else if (info.data.type == "embed") {
            fileContent.value = `/api/assets/get/${encodeURIComponent(res.value.asset.id)}`;
            fileContentType.value = "embed";
        }
        
        fileContentState.value = "success";
    } catch (e) {
        fileContentState.value = "failed";
        window?.$emitter?.emit('toast', { error: e });
    }
}

watch(() => route.params.id, () => {
    loadData();
}, { immediate: true });

</script>

<template>
    <div v-if="isLoading || !res">
        <Skeleton height="24px" class="mb-2" />
        <Skeleton />
    </div>

    <Breadcrumb :home="home" :model="breadcrumb" class="mb-4">
        <template #item="{ item, icon, label }">
            <span v-if="item.current" class="p-breadcrumb-item-link cursor-pointer">{{ label }}</span>
            <RouterLink v-else-if="icon && !label" class="p-breadcrumb-item-link cursor-pointer" :to="item.url">
                <span class="material-symbols-outlined">{{ icon }}</span>
            </RouterLink>
            <RouterLink v-else class="p-breadcrumb-item-link cursor-pointer" :to="item.url">
                <span class="material-symbols-outlined" v-if="icon">{{ icon }}</span>
                {{ label }}
            </RouterLink>
        </template>
    </Breadcrumb>

    <section v-if="!isLoading && res" class="wrapper">
        <section>
            <h1 class="text-2xl">{{ res.asset.name }}</h1>
            <p class="text-xs" style="text-transform: capitalize;">{{ res.asset.type }}</p>

            <audio v-if="res.asset.type == 'music' || res.asset.type == 'soundEffect'" :src="getURL" class="block w-full mb-4" controls />
            <a v-else-if="res.asset.type == 'image'" :href="getURL" class="block">
                <img class="assetImage" :src="getURL" :alt="res.asset.name">
            </a>
            <video v-else-if="res.asset.type == 'video'" :src="getURL" class="block mx-auto max-w-full max-h-[25dvh]"></video>
            <Panel header="Content" v-else-if="res.asset.type == 'text'" class="mt-4">
                <Skeleton v-if="fileContentState == 'loading'" />
                <Message severity="error" v-else-if="fileContentState == 'failed'">Failed to load file contents</Message>
                <div v-else-if="fileContentState == 'success'">
                    <pre v-if="fileContentType == 'text' && fileContent" v-html="fileContent" />
                    <iframe v-else-if="fileContent && fileContentType == 'embed'" :src="fileContent" frameborder="0" />
                    <p class="text-gray-500" v-else>No file contents</p>
                </div>
            </Panel>

            <pre class="my-4" v-if="res.asset.rendered_description" v-html="res.asset.rendered_description" />

            <div class="flex items-center gap-1" v-if="res.asset.tags || res.asset.videos || res.asset.streams || res.asset.nsfw">
                <span class="material-symbols-outlined">tag</span>
                <Tag v-if="res.asset.tags" severity="secondary" v-for="tag in res.asset.tags.split(',').map(x => x.trim())">
                    <RouterLink :to="`/assets?q=${encodeURIComponent(tag)}#asset-search`">{{ tag }}</RouterLink>
                </Tag>
                <Tag severity="secondary" v-if="res.asset.videos">Allowed on YouTube</Tag>
                <Tag severity="secondary" v-if="res.asset.streams">Allowed on Twitch</Tag>
                <Tag severity="danger" v-if="res.asset.nsfw">NSFW</Tag>
            </div>

            <Panel header="Legal information" class="mt-4" v-if="res.asset.legal_information">
                <p>{{ res.asset.legal_information }}</p>
            </Panel>

            <Panel v-if="res.asset.license && res.asset.license != 'None'" header="License information" class="mt-4">
                <div class="licenseLayout">
                    <img :src="res.licenseTypes[res.asset.license].icon" :alt="res.asset.license">
                    <div>
                        <p class="mb-1"><strong>{{ res.asset.license }}</strong></p>
                        <p>{{ res.licenseTypes[res.asset.license].msg || "" }}</p>
                        <p v-if="res.licenseTypes[res.asset.license].url">
                            <a :href="res.licenseTypes[res.asset.license].url" target="_BLANK" class="underline">Learn more</a>
                        </p>
                    </div>
                </div>
            </Panel>

            <Tabs lazy :value="currentTab" class="mt-4" @update:value="(e) => modifyQueryParameter(router, 'tab', TABS[e])">
                <TabList>
                    <Tab :value="0" class="flex items-center">
                        <span class="material-symbols-outlined">videocam</span> Videos <span v-if="res.numbers.videoCount != '0'">({{ parseInt(res.numbers.videoCount).toLocaleString() }})</span>
                    </Tab>
                    <Tab :value="1" class="flex items-center">
                        <span class="material-symbols-outlined">comment</span> Comments <span v-if="res.numbers.commentCount != '0'">({{ parseInt(res.numbers.commentCount).toLocaleString() }})</span>
                    </Tab>
                    <Tab :value="2" class="flex items-center">
                        <span class="material-symbols-outlined">link</span> References <span v-if="res.numbers.referenceCount != '0'">({{ parseInt(res.numbers.referenceCount).toLocaleString() }})</span>
                    </Tab>
                    <Tab :value="3" class="flex items-center">
                        <span class="material-symbols-outlined">playlist_add</span> Playlists <span v-if="res.numbers.playlistCount != '0'">({{ parseInt(res.numbers.playlistCount).toLocaleString() }})</span>
                    </Tab>
                    <Tab :value="4" class="flex items-center">
                        <span class="material-symbols-outlined">note_stack</span> Notes <span v-if="res.numbers.noteCount != '0'">({{ parseInt(res.numbers.noteCount).toLocaleString() }})</span>
                    </Tab>
                </TabList>
                <TabPanels unstyled>
                    <TabPanel :value="0" class="p-2">
                        <VideoList :asset="res.asset.id" :channels="res.channels" :has-channel-select="true" />
                    </TabPanel>
                    <TabPanel :value="1" class="p-2">
                        <Comments :target="`A:${res.asset.id}`" />
                    </TabPanel>
                    <TabPanel :value="2" class="p-2">
                        <AssetReferences :asset="res.asset.id" />
                    </TabPanel>
                    <TabPanel :value="3" class="p-2">
                        <AssetPlaylists :asset="res.asset.id" />
                    </TabPanel>
                    <TabPanel :value="4" class="p-2">
                        <AssetNotes :asset="res.asset.id" />
                    </TabPanel>
                </TabPanels>
            </Tabs>
            
        </section>
        <aside>
            <div class="flex flex-wrap gap-2 mb-2 justify-between">
                <Button icon-only v-tooltip="'Edit'" rounded outlined severity="secondary" v-if="res.isAuthor">
                    <span class="material-symbols-outlined">edit</span>
                </Button>
                <RouterIconButton v-tooltip="'Download'" :rounded="true" :outlined="true" severity="secondary" icon="download" :route="`/api/assets/download/${encodeURIComponent(res.asset.id)}`" :is-external="true" />
                <Button icon-only v-tooltip="'Favorite'" rounded :outlined="!liked.isLiked" :severity="liked.isLiked ? 'contrast' : 'secondary'" :disabled="liked.loading" @click="toggleLiked">
                    <span class="material-symbols-outlined animate-spin" v-if="liked.loading">progress_activity</span>
                    <span class="material-symbols-outlined" v-else>{{ liked.isLiked ? 'star_shine' : 'star' }}</span>
                </Button>
                <RouterIconButton v-if="res.asset.source" target="_BLANK" v-tooltip="'Open source'" :rounded="true" :outlined="true" severity="secondary" icon="link" :route="res.asset.source" />
                <Button icon-only v-tooltip="'Add to playlist'" rounded outlined severity="secondary" @click="openPlaylistModal(res.asset.id)">
                    <span class="material-symbols-outlined">playlist_add</span>
                </Button>
                <Button icon-only v-tooltip="'Delete'" rounded outlined severity="danger" v-if="res.isAuthor">
                    <span class="material-symbols-outlined">delete</span>
                </Button>
            </div>
            <AssetInfoPanel :info="res" />
        </aside>
    </section>
    <!-- <BlockUI :blocked="isLoading || !asset">
        <pre>{{ JSON.stringify(asset, null, '\t') }}</pre>
    </BlockUI> -->
</template>

<style scoped>
.wrapper {
    display: grid;
    gap: 1em;
    grid-template-columns: 4fr 1fr;

    > * {
        overflow: hidden;
    }
}

pre {
    white-space: wrap;
}

img.assetImage {
    max-height: 400px;
    width: auto;
    height: 100%;
    display: block;
    margin-inline: auto;
}

.licenseLayout {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 15px;
    align-items: center;
}

iframe {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 9;
}
</style>

<style>

pre ul {
    list-style: disc !important;
    padding-left: 2ch;
}

</style>
