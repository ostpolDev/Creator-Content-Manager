<script setup>
import { toParams } from '@/modules/helpers';
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';

const isShown = ref(false);
const isLoading = ref(false);
const assetInfo = ref({});
const playlists = ref([]);
const search = ref("");
const searchQuery = ref({ skip: 0, limit: 25, q: "", exclusive: false, asset: "" });
const reachedEnd = ref(false);

const showModal = async (id) => {
    isLoading.value = true;
    isShown.value = true;

    try {

        const res = await api.get(`/api/assets/info/${encodeURIComponent(id)}?type=none`);
        assetInfo.value = res.data.asset;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const performSearch = async (append) => {
    isLoading.value = true;

    try {

        const params = toParams(searchQuery.value);
        const res = await api.get(`/api/assets/playlists/list?${params.toString()}`);

        console.log(res);
        
        playlists.value = res.data.playlists;
        reachedEnd.value = res.data.reachedEnd;
        searchQuery.value.skip = playlists.value.length;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const modifyAsset = async (mode, playlist_id) => {
    if (isLoading.value || !searchQuery.value.asset) return;
    isLoading.value = true;

    try {

        const res = await api.post("/api/assets/playlists/modifyAssets", {
            mode,
            assets: searchQuery.value.asset,
            playlist: playlist_id
        })

        window?.$emitter?.emit('refresh_playlists');

        const index = playlists.value.findIndex(x => x.id == playlist_id);
        if (index !== -1) {
            playlists.value[index].is_included = mode == 'add';
        }

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

let searchTimeout;

watch(search, () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        searchQuery.value.skip = 0;
        searchQuery.value.q = search.value;
        performSearch();
    }, 500);
})

onMounted(() => {
    window.$emitter.on("asset_playlist_dialogue", async (asset_id) => {
        searchQuery.value.asset = asset_id;
        searchQuery.value.skip = 0;
        searchQuery.value.q = "";
        search.value = "";
        await showModal(asset_id);
        await performSearch();
    })
    window.$emitter.on("asset_playlist_dialogue_close", () => {
        isShown.value = false;
    })
})

</script>

<template>
    <Dialog v-model:visible="isShown" modal header="Add asset to playlist">
        <Skeleton v-if="isLoading" height="16px" />
        <div v-else>
            <p>Select a playlist to add "<strong>{{ assetInfo.name }}</strong>" to.</p>
        </div>

        <div class="flex gap-2 items-center justify-end">
            <IconField>
                <InputIcon>
                    <span class="material-symbols-outlined">search</span>
                </InputIcon>
                <InputText v-model="search" size="small" placeholder="Search..." />
                <InputIcon class="cursor-pointer" @click="search = ''">
                    <span class="material-symbols-outlined">close</span>
                </InputIcon>
            </IconField>
            <Button severity="secondary" icon-only size="small" @click="performSearch(false)">
                <span class="material-symbols-outlined">refresh</span>
            </Button>
        </div>
        <DataTable :value="playlists" :loading="isLoading" lazy table-style="min-width: 50rem" data-key="id" class="my-2">
            <Column header="Name" field="title" />
            <Column header="Action">
                <template #body="column">
                    <div class="flex gap-2 items-center">
                        <Button severity="secondary" icon-only outlined @click="modifyAsset(column.data.is_included ? 'remove' : 'add', column.data.id)">
                            <span class="material-symbols-outlined">{{ column.data.is_included ? 'remove' : 'add' }}</span>
                        </Button>
                    </div>
                </template>
            </Column>

            <template #empty>
                <p>No playlists found</p>
            </template>

            <template #footer>
                <Button severity="secondary" :disabled="isLoading" @click="performSearch(false)" v-if="!reachedEnd">
                    <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                    <span class="material-symbols-outlined" v-else>cached</span>
                    {{ isLoading ? 'Loading...' : 'Load more' }}
                </Button>
                <span v-else class="text-gray-400 text-xs">End reached</span>
            </template>
        </DataTable>

        <Button severity="secondary" @click="isShown = false" class="mt-4">
            <span class="material-symbols-outlined">close</span>
            Close
        </Button>
    </Dialog>
</template>
