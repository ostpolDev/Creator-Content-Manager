<script setup>
import api from '@/services/api';
import { ref } from 'vue';

const emit = defineEmits(['created']);

const asset = defineModel("asset");

const newPlaylistName = defineModel("name");
const newPlaylistDescription = ref("");
const newPlaylistPublic = ref(false);
const newPlaylistAutoAdd = ref(true);
const newPlaylistLoading = ref(false);
const isShown = defineModel("visible");

const submitCreateNewPlaylist = async () => {
    newPlaylistLoading.value = true;

    try {

        const res = await api.post("/api/assets/playlists/add", {
            name: newPlaylistName.value,
            description: newPlaylistDescription.value,
            public: newPlaylistPublic.value,
        })

        if (asset.value && newPlaylistAutoAdd.value && res.data.playlist) {
            await modifyAsset("add", res.data.playlist);
        }

        emit('created', res.data.playlist);

        isShown.value = false;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        newPlaylistLoading.value = false;
    }
}

const modifyAsset = async (mode, playlist_id) => {
    if (!asset) return;
    newPlaylistLoading.value = true;

    try {

        await api.post("/api/assets/playlists/modifyAssets", {
            mode,
            assets: asset.value,
            playlist: playlist_id
        })

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        newPlaylistLoading.value = false;
    }
}

</script>

<template>
    <Dialog v-model:visible="isShown" modal header="Create a new playlist"
        :style="{ maxWidth: '25rem', width: '100%' }">
        <div class="flex flex-col gap-1.5 mx-auto w-full">
            <Label for="new-playlist-name">Playlist title</Label>
            <InputText id="new-playlist-name" v-model="newPlaylistName" placeholder="Title your playlist..." required />
            <small class="text-xs text-right">{{ newPlaylistName.length }} / 128</small>
        </div>
        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="new-playlist-description">Description (optional)</Label>
            <Textarea id="new-playlist-description" v-model="newPlaylistDescription"
                placeholder="Describe your playlist (optional)..." />
            <small class="text-xs text-right">{{ newPlaylistDescription.length }} / 2048</small>
        </div>
        <div class="flex items-center gap-2 mt-4">
            <Checkbox v-model="newPlaylistPublic" binary inputId="public-check" />
            <Label for="public-check">This playlist is public</Label>

        </div>
        <div class="flex items-center gap-2 mt-4" v-if="asset">
            <Checkbox v-model="newPlaylistAutoAdd" binary inputId="auto-add-check" />
            <Label for="auto-add-check">Automatically add the asset to the playlist</Label>
        </div>
        <div class="flex gap-2 mt-4">
            <Button outlined :disabled="newPlaylistLoading || !newPlaylistName" @click="submitCreateNewPlaylist">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>add</span>
                Create
            </Button>
            <Button severity="secondary" @click="isShown = false">
                <span class="material-symbols-outlined">close</span>
                Close
            </Button>
        </div>
    </Dialog>
</template>
