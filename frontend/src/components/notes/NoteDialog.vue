<script setup>
import api from '@/services/api';
import { useConfirm } from 'primevue/useconfirm';
import { ref, watch } from 'vue';

const confirm = useConfirm();

const show = ref(false);
const { note } = defineProps(['note']);
const noteData = ref(null);
const isLoadingDelete = ref(false);
const isLoading = ref(false);

const deleteNote = (event) => {
    if (!noteData || !noteData.id) return;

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
                    note: noteData.id
                })

                show.value = false;

                refresh();

            } catch (e) {
                window?.$emitter?.emit('toast', { error: e });
            } finally {
                isLoadingDelete.value = false;
            }
        }
    })
}

const loadNote = async () => {
    if (isLoading.value || !note) return;

    try {

        const res = await api.get(`/api/notes/get/${encodeURIComponent(note)}`);
        noteData.value = res.data.note;
        show.value = true;
        
    } catch (e) {
        console.error(e);
    }
}

watch(() => note, (val) => {
    if (val) {
        show.value = true;
        loadNote();
    } else {
        show.value = false;
    }
}, { immediate: true });

</script>

<template>
    <Dialog v-model:visible="show" modal :header="noteData?.title || 'Note'"  :style="{maxWidth: '50rem', width: '100%'}">
        <Skeleton v-if="isLoading" class="mb-2" />
        <div v-else>
            <pre>{{ noteData?.content || '' }}</pre>
            <div class="flex gap-2 mt-4">
                <Button class="mt-4" severity="secondary" @click="show = false">
                    <span class="material-symbols-outlined">close</span>
                    Close
                </Button>
                <Button class="mt-4" severity="danger" @click="deleteNote" outlined :disabled="isLoadingDelete">
                    <span class="material-symbols-outlined animate-spin" v-if="isLoadingDelete">progress_activity</span>
                    <span class="material-symbols-outlined" v-else>delete</span>
                    Delete
                </Button>
            </div>
        </div>
    </Dialog>
</template>
