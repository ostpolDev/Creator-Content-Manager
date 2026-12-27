<script setup>
import { DateTime } from "luxon";

const { video } = defineProps(['video']);

</script>

<template>
    <div class="cardWrapper w-full max-w-[20%] overflow-hidden">
        <Card class="w-full overflow-hidden card">
            <template #header>
                <div class="relative">
                    <img :src="video.thumbnail_url" :alt="video.title" class="w-full max-h-42 object-over">
                    <div class="flex items-center gap-2 mt-4 buttons">
                        <Button severity="secondary" as-child v-slot="slotProps">
                            <RouterLink :to="`/videos/view/${encodeURIComponent(video.id)}`" :class="`${slotProps.class} flex-1`">
                                <span class="material-symbols-outlined">visibility</span>
                                View
                            </RouterLink>
                        </Button>
                        <Button severity="secondary" class="flex-1">
                            <span class="material-symbols-outlined">info</span>
                            Info
                        </Button>
                    </div>
                </div>
            </template>
            <template #title>
                <p class="font-bold">{{ video.title }}</p>
                <p class="text-xs">
                    <RouterLink :to="`/channels/view/${encodeURIComponent(video.channel_id)}`">
                        {{ video.channel_name }}
                    </RouterLink>
                    <span class="color-gray-800"> ●</span> <span :title="new Date(video.uploaded_at).toLocaleString()">{{ DateTime.fromJSDate(new Date(video.uploaded_at)).toRelative() }}</span>
                </p>
            </template>
        </Card>
    </div>
</template>

<style scoped>
.buttons {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -100%);
}

.card:not(:hover) .buttons {
    display: none;
}

.cardWrapper {
    padding: 5px;
}

.card:hover img {
    filter: brightness(0.5) blur(2px);
}

</style>
