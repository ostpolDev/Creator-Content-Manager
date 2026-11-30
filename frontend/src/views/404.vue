<script setup>
import { useRouter } from 'vue-router';


const router = useRouter();

</script>

<template>
    <h1 class="text-2xl">404</h1>
    <p class="mb-4">The page you were looking for at <i>{{ router.currentRoute.value.path }}</i> was not found!</p>

    <Button severity="secondary" as-child v-slot="slotProps" class="mt-4">
        <RouterLink :to="'/'" :class="`${slotProps.class} flex-1`">
            <span class="material-symbols-outlined">home</span>
            Go back home
        </RouterLink>
    </Button>
</template>
