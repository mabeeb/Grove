import { Platform } from 'react-native';

// "Sign in with Google" (build queue item 1, step 4e) needs a "Web" OAuth client ID from the owner's
// Google project, given to the app as EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID. It can only work in a web
// browser at http://localhost or an https address (Google's rule), and not inside Expo Go on a phone.
// Until then the link isn't shown (owner's rule, 29 Nov 2026: no button that does nothing).
export const GOOGLE_WEB_CLIENT_ID = (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '').trim();

export const googleSignInAvailable = Platform.OS === 'web' && GOOGLE_WEB_CLIENT_ID.length > 0;

const NONCE_KEY = 'grove_google_oauth_nonce';

function makeNonce(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function startGoogleSignIn(): void {
  if (!googleSignInAvailable || typeof window === 'undefined') return;
  const nonce = makeNonce();
  try {
    window.sessionStorage.setItem(NONCE_KEY, nonce);
  } catch {
    // Ignore storage restriction errors; server will reject missing nonce if unavailable.
  }
  const params = new URLSearchParams({
    client_id: GOOGLE_WEB_CLIENT_ID,
    redirect_uri: window.location.origin,
    response_type: 'id_token',
    scope: 'openid email profile',
    nonce,
    prompt: 'select_account',
  });
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}

export function readGoogleReturn(): { idToken: string; nonce: string } | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const rawHash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
  if (!rawHash) return null;
  const params = new URLSearchParams(rawHash);
  const idToken = (params.get('id_token') || '').trim();
  if (!idToken) return null;

  let nonce = '';
  try {
    nonce = (window.sessionStorage.getItem(NONCE_KEY) || '').trim();
    window.sessionStorage.removeItem(NONCE_KEY);
  } catch {
    nonce = '';
  }

  try {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  } catch {
    // Best-effort hash cleanup
  }
  return { idToken, nonce };
}
