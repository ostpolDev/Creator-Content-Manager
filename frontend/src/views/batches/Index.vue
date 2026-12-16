<script setup>
import BatchList from '@/components/batches/BatchList.vue';
import api from '@/services/api';
import { onMounted, ref } from 'vue';

// TODO: Make search query work over URL

const breadcrumb = ref([
    { icon: "home", url: "/" },
    { icon: "description", url: "/assets", label: "Assets" },
    { icon: "folder", url: "/assets/batches", label: "Batches" },
]);
const home = ref(null);

const batchStats = ref({ count: 0, size: 0, success: false });

const loadBatchStats = async () => {
    try {

        const res = await api.get("/api/batches/stats");
        batchStats.value = res.data;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    }
}

onMounted(() => {
    loadBatchStats();
})

</script>

<template>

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

    <h1 class="text-2xl">Batches</h1>
    <Skeleton height="12px" v-if="!batchStats.success" />
    <p class="text-xs text-gray-400" v-else>There are currently {{ batchStats.count.toLocaleString() }} batches registered</p>

    <Message severity="secondary" class="my-4" closable>
        <p>Every time assets get uploaded a batch is created which stores more information about the collection of assets.</p>
        <p>Batches may store images or artist names as well as unique names.</p>
    </Message>

    <BatchList />

</template>
