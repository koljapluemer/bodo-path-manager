import { computed, reactive } from 'vue';
import type { AuthTokens, AuthUser } from '@/types/auth';
import {
  clearAuthSession,
  loadAuthSession,
  storeAuthSession,
} from '@/lib/rxdb';
import {
  obtainToken,
  refreshToken,
  registerUser,
  normalizeAuthUser,
} from '@/services/auth';
import { ApiError } from '@/services/http';

interface AuthState {
  user: AuthUser | null;
  tokens: AuthTokens;
  isRestoring: boolean;
  isProcessing: boolean;
}

interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  displayName?: string;
}

interface LoginPayload {
  username: string;
  password: string;
}

const state = reactive<AuthState>({
  user: null,
  tokens: {
    access: null,
    refresh: null,
  },
  isRestoring: true,
  isProcessing: false,
});

let restorePromise: Promise<void> | null = null;

export function useAuthStore() {
  const isAuthenticated = computed(() => Boolean(state.tokens.access));

  const setTokens = async (tokens: Partial<AuthTokens>, persist = true) => {
    state.tokens = {
      ...state.tokens,
      ...tokens,
    };
    if (persist) {
      await storeAuthSession(state.tokens, state.user);
    }
  };

  const setUser = async (user: AuthUser | null, persist = true) => {
    state.user = user;
    if (persist) {
      await storeAuthSession(state.tokens, state.user);
    }
  };

  const restoreSession = async () => {
    if (restorePromise) {
      return restorePromise;
    }
    restorePromise = (async () => {
      try {
        const session = await loadAuthSession();
        if (session) {
          state.tokens = session.tokens;
          state.user = session.user;
        }
      } finally {
        state.isRestoring = false;
      }
    })();
    return restorePromise;
  };

  const register = async (payload: RegisterPayload) => {
    if (state.isProcessing) {
      return;
    }
    state.isProcessing = true;
    try {
      const registeredUser = await registerUser({
        username: payload.username,
        email: payload.email,
        password: payload.password,
        display_name: payload.displayName,
      });

      const tokenResponse = await obtainToken({
        username: payload.username,
        password: payload.password,
      });

      await setTokens(
        {
          access: tokenResponse.access,
          refresh: tokenResponse.refresh,
        },
        false,
      );
      const normalizedUser = deriveAuthUser(tokenResponse, registeredUser);
      await setUser(normalizedUser, false);
      await storeAuthSession(state.tokens, state.user);
    } finally {
      state.isProcessing = false;
    }
  };

  const login = async (payload: LoginPayload) => {
    if (state.isProcessing) {
      return;
    }
    state.isProcessing = true;
    try {
      const tokenResponse = await obtainToken(payload);
      await setTokens(
        {
          access: tokenResponse.access,
          refresh: tokenResponse.refresh,
        },
        false,
      );

      const fallbackUser = state.user ?? createPlaceholderUser(payload.username);
      const normalizedUser = deriveAuthUser(tokenResponse, fallbackUser);
      await setUser(normalizedUser, false);
      await storeAuthSession(state.tokens, state.user);
    } finally {
      state.isProcessing = false;
    }
  };

  const logout = async () => {
    await clearAuthSession();
    state.tokens = { access: null, refresh: null };
    state.user = null;
  };

  const refreshAccessToken = async () => {
    if (!state.tokens.refresh) {
      throw new ApiError('Missing refresh token', 401);
    }
    const { access } = await refreshToken(state.tokens.refresh);
    await setTokens({ access });
    return access;
  };

  return {
    state,
    user: computed(() => state.user),
    tokens: computed(() => state.tokens),
    isAuthenticated,
    isRestoring: computed(() => state.isRestoring),
    isProcessing: computed(() => state.isProcessing),
    restoreSession,
    register,
    login,
    logout,
    refreshAccessToken,
  };
}

function deriveAuthUser(
  tokenResponse: Awaited<ReturnType<typeof obtainToken>>,
  fallback: AuthUser,
): AuthUser {
  if (tokenResponse.user) {
    return normalizeAuthUser(
      { ...tokenResponse.user, profile: tokenResponse.profile },
      {
        display_name: fallback.display_name,
        profile_id: fallback.profile_id,
        can_create_learning_paths: fallback.can_create_learning_paths,
        can_manage_all_learning_paths: fallback.can_manage_all_learning_paths,
      },
    );
  }
  const profile = tokenResponse.profile;
  return {
    ...fallback,
    display_name: profile?.display_name ?? fallback.display_name ?? null,
    profile_id: profile?.id ?? fallback.profile_id ?? null,
    can_create_learning_paths:
      profile?.can_create_learning_paths ?? fallback.can_create_learning_paths ?? false,
    can_manage_all_learning_paths:
      profile?.can_manage_all_learning_paths ?? fallback.can_manage_all_learning_paths ?? false,
  };
}

function createPlaceholderUser(username: string): AuthUser {
  return {
    id: -1,
    username,
    email: '',
    display_name: null,
    profile_id: null,
    can_create_learning_paths: false,
    can_manage_all_learning_paths: false,
  };
}

export type { RegisterPayload, LoginPayload };
