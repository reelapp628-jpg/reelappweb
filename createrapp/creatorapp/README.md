# CreatorBook Studio — Creator App

The creator-side Expo app for CreatorBook. Creators log in to manage incoming
shoot requests, chat with businesses, track earnings, withdraw payouts and keep
their public profile up to date.

It shares the same Node.js/MongoDB backend as the business app (`../../backend`).

## Stack

- Expo SDK 58 + React Native 0.88 + TypeScript
- Expo Router (typed routes, file-based routing)
- Plus Jakarta Sans, warm studio theme, `lucide-react-native` icons
- JWT auth stored in `expo-secure-store` (native) / `localStorage` (web)
- Profile cache in AsyncStorage so large images never hit SecureStore limits

## Run it

```bash
npm install
npm run web        # http://localhost:8081
# or
npx expo start     # Expo Go is fine for email/password flows
```

Start the backend first:

```bash
cd ../../backend
npm install
npm run seed       # upserts categories + promotions only (no demo accounts)
npm run dev        # http://localhost:5000
```

There are no seeded demo logins. Create a real creator account from the app's
signup screen; the account is stored in MongoDB by the backend.

### API host

The client resolves the backend automatically:

1. `EXPO_PUBLIC_API_URL` when set, e.g. `http://192.168.1.10:5000`
2. Web: the current hostname on port `5000`
3. Expo Go / native: the Expo dev-server LAN IP on port `5000`
4. Android emulator fallback: `http://10.0.2.2:5000`

Use `EXPO_PUBLIC_API_URL` when testing on a physical phone that cannot reach the
machine by hostname.

## Screens

| Route | What it does |
| --- | --- |
| `welcome`, `login`, `signup` | Onboarding; creator-only login; public creator signup |
| `(tabs)/index` | Dashboard: availability, earnings, stats, pending requests, next shoot |
| `(tabs)/requests` | New / Upcoming / History inbox with accept & decline |
| `(tabs)/chats` | Searchable conversations with unread badges |
| `(tabs)/earnings` | Balance, summary, payouts, transaction history |
| `(tabs)/profile` | Public profile, portfolio, availability, account menu |
| `request/[id]` | Full request detail, brief, payment breakdown, timeline |
| `chat/[id]` | Conversation with quick replies and read receipts |
| `notifications` | Grouped notifications with deep links |
| `settings` | Push preferences, theme and language |
| `edit-profile` | Profile, niche, pricing, UPI and photos |
| `portfolio` | Upload/add/remove portfolio photos and videos (Cloudinary; URL paste also supported) |
| `withdraw` | UPI withdrawal (minimum ₹500) |
| `change-password` | Password update |
| `help` | FAQ, contact options and support tickets |

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo export -p web
```

## Project layout

```
src/
  app/            # Expo Router routes
  components/     # ui kit, cards, action sheets
  constants/      # theme + API types
  context/        # auth session, app toast + badge counts
  hooks/          # focus-aware query hook
  services/       # API client, secure storage
  utils/          # money/date/text formatters
```

## Notes

- No demo data is bundled in the app. Welcome stats and preview photos come from
  `GET /api/v1/stats` and `GET /api/v1/influencers`; if the backend has no data
  yet, neutral placeholders are shown instead.
- The business app (`../../reel`) is also fully wired to the same API.
- Creator responses come from `/api/v1/creator/*`; see `backend/README.md` for the
  complete endpoint list.
