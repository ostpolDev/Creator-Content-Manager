<script setup>
import api from '@/services/api';
import { computed, ref } from 'vue';


const isShown = defineModel("visible");
const isLoading = ref(false);
const channelUsername = ref("");
const importVideos = ref(true);

const submitDisabled = computed(() => isLoading.value || !channelUsername.value);

const emit = defineEmits(['channelCreated']);

const createChannel = async () => {
    isLoading.value = true;

    try {

        const res = await api.post("/api/channels/add", {
            username: channelUsername.value,
            getVideos: importVideos.value
        })

        if (!res.data.channel) {
            window?.$emitter?.emit('toast', { severity: "error", msg: "Could not create channel" });
            return;
        }

        emit('channelCreated', res.data.channel);
        isShown.value = false;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

</script>

<template>

    <Dialog v-model:visible="isShown" modal header="Add a YouTube channel" :style="{ maxWidth: '50rem', width: '100%' }">
       
        <div class="flex flex-col gap-1.5 mx-auto w-full">
            <Label for="channel-name-input">YouTube username</Label>
            <IconField>
                <InputIcon>
                    <span class="material-symbols-outlined">alternate_email</span>
                </InputIcon>
                <InputText fluid id="channel-name-input" v-model="channelUsername" placeholder="@channelname" />
            </IconField>
        </div>

        <div class="flex items-center gap-2 mt-4">
            <Checkbox v-model="importVideos" binary inputId="import-videos-check" />
            <Label for="import-videos-check">Import all videos</Label>
        </div>
       
        <div class="flex gap-2 mt-4">
            <Button :disabled="submitDisabled" @click="createChannel">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>person_add</span>
                Add channel
            </Button>
            <Button severity="secondary" @click="isShown = false">
                <span class="material-symbols-outlined">close</span>
                Close
            </Button>
        </div>
    </Dialog>

</template>
