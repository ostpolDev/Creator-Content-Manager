<script setup>

const { asset, licenseTypes } = defineProps({
    asset: { required: true },
    licenseTypes: { required: true }
})

</script>

<template>
    <Panel v-if="asset.license && asset.license != 'None'" header="License information" class="mt-4">
        <div class="licenseLayout">
            <img :src="licenseTypes[asset.license].icon" :alt="asset.license">
            <div>
                <p class="mb-1"><strong>{{ asset.license }}</strong></p>
                <p>{{ licenseTypes[asset.license].msg || "" }}</p>
                <p v-if="licenseTypes[asset.license].url">
                    <a :href="licenseTypes[asset.license].url" target="_BLANK" class="underline">Learn more</a>
                </p>
            </div>
        </div>
    </Panel>
</template>

<style scoped>
.licenseLayout {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 15px;
    align-items: center;
}
</style>
