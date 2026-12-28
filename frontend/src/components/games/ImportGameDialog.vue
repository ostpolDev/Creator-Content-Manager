<script setup>
import api from '@/services/api';
import { computed, ref } from 'vue';


const isShown = defineModel('visible');
const isLoading = ref(false);
const steamid = ref("");

const emit = defineEmits(['created']);

const submitDisabled = computed(() => isLoading.value || !isValidId(steamid.value))

const isValidId = (id) => {
    return id && ((id.startsWith("http") && id.includes("steam")) || !isNaN(id))
}

const save = async () => {
    isLoading.value = true;

    try {

        const res = await api.post("/api/games/addSteam", {
            id: steamid.value
        })

        emit('created', res.data.id);
        isShown.value = false;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

</script>

<template>
    <Dialog v-model:visible="isShown" modal header="Import Steam game"
        :style="{ maxWidth: '50rem', width: '100%' }">

        <div class="flex flex-col gap-1.5 mx-auto w-full">
            <Label for="steam-url-input">Steam ID or URL</Label>
            <IconField>
                <InputIcon>
                    <span class="material-symbols-outlined">store</span>
                </InputIcon>
                <InputText id="steam-url-input" v-model="steamid" placeholder="440" fluid />
            </IconField>
        </div>
        
        <div class="flex gap-2 mt-4">
            <Button :disabled="submitDisabled" @click="save">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>add</span>
                Import
            </Button>
            <Button severity="secondary" outlined @click="isShown = false">
                <span class="material-symbols-outlined">close</span>
                Close
            </Button>
        </div>

    </Dialog>
</template>
