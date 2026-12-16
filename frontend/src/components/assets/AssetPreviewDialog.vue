<script setup>
import { onMounted, ref, watch } from 'vue';
import RouterIconButton from '../RouterIconButton.vue';
import api from '@/services/api.js';
import { useRoute } from 'vue-router';

const isShown = ref(false);
const asset = ref({name: "", id: "", type: ""});
const isLoading = ref(true);
const hasFailed = ref(false);

const fileContentState = ref("loading");
const fileContent = ref(null);
const fileContentType = ref("text");

const route = useRoute();

const loadPreview = async () => {
    isLoading.value = true;
    fileContentState.value = "loading";

    try {

        const res = await api.get(`/api/assets/info/${encodeURIComponent(asset.value.id)}?type=content`);
        asset.value = res.data.asset;
        fileContent.value = res.data.type == "embed" ? `/api/assets/get/${encodeURIComponent(res.data.asset.id)}` : res.data.content;
        fileContentType.value = res.data.type == "embed" ? "embed" : "text";
        fileContentState.value = "success";

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
        hasFailed.value = true;
    } finally {
        isLoading.value = false;
    }
}

const loadBasicInfo = async () => {
    isLoading.value = true;
    fileContentState.value = "loading";

    try {

        const res = await api.get(`/api/assets/info/${encodeURIComponent(asset.value.id)}?type=none`);
        asset.value = res.data.asset;

        fileContentState.value = "success";
        fileContentType.value = "default";
        fileContent.value = `/api/assets/get/${encodeURIComponent(asset.value.id)}`
        isLoading.value = false;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
        hasFailed.value = true;
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    window.$emitter.on("asset_preview_dialogue", (data) => {
        if (data.type == "music" || data.type == "soundEffect") {
            window.$emitter.emit('show_music_player', data.id);
            return;
        }

        fileContentState.value = "loading";
        fileContent.value = null;
        fileContentType.value = "text";

        asset.value.id = data.id;
        asset.value.type = data.type;
        asset.value.name = "";
        isShown.value = true;

        if (asset.value.type == "text") {
            loadPreview();
        } else {
            loadBasicInfo();
        }
    })
    window.$emitter.on("close_asset_preview_dialogue", (id) => {
        isShown.value = false;
    })
})

watch(() => route.fullPath, () => isShown.value = false);

</script>

<template>
    <Dialog v-model:visible="isShown" modal :header="asset.name" :style="{maxWidth: '50rem', width: '100%'}">
        <Skeleton v-if="isLoading || fileContentState == 'loading'" />
        <Message v-else-if="hasFailed" severity="error">
            <p>Failed to load asset preview!</p>
        </Message>
        <section v-if="fileContentType == 'default'">
            <a v-if="asset.type == 'image'" :href="fileContent" class="block">
                <img class="assetImage" :src="fileContent" :alt="asset.name">
            </a>
            <video v-else-if="asset.type == 'video'" :src="fileContent" class="block mx-auto max-w-full max-h-[25dvh]"></video>
        </section>
        <section v-if="asset.type == 'text'">
            <Skeleton v-if="fileContentState == 'loading'" />
            <Message severity="error" v-else-if="fileContentState == 'failed'">Failed to load file contents</Message>
            <div v-else-if="fileContentState == 'success'">
                <pre v-if="fileContentType == 'text' && fileContent" v-html="fileContent" />
                <iframe v-else-if="fileContent && fileContentType == 'embed'" :src="fileContent" frameborder="0" />
                <p class="text-gray-500" v-else>No file contents</p>
            </div>
        </section>
        <div class="flex gap-2 mt-4">
            <RouterIconButton :route="`/assets/view/${encodeURIComponent(asset.id)}`" icon="link" label="View" />
            <Button severity="secondary" @click="isShown = false">
                <span class="material-symbols-outlined">close</span>
                Close
            </Button>
        </div>
    </Dialog>
</template>

<style scoped>
pre {
    white-space: wrap;
}

img.assetImage {
    max-height: 400px;
    width: auto;
    height: 100%;
    display: block;
    margin-inline: auto;
}

iframe {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 9;
}

</style>

<style>
pre ul {
    list-style: disc !important;
    padding-left: 2ch;
}
</style>
