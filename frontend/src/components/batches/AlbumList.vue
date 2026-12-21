<script setup>

const batches = defineModel("batches");

</script>

<template>
    <div class="wrapper my-4">
        <RouterLink :to="`/assets/batches/view/${encodeURIComponent(batch.id)}`" v-for="batch in batches" :key="batch.id">
            <Card class="w-full overflow-hidden">
                <template #header>
                    <div class="relative">
                        <img v-if="batch.image_url" :src="`/api/batches/cover/${encodeURIComponent(batch.id)}`" :alt="batch.name">
                    </div>
                </template>
                <template #title>
                    <p class="font-bold">{{ batch.name }}</p>
                    <p class="text-xs">{{ batch.asset_count.toLocaleString() }} assets</p>
                </template>
            </Card>
        </RouterLink>
    </div>
</template>

<style scoped>
    
.wrapper {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 1em;
}
    
</style>
