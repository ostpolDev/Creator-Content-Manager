<script setup>
import { onMounted, ref, watch } from 'vue';
import Video from './Video.vue';
import api from '@/services/api';

const { asset, channels, hasChannelSelect, disableSearch, channel } = defineProps(['asset', 'channels', 'hasChannelSelect', 'disableSearch', 'channel']);

const videos = ref([]);
const isLoading = ref(true);
const videoQuery = ref({ skip: 0, limit: 25, q: "", asset: asset || "", channel: channel || "" });
const channelValues = ref([]);
const reachedEnd = ref(false);
const currentChannel = ref({ label: "Any", value: "" });
const searchValue = ref("");

const loadChannels = async () => {
    isLoading.value = true;

    try {

        const res = await api.get('/api/channels/list');        
        formatChannels(res.data.items);

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const loadVideos = async (append) => {
    isLoading.value = true;

    try {

        const params = new URLSearchParams({
            ...videoQuery.value
        })

        const res = await api.get(`/api/videos/list?${params.toString()}`);

        if (append) {
            videos.value.push(...res.data.items);
        } else {
            videos.value = res.data.items;
        }

        videoQuery.value.skip = videos.value.length;
        reachedEnd.value = res.data.reachedEnd;
        

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const formatChannels = (c) => {
    channelValues.value = [
        {
            label: "Any",
            value: ""
        },
        ...c.map(x => (
            {
                label: x.name,
                value: x.id
            }
        ))];

    selectDefaultChannel();
}

const updateChannel = () => {
    videoQuery.value = { ...videoQuery.value, skip: 0, channel: currentChannel.value.value }
    loadVideos();
}

let searchTimeout;

const performSearch = () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        videoQuery.value = { ...videoQuery.value, q: searchValue.value, skip: 0 }
        loadVideos();
    }, 500)
}

const selectDefaultChannel = () => {
    if (!channel) return;
    const i = channelValues.value.findIndex(x => x.value == channel);
    if (i !== -1) {
        currentChannel.value = channelValues.value[i];
    }
}

watch(searchValue, () => performSearch());

onMounted(async () => {
    await loadVideos();    
    if (hasChannelSelect && (!channelValues.value || channelValues.value.length == 0)) {
        loadChannels();
    } else if (hasChannelSelect && channels) {
        formatChannels(channels);
    }
})

</script>

<template>
    <div class="flex mb-2 gap-2" v-if="!disableSearch || hasChannelSelect">
        <div class="flex flex-col gap-1.5 mx-auto w-full max-w-[33%]" v-if="hasChannelSelect">
            <Label for="channel-select">Channel</Label>
            <Select id="channel-select" v-model="currentChannel" :options="channelValues" v-if="hasChannelSelect" option-label="label" filter filterBy="label" checkmark placeholder="Select a channel" fluid @update:modelValue="updateChannel" />
        </div>
        <div class="flex flex-col gap-1 5 mx-auto w-full" v-if="!disableSearch">
            <Label for="video-search">Search</Label>
            <IconField>
                <InputIcon>
                    <span class="material-symbols-outlined">search</span>
                </InputIcon>
                <InputText v-model="searchValue" placeholder="Search..." fluid />
            </IconField>
        </div>
    </div>
    <div class="flex flex-wrap my-2">
        <p v-if="!videos || videos.length == 0" class="my-2">No videos found</p>
        <Video v-for="video in videos" :key="video.id" :video="video" />
    </div>
    <Button :disabled="isLoading || reachedEnd" @click="loadVideos(true)">
        <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
        <span class="material-symbols-outlined" v-else>add</span>
        <span>{{ reachedEnd ? 'End reached' : 'Load more' }}</span>
    </Button>
</template>

<style scoped>

</style>
