<script setup>
import ChannelAddDialog from '@/components/channels/ChannelAddDialog.vue';
import QuickBreadcrumb from '@/components/QuickBreadcrumb.vue';
import { toParams } from '@/modules/helpers';
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();

const channelCount = ref(-1);
const channels = ref([]);
const isLoading = ref(false);
const reachedEnd = ref(false);
const searchQuery = ref({ skip: 0, limit: 50, q: "" });
const search = ref("");
const showAddChannel = ref(route.query.focus == "add");

const breadcrumb = ref([
    { icon: "home", url: "/" },
    { icon: "account_circle", url: "/channels", label: "Channels" }
])

const loadChannelCount = async () => {
    try {

        const res = await api.get("/api/channels/count");
        channelCount.value = res.data.count;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    }
}

const loadChannels = async (append) => {
    isLoading.value = true;

    try {

        const params = toParams(searchQuery.value);
        const res = await api.get(`/api/channels/list?${params.toString()}`);

        if (append) {
            channels.value.push(...res.data.items);
        } else {
            channels.value = res.data.items;
        }

        reachedEnd.value = res.data.reachedEnd;
        searchQuery.value.skip = channels.value.length;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const reset = () => {
    searchQuery.value.skip = 0;
    searchQuery.value.q = "";
    loadChannels();
}

onMounted(() => {
    loadChannelCount();
    loadChannels();
})

let searchTimeout;

watch(search, () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        searchQuery.value.q = search.value;
        searchQuery.value.skip = 0;
        loadChannels();
    }, 500)
})

</script>

<template>

    <ChannelAddDialog v-model:visible="showAddChannel" @channel-created="reset" />

    <QuickBreadcrumb v-model="breadcrumb" />

    <h1 class="text-2xl">Channels</h1>
    <Skeleton height="12px" v-if="channelCount < 0" />
    <p class="text-xs text-gray-400" v-else>You are part of <span :title="channelCount">{{ channelCount.toLocaleString() }}</span> channel{{ channelCount != 1 ? 's' : '' }}</p>

    <div class="flex w-full gap-2 justify-between items-center mt-4">
        <Button outlined @click="showAddChannel = !showAddChannel">
            <span class="material-symbols-outlined">person_add</span>
            Add a YouTube channel
        </Button>
        <IconField>
            <InputIcon>
                <span class="material-symbols-outlined">search</span>
            </InputIcon>
            <InputText placeholder="Search..." size="small" v-model="search" />
        </IconField>
    </div>

    <div class="flex flex-wrap justify-between mt-4">
        <RouterLink class="w-full max-w-[20%] p-2 flex flex-col justify-center items-center" v-for="channel in channels" :key="channel.id" :to="`/channels/view/${encodeURIComponent(channel.handle || channel.id)}`">
            <img :src="channel.image_url" :alt="channel.name" class="max-w-full rounded-full max-h-50 mb-2">
            <p class="font-bold">{{ channel.name }}</p>
            <p class="text-xs text-gray-500">{{ channel.handle }}</p>
        </RouterLink>
    </div>
    <p v-if="!isLoading && channels.length == 0" class="text-gray-500">No channels found</p>
</template>

<style scoped>

</style>
