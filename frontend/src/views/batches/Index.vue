<script setup>
import BatchList from '@/components/batches/BatchList.vue';
import api from '@/services/api';
import { onMounted, ref } from 'vue';

const breadcrumb = ref([
    { icon: "home", url: "/" },
    { icon: "description", url: "/assets", label: "Assets" },
    { icon: "folder", url: "/assets/batches", label: "Batches" },
]);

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

    <QuickBreadcrumb v-model="breadcrumb" />

    <h1 class="text-2xl">Batches</h1>
    <Skeleton height="12px" v-if="!batchStats.success" />
    <p class="text-xs text-gray-400" v-else>There are currently {{ batchStats.count.toLocaleString() }} batches registered</p>

    <Message severity="secondary" class="my-4" closable>
        <p>Every time assets get uploaded a batch is created which stores more information about the collection of assets.</p>
        <p>Batches may store images or artist names as well as unique names.</p>
    </Message>

    <BatchList :search-parm="query" />

</template>
