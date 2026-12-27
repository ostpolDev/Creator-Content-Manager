<script setup>
import { iconFromAssetType, openPreviewModal } from '@/modules/helpers';
import modifyQueryParameter from '@/modules/routerHelpers';
import api from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import DateTimeString from '../DateTimeString.vue';

const { searchParam, sortField, sortOrder, 
        hasLoadMore, limit, filterable, sortable, 
        searchable, userid, autofocusSearch, 
        reference, batch, video, uid, mode
    } = defineProps([
    'searchParam', 'sortField', 'sortOrder', 'hasLoadMore', 
    'limit', 'filterable', 'sortable', 'searchable', 
    'userid', 'autofocusSearch', 'reference', 
    'batch', 'video', 'uid', 'mode'
]);

const router = useRouter();

const assets = ref([]);
const search = ref(searchParam);
const isLoading = ref(false);
const searchQuery = ref({
    first: 0,
    rows: limit || 25,
    skip: 0,
    search: searchParam && searchParam.trim() ? searchParam : "",
    sortField: sortField || "created_at",
    sortOrder: sortOrder || -1,
    type: userid ? 'user' : "",
    reference: reference || "",
    batch: batch || "",
    video: video || "",
    mode: mode || ""
})
const reachedEnd = ref(false);
const editingRows = ref([]);

const auth = useAuthStore();

const filterableFields = ref([
    {
        label: "Music",
        icon: "music_note",
        key: "music"
    },
    {
        label: "Sound effects",
        icon: "volume_up",
        key: "soundEffect"
    },
    {
        label: "Images",
        icon: "image",
        key: "image"
    },
    {
        label: "Videos",
        icon: "videocam",
        key: "video"
    },
    {
        label: "Documents",
        icon: "description",
        key: "text"
    },
    {
        label: "My assets",
        icon: "person",
        key: "user"
    },
    {
        label: "Favorites",
        icon: "star",
        key: "fav"
    }
]);

const filteredField = ref("");

const filterField = (key) => {
    filteredField.value = key == filteredField.value ? "" : key;
    searchQuery.value.type = filteredField.value;
    searchQuery.value.skip = 0;
    searchQuery.value.first = 0;

    modifyQueryParameter(router, "type", filteredField.value);

    performSearch();
}

watch(() => searchParam, (val) => search.value = val);

const performSearch = async (append) => {
    isLoading.value = true;

    const query = new URLSearchParams({
        skip: searchQuery.value.skip,
        limit: searchQuery.value.rows,
        q: searchQuery.value.search,
        sort: searchQuery.value.sortField,
        order: searchQuery.value.sortOrder,
        type: searchQuery.value.type,
        reference: searchQuery.value.reference || "",
        batch: searchQuery.value.batch || "",
        video: searchQuery.value.video || "",
        mode: searchQuery.value.mode || ""
    });

    if (userid) {
        query.set("ref", userid);
    } else if (searchQuery.value.type == "fav" || searchQuery.value.type == "user") {
        query.set("ref", auth.user.id);
    }

    const res = await api.get(`/api/assets/list?${query.toString()}`);

    if (append === true) {
        assets.value.push(...res.data.items);
    } else {
        assets.value = res.data.items;
    }

    reachedEnd.value = res.data.reachedEnd;

    isLoading.value = false;
}

const onSort = (data) => {
    searchQuery.value = { ...searchQuery.value, sortField: data.sortField, sortOrder: data.sortOrder, skip: 0, first: 0 }
    performSearch(false);
}

onMounted(() => {
    updateRouterQueryType();

    window?.$emitter?.on("refresh_assets", (id) => {
        if (!id || id == uid) {
            performSearch()
        }
    })

    performSearch();
})

watch(() => router.currentRoute.value.query.type, () => {
    updateRouterQueryType(true);
})

const updateRouterQueryType = (search) => {
    let queryType = router.currentRoute.value.query.type;
    if (filterableFields.value.findIndex(x => x.key == queryType) !== -1) {
        filteredField.value = queryType;
        searchQuery.value.type = filteredField.value;
        if (search) {
            searchQuery.value.skip = 0;
            performSearch();
        }
    }
}

const loadMore = () => {
    performSearch(true);
}

const onRowEditSave = async (e) => {
    if (!e.newData || !e.newData.id) {
        console.error("No id!");
        return
    };

    const index = assets.value.findIndex(x => x.id == e.newData.id);
    if (index == -1) {
        console.error(`Row not found: ${index} ${e.newData.id}`);
        return;
    };

    isLoading.value = true;

    try {

        const res = await api.post("/api/assets/rename", {
            asset: e.newData.id,
            name: e.newData.name
        });
        
        if (!res.data.success) return;

        assets.value[index].name = res.data.name;

    } catch (e) {
        console.error(e);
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
        searchQuery.value.search = search.value;
        performSearch();
    }, 500)
})

