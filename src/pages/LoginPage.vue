<script setup lang="ts">
import { reactive, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LogIn } from 'lucide-vue-next'
import { useAuthStore } from '../stores'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({
  username: '',
  password: ''
})

const errorMessage = ref<string | null>(null)

watchEffect(() => {
  if (auth.isAuthenticated) {
    router.replace({ name: 'dashboard' })
  }
})

watchEffect(() => {
  if (!auth.error) {
    return
  }
  errorMessage.value = auth.error
})

function redirectAfterLogin() {
  const redirectParam = route.query.redirect
  if (typeof redirectParam === 'string' && redirectParam) {
    return redirectParam
  }
  return '/dashboard'
}

async function handleSubmit() {
  if (auth.isProcessing) {
    return
  }
  errorMessage.value = null
  try {
    await auth.login({
      username: form.username.trim(),
      password: form.password
    })
    await router.replace(redirectAfterLogin())
  } catch (error) {
    const status = (error as { status?: number }).status
    if (status === 401) {
      errorMessage.value = 'Invalid username or password.'
      return
    }
    errorMessage.value = error instanceof Error ? error.message : 'Unable to login right now.'
  }
}

function clearError() {
  if (auth.error) {
    auth.resetError()
  }
  errorMessage.value = null
}
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-base-200 px-4">
    <div class="w-full max-w-md space-y-6">
      <div class="text-center space-y-2">
        <h1 class="text-3xl font-semibold">
          Bodo Path Manager
        </h1>
        <p class="text-base-content/70">
          Teacher workspace for building learning paths
        </p>
      </div>
      <form
        class="card bg-base-100 shadow-xl p-6 space-y-4"
        novalidate
        @submit.prevent="handleSubmit"
      >
        <div class="space-y-2">
          <label class="label label-text text-base-content" for="username">Username</label>
          <input
            id="username"
            v-model="form.username"
            type="text"
            class="input input-bordered w-full"
            placeholder="your-username"
            autocomplete="username"
            required
            @input="clearError"
          >
        </div>

        <div class="space-y-2">
          <label class="label label-text text-base-content" for="password">Password</label>
          <input
            id="password"
            v-model="form.password"
            type="password"
            class="input input-bordered w-full"
            placeholder="••••••••"
            autocomplete="current-password"
            required
            @input="clearError"
          >
        </div>

        <div
          v-if="errorMessage"
          class="alert alert-error text-sm"
        >
          {{ errorMessage }}
        </div>

        <button
          type="submit"
          class="btn btn-primary w-full"
          :disabled="auth.isProcessing"
        >
          <LogIn class="size-5" />
          <span>Sign In</span>
        </button>
      </form>
    </div>
  </div>
</template>
