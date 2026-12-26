<script setup>
import DateTimeString from '../DateTimeString.vue';


const { label, number, date } = defineProps({
    label: { type: String, required: true },
    number: { type: Number, required: false },
    date: { type: Date, required: false },
    title: { type: String, required: false },
    content: { type: String, required: false }
})

</script>

<template>
    <div>
        <p class="text-center text-gray-500">{{ label }}</p>
        <p class="text-center text-xl">
            <span v-if="typeof number !== 'undefined'" :title="title || number">{{ (number || 0).toLocaleString() }}</span>
            <span v-else-if="typeof content !== 'undefined'" :title="title">{{ content }}</span>
            <DateTimeString v-else-if="typeof date !== 'undefined'" :date="date" />
        </p>
    </div>
</template>
