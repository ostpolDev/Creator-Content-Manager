<script setup>
import QuickBreadcrumb from '@/components/QuickBreadcrumb.vue';
import { toParams } from '@/modules/helpers';
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';

const userCount = ref(-1);
const users = ref([]);
const isLoading = ref(true);
const reachedEnd = ref(false);
const searchQuery = ref({ skip: 0, limit: 50, q: "" });
const search = ref("");

const breadcrumb = ref([
    { icon: "home", url: "/" },
    { icon: "people", url: "/users", label: "Users" }
]);

const loadUserCount = async () => {
    try {
        const res = await api.get("/api/users/count");
        userCount.value = res.data.count;
    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    }
}

const performSearch = async (append) => {
    isLoading.value = true;

    try {

        const params = toParams(searchQuery.value);
        const res = await api.get(`/api/users/list?${params.toString()}`);

        if (append) {
            users.value.push(...res.data.items);
        } else {
            users.value = res.data.items;
        }
        reachedEnd.value = res.data.reachedEnd;
        searchQuery.value.skip = users.value.length;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    loadUserCount();
    performSearch();
})

let searchTimeout;

watch(search, () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        searchQuery.value.skip = 0;
        searchQuery.value.q = search.value;
        performSearch(false);
    }, 500)
})

</script>

<template>
    <QuickBreadcrumb v-model="breadcrumb" />

    <h1 class="text-2xl">Users</h1>
    <Skeleton height="12px" v-if="userCount < 0" />
    <p class="text-xs text-gray-400" v-else>There are <span :title="userCount">{{ userCount.toLocaleString() }}</span> user{{ userCount != 1 ? 's' : '' }} registered</p>

    <div class="flex gap-2 justify-end">
        <IconField>
            <InputIcon>
                <span class="material-symbols-outlined">search</span>
            </InputIcon>
            <InputText v-model="search" size="small" placeholder="Search..."/>
            <InputIcon class="cursor-pointer" @click="search = ''">
                <span class="material-symbols-outlined">close</span>
            </InputIcon>
        </IconField>
        <Button severity="secondary" icon-only size="small" @click="searchQuery.skip = Math.max(0, searchQuery.skip - searchQuery.limit); performSearch()">
            <span class="material-symbols-outlined">refresh</span>
        </Button>
    </div>

    <DataTable :value="users" :loading="isLoading" lazy table-style="min-width: 50rem" data-key="id" class="my-4"">
        <Column header="Name">
            <template #body="column">
                <RouterLink :to="`/users/view/${encodeURIComponent(column.data.username)}`">{{ column.data.name || "--" }}</RouterLink>
            </template>
        </Column>
        <Column header="Username">
            <template #body="column">
                <RouterLink :to="`/users/view/${encodeURIComponent(column.data.username)}`">{{ column.data.display_name || "--" }}</RouterLink>
            </template>
        </Column>
        <Column header="Assets">
            <template #body="column">
                <span :title="column.data.asset_count">{{ (column.data.asset_count || 0).toLocaleString() }}</span>
            </template>
        </Column>
        
        <Column header="Joined">
            <template #body="column">
                <DateTimeString :date="column.data.created_at" />
            </template>
        </Column>
        <Column :rowEditor="true" bodyStyle="text-align:center"></Column>

        <template #empty>
            <p>No users found</p>
        </template>

        <template #footer>
            <Button severity="secondary" :disabled="isLoading" @click="performSearch(true)" v-if="!reachedEnd">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>cached</span>
                {{ isLoading ? 'Loading...' : 'Load more' }}
            </Button>
            <span v-else class="text-gray-400 text-xs">End reached</span>
        </template>
    </DataTable>

</template>
