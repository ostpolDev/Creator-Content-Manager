<script setup>
import NoteDialog from '@/components/notes/NoteDialog.vue';
import { toParams } from '@/modules/helpers';
import api from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const auth = useAuthStore();

const isLoading = ref(true);
const noteCount = ref(-1);
const notes = ref([]);
const reachedEnd = ref(false);
const previewNote = ref(router.currentRoute.value.query.note || null);
const searchQuery = ref({ limit: 50, skip: 0, q: router.currentRoute.value.query.q || "" });
const editingRows = ref([]);

const home = ref(null);
const breadcrumb = ref([
    { icon: "home", url: "/" },
    { icon: "people", url: "/users", label: "Users" },
    { icon: "person", url: `/users/view/${encodeURIComponent(auth.user.username)}`, label: auth.user.display_name },
    { icon: "note_stack", url: "/notes", label: "Notes" },
]);

const loadNoteCount = async () => {
    try {

        const res = await api.get("/api/notes/count");
        noteCount.value = res.data.count;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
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

const onRowEditSave = async (e) => {
    if (!e.newData || !e.newData.id) {
        console.error("No id!");
        return;
    }

    const index = notes.value.findIndex(x => x.id == e.newData.id);
    if (index == -1) {
        console.error(`Row not found: ${index} ${e.newData.id}`);
        return;
    }

    isLoading.value = true;

    try {

        const res = await api.post("/api/notes/rename", {
            note: e.newData.id,
            title: e.newData.title
        });

        if (!res.data.success) return;

        notes.value[index].title = res.data.title;
        notes.value[index].preview = res.data.preview;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    loadNoteCount();
    performSearch();
})

watch(() => router.currentRoute.value.query.note, (val) => {
    previewNote.value = val || null;
})

</script>

<template>

    <Breadcrumb :home="home" :model="breadcrumb" class="mb-4">
        <template #item="{ item, icon, label }">
            <span v-if="item.current" class="p-breadcrumb-item-link cursor-pointer">{{ label }}</span>
            <RouterLink v-else-if="icon && !label" class="p-breadcrumb-item-link cursor-pointer" :to="item.url">
                <span class="material-symbols-outlined">{{ icon }}</span>
            </RouterLink>
            <RouterLink v-else class="p-breadcrumb-item-link cursor-pointer" :to="item.url">
                <span class="material-symbols-outlined" v-if="icon">{{ icon }}</span>
                {{ label }}
            </RouterLink>
        </template>
    </Breadcrumb>

    <h1 class="text-2xl">My notes</h1>
    <Skeleton height="12px" v-if="noteCount < 0" />
    <p class="text-xs text-gray-400" v-else>You currently have <span :title="noteCount">{{ noteCount.toLocaleString() }}</span> note{{ noteCount != 1 ? 's' : '' }}</p>

    <NoteDialog :note="previewNote" :show-more-info="true" />

    <DataTable :value="notes" :loading="isLoading" lazy table-style="min-width: 50rem" data-key="id" class="my-4"
        edit-mode="row" @row-edit-save="onRowEditSave" v-model:editingRows="editingRows">
        <Column header="Title">
            <template #body="column">
                <a @click="previewNote = column.data.id" class="cursor-pointer">{{ column.data.title || column.data.preview }}</a>
            </template>
            <template #editor="{ data }">
                <InputText v-model="data.title" autofocus fluid size="small" />
            </template>
        </Column>
        <Column header="Asset">
            <template #body="column">
                <RouterLink :to="`/assets/view/${encodeURIComponent(column.data.asset_id)}?tab=notes`">
                    {{ column.data.asset_title }}
                </RouterLink>
            </template>
        </Column>
        <Column header="Created at">
            <template #body="column">
                <DateTimeString :date="column.data.created_at" />
            </template>
        </Column>
        <Column :rowEditor="true" bodyStyle="text-align:center"></Column>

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
