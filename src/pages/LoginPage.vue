<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LogIn } from 'lucide-vue-next'
import { useAuthStore } from '../stores'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const username = ref('')
const password = ref('')
const touched = ref(false)

const loading = computed(() => auth.loading)
const errorMessage = computed(() => auth.error)

onMounted(() => {
  auth.init()
  if (auth.isAuthenticated) {
    router.replace({ name: 'dashboard' })
  }
})

function validate() {
  touched.value = true
  return username.value.trim().length > 0 && password.value.length > 0
}

async function submit() {
  if (!validate()) {
    return
  }
  try {
    await auth.login({
      username: username.value.trim(),
      password: password.value
    })
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
    router.replace(redirect ?? { name: 'dashboard' })
  } catch (error) {
    console.error('Failed to login', error)
  }
}

function handleInput() {
  if (auth.error) {
    auth.resetError()
  }
}
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-base-200 px-4">
    <div class="w-full max-w-md space-y-6">
      <div class="text-center space-y-2">
        <h1 class="text-3xl font-semibold">Bodo Path Manager</h1>
        <p class="text-base-content/70">Teacher workspace for building learning paths</p>
      </div>
      <form
        class="card bg-base-100 shadow-xl p-6 space-y-4"
        novalidate
        @submit.prevent="submit"
      >
        <div class="space-y-2">
          <label class="label label-text text-base-content">Username</label>
          <input
            v-model="username"
            type="text"
            class="input input-bordered w-full"
            placeholder="your-username"
            autocomplete="username"
            @input="handleInput"
          />
          <p v-if="touched && !username" class="text-error text-sm">Username is required.</p>
        </div>

        <div class="space-y-2">
          <label class="label label-text text-base-content">Password</label>
          <input
            v-model="password"
            type="password"
            class="input input-bordered w-full"
            placeholder="••••••••"
            autocomplete="current-password"
            @input="handleInput"
          />
          <p v-if="touched && !password" class="text-error text-sm">Password is required.</p>
        </div>

        <div v-if="errorMessage" class="alert alert-error text-sm">
          {{ errorMessage }}
        </div>

        <button
          type="submit"
          class="btn btn-primary w-full"
          :disabled="loading"
        >
          <LogIn class="size-5" />
          <span>Sign In</span>
        </button>
      </form>
    </div>
  </div>
</template>
