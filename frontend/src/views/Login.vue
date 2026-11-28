<script setup>
import { computed, ref } from 'vue';


const error = ref(null);
const username = ref("");
const password = ref("");
const email = ref("");
const isLoading = ref(false);

const currentAction = ref("Login");

const currentState = ref('login');

const submitDisabled = computed(() => { return (username.value?.trim() || "") == "" || (password.value?.trim() || "") == "" || isLoading.value })

const checkEnter = (e) => {

}

const toggleState = () => {
    currentState.value = currentState.value == 'login' ? 'register' : 'login';
    currentAction.value = currentState.value == 'login' ? "Login" : "Register";
}

</script>

<template>
    <Panel class="mt-5" style="width: 100%; max-width: 400px;" :header="currentAction">
        <Message severity="error" class="mb-4" v-if="error">
            <template #icon>
                <span class="material-symbols-outlined">error</span>
            </template>
            {{ error }}
        </Message>

        <section v-if="currentState == 'register'">
            <div class="flex flex-col gap-1.5 mx-auto w-full mb-4">
                <Label for="email-input">E-Mail</Label>
                <InputText id="email-input" v-model="email" placeholder="E-Mail" required @keydown="checkEnter" />
            </div>
        </section>

        <div class="flex flex-col gap-1.5 mx-auto w-full">
            <Label for="username-input">{{ currentState == 'login' ? 'Username / E-Mail' : 'Username' }}</Label>
            <InputText id="username-input" v-model="username" :placeholder="currentState == 'login' ? 'Username / E-Mail' : 'Username'" required @keydown="checkEnter" />
        </div>
        
        <div class="flex flex-col gap-1.5 mx-auto w-full mt-4">
            <Label for="password-input">Password</Label>
            <InputPassword id="password-input" v-model="password" placeholder="Password" @keydown="checkEnter" required />
        </div>

        <Button class="mt-4 w-full" @click="loginAction" :disabled="submitDisabled">
            <span class="material-symbols-outlined animate-spin" v-if="isLoading">progress_activity</span>
            {{ isLoading ? (currentState == 'login' ? 'Logging in...' : 'Registering...') : (currentState == 'login' ? 'Login' : 'Register') }}
        </Button>

        <div class="flex justify-center mt-2">
            <Button variant="link" size="small" severity="contrast" class="mx-auto display-block" @click="toggleState">
                {{ currentState == 'login' ? 'Need an account?' : 'Already have an account?' }}
            </Button>
        </div>

    </Panel>
</template>
