<script setup>
import { toParams } from '@/modules/helpers';
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';
import DateTimeString from '../DateTimeString.vue';
import { useRouter } from 'vue-router';
import modifyQueryParameter from '@/modules/routerHelpers.js';
import AlbumList from './AlbumList.vue';

const router = useRouter();
const query = ref(router.currentRoute.value.query.q);
const type = ref(router.currentRoute.value.query.type);

const batches = ref([]);
const isLoading = ref(true);
const searchQuery = ref({skip: 0, limit: 25, type: "batch", q: query.value || ""});
const search = ref(query);
const reachedEnd = ref(false);
const editingRows = ref([]);

const searchTypes = ref([
    {
        label: "Batches",
        value: "batch"
    },
    {
        label: "Albums",
        value: "album"
    },
    {
        label: "Single",
        value: "single"
    }
])
const searchType = ref(searchTypes.value[0]);

watch(() => router.currentRoute.value.query.q, (val) => search.value = val);
watch(() => router.currentRoute.value.query.type, (val) => {
    const i = searchTypes.value.findIndex(x => x.value == val);
    searchQuery.value.skip = 0;
    searchType.value = searchTypes.value[Math.max(0, Math.min(i, searchTypes.value.length - 1))];
    searchQuery.value.type = searchType.value.value;
    performSearch();
})

const performSearch = async (append) => {
    isLoading.value = true;
    reachedEnd.value = false;

    try {
        
        const params = toParams(searchQuery.value);
        const res = await api.get(`/api/batches/list?${params.toString()}`);

        if (append) {
            batches.value.push(...res.data.items);
        } else {
            batches.value = res.data.items;
        }

        reachedEnd.value = res.data.reachedEnd;
        searchQuery.value.skip = batches.value.length;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const onRowEditSave = async (e) => {
    if (!e.newData || !e.newData.id) {
        console.error("No id!");
        return;
    }

    const index = batches.value.findIndex(x => x.id == e.newData.id);
    if (index == -1) {
        console.error(`Row not found: ${index} ${e.newData.id}`);
        return;
    }

    isLoading.value = true;

    try {

        const res = await api.post('/api/batches/rename', {
            batch: e.newData.id,
            name: e.newData.name
        });

        if (!res.data.success) return;

        batches.value[index].name = res.data.name;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const onTypeChange = () => {
    searchQuery.value.type = searchType.value.value;
    searchQuery.value.skip = 0;

    modifyQueryParameter(router, "type", searchQuery.value.type);
    performSearch();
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
    if (type.value) {
        const index = searchTypes.value.findIndex(x => x.value == type.value);
        if (index != -1) {
            searchType.value = searchTypes.value[index];
            searchQuery.value.type = searchType.value.value;
        }
    }

    performSearch();
})

</script>

<template>
    <div class="mt-3 flex justify-between gap-2 items-center">
        <Select @change="onTypeChange" v-model="searchType" id="type-input" size="small" :options="searchTypes"
            option-label="label" filter filterBy="label" checkmark placeholder="Select a batch type" />
        <div class="flex gap-2">
            <IconField>
                <InputIcon>
                    <span class="material-symbols-outlined">search</span>
                </InputIcon>
                <InputText v-model="search" size="small" placeholder="Search..."/>
                <InputIcon class="cursor-pointer" @click="search = ''">
                    <span class="material-symbols-outlined">close</span>
                </InputIcon>
            </IconField>
            <Button severity="secondary" icon-only size="small" @click="performSearch()">
                <span class="material-symbols-outlined">refresh</span>
            </Button>
        </div>
    </div>

    <DataTable v-if="searchType.value != 'album'" :value="batches" class="my-4" :loading="isLoading" lazy data-key="id" edit-mode="row"
        @row-edit-save="onRowEditSave" v-model:editingRows="editingRows">

        <Column header="Name">
            <template #body="column">
                <RouterLink :to="`/assets/batches/view/${encodeURIComponent(column.data.id)}`">
                    {{ column.data.name }}
                </RouterLink>
            </template>
            <template #editor="{ data }">
                <InputText v-model="data.name" autofocus fluid size="small" v-if="data.is_author" />
                <span v-else>{{ data.name }}</span>
            </template>
        </Column>
        <Column header="Uploaded by">
            <template #body="column">
                <RouterLink :to="`/users/view/${encodeURIComponent(column.data.author_username)}`">
                    {{ column.data.author_display_name }}
                </RouterLink>
            </template>
        </Column>
        <Column header="Uploaded at">
            <template #body="column">
                <DateTimeString :date="column.data.created_at" />
            </template>
        </Column>
        <Column header="Assets">
            <template #body="column">
                <span :title="column.data.asset_count">{{ (column.data.asset_count || 0).toLocaleString() }}</span>
            </template>
        </Column>
        <Column :rowEditor="true" bodyStyle="text-align:center"></Column>

        <template #footer>
            <Button severity="secondary" :disabled="isLoading" @click="performSearch(true)" v-if="!reachedEnd">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>cached</span>
                {{ isLoading ? 'Loading...' : 'Load more' }}
            </Button>
            <span v-else class="text-gray-400 text-xs">End reached</span>
        </template>

        <template #empty>
            <p>No batches found for your current filters</p>
        </template>
    </DataTable>

    <div v-else>
        <AlbumList v-model:batches="batches" />
        <Button severity="secondary" :disabled="isLoading" @click="performSearch(true)" v-if="!reachedEnd">
            <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
            <span class="material-symbols-outlined" v-else>cached</span>
            {{ isLoading ? 'Loading...' : 'Load more' }}
        </Button>
        <span v-else class="text-gray-400 text-xs">End reached</span>
    </div>
    
</template>
