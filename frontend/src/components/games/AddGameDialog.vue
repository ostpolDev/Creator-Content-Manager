<script setup>
import { computed, ref } from 'vue';

const emit = defineEmits(['created']);

const isShown = defineModel('visible');
const isLoading = ref(false);

const gameData = ref({ name: "", description: "", image: "", website: "", developer: [], publisher: [], tags: [] })

const submitDisabled = computed(() => isLoading.value || !gameData.value.name);


</script>

<template>
    <Dialog v-model:visible="isShown" modal header="Add a game"
        :style="{ maxWidth: '50rem', width: '100%' }">

        <div class="flex flex-col gap-1.5 mx-auto w-full">
            <Label for="game-name-input">Name *</Label>
            <IconField>
                <InputIcon>
                    <span class="material-symbols-outlined">sports_esports</span>
                </InputIcon>
                <InputText id="game-name-input" v-model="gameData.name" placeholder="Name" fluid required />
            </IconField>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="game-description-input">Description</Label>
            <Textarea id="game-description-input" v-model="gameData.description" placeholder="Game description..." fluid />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="game-image-input">Image URL</Label>
            <IconField>
                <InputIcon>
                    <span class="material-symbols-outlined">image</span>
                </InputIcon>
                <InputText id="game-image-input" v-model="gameData.image" placeholder="https://example.com/" fluid />
            </IconField>
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="game-developers-input">Developers</Label>
            <InputTags v-model="gameData.developer" id="game-developers-input" placeholder="Developers..." />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="game-publisher-input">Publishers</Label>
            <InputTags v-model="gameData.publisher" id="game-publisher-input" placeholder="Publishers..." />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="game-tag-input">Tags</Label>
            <InputTags v-model="gameData.tags" id="game-tag-input" placeholder="Tags..." />
        </div>

        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="game-url-input">Website</Label>
            <IconField>
                <InputIcon>
                    <span class="material-symbols-outlined">link</span>
                </InputIcon>
                <InputText id="game-url-input" v-model="gameData.website" placeholder="https://example.com/" fluid />
            </IconField>
        </div>
        
        <div class="flex gap-2 mt-4">
            <Button :disabled="submitDisabled" @click="save">
                <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
                <span class="material-symbols-outlined" v-else>add</span>
                Import
            </Button>
            <Button severity="secondary" outlined @click="isShown = false">
                <span class="material-symbols-outlined">close</span>
                Close
            </Button>
        </div>

        <p class="mt-4 text-xs text-gray-500 select-none">* Required</p>

    </Dialog>
</template>
