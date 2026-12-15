<script setup>
import { computed, onMounted, ref } from 'vue';
import RouterIconButton from '../RouterIconButton.vue';
import api from '@/services/api.js';
import DateTimeString from '../DateTimeString.vue';
import { useConfirm } from 'primevue/useconfirm';
import { toParams } from '@/modules/helpers.js';

const { asset } = defineProps({
    asset: { required: true }
});

const confirm = useConfirm();
const emit = defineEmits(['created']);

const showCreateModal = ref(false);
const showNoteModal = ref(false);
const isLoading = ref(true);
const isLoadingCreate = ref(false);
const isLoadingDelete = ref(false);

const noteTitle = ref("");
const noteContent = ref("");
const previewNoteData = ref(null);

const notes = ref([]);
const reachedEnd = ref(false);

const searchQuery = ref({ limit: 25, skip: 0, asset });

const isSubmitDisabled = computed(() => isLoadingCreate.value || !noteContent.value || !noteContent.value.trim() || noteContent.value.length > 2048);

const createNote = async () => {
    isLoadingCreate.value = true;
    reachedEnd.value = false;

    try {

        const res = await api.post("/api/notes/create", {
            asset,
            content: noteContent.value,
            title: noteTitle.value
        });

        console.log(res);

        showCreateModal.value = false;
        emit('created', res.data.note);
        refresh();

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoadingCreate.value = false;
    }
}

const performSearch = async (append) => {
    isLoading.value = true;

    try {

        const params = toParams(searchQuery.value);

        const res = await api.get(`/api/notes/list?${params.toString()}`);

        if (append) {
            notes.value.push(...res.data.notes);
        } else {
            notes.value = res.data.notes;
        }

        reachedEnd.value = res.data.reachedEnd;
        searchQuery.value.skip = notes.value.length;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const refresh = () => {
    searchQuery.value.skip = 0;
    performSearch(false);
}

onMounted(() => {
    performSearch(false);
})

const loadMore = () => {
    performSearch(true);
}

const showNote = async (id) => {
    isLoading.value = true;

    try {

        const res = await api.get(`/api/notes/get/${encodeURIComponent(id)}`);

        previewNoteData.value = res.data.note;
        showNoteModal.value = true;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const deleteNote = (event) => {
    if (!previewNoteData.value || !previewNoteData.value.id) return;

    confirm.require({
        target: event.currentTarget,
        message: "Are you sure you want to delete this note forever?",
        rejectProps: {
            label: "Cancel",
            severity: "secondary",
            outlined: true
        },
        acceptProps: {
            label: "Delete",
            severity: "danger"
        },
        accept: async () => {
            isLoadingDelete.value = true;
            try {

                await api.post("/api/notes/delete", {
                    note: previewNoteData.value.id
                })

                showNoteModal.value = false;

                refresh();

            } catch (e) {
                window?.$emitter?.emit('toast', { error: e });
            } finally {
                isLoadingDelete.value = false;
            }
        }
    })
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

    <Dialog v-model:visible="showNoteModal" modal :header="previewNoteData?.title || 'Note'"  :style="{maxWidth: '50rem', width: '100%'}">
        <pre>{{ previewNoteData?.content || '' }}</pre>
        <div class="flex gap-2 mt-4">
            <Button class="mt-4" severity="secondary" @click="showNoteModal = false">
                <span class="material-symbols-outlined">close</span>
                Close
            </Button>
            <Button class="mt-4" severity="danger" @click="deleteNote" outlined :disabled="isLoadingDelete">
                <span class="material-symbols-outlined animate-spin" v-if="isLoadingDelete">progress_activity</span>
                <span class="material-symbols-outlined" v-else>delete</span>
                Delete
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

    <DataTable :value="notes" :loading="isLoading" lazy table-style="min-width: 50rem" data-key="id" class="my-2">
        <Column header="Title">
            <template #body="column">
                <a @click="showNote(column.data.id)" class="cursor-pointer">{{ column.data.title || column.data.preview }}</a>
            </template>
        </Column>
        <Column header="Created at">
            <template #body="column">
                <DateTimeString :date="column.data.created_at" />
            </template>
        </Column>

        <template #empty>
            <p>No notes found for this asset</p>
        </template>

        <template #footer>
            <Button severity="secondary" :disabled="isLoading" @click="loadMore" v-if="!reachedEnd">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>cached</span>
                {{ isLoading ? 'Loading...' : 'Load more' }}
            </Button>
            <span v-else class="text-gray-400 text-xs">End reached</span>
        </template>
    </DataTable>

</template>

<style scoped>

pre {
    white-space: wrap;
}

</style>
