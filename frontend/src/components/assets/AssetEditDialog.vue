<script setup>
import api from '@/services/api';
import { computed, onMounted, ref, toRaw, watch } from 'vue';


const isShown = defineModel("visible");
const asset = defineModel("asset");
const { assetTypes, licenseTypes } = defineProps(["assetTypes", "licenseTypes"]);

const cloneData = (data) => structuredClone(toRaw(data));
const assetData = ref();
const assetType = ref({});
const assetLicense = ref({});

const isLoading = ref(false);
const submitDisabled = computed(() => isLoading.value || !assetData.value.name);

const licenseTypeArray = ref([]);

const initializeAsset = () => {
    initLicenseTypes();

    assetData.value = cloneData(asset.value);
    assetType.value = assetTypes.find(x => x.value == asset.value.type);
    if (assetData.value.tags) {
        assetData.value.tags = assetData.value.tags.split(",").map(x => x.trim());
    }
    assetLicense.value = licenseTypeArray.value.find(x => x.value == (assetData.value.license || "None"))
    
}

const save = async () => {
    isLoading.value = true;

    try {

        await api.post("/api/assets/edit", {
            asset: assetData.value.id,
            name: assetData.value.name,
            description: assetData.value.description,
            legal: assetData.value.legal_information,
            assetType: assetType.value.value,
            tags: assetData.value.tags?.join(",") || '',
            source: assetData.value.source,
            price: assetData.value.price,
            licenseType: assetLicense.value.value,
            support_youtube: assetData.value.videos.toString(),
            support_twitch: assetData.value.streams.toString(),
            nsfw: assetData.value.nsfw
        })

        assetData.value.tags = assetData.value.tags?.join(",") || '';
        assetData.value.type = assetType.value.value;
        assetData.value.license = assetLicense.value.value;

        console.log(assetData.value.licenseType);
        

        asset.value = {
            ...toRaw(asset.value),
            ...toRaw(assetData.value)
        }

        isShown.value = false;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

const initLicenseTypes = () => {
    if (!licenseTypeArray.value || licenseTypeArray.value.length == 0) {
        licenseTypeArray.value = Object.keys(licenseTypes).map(x => ({
            label: x,
            value: x,
            help: licenseTypes[x].msg
        }));
    }
}

watch(asset, () => {
    initializeAsset();
}, { immediate: true });

watch(isShown, (val) => {
    if (val) {
        initializeAsset();
    }
})

onMounted(() => {
    initLicenseTypes();
})

</script>

<template>
    <Dialog v-model:visible="isShown" modal header="Edit asset"
        :style="{ maxWidth: '50rem', width: '100%' }">


        <Message severity="secondary" closable>
            <p>Here, you can edit most of the asset's settings. Some settings however may only be changed in the <RouterLink class="underline" :to="`/assets/batches/view/${encodeURIComponent(assetData.batch)}?focus=edit`">batch settings</RouterLink>.</p>
        </Message>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="name-input">Name</Label>
            <InputText id="name-input" v-model="assetData.name" placeholder="Super cool asset name" />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="description-input">Description</Label>
            <Textarea id="description-input" v-model="assetData.description" placeholder="Asset description..." />
            <small class="text-xs text-right">{{ assetData.description?.length || 0 }} / 2048</small>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="legal-input">Legal / rights information</Label>
            <Textarea id="legal-input" v-model="assetData.legal_information" placeholder="Asset legal information..." />
            <small class="text-xs text-right">{{ assetData.legal_information?.length || 0 }} / 2048</small>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="type-input">Asset type</Label>
            <Select v-if="assetTypes.length > 0" v-model="assetType" id="type-input" :options="assetTypes" optionLabel="label" filter filterBy="label" checkmark placeholder="Select an asset type" fluid />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="tags-input">Asset tags</Label>
            <InputTags v-model="assetData.tags" fluid id="tags-input" />
            <small class="text-xs">Type and press enter to add a tag</small>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="source-input">Source URL</Label>
            <InputText id="source-input" v-model="assetData.source" placeholder="https://example.com/" fluid />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="price-input">Price</Label>
            <InputNumber id="price-input" v-model="assetData.price" placeholder="€0.0" fluid mode="currency" currency="EUR" />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="license-input">License</Label>
            <Select v-model="assetLicense" id="license-input" :options="licenseTypeArray" optionLabel="label" filter filterBy="label" checkmark fluid />
            <small class="text-xs">{{ licenseTypeArray.find(x => x.value == assetLicense.value)?.help || '' }}</small>
        </div>

        <div class="flex items-center gap-2 mt-4">
            <Checkbox v-model="assetData.videos" binary inputId="supports-youtube-check" />
            <Label for="supports-youtube-check">Allowed on YouTube</Label>
        </div>
        <div class="flex items-center gap-2 mt-2">
            <Checkbox v-model="assetData.streams" binary inputId="supports-twitch-check" />
            <Label for="supports-twitch-check">Allowed on Twitch / Live streaming</Label>
        </div>
        <div class="flex items-center gap-2 mt-4">
            <Checkbox v-model="assetData.nsfw" binary inputId="nsfw-check" />
            <Label for="nsfw-check">NSFW</Label>
        </div>

        <div class="flex gap-2 mt-4">
            <Button :disabled="submitDisabled" @click="save">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>save</span>
                Save
            </Button>
            <Button severity="secondary" outlined @click="isShown = false">
                <span class="material-symbols-outlined">close</span>
                Close
            </Button>
        </div>

    </Dialog>
</template>