const toggleLike = async (id) => {
    if (!id) return;
    const index = assets.value.findIndex(x => x.id == id);
    if (index === -1) return;

    assets.value[index].loading = true;

    try {

        const res = await api.post("/api/assets/like", { asset: id });
        assets.value[index].liked = res.data.isLiked;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        assets.value[index].loading = false;
    }
}

const preview = (id, type) => {
    openPreviewModal(id, type);
}

</script>

<template>
    <div class="mt-3 flex justify-end gap-2" v-if="searchable">
        <IconField>
            <InputIcon>
                <span class="material-symbols-outlined">search</span>
            </InputIcon>
            <InputText v-model="search" size="small" placeholder="Search..." :autofocus="autofocusSearch" />
            <InputIcon class="cursor-pointer" @click="search = ''">
                <span class="material-symbols-outlined">close</span>
            </InputIcon>
        </IconField>
        <Button severity="secondary" icon-only size="small" @click="performSearch">
            <span class="material-symbols-outlined">refresh</span>
        </Button>
    </div>
    <div class="flex mt-3 gap-4 justify-center" v-if="filterable">
        <Button icon-only v-for="field in filterableFields" :key="field.key" v-tooltip="field.label" size="large"
            rounded :outlined="filteredField != field.key"
            :severity="filteredField != field.key ? 'secondary' : 'success'" @click="filterField(field.key)">
            <span class="material-symbols-outlined">{{ field.icon }}</span>
        </Button>
    </div>
    <DataTable :value="assets" class="my-4" :loading="isLoading" lazy
        table-style="min-width: 50rem" data-key="id" edit-mode="row" @row-edit-save="onRowEditSave" v-model:editingRows="editingRows"
        @sort="onSort" :sort-order="searchQuery.sortOrder" :sort-field="searchQuery.sortField">
        <Column header="Action">
            <template #body="column">
                <div class="flex gap-2">
                    <Button size="small" severity="secondary" icon-only outlined @click="preview(column.data.id, column.data.type)">
                        <span class="material-symbols-outlined">{{ iconFromAssetType(column.data.type) }}</span>
                    </Button>
                    <Button size="small" severity="secondary" icon-only outlined>
                        <span class="material-symbols-outlined">download</span>
                    </Button>
                    <Button size="small" :severity="column.data.liked ? 'contrast' : 'secondary'" icon-only :outlined="!column.data.liked" @click="toggleLike(column.data.id)" :disabled="column.data.loading">
                        <span class="material-symbols-outlined animate-spin" v-if="column.data.loading">progress_activity</span>
                        <span class="material-symbols-outlined" v-else>{{ column.data.liked ? 'star_shine' : 'star' }}</span>
                    </Button>
                    <slot name="actions" :asset="column.data"></slot>
                </div>
            </template>
        </Column>
        <Column header="Name" field="name" :sortable="sortable">
            <template #body="column">
                <RouterLink :to="`/assets/view/${column.data.id}`">
                    {{ column.data.name }}
                </RouterLink>
            </template>
            <template #editor="{ data }">
                <InputText v-model="data.name" autofocus fluid size="small" v-if="data.is_author" />
                <span v-else>{{ data.name }}</span>
            </template>
        </Column>
        <Column header="Author" field="author_username">
            <template #body="column">
                <RouterLink :to="`/users/view/${column.data.author_username}`" :title="column.data.author_username">
                    {{ column.data.author_display_name }}
                </RouterLink>
            </template>
        </Column>
        <Column header="Uploaded" field="created_at" :sortable="sortable">
            <template #body="column">
                <DateTimeString :date="column.data.created_at" />
            </template>
        </Column>
        <Column header="Tags" field="tags">
            <template #body="column">
                <span class="noOverflow" :title="column.data.tags || 'No tags'">{{ column.data.tags || "--" }}</span>
            </template>
        </Column>
        <slot name="columns"></slot>
        <Column :rowEditor="true" bodyStyle="text-align:center"></Column>

        <template #footer v-if="hasLoadMore">
            <Button severity="secondary" :disabled="isLoading" @click="loadMore" v-if="!reachedEnd">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>cached</span>
                {{ isLoading ? 'Loading...' : 'Load more' }}
            </Button>
            <span v-else class="text-gray-400 text-xs">End reached</span>
        </template>

        <template #empty>
            <p>No assets found for your current filters</p>
        </template>
    </DataTable>
</template>

<style scoped>

.noOverflow {
    display: block;
    max-width: 50%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

</style>
