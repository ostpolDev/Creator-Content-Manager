import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

import Components from 'unplugin-vue-components/vite'
import { PrimeVueResolver } from '@primevue/auto-import-resolver'

import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        vue(),
        vueDevTools(),
        tailwindcss(),
        Components({
            resolvers: [
                PrimeVueResolver()
            ]
        })
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    build: {
        rolldownOptions: {
            watch: {
                exclude: "dist/**"
            },
            output: {
                dir: "../public/dist",
                cleanDir: true,
                codeSplitting: {
                    groups: [
                        {
                            name: 'primevue-theme',
                            test: /node_modules[\\/]@primeuix[\\/]themes/,
                            priority: 25
                        },
                        {
                            name: 'primevue-datatable',
                            test: /node_modules[\\/]primevue[\\/](datatable|column|columngroup|row|paginator|virtualscroller)/,
                            priority: 25,
                            minShareCount: 2,
                        },
                        {
                            name: 'primevue-addons',
                            test: /node_modules[\\/](primevue[\\/](chart|editor)|chart\.js|quill)/,
                            priority: 25,
                        },
                        {
                            name: 'primevue-common-ui',
                            test: /node_modules[\\/]primevue[\\/](button|inputtext|select|dropdown|dialog|toast|menu|menubar|tooltip)/,
                            priority: 20,
                            minShareCount: 2,
                        },
                        {
                            name: 'primevue-runtime',
                            test: /node_modules[\\/](?:@primevue[\\/]core|primevue[\\/]config|@primeuix[\\/]utils)/,
                            priority: 20,
                        },
                        {
                            name: 'primevue-core',
                            test: /node_modules[\\/]primevue/,
                            priority: 20
                        },
                        {
                            name: 'vue-vendor',
                            test: /node_modules[\\/](vue|pinia|vue-router)/,
                            priority: 15
                        },
                        {
                            name: 'vendor',
                            test: /node_modules[\\/]/,
                            priority: 10
                        }
                    ]
                }
            }
        }
    }
})
