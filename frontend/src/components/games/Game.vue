<script setup>

const { game } = defineProps({ game: { type: Object, required: true } });

</script>

<template>
    <div class="cardWrapper w-full max-w-[20%] overflow-hidden">
        <Card class="w-full overflow-hidden card">
            <template #header>
                <div class="relative">
                    <RouterLink :to="`/games/view/${encodeURIComponent(game.id)}`">
                        <img :src="game.image_url" :alt="game.name" class="w-full max-h-42 object-over">
                    </RouterLink>
                </div>
            </template>
            <template #title>
                <RouterLink :to="`/games/view/${encodeURIComponent(game.id)}`">
                    <p class="font-bold">{{ game.name }}</p>
                </RouterLink>
                <p class="text-xs">
                    <span class="text-gray-500">{{ game.developer || game.publisher }}</span>
                </p>
            </template>
        </Card>
    </div>
</template>

<style scoped>
.cardWrapper {
    padding: 5px;
}
</style>