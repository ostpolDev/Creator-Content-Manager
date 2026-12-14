<script setup lang="ts">
import { computed, ref } from 'vue';
import RouterIconButton from './RouterIconButton.vue';
import api from '@/services/api.js';

const { asset } = defineProps({
    asset: { required: true }
});

const emit = defineEmits(['created']);

const showCreateModal = ref(false);
const isLoading = ref(false);
const isLoadingCreate = ref(false);

const noteTitle = ref("");
const noteContent = ref("");

const isSubmitDisabled = computed(() => isLoadingCreate.value || !noteContent.value || !noteContent.value.trim() || noteContent.value.length > 2048);

const createNote = async () => {
    isLoadingCreate.value = true;

    try {

        const res = await api.post("/api/notes/create", {
            asset,
            content: noteContent.value,
            title: noteTitle.value
        });

        console.log(res);

        showCreateModal.value = false;
        emit('created', res.data.note);

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoadingCreate.value = false;
    }
}

</script>

<script setup>

</script>

<template>

    <Dialog v-model:visible="showCreateModal" modal header="Add a note" :style="{maxWidth: '50rem', width: '100%'}">

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="note-title">Title (optional)</Label>
            <InputText id="note-title" v-model="noteTitle" placeholder="Note title... (optional)" />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="note-content">Content</Label>
            <Textarea id="note-content" v-model="noteContent" placeholder="Note content..." required />
            <small class="text-xs text-right">{{ noteContent.length }} / 2048</small>
        </div>

        <div class="flex gap-2 mt-4">
            <Button @click="createNote" :disabled="isSubmitDisabled">
                <span class="material-symbols-outlined animate-spin" v-if="isLoadingCreate">progress_activity</span>
                <span class="material-symbols-outlined" v-else>note_add</span>
                <span>Create note</span>
            </Button>
            <Button severity="secondary" @click="showCreateModal = false">
                <span class="material-symbols-outlined">close</span>
                <span>Cancel</span>
            </Button>
        </div>
    </Dialog>

    <Message severity="secondary" class="my-2">
        <p>You can create private notes for every assets that can only be viewed by yourself if you intend to add more information to this asset that you would like to keep to yourself.</p>
    </Message>
    <div class="flex gap-2">
        <Button outlined @click="showCreateModal = !showCreateModal">
            <span class="material-symbols-outlined">note_add</span>
            Create a new note
        </Button>
        <RouterIconButton severity="secondary" icon="note_stack" label="View all my notes" route="/notes" />
    </div>
</template>
