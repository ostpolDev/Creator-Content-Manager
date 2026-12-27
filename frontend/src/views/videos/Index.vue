<script setup>
import VideoList from '@/components/VideoList.vue';
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const channel = ref("");

watch(() => router.currentRoute.value.query.channel, (val) => {
    channel.value = val;
}, { immediate: true })

</script>

<template>
    <VideoList :channel="channel" :has-channel-select="true" />
</template>
