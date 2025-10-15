<script setup lang="ts">
import { reactive, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { ApiError } from '@/services/http';

const form = reactive({
  username: '',
  password: '',
});

const isSubmitting = ref(false);
const errorMessage = ref<string | null>(null);
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const redirectAfterLogin = () => {
  const redirectParam = route.query.redirect;
  if (typeof redirectParam === 'string' && redirectParam) {
    return redirectParam;
  }
  return '/';
};

const handleSubmit = async () => {
  if (isSubmitting.value) {
    return;
  }
  isSubmitting.value = true;
  errorMessage.value = null;
  try {
    await auth.login({
      username: form.username.trim(),
      password: form.password,
    });
    await router.push(redirectAfterLogin());
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      errorMessage.value = 'Invalid username or password.';
    } else if (error instanceof Error) {
      errorMessage.value = error.message;
    } else {
      errorMessage.value = 'Unable to login right now.';
    }
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <section class="flex flex-col items-center gap-8 py-10">
    <div class="w-full max-w-md">
      <h1 class="text-2xl font-semibold">
        Login
      </h1>
      <p class="mt-2 text-sm text-base-content/70">
        Access your learning paths with your username.
      </p>
    </div>
    <div class="card w-full max-w-md bg-base-100 shadow-md">
      <form class="card-body gap-4" @submit.prevent="handleSubmit">
        <div>
          <label class="label" for="username">
            <span class="label-text">Username</span>
          </label>
          <input
            id="username"
            v-model="form.username"
            class="input input-bordered w-full"
            type="text"
            autocomplete="username"
            required
          >
        </div>
        <div>
          <label class="label" for="password">
            <span class="label-text">Password</span>
          </label>
          <input
            id="password"
            v-model="form.password"
            class="input input-bordered w-full"
            type="password"
            autocomplete="current-password"
            required
          >
        </div>
        <div v-if="errorMessage" class="alert alert-error">
          <span>{{ errorMessage }}</span>
        </div>
        <button
          class="btn btn-primary"
          type="submit"
          :class="{ loading: isSubmitting }"
        >
          Login
        </button>
      </form>
    </div>
    <p class="text-sm text-base-content/80">
      New here?
      <RouterLink class="link link-primary" to="/register">
        Create an account
      </RouterLink>
      .
    </p>
  </section>
</template>
