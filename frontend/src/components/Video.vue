<script setup>

const { video } = defineProps(['video']);

</script>

<template>
    <Card class="w-full overflow-hidden max-w-[20%]">
        <template #header>
            <div class="relative">
                <img :src="video.image" :alt="video.title" class="w-full max-h-42 object-over">
            </div>
        </template>
        <template #title>
            <p class="font-bold text-xl">{{ video.title }}</p>
            <p class="text-xs">
                ostpol ● 5 days ago
            </p>
        </template>
        <template #footer>
            <div class="flex items-center gap-2 mt-4">
                <Button severity="secondary" outlined as-child v-slot="slotProps">
                    <RouterLink :to="`/videos/view/${encodeURIComponent(video.id)}`" :class="`${slotProps.class} flex-1`">
                        <span class="material-symbols-outlined">visibility</span>
                        View
                    </RouterLink>
                </Button>
                <Button severity="secondary" outlined class="flex-1">
                    <span class="material-symbols-outlined">info</span>
                    Info
                </Button>
            </div>
        </template>
    </Card>
</template>
