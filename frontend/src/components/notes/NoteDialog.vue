<script setup>
import { useConfirm } from 'primevue/useconfirm';
import { ref } from 'vue';

const confirm = useConfirm();

const show = defineModel("visible");
const { note } = defineProps(['note']);
const isLoadingDelete = ref(false);

const deleteNote = (event) => {
    if (!note || !note.id) return;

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
                    note: note.id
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

</script>

<template>
    <Dialog v-model:visible="show" modal :header="note?.title || 'Note'"  :style="{maxWidth: '50rem', width: '100%'}">
        <pre>{{ note?.content || '' }}</pre>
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
    </Dialog>
</template>
