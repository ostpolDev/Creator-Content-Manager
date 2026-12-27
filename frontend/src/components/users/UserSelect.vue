<script setup>
import api from '@/services/api';
import { ref } from 'vue';

const { channelId, label, placeholder, removeOnSelected } = defineProps(["channelId", "label", "placeholder", "removeOnSelected"]);

const search = ref("");
const searchItems = ref([]);
const emit = defineEmits(['onSelected']);

const performSearch = async () => {
    try {
        
        const params = new URLSearchParams({
            limit: 25,
            q: search.value,
            channel: channelId || ""
        })
        const res = await api.get(`/api/users/list?${params.toString()}`);

        searchItems.value = res.data.items;
    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    }
}

const onSelected = async () => {
    if (typeof search.value !== 'object') {
        return;
    }
    emit('onSelected', search.value);
    if (removeOnSelected) {
        search.value = null;
    }
}

</script>

<template>
    <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
        <Label v-if="label">{{ label }}</Label>
        <IconField>
            <InputIcon>
                <span class="material-symbols-outlined">search</span>
            </InputIcon>
            <AutoComplete fluid v-model="search" :suggestions="searchItems" @complete="performSearch" :placeholder="placeholder || 'Search for users...'" option-label="display_name" @change="onSelected" />
        </IconField>
    </div>
</template>