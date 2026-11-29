<script setup>
import { useAuthStore } from '@/stores/auth';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const searchInput = ref("");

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
</template>
