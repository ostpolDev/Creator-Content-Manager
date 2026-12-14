<script setup>
import api from '@/services/api';
import { onMounted, ref } from 'vue';
import Comment from './Comment.vue';
import CommentInputField from './CommentInputField.vue';


const { target, parent } = defineProps({
    target: { type: String, required: true },
    parent: { type: String, required: false }
});

const comments = ref([]);
const isLoading = ref(true);
const commentQuery = ref({ limit: 25, skip: 0, parent: parent || "", identifier: target })
const reachedEnd = ref(false);

const loadComments = async (append) => {
    isLoading.value = true;

    try {

        const params = new URLSearchParams({ ...commentQuery.value });
        const res = await api.get(`/api/comments/list?${params.toString()}`);

        if (append) {
            comments.value.push(...res.data.items);
        } else {
            comments.value = res.data.items;
        }

        commentQuery.value.skip = comments.value.length;
        reachedEnd.value = res.data.reachedEnd;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    loadComments();
})

</script>

<template>
    <BlockUI :blocked="isLoading">
        
        <CommentInputField v-model:comments="comments" v-model:loading="isLoading" :target="target" :parent="parent || ''" />

        <Comment v-for="comment, i in comments" :key="comment.id" v-model:comment="comments[i]" :target="target" class="mb-8" @delete="comments.splice(i, 1)" />

        <Button :disabled="isLoading || reachedEnd" @click="loadComments(true)" v-if="!parent || (parent && !reachedEnd)">
            <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
            <span class="material-symbols-outlined" v-else>add</span>
            <span>{{ reachedEnd ? 'End reached' : 'Load more' }}</span>
        </Button>

    </BlockUI>
</template>
