<script setup>
import api from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { onMounted, ref } from 'vue';

const auth = useAuthStore();

const channelItems = ref([
    {
        label: "Overview",
        icon: "account_circle",
        route: "/channels"
    },
    {
        separator: true
    },
    {
        label: "Add",
        icon: "add"
    },
    {
        label: "Search",
        icon: "search"
    },
    {
        separator: true
    },
]);

const items = ref([
    {
        label: 'Home',
        icon: "home",
        route: "/"
    },
    {
        label: 'Videos',
        icon: "videocam",
        items: [
            {
                label: "Overview",
                icon: "videocam",
                route: "/videos"
            },
            {
                separator: true
            },
            {
                label: "Add",
                icon: "add",
                route: "/videos?focus=add"
            },
            {
                label: "Search",
                icon: "search"
            },
            {
                label: "Release schedule",
                icon: "calendar_month"
            }
        ]
    },
    {
        label: 'Assets',
        icon: "folder",
        items: [
            {
                label: "Overview",
                icon: "folder",
                route: "/assets"
            },
            {
                separator: true
            },
            {
                label: "Add",
                icon: "add",
                route: "/assets?focus=add"
            },
            {
                label: "Search",
                icon: "search",
                route: "/assets#asset-search?focus=search"
            },
            {
                separator: true
            },
            {
                label: "Batches",
                icon: "folder",
                route: "/assets/batches"
            },
            {
                label: "Albums",
                icon: "album",
                route: "/assets/batches?type=album"
            },
            {
                label: "Music",
                icon: "music_note",
                route: "/assets?type=music"
            },
            {
                label: "Sound effects",
                icon: "volume_up",
                route: "/assets?type=soundEffect"
            },
            {
                label: "Images",
                icon: "image",
                route: "/assets?type=image"
            },
            {
                label: "Videos",
                icon: "videocam",
                route: "/assets?type=video"
            },
            {
                label: "Documents",
                icon: "description",
                route: "/assets?type=text"
            },
            {
                separator: true
            },
            {
                label: "My assets",
                icon: "person",
                route: "/assets?type=user"
            },
            {
                label: "Favorites",
                icon: "star",
                route: "/assets?type=fav"
            },
            {
                label: "Playlists",
                icon: "queue_music"
            },
            {
                separator: true
            },
            {
                label: "Random",
                icon: "shuffle"
            },
        ]
    },
    {
        label: 'Channels',
        icon: "account_circle",
        items: channelItems
    },
    {
        label: 'Users',
        icon: "people",
        items: [
            {
                label: "Overview",
                icon: "people",
                route: "/users"
            },
            {
                separator: true
            },
            {
                label: auth.user ? auth.user.display_name : "Profile",
                icon: "person",
                route: auth.user ? `/users/view/${encodeURIComponent(auth.user.username)}` : ''
            },
            {
                label: "Search",
                icon: "search"
            }
        ]
    },
    {
        label: 'Games',
        icon: "stadia_controller",
        items: [
            {
                label: "Overview",
                icon: "stadia_controller",
                route: "/games"
            },
            {
                separator: true
            },
            {
                label: "Search",
                icon: "search",
                route: "/games?focus=search"
            },
            {
                label: "Add custom",
                icon: "add",
                route: "/games?focus=add"
            },
            {
                label: "Add steam game",
                icon: "storefront",
                route: "/games?focus=import"
            }
        ]
    },
    {
        label: 'Resources',
        icon: "article"
    },
])

const menu = ref();
const profileMenuItems = ref([
    {
        label: auth.user ? auth.user.display_name : "Profile",
        items: [
            {
                label: "My profile",
                icon: "person",
                route: `/users/view/${auth.user?.username || ''}`
            },
            {
                label: "Settings",
                icon: "settings",
                route: `/users/view/${auth.user?.username || ''}?focus=edit`
            },
            {
                label: "Log-out",
                icon: "logout",
                command: () => {
                    auth.logoutAPI();
                }
            },
        ]
    }
]);

const toggle = (event) => {
    menu.value.toggle(event);
}

onMounted(async () => {
    try {
        const res = await api.get("/api/channels/list?limit=5");

        if (res.data && res.data.items) {
            channelItems.value.push(...res.data.items.map(x => ({
                label: x.name,
                route: `/channels/view/${encodeURIComponent(x.handle || x.id)}`,
                icon: "account_circle"
            })));
        }
        
    } catch (e) {
        console.error(e);
    }
})

</script>

<template>
    <div class="p-1 w-full">
        <Menubar :model="items" class="m-1">
            <template #item="{ item, icon, label, props, hasSubmenu }">
                <RouterLink v-if="item.route" v-slot="{ href, navigate }" :to="item.route" custom>
                    <a :href="href" v-bind="props.action" @click="navigate">
                        <span class="material-symbols-outlined">{{ icon }}</span>
                        <span class="text-sm">{{ label }}</span>
                    </a>
                </RouterLink>
                <a v-else :href="item.url" :target="item.target" v-bind="props.action">
                    <span class="material-symbols-outlined">{{ icon }}</span>
                    <span class="text-sm">{{ label }}</span>
                    <span class="material-symbols-outlined" v-if="hasSubmenu">keyboard_arrow_down</span>
                </a>
            </template>
            <template #end>
                <div class="flex items-center gap-2">
                    <Menu ref="menu" :model="profileMenuItems" popup class="w-40">
                        <template #item="{ item, icon, label, props }">
                            <RouterLink v-if="item.route" v-slot="{ href, navigate }" :to="item.route" custom>
                                <a :href="href" v-bind="props.action" @click="navigate">
                                    <span class="material-symbols-outlined" v-if="icon">{{ icon }}</span>
                                    <span class="text-sm ml-2">{{ label }}</span>
                                </a>
                            </RouterLink>
                            <a v-else :href="item.url" :target="item.target" v-bind="props.action">
                                <span class="material-symbols-outlined" v-if="icon">{{ icon }}</span>
                                <span class="text-sm ml-2">{{ label }}</span>
                            </a>
                        </template>
                    </Menu>
                    <Avatar :image="`/api/users/profileImage/${encodeURIComponent(auth.user.id)}`" shape="circle" class="cursor-pointer" @click="toggle" />
                </div>
            </template>
        </Menubar>
    </div>
</template>
