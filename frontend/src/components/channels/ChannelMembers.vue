<script setup>
import api from '@/services/api';
import { onMounted, ref } from 'vue';
import UserSelect from '../users/UserSelect.vue';


const { channelId } = defineProps(['channelId']);

const members = ref([]);
const isLoading = ref(true);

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

const addMember = async (user) => {
    isLoading.value = true;

    try {

        await api.post("/api/channels/modifyMember", {
            channel: channelId,
            user: user.username,
            mode: "add"
        })

        loadMembers();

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
    <UserSelect :channel-id="channelId" placeholder="Search for new members" @on-selected="addMember" :remove-on-selected="true" />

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
