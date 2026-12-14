<script setup>
import { computed, onMounted, ref } from 'vue';
import DateTimeString from './DateTimeString.vue';
import api from '@/services/api.js';
import { useConfirm } from 'primevue/useconfirm';
import Comments from './Comments.vue';

const confirm = useConfirm();
const emit = defineEmits(['delete']);
const { target } = defineProps(['target']);

const comment = defineModel("comment");
const isLoading = ref(false);
const isLoadingDelete = ref(false);
const isShowingReplies = ref(false);

const likeComment = async () => {
    isLoading.value = true;

    try {

        const res = await api.post("/api/comments/like", { comment: comment.value.id });
        comment.value.isLiked = res.data.isLiked;
        comment.value.likes = res.data.likes;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const deleteComment = (event) => {
    if (!comment.value.isAuthor) return;

    confirm.require({
        target: event.currentTarget,
        message: "Are you sure you want to delete this comment forever?",
        rejectProps: {
            label: "Cancel",
            severity: "secondary",
            outlined: true
        },
        acceptProps: {
            label: "Delete",
            severity: "danger"
        },
        accept: async () => {
            isLoadingDelete.value = true;

            try {

                await api.post("/api/comments/delete", { comment: comment.value.id });
                
                window?.$emitter?.emit('toast', { msg: "Successfully deleted your comment", severity: "success" })
                emit("delete");
            } catch (e) {
                window?.$emitter?.emit('toast', { error: e });
            } finally {
                isLoadingDelete.value = false;
            }
        }
    })
}

onMounted(() => {
    if (typeof comment.value.expanded !== "boolean") {
        comment.value.expanded = false;
    }
})

</script>

<template>
    <div class="comment" :data-comment-id="comment.id">
        <Avatar :image="comment.author_image_url" size="small" shape="circle" />
        <div class="flex flex-col gap-1">
            <p>
                <RouterLink :to="`/users/view/${encodeURIComponent(comment.author_username)}`">
                    {{ comment.author_display_name }} <span class="text-xs text-gray-500">@{{ comment.author_username }}</span>
                </RouterLink> <DateTimeString class="text-xs text-gray-500" :date="comment.created_at" /></p>
            <p class="content">{{ comment.content }}</p>
            <div class="mt-1 flex gap-1 justify-between">
                <div class="flex gap-1">
                    <Button variant="text" severity="secondary" @click="isShowingReplies = !isShowingReplies">
                        <span class="material-symbols-outlined">reply</span>
                        <span v-if="comment.replies > 0">{{ comment.replies.toLocaleString() }}</span>
                    </Button>
                    <Button variant="text" :severity="comment.isLiked ? 'contrast' : 'secondary'" icon-only :disabled="isLoading" @click="likeComment">
                        <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                        <span class="material-symbols-outlined" v-else>{{ comment.isLiked ? 'star_shine' : 'star' }}</span>
                        <span v-if="comment.likes > 0"> {{ comment.likes.toLocaleString() }}</span>
                    </Button>
                </div>
                <Button variant="text" severity="danger" icon-only v-if="comment.isAuthor" :disabled="isLoadingDelete" @click="deleteComment">
                    <span class="material-symbols-outlined animate-spin" v-if="isLoadingDelete">progress_activity</span>
                    <span class="material-symbols-outlined" v-else>delete</span>
                </Button>
            </div>
            <Comments v-if="isShowingReplies" :parent="comment.id" :target="target" />
        </div>
    </div>
</template>

<style scoped>
.comment {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 10px;
}

.content {
    max-width: 100%;
    overflow-wrap: anywhere;
}
</style>
