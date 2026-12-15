<script setup>
import api from '@/services/api';
import { computed, onMounted, ref, watch } from 'vue';

const emit = defineEmits(['uploaded'])

const props = defineProps({
    assetid: {
        type: String
    }
})

const assetId = ref(props.assetid);
const isLoading = ref(false);
const fileTypes = ref(null);
const licenseTypes = ref([]);
const assetTypes = ref([]);

const assetInfo = ref({
    name: "",
    batchName: "",
    description: "",
    legalInfo: "",
    type: null,
    tags: [],
    source: "",
    price: 0.0,
    license: { label: "None", value: "None" },
    supportsYoutube: true,
    supportsTwitch: true,
    nsfw: false
});

const files = ref([]);
const fileNames = ref("");

const submitDisabled = computed(() => files.value.length <= 0 || isLoading.value || !assetInfo.value.type);

watch(() => props.assetid, (val) => updateAssetId(val));

const updateAssetId = async (id) => {
    assetId.value = id;
    isLoading.value = true;

    try {

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    loadFileTypes();
})

const loadFileTypes = async () => {
    try {
        const res = await api.get("/api/assets/fileTypes");
        fileTypes.value = res.data.types;
        licenseTypes.value = Object.keys(res.data.licenseTypes).map(x => ({
            label: x,
            value: x,
            help: res.data.licenseTypes[x].msg
        }));
        
        assetTypes.value = Object.keys(res.data.assetTypes).map(x => ({
            label: res.data.assetTypes[x],
            value: x
        }))
    } catch (e) {
        console.error(e);
    }
}

const onFileSelect = (e) => {
    files.value = e.files;
    fileNames.value = files.value.map(x => x.name).join(", ");

    if (!files.value || files.value.length <= 0) return;

    let audioFile = null;
    for (let i = 0; i < files.value.length; i++) {
        if (files.value[i].type.startsWith("audio")) {
            audioFile = files.value[i];
        }
    }

    if (!audioFile) {
        let type = files.value[0].type;
        
        if (type.startsWith("image")) {
            assetInfo.value.type = assetTypes.value.find(x => x.value == "image")
        } else if (type.startsWith("video")) {
            assetInfo.value.type = assetTypes.value.find(x => x.value == "video")
        } else {
            assetInfo.value.type = assetTypes.value.find(x => x.value == "text")
        }
        return;
    }

    let audio = document.createElement("audio");
    const reader = new FileReader();

    reader.addEventListener("load", () => {
        audio.oncanplay = () => {
            if (audio.duration > 60) {
                assetInfo.value.type = assetTypes.value.find(x => x.value == "music")
            } else {
                assetInfo.value.type = assetTypes.value.find(x => x.value == "soundEffect")
            }
            audio.remove();
        }
        audio.onerror = () => {
            assetInfo.value.type = assetTypes.value.find(x => x.value == "music")
        }
        audio.src = reader.result;
    }, false);
    reader.readAsDataURL(audioFile);
}

