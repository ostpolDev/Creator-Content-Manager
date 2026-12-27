<script setup>
import api from '@/services/api';
import { computed, onMounted, ref } from 'vue';

const { channelId } = defineProps(['channelId']);

const isLoading = ref(false);
const descriptionPreset = ref("");
const keywords = ref([]);

const submitDisabled = computed(() => isLoading.value || descriptionPreset.value.length > 5000);

const loadPreset = async () => {
    isLoading.value = true;

    try {

        const res = await api.get(`/api/channels/preset/${encodeURIComponent(channelId)}`);
        keywords.value = Object.keys(res.data.keywords).map(x => ({ key: x, value: res.data.keywords[x] }));
        descriptionPreset.value = res.data.description;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const savePreset = async () => {
    isLoading.value = true;

    try {

        await api.post("/api/channels/savePreset", {
            channel: channelId,
            preset: descriptionPreset.value
        })

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    loadPreset();
})


</script>

<template>
    <Message severity="secondary" closable class="my-2">
        <p>Description preset allow you to quickly generate descriptions for your videos by swapping out keywords.</p>
        <p>Keywords have to be placed between brackets. For example [TITLE], which will be replaced with the title of the current video.</p>
    </Message>

    <BlockUI :blocked="isLoading">

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="description-preset-input">Description preset</Label>
            <Textarea id="description-preset-input" v-model="descriptionPreset" placeholder="Asset description..." />
            <small class="text-xs text-right">{{ descriptionPreset.length }} / 5000</small>
        </div>

        <Button outlined :disabled="submitDisabled" @click="savePreset()">
            <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
            <span class="material-symbols-outlined" v-else>save</span>
            Save preset
        </Button>

        <DataTable :value="keywords" :loading="isLoading" lazy table-style="min-width: 50rem" data-key="id" class="my-2">
            <Column header="Key" field="key" />
            <Column header="Description" field="value" />
        </DataTable>

    </BlockUI>
</template>
