<script setup>
import DateTimeString from '../DateTimeString.vue';


const { info } = defineProps({
    info: {
        type: Object,
        required: true
    }
});

</script>

<template>
    <Panel header="Channel information">
        <p>
            <strong>Added by</strong>
            <RouterLink :to="`/users/view/${info.author_username}`">{{ info.author_display_name }}</RouterLink>
        </p>
        <p>
            <strong>Added</strong>
            <DateTimeString :date="info.created_at" />
        </p>
        <p v-if="info.created_at != info.updated_at">
            <strong>Last change</strong>
            <DateTimeString :date="info.updated_at" />
        </p>
        <p>
            <strong>Joined YouTube</strong>
            <DateTimeString :date="info.channel_creation" />
        </p>
        <p v-if="info.handle">
            <strong>Handle</strong>
            <p class="noOverflow" :title="info.handle">{{ info.handle }}</p>
        </p>
        <p>
            <strong>YouTube ID</strong>
            <p class="noOverflow" :title="info.id">{{ info.id }}</p>
        </p>
        <p>
            <strong>Hidden subscriber count</strong>
            <p style="text-transform: capitalize;">{{ info?.settings?.hiddenSubscriberCount || "False" }}</p>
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
