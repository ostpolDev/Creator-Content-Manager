<script setup>
import { ref } from 'vue';


const home = ref(null);
const breadcrumb = defineModel();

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
</template>
