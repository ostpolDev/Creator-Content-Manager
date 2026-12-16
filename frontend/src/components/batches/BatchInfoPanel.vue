<script setup>
import { bytesToSize } from '@/modules/helpers';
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
    <Panel :header="header || 'Batch information'">
        <p>
            <strong>Uploaded by</strong>
            <RouterLink :to="`/users/view/${info.asset.author_username}`">{{ info.asset.author_display_name }}</RouterLink>
        </p>
        <p>
            <strong>Uploaded</strong>
            <DateTimeString :date="info.batch.created_at" />
        </p>
        <p v-if="info.batch.created_at != info.batch.updated_at">
            <strong>Last change</strong>
            <DateTimeString :date="info.batch.updated_at" />
        </p>
        <p>
            <strong>Files</strong>
            <span :title="info.batch.asset_count">{{ info.batch.asset_count.toLocaleString() }}</span>
        </p>
        <p v-if="info.batch.failed_assets > 0">
            <strong>Failed files</strong>
            <span :title="info.batch.failed_assets">{{ info.batch.failed_assets.toLocaleString() }}</span>
        </p>
        <p>
            <strong>Total size</strong>
            <span :title="`${info.batch.size} B`">{{ bytesToSize(info.batch.size) }}</span>
        </p>
        <p v-if="info.batch.asset_count > 1">
            <strong>Average size</strong>
            <span :title="`${Math.floor(info.batch.size / info.batch.asset_count)} B`">{{ bytesToSize(Math.floor(info.batch.size / info.batch.asset_count)) }}</span>
        </p>
        <p>
            <strong>Type</strong>
            <span style="text-transform: capitalize;">{{ info.batch.type }}</span>
        </p>
        <p>
            <strong>ID</strong>
            <span class="noOverflow" :title="info.batch.id">{{ info.batch.id }}</span>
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
