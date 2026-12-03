<script setup>
import DateTimeString from './DateTimeString.vue';


const { comment } = defineProps({ comment: { type: Object, required: true } });

</script>

<template>
    <div class="comment" :data-comment-id="comment.id">
        <Avatar :image="comment.author_image_url" size="small" shape="circle" />
        <div class="flex flex-col gap-1">
            <p>
                <RouterLink :to="`/users/view/${encodeURIComponent(comment.author_username)}`">
                    {{ comment.author_display_name }} <span class="text-xs text-gray-500">@{{ comment.author_username }}</span>
                </RouterLink> <DateTimeString class="text-xs text-gray-500" :date="comment.created_at" /></p>
            <p>{{ comment.content }}</p>
        </div>
    </div>
</template>

<style scoped>
.comment {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 10px;
}
</style>
