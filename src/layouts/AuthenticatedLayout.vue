<script setup lang="ts">
import { useRouter } from 'vue-router'
import { LogOut } from 'lucide-vue-next'
import { useAuthStore } from '../stores'

const router = useRouter()
const auth = useAuthStore()

async function handleLogout() {
  await auth.logout()
  router.replace({ name: 'login' })
}
</script>

<template>
  <div class="min-h-screen bg-base-200">
    <header class="bg-base-100 shadow">
      <div class="mx-auto w-full max-w-6xl px-4 py-3 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <span class="text-xl font-semibold">Bodo Path Manager</span>
        </div>
        <div class="flex items-center gap-3">
          <div class="text-sm text-base-content/80">
            <p class="font-medium">
              {{ auth.displayName }}
            </p>
            <p
              v-if="auth.user?.email"
              class="text-xs"
            >
              {{ auth.user.email }}
            </p>
          </div>
          <button
            class="btn btn-ghost btn-sm"
            type="button"
            @click="handleLogout"
          >
            <LogOut class="size-4" />
            Logout
          </button>
        </div>
      </div>
    </header>
    <main class="mx-auto w-full max-w-6xl px-4 py-6">
      <slot />
    </main>
  </div>
</template>
