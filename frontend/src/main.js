import "./global.css"

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import PrimeVue from 'primevue/config'
import Aura from '@primeuix/themes/aura'
import { ToastService } from "primevue"
import Tooltip from "primevue/tooltip"

import mitt from 'mitt'

import App from './App.vue'
import router from './router'

const app = createApp(App)


const emitter = mitt();
window.$emitter = emitter;

app.use(createPinia())
app.use(router)
app.use(PrimeVue, {
    theme: {
        preset: Aura
    },
    license: import.meta.env.VITE_PRIMEVUE_KEY
})

app.use(ToastService)

app.directive('tooltip', Tooltip);

app.mount('#app')
