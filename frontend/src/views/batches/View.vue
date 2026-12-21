<script setup>
import AssetLicenseInfo from '@/components/assets/AssetLicenseInfo.vue';
import AssetList from '@/components/assets/AssetList.vue';
import BatchEditDialog from '@/components/batches/BatchEditDialog.vue';
import BatchInfoPanel from '@/components/batches/BatchInfoPanel.vue';
import Comments from '@/components/Comments.vue';
import { openPlaylistModal, titleCase } from '@/modules/helpers';
import modifyQueryParameter from '@/modules/routerHelpers';
import api from '@/services/api';
import { useConfirm } from 'primevue/useconfirm';
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';

const res = ref({});
const isLoading = ref(true);

const router = useRouter();
const confirm = useConfirm();

const baseBreadcrumb = [
    { icon: "home", url: "/" },
    { icon: "description", url: "/assets", label: "Assets" },
    { icon: "folder", url: "/assets/batches", label: "Batches" },
];
const home = ref(null);
const breadcrumb = ref([...baseBreadcrumb])

const TABS = ["assets", "description", "comments"];

const currentTabQuery = router.currentRoute.value.query.tab;
const currentFocusQuery = router.currentRoute.value.query.focus;
const currentTab = ref(currentTabQuery ? Math.max(0, TABS.indexOf(currentTabQuery)) : 0);

const showEdit = ref(currentFocusQuery == 'edit');

const loadBatch = async (id) => {
    isLoading.value = true;

    try {

        const response = await api.get(`/api/batches/fullinfo/${encodeURIComponent(id)}`);
        res.value = response.data;

        if (res.value.batchTypes) {
            res.value.batchTypes = res.value.batchTypes.map(x => ({
                label: titleCase(x),
                value: x
            }))
        }

        breadcrumb.value.push({
            icon: "folder", 
            label: res.value.batch.name,
            url: "#"
        });

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const deleteBatch = () => {
    confirm.require({
        message: "Deleting a batch cannot be undone and will delete all the files and data associated with it. Are you sure you want to proceed?",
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
            if (!res.value.batch.id) {
                window?.$emitter?.emit('toast', { severity: "error", msg: "No batch id was found!" });
                return;
            }
            isLoading.value = true;
            try {

                await api.post("/api/batches/delete", {
                    batch: res.value.batch.id
                })

                router.push({ name: "Batches" });
            } catch (e) {
                window?.$emitter?.emit('toast', { error: e });
            } finally {
                isLoading.value = false;
            }
        }
    })
}

watch(() => router.currentRoute.value.params.id, (newId) => {
    loadBatch(newId);
}, { immediate: true })


watch(() => router.currentRoute.value.query.tab, (val) => {
    const index = TABS.indexOf(val);
    currentTab.value = Math.max(0, Math.min(index, TABS.length - 1));
})

</script>

<template>

    <BatchEditDialog v-if="res.isAuthor" v-model:visible="showEdit" :batch="res.batch" :batch-types="res.batchTypes" />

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

    <div v-if="isLoading || !res">
        <Skeleton height="24px" class="mb-2" />
        <Skeleton />
    </div>

    <div class="wrapper" v-else>
        <section>
            <h1 class="text-2xl">{{ res.batch.name }}</h1>
            <p class="text-xs"><span style="text-transform: capitalize;">{{ res.batch.type }}</span> with {{ (res.batch.asset_count || 0).toLocaleString() }} asset{{ res.batch.asset_count != 1 ? 's' : '' }}</p>
    
            <div class="flex items-center gap-1 my-4" v-if="res.asset && res.asset.tags">
                <span class="material-symbols-outlined">tag</span>
                <Tag severity="secondary" v-for="tag in res.asset.tags.split(',').map(x => x.trim())">
                    <RouterLink :to="`/assets?q=${encodeURIComponent(tag)}#asset-search`">{{ tag }}</RouterLink>
                </Tag>
            </div>
    
            <Tabs lazy :value="currentTab" class="mt-4" @update:value="(e) => modifyQueryParameter(router, 'tab', TABS[e])">
                <TabList>
                    <Tab :value="0" class="flex items-center">
                        <span class="material-symbols-outlined">description</span> Assets ({{ res.batch.asset_count.toLocaleString() }})
                    </Tab>
                    <Tab :value="1" class="flex items-center">
                        <span class="material-symbols-outlined">description</span> Description
                    </Tab>
                    <Tab :value="2" class="flex items-center">
                        <span class="material-symbols-outlined">comment</span> Comments <span v-if="res.commentCount > 0">({{ res.commentCount.toLocaleString() }})</span>
                    </Tab>
                </TabList>
                <TabPanels unstyled>
                    <TabPanel :value="0" class="p-2">
                        <AssetList :has-load-more="true" :limit="50" :filterable="true" :sortable="true" :searchable="true" :batch="res.batch.id" />
                    </TabPanel>
                    <TabPanel :value="1" class="p-2">
                        <pre class="mt-1" v-if="res.asset.rendered_description" v-html="res.asset.rendered_description" />
                        <p class="text-gray-500 mt-1" v-else>No description</p>
                        <Panel header="Legal information" class="mt-4" v-if="res.asset.legal_information">
                            <p>{{ res.asset.legal_information }}</p>
                        </Panel>
                        <AssetLicenseInfo :asset="res.asset" :license-types="res.licenseTypes" />
                        <RouterLink :to="`/assets/view/${encodeURIComponent(res.asset.id)}`" v-if="res.asset" class="text-xs text-gray-500 mt-4 block w-fit">
                            {{ res.asset.id }}
                        </RouterLink>
                    </TabPanel>
                    <TabPanel :value="2" class="p-2">
                        <Comments :target="`B:${res.batch.id}`" />
                    </TabPanel>
                </TabPanels>
            </Tabs>
    
        </section>
        <aside>
            <div class="flex flex-wrap gap-2 mb-2 justify-between">
                <Button icon-only v-tooltip="'Edit'" rounded outlined severity="secondary" v-if="res.isAuthor" @click="showEdit = !showEdit">
                    <span class="material-symbols-outlined">edit</span>
                </Button>
                <RouterIconButton v-tooltip="'Download'" :rounded="true" :outlined="true" severity="secondary" icon="download" :route="`/api/batches/download/${encodeURIComponent(res.batch.id)}`" :is-external="true" />
                <RouterIconButton v-if="res.asset.source" target="_BLANK" v-tooltip="'Open source'" :rounded="true" :outlined="true" severity="secondary" icon="link" :route="res.asset.source" />
                <Button icon-only v-tooltip="'Add to playlist'" rounded outlined severity="secondary" @click="openPlaylistModal(res.batch.id, 'batch')">
                    <span class="material-symbols-outlined">playlist_add</span>
                </Button>
                <Button icon-only v-tooltip="'Delete'" rounded outlined severity="danger" v-if="res.isAuthor" @click="deleteBatch()">
                    <span class="material-symbols-outlined">delete</span>
                </Button>
            </div>
            <img v-if="res.batch.type == 'album' && res.batch.image_url" :src="`/api/batches/cover/${encodeURIComponent(res.batch.id)}`" :alt="`${res.batch.name} album cover`" class="block max-w-full aspect-square rounded-xs my-2" />
            <BatchInfoPanel :info="res" header="Batch information" />
        </aside>
    </div>
</template>

<style scoped>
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
