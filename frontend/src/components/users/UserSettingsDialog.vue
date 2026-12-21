<script setup>
import { cloneData } from '@/modules/helpers';
import api from '@/services/api';
import { computed, ref, watch } from 'vue';


const isShown = defineModel("visible");
const user = defineModel("user");
const userData = ref();
const isLoading = ref(false);

const submitDisabled = computed(() => isLoading.value || !userData.value.display_name)

const initializeUser = () => {
    userData.value = cloneData(user.value);
}

const save = async () => {
    isLoading.value = true;

    try {

        await api.post("/api/users/edit", {
            name: userData.value.name,
            display_name: userData.value.display_name
        });

        user.value.name = userData.value.name;
        user.value.display_name = userData.value.display_name;

        isShown.value = false;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

watch(user, () => {
    initializeUser();
}, { immediate: true });

watch(isShown, (val) => {
    if (val) {
        initializeUser();
    }
})

</script>

<template>
    <Dialog v-model:visible="isShown" modal header="Profile settings"
        :style="{ maxWidth: '50rem', width: '100%' }">

        <div class="flex flex-col gap-1.5 mx-auto w-full">
            <Label for="name-input">Name</Label>
            <InputText id="name-input" v-model="userData.name" placeholder="Your name" />
            <small class="text-xs text-right">{{ user.name?.length || 0 }} / 128</small>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="name-input">Displayed name</Label>
            <IconField>
                <InputIcon>
                    <span class="material-symbols-outlined">alternate_email</span>
                </InputIcon>
                <InputText fluid id="name-input" v-model="userData.display_name" placeholder="Your displayed username" />
            </IconField>
            <small class="text-xs text-right">{{ user.display_name?.length || 0 }} / 64</small>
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
