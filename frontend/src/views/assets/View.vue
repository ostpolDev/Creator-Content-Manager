<script setup>
import api from '@/services/api';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();

const res = ref(null);
const isLoading = ref(true);

const breadcrumb = ref([
    { icon: "home", url: "/" },
    { icon: "description", url: "/assets", label: "Assets" },
])
const home = ref(null);

const loadAsset = async (id) => {
    isLoading.value = true;

    try {

        const response = await api.get(`/api/assets/fullinfo/${encodeURIComponent(id)}`);
        res.value = response.data;

        if (response.data.asset.batch != response.data.asset.batch_name) { // Custom batch
            breadcrumb.value.push(
                {icon: "folder", label: "Batches", url: "/assets/batches"},
                {icon: "folder", label: response.data.asset.batch_name, url: `/assets/batches/view/${encodeURIComponent(response.data.asset.batch)}`},
            )
        }

        breadcrumb.value.push(
            { icon: "description", label: response.data.asset.name, url: `/assets/view/${encodeURIComponent(response.data.asset.id)}` }
        )

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

onMounted(() => {
    loadAsset(router.currentRoute.value.params.id);
})

</script>

<template>
    <div v-if="isLoading || !res">
        <Skeleton height="24px" class="mb-2" />
        <Skeleton />
    </div>

    <Breadcrumb :home="home" :model="breadcrumb" class="mb-4">
        <template #item="{ item, icon, label }">
            <span v-if="item.current" class="p-breadcrumb-item-link cursor-pointer">{{ label }}</span>
            <RouterLink v-else-if="icon && !label" class="p-breadcrumb-item-link cursor-pointer" :to="item.url">
                <span class="material-symbols-outlined">{{ icon }}</span>
            </RouterLink>
            <RouterLink v-else class="p-breadcrumb-item-link cursor-pointer" :to="item.url">
                <span class="material-symbols-outlined" v-if="icon">{{ icon }}</span>
                {{ label }}
            </RouterLink>
        </template>
    </Breadcrumb>

    <section v-if="!isLoading && res" class="wrapper">
        <section>
            <h1 class="text-2xl">{{ res.asset.name }}</h1>
            <p class="text-xs" style="text-transform: capitalize;">{{ res.asset.type }}</p>

            <pre class="my-4" v-if="res.asset.rendered_description" v-html="res.asset.rendered_description" />

            <Panel header="Legal information" class="mt-4" v-if="res.asset.legal_information">
                <p>{{ res.asset.legal_information }}</p>
            </Panel>
        </section>
        <aside>

        </aside>
    </section>
    <!-- <BlockUI :blocked="isLoading || !asset">
        <pre>{{ JSON.stringify(asset, null, '\t') }}</pre>
    </BlockUI> -->
</template>

<style scoped>
.wrapper {
    display: grid;
    gap: 1em;
    grid-template-columns: 4fr 1fr;

    > * {
        overflow: hidden;
    }
}

pre {
    white-space: wrap;
}
</style>
