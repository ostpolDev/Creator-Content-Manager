<script setup>
import { openPlaylistModal, toParams } from '@/modules/helpers';
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';
import RouterIconButton from '../RouterIconButton.vue';

const { asset } = defineProps({ asset: { required: true } });

const playlists = ref([]);
const isLoading = ref(true);
const reachedEnd = ref(false);
const search = ref("");

const searchParams = ref({ q: "", limit: 25, skip: 0, asset, exclusive: true });

const performSearch = async (append) => {

    isLoading.value = true;
    reachedEnd.value = false;

    try {

        const params = toParams(searchParams.value);
        const res = await api.get(`/api/assets/playlists/list?${params.toString()}`);

        if (append) {
            playlists.value.push(...res.data.playlists);
        } else {
            playlists.value = res.data.playlists;
        }

        reachedEnd.value = res.data.reachedEnd;
        searchParams.value.skip = playlists.value.length;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
    
}

const removeFromPlaylist = async (id) => {
    isLoading.value = true;

    try {
        
        await api.post("/api/assets/playlists/modifyAssets", {
            playlist: id,
            assets: asset,
            mode: "remove"
        })

        const index = playlists.value.findIndex(x => x.id == id);
        if (index != -1) {
            playlists.value.splice(index, 1);
        }

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    performSearch();

    window?.$emitter?.on('refresh_playlists', () => {
        searchParams.value.skip = 0;
        performSearch();
    })
})

let searchTimeout;

watch(search, () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        searchParams.value.q = search.value;
        searchParams.value.skip = 0;
        performSearch();
    }, 500);
})

</script>

<template>

    <div class="my-3 flex justify-between gap-2 items-center">
        <div class="flex gap-2">
            <Button outlined @click="openPlaylistModal(asset)">
                <span class="material-symbols-outlined">playlist_add</span>
                Add to playlist
            </Button>
            <RouterIconButton route="/assets/playlists" icon="list" label="My playlists" />
        </div>
        <div class="flex gap-2 items-center">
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
    </div>
    <DataTable :value="playlists" :loading="isLoading" lazy table-style="min-width: 50rem" data-key="id" class="my-2">
        <Column header="Name" field="title">
            <template #body="column">
                <RouterLink :to="`/assets/playlists/view/${encodeURIComponent(column.data.id)}`">
                    {{ column.data.title }}
                </RouterLink><br>
                <span class="text-xs text-gray-500">{{ column.data.author_display_name }}</span>
            </template>
        </Column>
        <Column header="Assets">
            <template #body="column">
                <span :title="column.data.asset_count || 0">{{ (column.data.asset_count || 0).toLocaleString() }}</span>
            </template>
        </Column>
        <Column header="Action">
            <template #body="column">
                <div class="flex gap-2">
                    <Button size="small" severity="secondary" icon-only outlined v-tooltip="'Remove from playlist'" @click="removeFromPlaylist(column.data.id)">
                        <span class="material-symbols-outlined">remove</span>
                    </Button>
                </div>
            </template>
        </Column>

        <template #empty>
            <p>No playlists found for this asset</p>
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

</template>
