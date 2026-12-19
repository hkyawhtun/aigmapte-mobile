import * as SecureStore from 'expo-secure-store';

/**
 * The only place the access token is persisted (Keychain on iOS, Keystore-backed on Android).
 * Never store tokens in AsyncStorage, state persistence, logs or URLs.
 */
const TOKEN_KEY = 'aigma.accessToken';

export const tokenStorage = {
  get: (): Promise<string | null> => SecureStore.getItemAsync(TOKEN_KEY),
  set: (token: string): Promise<void> =>
    SecureStore.setItemAsync(TOKEN_KEY, token, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK }),
  clear: (): Promise<void> => SecureStore.deleteItemAsync(TOKEN_KEY),
};
