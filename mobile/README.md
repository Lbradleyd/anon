# Anon iOS app (Expo / React Native)

Front-end only for now: it runs on sample data from `src/data.ts` (in memory), not a real backend.

## See it on your iPhone
1. Install **Expo Go** from the App Store.
2. On your computer (needs Node.js 20+):
   ```bash
   git clone https://github.com/Lbradleyd/anon && cd anon/mobile
   npm install
   npx expo start
   ```
3. Scan the QR code in the terminal with the iPhone Camera. The app opens in Expo Go and reloads as you edit.

## Layout
| Path | What it is |
| --- | --- |
| `src/app/_layout.tsx` | Root Stack navigator (Expo Router) |
| `src/app/index.tsx` | Home feed: hero "Start a group chat", join by code, chat list |
| `src/app/chat/[id].tsx` | Chat screen: messages, "You are <alias> here", Send as Anon / Send as me |
| `src/Avatar.tsx` | Seeded SVG face, same as the web app |
| `src/theme.ts` | Colors and constants shared with the web look |
| `src/data.ts`, `src/useStore.ts` | In-memory sample store + tiny pub/sub hook |

## Screenshots without a Mac
`npx expo export --platform web --output-dir /tmp/anon-web` renders the same screens with react-native-web. Serve that folder and screenshot it at 390x844 in Playwright.
