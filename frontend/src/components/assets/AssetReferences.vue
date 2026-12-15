<script setup>
import { ref, watch } from 'vue';
import AssetList from './AssetList.vue';
import api from '@/services/api.js';

const { asset } = defineProps({
    asset: {
        required: true
    }
})

const showAddModal = ref(false);
const search = ref("");
const isLoadingSearch = ref(false);
const searchAssets = ref([]);

let searchTimeout;

watch(search, () => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(performSearch, 500);
})

const checkEnter = (e) => {
    if (e.key == "Enter") {
        performSearch();
    }
}

const performSearch = async (force) => {
    if (isLoadingSearch.value && !force) return;
    isLoadingSearch.value = true;

    try {

        if (!search.value || search.value.trim() == "") {
            searchAssets.value = [];
            return;
        }

        const params = new URLSearchParams({ limit: 50, skip: 0, q: search.value, referenceException: asset });
        const res = await api.get(`/api/assets/list?${params.toString()}`);

        searchAssets.value = res.data.items;
        

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoadingSearch.value = false;
    }
}

const modifyAssetReference = async (mode, id) => {
    isLoadingSearch.value = true;

    try {

        const res = await api.post("/api/assets/modifyReference", {
            fromAsset: asset,
            toAsset: id,
            mode
        });

        window?.$emitter?.emit('refresh_assets');
        await performSearch(true);
    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoadingSearch.value = false;
    }
}

</script>

<template>
    <Dialog v-model:visible="showAddModal" modal header="Add an asset reference" :style="{ maxWidth: '50rem', width: '100%' }">
        <Message class="mb-4" severity="secondary">
            <p>Search for an asset to link to this one if it is composed of other assets in this database or relates to them in any way.</p>
        </Message>

        <InputGroup>
            <InputText id="asset-search-modal" v-model="search" placeholder="Search..." @keydown="checkEnter" />
            <InputGroupAddon>
                <Button severity="secondary" variant="text" icon-only>
                    <span class="material-symbols-outlined">search</span>
                </Button>
            </InputGroupAddon>
        </InputGroup>

        <DataTable :value="searchAssets" :loading="isLoadingSearch" lazy data-key="id" class="my-2">
            <Column header="Name" field="name" />
            <Column header="Action">
                <template #body="column">
                    <div class="flex gap-2">
                        <Button size="small" severity="secondary" icon-only outlined @click="modifyAssetReference(column.data.is_referenced ? 'remove' : 'add', column.data.id)">
                            <span class="material-symbols-outlined">{{ column.data.is_referenced ? 'remove' : 'add' }}</span>
                        </Button>
                    </div>
                </template>
            </Column>
        </DataTable>

    </Dialog>

    <div class="flex gap-2 mb-4">
        <Button outlined @click="showAddModal = !showAddModal">
            <span class="material-symbols-outlined">link</span>
            Modify references
        </Button>
    </div>
    <AssetList :has-load-more="true" :limit="50" :filterable="true" :sortable="true" :searchable="true" :reference="asset">
        <template v-slot:columns>
            <Column header="Edit">
                <template #body="column">
                    <Button size="small" severity="secondary" icon-only outlined @click="modifyAssetReference('remove', column.data.id)">
                        <span class="material-symbols-outlined">remove</span>
                    </Button>
                </template>
            </Column>
        </template>
    </AssetList>
</template>
