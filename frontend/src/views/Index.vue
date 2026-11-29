<script setup>
import Video from '@/components/Video.vue';
import api from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const searchInput = ref("");
const hint = ref("");

const auth = useAuthStore();
const router = useRouter();

const performSearch = () => {
    router.push(`/assets?q=${encodeURIComponent(searchInput.value)}`);
}

const checkEnter = (e) => {
    if (e.key == "Enter") {
        performSearch();
    }
}

onMounted(() => {
    loadHint();
})

const loadHint = async () => {
    try {
        const res = await api.get("/api/general/hint");
        hint.value = res.data.hint;
    } catch (e) {
        console.error(e);
    }
}

</script>

<template>
    <h1 class="text-2xl">Creator Content Manager</h1>
    <p>Welcome {{ auth.user.name || auth.user.display_name }}! This is your overview.</p>

    <InputGroup class="mt-4">
        <IconField>
            <InputText v-model="searchInput" placeholder="Search..." @keydown="checkEnter" />
            <InputIcon v-if="searchInput" class="cursor-pointer" @click="searchInput = ''">
                <span class="material-symbols-outlined">close</span>
            </InputIcon>
        </IconField>
        <InputGroupAddon>
            <Button severity="secondary" variant="text" icon-only @click="performSearch">
                <span class="material-symbols-outlined">search</span>
            </Button>
        </InputGroupAddon>
    </InputGroup>

    <Message severity="info" class="my-4" v-if="hint">
        <template #icon>
            <span class="material-symbols-outlined">info</span>
        </template>
        <p>
            <strong>Tip: </strong>
            <span>{{ hint }}</span>
        </p>
    </Message>

    <h2 class="text-xl">Latest videos</h2>
    <p>The 10 latest videos across all of your channels</p>

    <div class="flex gap-5 flex-wrap mt-2">
        <Video :video="{title: 'TESTING', image: 'https://placehold.co/1920x720'}" />
    </div>
</template>