const uploadFiles = async () => {
    isLoading.value = true;

    try {

        const formData = new FormData();
        for (let i = 0; i < files.value.length; i++) {
            formData.append("assets", files.value[i]);
        }
        formData.append("name", assetInfo.value.name);
        formData.append("batchName", assetInfo.value.batchName);
        formData.append("description", assetInfo.value.description);
        formData.append("legal", assetInfo.value.legalInfo);
        formData.append("assetType", assetInfo.value.type.value);
        formData.append("tags", assetInfo.value.tags?.join(",") || '');
        formData.append("source", assetInfo.value.source);
        formData.append("price", assetInfo.value.price);
        formData.append("licenseType", assetInfo.value.license.value);

        const res = await api.post("/api/assets/add", formData, {
            headers: {
                "Content-Type": "multipart/form-data"
            }
        });

        if (!res.data.success) {
            window?.$emitter?.emit('toast', { severity: "error", msg: res.data.msg });
            return;
        }

        emit('uploaded');
        window?.$emitter?.emit("refresh_assets");

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

</script>

<template>
    <Message severity="info" closable class="mb-4">
        <template #icon>
            <span class="material-symbols-outlined">info</span>
        </template>
        <p>Please make sure that the asset is freely useable on video or live-streaming platforms, and that if there are special permissons that need to be given, that you add them accordingly.</p>
    </Message>

    <BlockUI :blocked="isLoading">
        <div class="flex flex-col gap-1.5 mx-auto w-full">
            <div class="flex gap-2 align-middle">
                <FileUpload ref="fu" mode="basic" chooseLabel="Choose files" :multiple="true" @uploader="onFileSelect" customUpload auto />
                <span class="noOverflow" :title="fileNames">{{ fileNames }}</span>
            </div>
            <Skeleton height="14px" v-if="!fileTypes" />
            <small class="text-sm" v-else>Supported file types are {{ fileTypes.join(", ") }}</small>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="name-input">Name</Label>
            <InputText id="name-input" v-model="assetInfo.name" placeholder="Super cool asset name" />
            <Message severity="warn" closable v-if="assetInfo.name && files.length > 1">
                <template #icon>
                    <span class="material-symbols-outlined">warning</span>
                </template>
                If multiple files are uploaded and a name is entered, all assets will be renamed to the same thing. Use the batch name instead to keep the individual names.
            </Message>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="batch-name-input">Batch name</Label>
            <InputText id="batch-name-input" v-model="assetInfo.batchName" placeholder="Album by person" />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="description-input">Description</Label>
            <Textarea id="description-input" v-model="assetInfo.description" placeholder="Asset description..." />
            <small class="text-xs text-right">{{ assetInfo.description.length }} / 2048</small>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="legal-input">Legal / rights information</Label>
            <Textarea id="legal-input" v-model="assetInfo.legalInfo" placeholder="Asset legal information..." />
            <small class="text-xs text-right">{{ assetInfo.legalInfo.length }} / 2048</small>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="type-input">Asset type</Label>
            <Select v-if="assetTypes.length > 0" v-model="assetInfo.type" id="type-input" :options="assetTypes" optionLabel="label" filter filterBy="label" checkmark placeholder="Select an asset type" fluid />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="tags-input">Asset tags</Label>
            <InputTags v-model="assetInfo.tags" fluid id="tags-input" />
            <small class="text-xs">Type and press enter to add a tag</small>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="source-input">Source URL</Label>
            <InputText id="source-input" v-model="assetInfo.source" placeholder="https://example.com/" fluid />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="price-input">Price</Label>
            <InputNumber id="price-input" v-model="assetInfo.price" placeholder="€0.0" fluid mode="currency" currency="EUR" />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="license-input">License</Label>
            <Select v-model="assetInfo.license" id="license-input" :options="licenseTypes" optionLabel="label" filter filterBy="label" checkmark fluid />
            <small class="text-xs">{{ licenseTypes.find(x => x.value == assetInfo.license.value)?.help || '' }}</small>
        </div>

        <div class="flex items-center gap-2 mt-4">
            <Checkbox v-model="assetInfo.supportsYoutube" binary inputId="supports-youtube-check" />
            <Label for="supports-youtube-check">Allowed on YouTube</Label>
        </div>
        <div class="flex items-center gap-2 mt-2">
            <Checkbox v-model="assetInfo.supportsTwitch" binary inputId="supports-twitch-check" />
            <Label for="supports-twitch-check">Allowed on Twitch / Live streaming</Label>
        </div>
        <div class="flex items-center gap-2 mt-4">
            <Checkbox v-model="assetInfo.nsfw" binary inputId="nsfw-check" />
            <Label for="nsfw-check">NSFW</Label>
        </div>

        <Button class="mt-4" :disabled="submitDisabled" @click="uploadFiles" fluid>
            <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
            <span class="material-symbols-outlined" v-else>upload</span>
            Upload files
        </Button>
    </BlockUI>

</template>

<style scoped>
.noOverflow {
    display: block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 50%;
}
</style>
