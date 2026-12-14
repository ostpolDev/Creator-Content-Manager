<script setup>
import api from '@/services/api';
import { computed, ref } from 'vue';

const loading = defineModel('loading');
const comments = defineModel('comments');
const { target, parent } = defineProps({
    target: {
        type: String,
        required: true
    },
    parent: {
        type: String
    }
});
const emit = defineEmits(['created']);

const comment = ref("");
const canSubmitComment = computed(() => !loading.value && comment.value && comment.value.trim());

const submitComment = async () => {
    if (!canSubmitComment.value) return;

    loading.value = true;

    try {

        const res = await api.post("/api/comments/add", {
            identifier: target,
            content: comment.value,
            parent
        });

        await addCommentOnTop(res.data.comment);

        comment.value = "";

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        loading.value = false;
    }
}

const addCommentOnTop = async (id) => {
    const query = new URLSearchParams({
        id,
        limit: 1,
        identifier: target,
        parent: parent || ''
    });

    const res = await api.get(`/api/comments/list?${query.toString()}`);
    if (!res.data.items || res.data.items.length <= 0) {
        return;
    }

    emit('created', res.data.items[0]);
    comments.value = [res.data.items[0], ...comments.value];
}

</script>

<template>

    <div class="flex flex-col gap-1.5 mx-auto w-full mb-8">
        <Label for="comment-input">{{ parent ? 'Reply' : 'Comment' }}</Label>
        <Textarea id="comment-input" v-model="comment" placeholder="Write a public comment..." />
        <div class="flex justify-between items-start">
            <Button :disabled="!canSubmitComment" @click="submitComment()">
                <span class="material-symbols-outlined">send</span>
                <span>Submit</span>
            </Button>
            <small class="text-xs text-right">{{ comment.length }} / 2048</small>
        </div>
    </div>

</template>
