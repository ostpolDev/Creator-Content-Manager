<script setup>
import AddGameDialog from '@/components/games/AddGameDialog.vue';
import Game from '@/components/games/Game.vue';
import ImportGameDialog from '@/components/games/ImportGameDialog.vue';
import { toParams } from '@/modules/helpers';
import api from '@/services/api';
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const gameCount = ref(-1);
const search = ref("");
const showAddGame = ref(false);
const showAddSteamGame = ref(false);

const games = ref([]);
const isLoading = ref(true);
const searchQuery = ref({ limit: 25, skip: 0, q: "" });
const reachedEnd = ref(false);

const loadGameCount = async () => {
    try {

        const res = await api.get("/api/games/count");
        gameCount.value = res.data.count;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    }
}

const performSearch = async (append) => {
    isLoading.value = true;
    
    try {

        const params = toParams(searchQuery.value);
        const res = await api.get(`/api/games/list?${params.toString()}`);

        if (append) {
            games.value.push(...res.data.items);
        } else {
            games.value = res.data.items;
        }

        reachedEnd.value = res.data.reachedEnd;
        searchQuery.value.skip = games.value.length;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

let searchTimeout;

watch(search, () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
        searchQuery.value.q = search.value;
        searchQuery.value.skip = 0;
        performSearch(false);
    }, 500)
})

watch(() => router.currentRoute.value.query.focus, (val) => {
    if (val == 'add') {
        showAddGame.value = true;
    } else if (val == 'import') {
        showAddSteamGame.value = true;
    } else if (val == 'search') {
        document?.querySelector("#game-search-input")?.focus();
    }
}, { immediate: true })

onMounted(() => {
    loadGameCount();
    performSearch();
})

</script>

<template>

    <ImportGameDialog v-model:visible="showAddSteamGame" @created="(id) => router.push(`/games/view/${encodeURIComponent(id)}`)" />
    <AddGameDialog v-model:visible="showAddGame" @created="(id) => router.push(`/games/view/${encodeURIComponent(id)}`)" />

    <h1 class="text-2xl">Games</h1>
    <Skeleton height="12px" v-if="gameCount < 0" />
    <p class="text-xs text-gray-400" v-else>There are <span :title="gameCount">{{ gameCount.toLocaleString() }}</span> game{{ gameCount != 1 ? 's' : '' }} registered</p>

    <div class="flex w-full gap-2 justify-between items-center mt-4">
        <div class="flex gap-2">
            <Button outlined @click="showAddSteamGame = !showAddSteamGame">
                <span class="material-symbols-outlined">store</span>
                Import a Steam game
            </Button>
            <Button outlined @click="showAddGame = !showAddGame">
                <span class="material-symbols-outlined">sports_esports</span>
                Add a Game
            </Button>
        </div>
        <IconField>
            <InputIcon>
                <span class="material-symbols-outlined">search</span>
            </InputIcon>
            <InputText id="game-search-input" placeholder="Search..." size="small" v-model="search" :autofocus="router.currentRoute.value.query.focus == 'search'" />
        </IconField>
    </div>

    <div class="flex flex-wrap my-2">
        <p v-if="(!games || games.length == 0) && !isLoading" class="my-2 text-gray-500">No games found</p>
        <Game v-else v-for="game in games" :key="game.id" :game="game" />
    </div>

    <Button outlined :disabled="reachedEnd" :severity="reachedEnd ? 'secondary' : 'success'">
        <span v-if="reachedEnd">End reached</span>
        <span class="material-symbols-outlined animate-spin" v-else-if="isLoading">progress_activity</span>
        <span class="material-symbols-outlined" v-else>refresh</span>
        <span v-if="!reachedEnd">Load more</span>
    </Button>

</template>
