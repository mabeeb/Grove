// UI 2.0 fonts on the web: Bricolage Grotesque (big type) and Inter (everything else).
// They load from Google Fonts for now. To work fully offline and save data, self-host the two
// .woff2 files instead (the old `Look and feel.md`, section 4, deleted 11 Dec 2026) and point this at them.
import { Platform } from 'react-native';

const HREF =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Inter:wght@400;500;600;700&display=swap';

export function loadWebFonts(): void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  if (document.querySelector(`link[data-app-fonts]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = HREF;
  link.setAttribute('data-app-fonts', 'true');
  document.head.appendChild(link);
}
