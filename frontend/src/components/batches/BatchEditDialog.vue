<script setup>
import api from '@/services/api';
import { computed, ref, toRaw, watch } from 'vue';

const isShown = defineModel("visible");
const batch = defineModel("batch", { required: true });
const { batchTypes } = defineProps(["batchTypes"]);

const cloneData = (data) => structuredClone(toRaw(data));
const batchData = ref();
const batchType = ref({});

const isLoading = ref(false);
const submitDisabled = computed(() => isLoading.value || !batchData.value.name);

const initializeBatch = () => {
    batchData.value = cloneData(batch.value);
    batchType.value = batchTypes.find(x => x.value == batch.value.type);
}

const save = async () => {
    isLoading.value = true;

    try {

        batchData.value.type = batchType.value.value;

        await api.post(`/api/batches/edit/${encodeURIComponent(batchData.value.id)}`, {
            name: batchData.value.name,
            type: batchData.value.type
        });

        isShown.value = false;
        batch.value.name = batchData.value.name;
        batch.value.type = batchData.value.type;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

watch(batch, () => {
    initializeBatch();
}, { immediate: true })

watch(isShown, (val) => {
    if (val) {
        initializeBatch();
    }
})

</script>

<template>

    <Dialog v-model:visible="isShown" modal header="Edit batch"
        :style="{ maxWidth: '50rem', width: '100%' }">

        <Message severity="secondary">
            <p>Here, you can edit most of the batch's settings. Some settings however may only be changed in the individual asset settings.</p>
        </Message>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="batch-name-input">Batch name</Label>
            <InputText id="batch-name-input" v-model="batchData.name" placeholder="Album by person" />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="type-input">Batch type</Label>
            <Select v-model="batchType" id="type-input" :options="batchTypes" optionLabel="label" checkmark placeholder="Select a batch type" fluid />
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
