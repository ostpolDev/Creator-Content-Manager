<script setup>
import api from '@/services/api';
import { computed, onMounted, ref } from 'vue';
import Comment from './Comment.vue';


const { target } = defineProps({
    target: { type: String, required: true }
});

const comments = ref([]);
const isLoading = ref(true);
const commentQuery = ref({ limit: 25, skip: 0, parent: "", identifier: target })
const reachedEnd = ref(false);
const comment = ref("");

const canSubmitComment = computed(() => !isLoading.value && comment.value && comment.value.trim());

const loadComments = async (append, parent) => {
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

const addCommentOnTop = async (id) => {
    const query = new URLSearchParams({
        id,
        limit: 1,
        identifier: target
    });

    const res = await api.get(`/api/comments/list?${query.toString()}`);
    if (!res.data.items || res.data.items.length <= 0) {
        return;
    }

    comments.value = [res.data.items[0], ...comments.value];
}

const submitComment = async (parent) => {
    if (!canSubmitComment.value) return;

    isLoading.value = true;

    try {

        const res = await api.post("/api/comments/add", {
            identifier: target,
            content: comment.value,
            parent
        });

        console.log(res);
        

        await addCommentOnTop(res.data.comment);

        comment.value = "";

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
        
        <div class="flex flex-col gap-1.5 mx-auto w-full mb-8">
            <Label for="comment-input">Comment</Label>
            <Textarea id="comment-input" v-model="comment" placeholder="Write a public comment..." />
            <div class="flex justify-between items-start">
                <Button :disabled="!canSubmitComment" @click="submitComment()">
                    <span class="material-symbols-outlined">send</span>
                    <span>Submit</span>
                </Button>
                <small class="text-xs text-right">{{ comment.length }} / 2048</small>
            </div>
        </div>

        <Comment v-for="comment, i in comments" :key="comment.id" v-model:comment="comments[i]" class="mb-8" @delete="comments.splice(i, 1)" />

        <Button :disabled="isLoading || reachedEnd" @click="loadComments(true)">
            <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
            <span class="material-symbols-outlined" v-else>add</span>
            <span>{{ reachedEnd ? 'End reached' : 'Load more' }}</span>
        </Button>

    </BlockUI>
</template>
