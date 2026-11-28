import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        vue(),
        vueDevTools(),
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url)),
        },
    },
    build: {
        rolldownOptions: {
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
