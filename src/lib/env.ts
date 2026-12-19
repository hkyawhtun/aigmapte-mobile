/**
 * Public configuration — the only place base URLs are read.
 * `EXPO_PUBLIC_*` values are bundled into the app: never put secrets here.
 *
 * Production servers are used only by a release build marked `EXPO_PUBLIC_APP_ENV=production` (eas.json).
 * Development, preview and test runs have no default: both URLs must be set, and must not be production,
 * so a missing or stale setting stops the app instead of writing test data to real students' accounts.
 */
const PRODUCTION_BACKEND = 'https://ptebackend.aigmapte.com';
/**
 * AIGMA Python speech-to-text service (Vosk). `POST {sttUrl}/transcribe`, multipart `audio` → `{ text }`.
 * The same service the website uses; it is public (no key), so nothing secret is bundled.
 */
const PRODUCTION_STT = 'https://vosk-st.aigmapte.com';

const APP_ENVS = ['development', 'preview', 'production'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

export type EnvVars = { appEnv: string | undefined; apiUrl: string | undefined; sttUrl: string | undefined };

/** Host name only: no scheme, credentials, port, path or trailing dot, lower-cased. */
const hostOf = (url: string): string => {
  const authority = url.replace(/^[a-z]+:\/\//i, '').split(/[/\\?#]/)[0] ?? '';
  return (authority.split('@').pop() ?? '').replace(/:\d*$/, '').replace(/\.+$/, '').toLowerCase();
};

const PRODUCTION_HOSTS: ReadonlySet<string> = new Set([hostOf(PRODUCTION_BACKEND), hostOf(PRODUCTION_STT)]);

/** Validates the configuration and returns the URLs to use. `dev` is React Native's `__DEV__`. */
export function resolveEnv(vars: EnvVars, dev: boolean): { appEnv: AppEnv; backendUrl: string; sttUrl: string } {
  const appEnv = APP_ENVS.find(e => e === (vars.appEnv || 'development'));
  if (!appEnv) throw new Error(`EXPO_PUBLIC_APP_ENV must be one of: ${APP_ENVS.join(', ')}`);
  const production = !dev && appEnv === 'production';

  const url = (name: string, value: string | undefined, productionUrl: string): string => {
    const raw = value?.trim() || (production ? productionUrl : '');
    if (!raw) {
      throw new Error(`${name} is not set. Only production release builds have a default: set it to a local, staging or mock server (see .env.example).`);
    }
    const clean = raw.replace(/\/+$/, '');
    // Release builds require https. Dev builds may use http for a local backend (e.g. `php artisan serve`).
    if (!(dev ? /^https?:\/\//i : /^https:\/\//i).test(clean)) {
      throw new Error(`${name} must be an ${dev ? 'http(s)' : 'https'}:// URL`);
    }
    const host = hostOf(clean);
    if (!host || host.includes('replace-with')) throw new Error(`${name} still holds a placeholder. Set a real server address.`);
    if (!production && PRODUCTION_HOSTS.has(host)) {
      throw new Error(`${name} points at the production server. Development, preview and test runs must use a local, staging or mock server.`);
    }
    return clean;
  };

  return {
    appEnv,
    backendUrl: url('EXPO_PUBLIC_API_URL', vars.apiUrl, PRODUCTION_BACKEND),
    sttUrl: url('EXPO_PUBLIC_STT_URL', vars.sttUrl, PRODUCTION_STT),
  };
}

// Expo inlines `EXPO_PUBLIC_*` at build time, so each variable must be referenced literally.
const resolved = resolveEnv({
  appEnv: process.env.EXPO_PUBLIC_APP_ENV,
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  sttUrl: process.env.EXPO_PUBLIC_STT_URL,
}, __DEV__);

export const env = {
  /** Speech-to-text service root. */
  sttUrl: resolved.sttUrl,
  /** `development` | `preview` | `production`. */
  appEnv: resolved.appEnv,
  /** Laravel backend root. */
  backendUrl: resolved.backendUrl,
  /** Public JSON API (`routes/api.php`). */
  apiUrl: `${resolved.backendUrl}/api`,
};

/** Files uploaded through the admin (materials, blog images, score cards) are served from /storage. */
export const storageUrl = (path: string) => {
  const clean = path.replace(/^\/+/, '');
  // Some uploaded file names contain spaces; encode once (decode first so already-encoded paths aren't doubled).
  let decoded = clean;
  try { decoded = decodeURI(clean); } catch { /* keep as-is */ }
  return `${env.backendUrl}/storage/${encodeURI(decoded)}`;
};
