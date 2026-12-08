import AsyncStorage from '@react-native-async-storage/async-storage';
import {create} from 'zustand';

import {
  requestOtp as apiRequestOtp,
  setAuthToken,
  verifyOtp as apiVerifyOtp,
} from '../services/api';
import type {SessionUser} from '../types';

const STORAGE_KEY = 'projectile.auth';

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong.';

type AuthState = {
  /** False until the saved session has been read from storage. */
  hydrated: boolean;
  busy: boolean;
  error: string | null;
  token: string | null;
  user: SessionUser | null;
  /** Email between "send OTP" and "verify OTP". */
  pendingEmail: string | null;
  hydrate: () => Promise<void>;
  requestOtp: (email: string) => Promise<boolean>;
  verifyOtp: (otp: string) => Promise<boolean>;
  changeEmail: () => void;
  clearError: () => void;
  /** Refreshes the cached session after a profile edit and persists it. */
  updateUser: (user: SessionUser) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  hydrated: false,
  busy: false,
  error: null,
  token: null,
  user: null,
  pendingEmail: null,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const session = JSON.parse(raw) as {token: string; user: SessionUser};
        setAuthToken(session.token);
        set({token: session.token, user: session.user});
      }
    } catch {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } finally {
      set({hydrated: true});
    }
  },

  requestOtp: async email => {
    set({busy: true, error: null});
    try {
      await apiRequestOtp(email);
      set({pendingEmail: email, busy: false});
      return true;
    } catch (error) {
      set({busy: false, error: messageOf(error)});
      return false;
    }
  },

  verifyOtp: async otp => {
    const pendingEmail = get().pendingEmail;
    if (!pendingEmail) {
      set({error: 'Enter your email address again.'});
      return false;
    }

    set({busy: true, error: null});
    try {
      const session = await apiVerifyOtp(pendingEmail, otp);
      setAuthToken(session.token);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      set({
        token: session.token,
        user: session.user,
        pendingEmail: null,
        busy: false,
      });
      return true;
    } catch (error) {
      set({busy: false, error: messageOf(error)});
      return false;
    }
  },

  changeEmail: () => set({pendingEmail: null, error: null}),
  clearError: () => set({error: null}),

  updateUser: async user => {
    const token = get().token;
    set({user});
    if (token) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({token, user}));
    }
  },

  signOut: async () => {
    setAuthToken(null);
    await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    set({token: null, user: null, pendingEmail: null, error: null});
  },
}));
