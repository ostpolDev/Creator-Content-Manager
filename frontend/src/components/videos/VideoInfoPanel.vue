<script setup>
import DateTimeString from '../DateTimeString.vue';
import { Duration } from 'luxon'


const { video } = defineProps(['video']);

</script>

<template>
    <Panel header="Video information">
        <p>
            <strong>Added by</strong>
            <RouterLink :to="`/users/view/${video.author_username}`">{{ video.author_display_name }}</RouterLink>
        </p>
        <p>
            <strong>Added</strong>
            <DateTimeString :date="video.created_at" />
        </p>
        <p v-if="video.created_at != video.updated_at">
            <strong>Last change</strong>
            <DateTimeString :date="video.updated_at" />
        </p>
        <p>
            <strong>Channel</strong>
            <RouterLink :to="`/channels/view/${encodeURIComponent(video.channel)}`">{{ video.channel_name }}</RouterLink>
        </p>
        <p v-if="video.uploaded_at">
            <strong>Upload date</strong>
            <DateTimeString :date="video.uploaded_at" />
        </p>
        <p v-if="video.youtube_id">
            <strong>YouTube ID</strong>
            <span class="noOverflow" :title="video.youtube_id">{{ video.youtube_id }}</span>
        </p>
        <p v-if="video.category">
            <strong>Category</strong>
            <span>{{ video.category }}</span>
        </p>
        <p v-if="video.properties && video.properties.language">
            <strong>Language</strong>
            <span>{{ video.properties.language }}</span>
        </p>
        <p v-if="video.properties && video.properties.contentDetails.duration">
            <strong>Duration</strong>
            <span>{{ Duration.fromISO(video.properties.contentDetails.duration).toFormat("hh:mm:ss") }}</span>
        </p>
        <p v-if="video.properties && video.properties.contentDetails.definition">
            <strong>Definition</strong>
            <span>{{ video.properties.contentDetails.definition }}</span>
        </p>
        <p v-if="video.properties && video.properties.contentDetails.licensedContent">
            <strong>Has licensed content</strong>
            <span>{{ video.properties.contentDetails.licensedContent }}</span>
        </p>
        <p>
            <strong>Assets</strong>
            <span :title="video.assetCount">{{ (video.assetCount || 0).toLocaleString() }}</span>
        </p>

    </Panel>
</template>

<style scoped>
p:not(:last-child) {
    margin-bottom: 1em;
}

strong {
    display: block;
}

.noOverflow {
    display: block;
    white-space: nowrap !important;
    text-overflow: ellipsis;
    overflow: hidden;
    max-width: calc(100% - 2rem);
}

a {
    text-decoration: underline;
}

</style>
