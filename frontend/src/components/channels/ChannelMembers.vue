<script setup>
import api from '@/services/api';
import { onMounted, ref } from 'vue';


const { channelId } = defineProps(['channelId']);

const members = ref([]);
const isLoading = ref(true);
const search = ref("");
const searchItems = ref([]);

const ACCESS_LEVELS = ["Creator", "Default", "Content manager"];

const loadMembers = async () => {
    isLoading.value = true;

    try {

        const res = await api.get(`/api/channels/members/${encodeURIComponent(channelId)}`);
        members.value = res.data.items;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const performSearch = async () => {
    try {
        
        const params = new URLSearchParams({
            limit: 25,
            q: search.value,
            channel: channelId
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

    try {

        await api.post("/api/channels/modifyMember", {
            channel: channelId,
            user: search.value.username,
            mode: "add"
        })

        loadMembers();

        search.value = '';

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    }
}

const removeMember = async (username) => {
    isLoading.value = true;

    try {

        await api.post("/api/channels/modifyMember", {
            channel: channelId,
            user: username,
            mode: "remove"
        })

        const i = members.value.findIndex(x => x.username == username);
        if (i !== -1) {
            members.value.splice(i, 1);
        } else {
            loadMembers();
        }

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    loadMembers();
})

</script>

<template>
    <IconField class="my-4">
        <InputIcon>
            <span class="material-symbols-outlined">search</span>
        </InputIcon>
        <AutoComplete fluid v-model="search" :suggestions="searchItems" @complete="performSearch" placeholder="Search for new members..." option-label="display_name" @change="onSelected" />
    </IconField>

    <DataTable :value="members" :loading="isLoading" lazy table-style="min-width: 50rem" data-key="id" class="my-2">
        <Column header="User">
            <template #body="{ data }">
                <RouterLink :to="`/users/view/${data.username}`">{{ data.display_name }}</RouterLink>
            </template>
        </Column>
        <Column header="Level">
            <template #body="{ data }">
                <span :title="data.access_level">{{ ACCESS_LEVELS[data.access_level + 1] }}</span>
            </template>
        </Column>
        <Column header="Action">
            <template #body="{ data }">
                <div class="flex gap-2">
                   <Button size="small" severity="secondary" rounded outlined icon-only
                        :disabled="data.isAuthor || data.isUser"
                       v-tooltip="data.isUser ? 'You cannot remove yourself' : data.isAuthor ? 'The creator cannot be removed' : ''"
                        @click="removeMember(data.username)">
                        <span class="material-symbols-outlined">remove</span>
                    </Button>
                </div>
            </template>
        </Column>
    </DataTable>
</template>
