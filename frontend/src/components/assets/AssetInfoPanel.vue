<script setup>
import { bytesToSize } from '@/modules/helpers.js';
import DateTimeString from '../DateTimeString.vue';


const { info, header } = defineProps({
    info: {
        type: Object,
        required: true
    },
    header: {
        type: String,
        required: false
    }
});

</script>

<template>
    <Panel :header="header || 'Asset information'">
        <p>
            <strong>Uploaded by</strong>
            <RouterLink :to="`/users/view/${info.asset.author_username}`">{{ info.asset.author_display_name }}</RouterLink>
        </p>
        <p>
            <strong>Uploaded</strong>
            <DateTimeString :date="info.asset.created_at" />
        </p>
        <p v-if="info.asset.created_at != info.asset.updated_at">
            <strong>Last change</strong>
            <DateTimeString :date="info.asset.updated_at" />
        </p>
        <p>
            <strong>Size</strong>
            <span :title="(info.asset.size || 0).toLocaleString()">{{ bytesToSize(info.asset.size) }}</span>
        </p>
        <p>
            <strong>Extension</strong>
            {{ info.asset.extension }}
        </p>
        <p>
            <strong>Type</strong>
            {{ info.asset.mime }}
        </p>
        <p>
            <strong>Batch</strong>
            <RouterLink class="noOverflow" :title="info.asset.batch" :to="`/assets/batches/view/${encodeURIComponent(info.asset.batch)}`">{{ info.asset.batch_name || info.asset.batch }}</RouterLink>
        </p>
        <p>
            <strong>Original name</strong>
            <span class="noOverflow" :title="info.asset.original_name">{{ info.asset.original_name }}</span>
        </p>
        <p v-if="info.asset.source">
            <strong>Source</strong>
            <a :href="info.asset.source" class="noOverflow" :title="info.asset.source" target="_BLANK">{{ info.asset.source }}</a>
        </p>
        <p>
            <strong>Favorites</strong>
            {{ (info.asset.favorites || 0).toLocaleString() }}
        </p>
        <p>
            <strong>Downloads</strong>
            {{ (info.asset.downloads || 0).toLocaleString() }}
        </p>
        <p v-if="info.numbers.downloadCount > 0">
            <strong>Downloaded by you</strong>
            {{ info.numbers.downloadCount.toLocaleString() }}
        </p>
        <p v-if="info.numbers.lastDownload && info.numbers.lastDownload != -1">
            <strong>Last time downloaded by you</strong>
            <DateTimeString :date="info.numbers.lastDownload" />
        </p>
        <p>
            <strong>My videos with this asset</strong>
            {{ info.numbers.videoCount.toLocaleString() }}
        </p>
        <p>
            <strong>ID</strong>
            <span class="noOverflow" :title="info.asset.id">{{ info.asset.id }}</span>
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
