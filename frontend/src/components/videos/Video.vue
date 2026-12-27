<script setup>
import { DateTime } from "luxon";

const { video } = defineProps(['video']);

</script>

<template>
    <div class="cardWrapper w-full max-w-[20%] overflow-hidden">
        <Card class="w-full overflow-hidden card">
            <template #header>
                <div class="relative">
                    <RouterLink :to="`/videos/view/${encodeURIComponent(video.id)}`">
                        <img :src="video.thumbnail_url" :alt="video.title" class="w-full max-h-42 object-over">
                    </RouterLink>
                </div>
            </template>
            <template #title>
                <RouterLink :to="`/videos/view/${encodeURIComponent(video.id)}`">
                    <p class="font-bold">{{ video.title }}</p>
                </RouterLink>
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
.cardWrapper {
    padding: 5px;
}
</style>
