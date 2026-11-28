<script setup>
import { ref } from 'vue';

const items = ref([
    {
        label: 'Home',
        icon: "home"
    },
    {
        label: 'Videos',
        icon: "videocam",
        items: [
            {
                label: "Add",
                icon: "add"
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
            {
                label: "Batches",
                icon: "folder"
            },
            {
                label: "Albums",
                icon: "album"
            },
            {
                label: "Music",
                icon: "music_note"
            },
            {
                label: "Sound effects",
                icon: "volume_up"
            },
            {
                label: "Images",
                icon: "image"
            },
            {
                label: "Videos",
                icon: "videocam"
            },
            {
                label: "Documents",
                icon: "description"
            },
            {
                separator: true
            },
            {
                label: "My assets",
                icon: "person"
            },
            {
                label: "Favorites",
                icon: "star"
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
        items: [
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
            // TODO: Load channels
        ]
    },
    {
        label: 'Users',
        icon: "people",
        items: [
            {
                label: "Profile",
                icon: "person"
                // TODO: Update profile name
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
                label: "Search",
                icon: "search"
            },
            {
                label: "Add custom",
                icon: "add"
            },
            {
                label: "Add steam game",
                icon: "storefront"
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
        label: "Navigate",  // TODO: Update username
        items: [
            {
                label: "My profile",
                icon: "person"
            },
            {
                label: "Log-out",
                icon: "logout"
            },
        ]
    }
]);

const toggle = (event) => {
    menu.value.toggle(event);
}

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
                    <Avatar image="https://placehold.co/64x64" shape="circle" class="cursor-pointer" @click="toggle" />
                </div>
            </template>
        </Menubar>
    </div>
</template>
