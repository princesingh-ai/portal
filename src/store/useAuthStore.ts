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
  /** Phone number between "send OTP" and "verify OTP". */
  pendingPhone: string | null;
  hydrate: () => Promise<void>;
  requestOtp: (phoneNumber: string) => Promise<boolean>;
  verifyOtp: (otp: string) => Promise<boolean>;
  changePhone: () => void;
  clearError: () => void;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  hydrated: false,
  busy: false,
  error: null,
  token: null,
  user: null,
  pendingPhone: null,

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

  requestOtp: async phoneNumber => {
    set({busy: true, error: null});
    try {
      await apiRequestOtp(phoneNumber);
      set({pendingPhone: phoneNumber, busy: false});
      return true;
    } catch (error) {
      set({busy: false, error: messageOf(error)});
      return false;
    }
  },

  verifyOtp: async otp => {
    const pendingPhone = get().pendingPhone;
    if (!pendingPhone) {
      set({error: 'Enter your phone number again.'});
      return false;
    }

    set({busy: true, error: null});
    try {
      const session = await apiVerifyOtp(pendingPhone, otp);
      setAuthToken(session.token);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      set({
        token: session.token,
        user: session.user,
        pendingPhone: null,
        busy: false,
      });
      return true;
    } catch (error) {
      set({busy: false, error: messageOf(error)});
      return false;
    }
  },

  changePhone: () => set({pendingPhone: null, error: null}),
  clearError: () => set({error: null}),

  signOut: async () => {
    setAuthToken(null);
    await AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    set({token: null, user: null, pendingPhone: null, error: null});
  },
}));
