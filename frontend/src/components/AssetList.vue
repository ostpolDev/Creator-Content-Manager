<script setup>
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';

const { searchParam, sortField, sortOrder, hasLoadMore, limit } = defineProps([
    'searchParam', 'sortField', 'sortOrder', 'hasLoadMore', 'limit'
]);

const assets = ref([]);
const search = ref(searchParam);
const isLoading = ref(false);
const searchQuery = ref({
    first: 0,
    rows: limit || 25,
    skip: 0,
    search: "",
    sortField: sortField || "created_at",
    sortOrder: sortOrder || -1
})
const reachedEnd = ref(false);

watch(() => searchParam, (val) => search.value = val);

const performSearch = async (append) => {
    isLoading.value = true;

    const query = new URLSearchParams({
        skip: searchQuery.value.skip,
        limit: searchQuery.value.rows,
        q: searchQuery.value.search,
        sort: searchQuery.value.sortField,
        order: searchQuery.value.sortOrder
    });
    const res = await api.get(`/api/assets/list?${query.toString()}`);

    if (append) {
        assets.value.push(...res.data.items);
    } else {
        assets.value = res.data.items;
    }

    reachedEnd.value = res.data.reachedEnd;

    isLoading.value = false;
}

onMounted(() => {
    performSearch();
})

const loadMore = () => {
    performSearch(true);
}

</script>

<template>
    <DataTable :value="assets" class="my-2" :loading="isLoading" lazy table-style="min-width: 50rem">
        <Column header="Action">
            <template #body="column">
                <div class="flex gap-2">
                    <Button size="small" severity="secondary" icon-only outlined>
                        <span class="material-symbols-outlined">play_arrow</span>
                    </Button>
                    <Button size="small" severity="secondary" icon-only outlined>
                        <span class="material-symbols-outlined">download</span>
                    </Button>
                    <Button size="small" :severity="column.data.liked ? 'contrast' : 'secondary'" icon-only :outlined="!column.data.liked">
                        <span class="material-symbols-outlined">{{ column.data.liked ? 'star_shine' : 'star' }}</span>
                    </Button>
                </div>
            </template>
        </Column>
        <Column header="Name" field="name">
            <template #body="column">
                <RouterLink :to="`/assets/view/${column.data.id}`">
                    {{ column.data.name }}
                </RouterLink>
            </template>
        </Column>
        <Column header="Author" field="author_username">
            <template #body="column">
                <RouterLink :to="`/users/view/${column.data.author_username}`">
                    {{ column.data.author_username }}
                </RouterLink>
            </template>
        </Column>
        <Column header="Uploaded" field="created_at">
            <template #body="column">
                {{ new Date(column.data.created_at).toLocaleString() }}
            </template>
        </Column>
        <Column header="Tags" field="tags">
            <template #body="column">
                <span class="noOverflow" :title="column.data.tags || 'No tags'">{{ column.data.tags || "--" }}</span>
            </template>
        </Column>

        <template #footer v-if="hasLoadMore">
            <Button severity="secondary" :disabled="isLoading" @click="loadMore" v-if="!reachedEnd">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>cached</span>
                {{ isLoading ? 'Loading...' : 'Load more' }}
            </Button>
            <span v-else class="text-gray-400 text-xs">End reached</span>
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
