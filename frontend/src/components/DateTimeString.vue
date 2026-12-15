<script setup>
import { DateTime } from "luxon"

const { date } = defineProps({
    date: {
        type: Date | String,
        required: true
    }
})

const datetime = typeof date === "string" ? new Date(date) : date;
const lux = DateTime.fromJSDate(datetime);
const diff = lux.diffNow('months').months;
const formatted = lux.toFormat("DD, HH:mm");

const content = diff <= -1 ? formatted : lux.toRelative();
const title = diff <= -1 ? lux.toRelative() : formatted;

</script>

<template>
    <span :title="title">{{ content }}</span>
</template>
