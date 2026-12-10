import { Platform } from 'react-native';

// "Sign in with Google" (build queue item 1, step 4e) needs a "Web" OAuth client ID from the owner's
// Google project, given to the app as EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID. It can only work in a web
// browser at http://localhost or an https address (Google's rule), and not inside Expo Go on a phone.
// Until then the link isn't shown (owner's rule, 29 Nov 2026: no button that does nothing).
export const GOOGLE_WEB_CLIENT_ID = (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '').trim();

export const googleSignInAvailable = Platform.OS === 'web' && GOOGLE_WEB_CLIENT_ID.length > 0;
