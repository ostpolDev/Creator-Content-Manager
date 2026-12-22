<script setup>
import AssetList from '@/components/assets/AssetList.vue';
import QuickBreadcrumb from '@/components/QuickBreadcrumb.vue';
import RouterIconButton from '@/components/RouterIconButton.vue';
import Tier from '@/components/users/Tier.vue';
import UserSettingsDialog from '@/components/users/UserSettingsDialog.vue';
import modifyQueryParameter from '@/modules/routerHelpers';
import { DEFAULT_TITLE } from '@/router';
import api from '@/services/api';
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

const isLoading = ref(false);
const user = ref(null);
const showEdit = ref(false);


const baseBreadcrumb = [
    { icon: "home", url: "/" },
    { icon: "people", url: "/users", label: "Users" }
];

const breadcrumb = ref(baseBreadcrumb);

const loadUser = async () => {
    isLoading.value = true;

    try {

        const username = route.params.username;
        const res = await api.get(`/api/users/fullinfo/${encodeURIComponent(username)}`);

        user.value = res.data.user;
        breadcrumb.value = [...baseBreadcrumb, {
            icon: "person", url: `/users/view/${encodeURIComponent(user.value.username)}`, label: user.value.display_name
        }]

        document.title = `${DEFAULT_TITLE} - ${user.value.display_name}`;

    } catch (e) {
        window?.$emitter?.emit('toast', { error: e });
    } finally {
        isLoading.value = false;
    }
}

watch(() => route.params.username, () => {
    loadUser()
}, { immediate: true });

watch(() => route.query.focus, (val) => {
    showEdit.value = val == 'edit';
}, { immediate: true })

watch(showEdit, (val) => {
    if (!val) {
        modifyQueryParameter(router, "focus", "");
    }
})

</script>

<template>
    <QuickBreadcrumb v-model="breadcrumb" />

    <UserSettingsDialog v-if="user && user.isMe" v-model:user="user" v-model:visible="showEdit" />

    <div v-if="isLoading || !user">
        <Skeleton height="24px" class="mb-2" />
        <Skeleton />
    </div>

    <section v-else>
        <div class="flex items-center gap-2 mb-4">
            <Avatar :image="`/api/users/profileImage/${encodeURIComponent(user.id)}`" size="large" shape="circle" />
            <div>
                <h1 class="text-2xl">{{ user.display_name }}</h1>
                <p class="text-xs text-gray-500" :title="`@${user.username}`">{{ user.username == user.display_name ? user.name || `@${user.username}` : `@${user.username}` }}</p>
            </div>
        </div>
    
        <div class="flex gap-2 mt-2" v-if="user.isMe">
            <Button severity="secondary" @click="showEdit = !showEdit">
                <span class="material-symbols-outlined">settings</span>
                Settings
            </Button>
            <RouterIconButton label="My notes" icon="note_stack" route="/notes" />
        </div>

        <div class="my-2 flex gap-2 flex-wrap justify-evenly items-center mb-10">
            <Tier label="Assets" :number="user.asset_count" />
            <Tier label="Downloaded assets" :number="user.downloads" />
            <Tier label="Favorites" :number="user.favorite_count" />
            <Tier label="Member since" :date="user.created_at" />
        </div>

        <AssetList :has-load-more="true" :limit="50" :filterable="true" :sortable="true" :searchable="true" :autofocus-search="focus == 'search'" :userid="user.id" />

    </section>

</template>
