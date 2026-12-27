<script setup>
import api from '@/services/api';
import { computed, onMounted, ref, watch } from 'vue';
import UserSelect from '../users/UserSelect.vue';

const emit = defineEmits(['created', 'saved']);

const isShown = defineModel("visible");
const isLoading = ref(false);
const channels = ref([]);

const selectedChannel = ref(null);
const youtubeId = ref("");
const title = ref("");
const releaseDate = ref();

const videoData = defineModel('video');

const editors = ref([]);
const starring = ref([]);

const submitDisabled = computed(() => isLoading.value || !selectedChannel.value)

const loadChannels = async () => {
    isLoading.value = true;

    try {

        const res = await api.get("/api/channels/list");
        channels.value = res.data.items.map(x => (
            {
                label: x.name,
                value: x.id
            }
        ))

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const addStarring = (user) => {
    if (starring.value.findIndex(x => x.username == user.username) == -1) {
        starring.value.push(user);
    }
}

const addEditor = (user) => {
    if (editors.value.findIndex(x => x.username == user.username) == -1) {
        editors.value.push(user);
    }
}

const removeStarring = (id) => {
    const i = starring.value.findIndex(x => x.username == id);
    if (i !== -1) {
        starring.value.splice(i, 1);
    }
}

const removeEditor = (id) => {
    const i = editors.value.findIndex(x => x.username == id);
    if (i !== -1) {
        editors.value.splice(i, 1);
    }
}

const addVideo = async () => {
    isLoading.value = true;

    try {

        if (videoData.value) {
            await api.post(`/api/videos/edit/${encodeURIComponent(videoData.value.id)}`, {
                channel: selectedChannel.value.value,
                youtube: youtubeId.value,
                title: title.value,
                editors: editors.value.map(x => x.username),
                starring: starring.value.map(x => x.username),
                plannedRelease: releaseDate.value
            })

            videoData.value.channel = selectedChannel.value.value;
            videoData.value.channel_name = selectedChannel.value.label;
            videoData.value.youtube_id = youtubeId.value;
            videoData.value.uploaded_at = releaseDate.value;
            videoData.value.members = [
                ...editors.value.map(x => ({...x, isEditor: true})),
                ...starring.value.map(x => ({...x, isStarring: true}))
            ]

            emit('created', videoData.id);
        } else {

            const res = await api.post("/api/videos/add", {
                channel: selectedChannel.value.value,
                id: youtubeId.value,
                starring: starring.value.map(x => x.username),
                editors: editors.value.map(x => x.username),
                name: title.value,
                plannedReleaseDate: releaseDate.value
            });
    
            emit('created', res.data.video);
        }

        isShown.value = false;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    loadChannels();
})

watch(isShown, (val) => {
    if (val) {
        if (videoData.value) {
            selectedChannel.value = { label: videoData.value.channel_name, value: videoData.value.channel };
            youtubeId.value = videoData.value.youtube_id;
            title.value = videoData.value.title;
            releaseDate.value = videoData.value.uploaded_at;
            if (videoData.value.members) {
                editors.value = videoData.value.members.filter(x => x.isEditor);
                starring.value = videoData.value.members.filter(x => x.isStarring);
            } else {
                editors.value = [];
                starring.value = [];
            }
        } else {
            selectedChannel.value = null;
            youtubeId.value = "";
            title.value = "";
            releaseDate.value = null;
            editors.value = [];
            starring.value = [];
        }
    }
})

</script>

<template>
    <Dialog v-model:visible="isShown" modal :header="video ? 'Edit video settings' : 'Add a video'"
        :style="{ maxWidth: '50rem', width: '100%' }">

        <BlockUI :blocked="isLoading">
            <div class="flex flex-col gap-1.5">
                <Label for="add-channel-select">Channel</Label>
                <Select id="add-channel-select" v-model="selectedChannel" :options="channels" option-label="label" filter filterBy="label" checkmark placeholder="Select a channel" fluid />
            </div>
    
            <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
                <Label for="youtube-id-input">YouTube video ID or URL</Label>
                <InputText id="youtube-id-input" v-model="youtubeId" placeholder="R_FQU4KzN7A" />
                <small class="text-gray-500 text-xs">Either the ID of the video, or a link to a video. This is optional if you want to create an empty video.</small>
            </div>
    
            <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
                <Label for="add-title-input">Video title</Label>
                <InputText id="add-title-input" v-model="title" placeholder="Video title" :disabled="!!youtubeId" />
                <small class="text-gray-500 text-xs">Use this if your video isn't on YouTube yet. This will be overridden once you add the YouTube link.</small>
            </div>
    
            <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
                <Label for="release-date-input">Planned release date</Label>
                <DatePicker v-model="releaseDate" placeholder="Planned release date" />
            </div>
    
            <UserSelect label="Starring" :remove-on-selected="true" @on-selected="addStarring" />
            <div class="flex gap-2 flex-wrap my-2">
                <Tag severity="secondary" v-for="user in starring" :key="user.username" class="cursor-pointer" @click="removeStarring(user.username)">{{ user.display_name }}</Tag>
            </div>
    
            <UserSelect label="Editors" :remove-on-selected="true" @on-selected="addEditor" />
            <div class="flex gap-2 flex-wrap my-2">
                <Tag severity="secondary" v-for="user in editors" :key="user.username" class="cursor-pointer" @click="removeEditor(user.username)">{{ user.display_name }}</Tag>
            </div>
        </BlockUI>
        
        <div class="flex gap-2 mt-4">
            <Button outlined :disabled="submitDisabled" @click="addVideo">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>{{ video ? 'save' : 'add' }}</span>
                {{ video ? 'Save' : 'Add' }}
            </Button>
            <Button severity="secondary" outlined @click="isShown = false">
                <span class="material-symbols-outlined">close</span>
                Close
            </Button>
        </div>
        
    </Dialog>
</template>
