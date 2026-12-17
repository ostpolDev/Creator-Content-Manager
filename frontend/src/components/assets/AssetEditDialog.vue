<script setup>
import { computed, ref, toRaw, watch } from 'vue';


const isShown = defineModel("visible");
const asset = defineModel("asset");
const { assetTypes } = defineProps(["assetTypes"]);

const cloneData = (data) => structuredClone(toRaw(data));
const assetData = ref();
const assetType = ref({});

const isLoading = ref(false);
const submitDisabled = computed(() => isLoading.value || !assetData.value.name);

const initializeAsset = () => {
    assetData.value = cloneData(asset.value);
    assetType.value = assetTypes.find(x => x.value == asset.value.type);
}

const save = async () => {

}

watch(asset, () => {
    initializeAsset();
}, { immediate: true });

watch(isShown, (val) => {
    if (val) {
        initializeAsset();
    }
})

</script>

<template>
    <Dialog v-model:visible="isShown" modal header="Edit asset"
        :style="{ maxWidth: '50rem', width: '100%' }">

        <p>Lorem ipsum dolor sit amet consectetur adipisicing elit. Architecto modi vero quaerat, rem perspiciatis vel similique quibusdam, odio voluptates suscipit odit iste nemo reiciendis sequi voluptatum fuga facere temporibus eligendi!</p>

    </Dialog>
</template>
