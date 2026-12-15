<script setup>
import { ref, watch } from 'vue';

const emit = defineEmits(['click']);

const props = defineProps({
    severity: {
        type: String
    },
    icon: {
        type: String
    },
    route: {
        type: String,
        required: true
    },
    label: {
        type: String
    },
    btnClass: {
        type: String
    },
    loading: {
        type: Boolean
    },
    variant: {
        type: String
    },
    target: {
        type: String
    },
    isExternal: {
        type: Boolean
    },
    iconOnly: {
        type: Boolean
    }
})

const refProps = ref({ ...props });

watch(props, (val) => refProps.value = { ...refProps.value, ...val });

</script>

<template>
    <Button :severity="refProps.severity || 'secondary'" as-child v-slot="slotProps" @click="emit('click')" :disabled="refProps.loading"  v-if="props.route" :variant="variant" :icon-only="iconOnly">
        <RouterLink :to="refProps.route" :class="`${slotProps.class}${refProps.btnClass ? ` ${refProps.btnClass}` : ''}`" v-if="!refProps.route.startsWith('http') && !refProps.isExternal">
            <span class="material-symbols-outlined animate-spin" v-if="refProps.loading">progress_activity</span>
            <span class="material-symbols-outlined" v-else-if="refProps.icon">{{ refProps.icon }}</span>
            {{ refProps.label }}
            <slot />
        </RouterLink>
        <a :target="refProps.target" :href="refProps.route" v-else :class="`${slotProps.class}${refProps.btnClass ? ` ${refProps.btnClass}` : ''}`">
            <span class="material-symbols-outlined animate-spin" v-if="refProps.loading">progress_activity</span>
            <span class="material-symbols-outlined" v-else-if="refProps.icon">{{ refProps.icon }}</span>
            {{ refProps.label }}
            <slot />
        </a>
    </Button>
    <Button v-else :severity="refProps.severity || 'secondary'" @click="emit('click')" :disabled="refProps.loading" :class="refProps.btnClass" :variant="variant">
        <span class="material-symbols-outlined animate-spin" v-if="refProps.loading">progress_activity</span>
        <span class="material-symbols-outlined" v-else-if="refProps.icon">{{ refProps.icon }}</span>
        {{ refProps.label }}
        <slot />
    </Button>
</template>
