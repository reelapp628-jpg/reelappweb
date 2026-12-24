# CreatorBook API

Complete Node.js + Express + MongoDB backend for the CreatorBook influencer-booking app.

It covers every feature used by the mobile frontend:

- Email/password authentication with JWT
- Role-based accounts: business owners and creators share one login
- Business profile and settings
- Creator catalog with search, filters, sorting and pagination
- Reviews and favourites
- One-step bookings with dynamic pricing, wallet payment, cancellation and reschedule
- Creator request inbox with accept/decline, completion and payouts
- Real-time-style chat threads and messages (both sides)
- Notifications with unread counts
- Wallet, top-ups, creator earnings and withdrawals
- Help content and support tickets

---

## Stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js 18+ (tested on Node 26) |
| Framework | Express 4 |
| Database | MongoDB with Mongoose 8 |
| Auth | JWT (`jsonwebtoken`) + bcrypt (`bcryptjs`) |
| Validation | Zod |
| Security | Helmet, CORS, rate limiting on auth routes |

---

## Getting started

### 1. MongoDB

Use either:

- **Local MongoDB** — install MongoDB Community Server and start it on `mongodb://127.0.0.1:27017`
- **MongoDB Atlas** — create a free cluster and copy its connection string

### 2. Configure

`backend/.env` is already created with development defaults. Update `MONGODB_URI` if you use Atlas:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/creatorbook
JWT_SECRET=...
JWT_EXPIRES_IN=7d
PLATFORM_FEE_PERCENT=10
CORS_ORIGIN=*
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=creatorbook
```

> All user-uploaded photos, videos and portfolio media are stored on
> Cloudinary — see below. No local media folder is used or served by the API.

### Media uploads (Cloudinary)

Both apps upload user photos and portfolio videos to Cloudinary through the
backend, so the API secret never ships in a mobile build.

1. Create a free account at [cloudinary.com](https://cloudinary.com) and open
   **Dashboard → Product Environment Credentials**.
2. Copy **Cloud name**, **API Key** and **API Secret** into `backend/.env`:

   ```env
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=123456789012345
   CLOUDINARY_API_SECRET=your-api-secret
   CLOUDINARY_FOLDER=creatorbook
   ```

3. Restart the backend (`npm run dev`). Until these three values are set,
   `POST /api/v1/uploads/image` and `POST /api/v1/uploads/video` return `503`
   with a setup message.

How it works:

- Uploads are stored under `<CLOUDINARY_FOLDER>/avatar`, `/cover` or
  `/portfolio` with `secure_url` returned as `https://res.cloudinary.com/...`.
  Cloudinary creates these folders automatically on first upload.
- Images are uploaded as Cloudinary `image` assets; portfolio videos are
  uploaded as `video` assets and the response includes a `thumbnailUrl`
  poster frame for grids and previews.
- `portfolio` is a list of media URLs: each entry can be an image URL or a
  video URL (e.g. a Cloudinary `.mp4`). The apps detect videos by URL and show
  a play button; the business app plays them in the portfolio viewer.
- The API only deletes assets that belong to this cloud and folder. Replaced
  profile/cover photos, removed portfolio photos/videos and media of deleted
  accounts are cleaned up automatically (best-effort) using the right
  Cloudinary resource type.
- Serializers only pass through absolute `http(s)` URLs; new accounts and
  creators start with empty `image` / `cover` / `avatar` values and the apps
  render their own placeholders until real media is uploaded.
- Accepted images: JPEG, PNG, WebP, GIF, AVIF, HEIC/HEIF up to 5 MB.
- Accepted videos: MP4, MOV, M4V, WebM, 3GP/3G2 up to 50 MB.
- Upload routes are authenticated and rate-limited (60 uploads per 15 minutes
  per IP).

### 3. Install and run

```bash
cd backend
npm install
npm run dev
```

- API: `http://localhost:5000`
- Health: `http://localhost:5000/health`

No seeding step is required. Categories and the promotion package are static
platform configuration in `src/data/catalog.js` and are served directly by the
API, so a fresh database works immediately. Real business and creator accounts
are created through the apps' signup screens.

Other scripts:

```bash
npm start     # production-style start
npm run dev   # start with file watching
npm run check # syntax-check every backend source file
```

There is no backend test suite or test-data setup. The syntax check only checks
backend source files; it does not connect to MongoDB or create records.

---

## Project structure

```
backend/
├── src/
│   ├── app.js                  # Express app, middleware, error handling
│   ├── server.js               # DB connection + HTTP server
│   ├── config/                 # env + Mongoose connection
│   ├── models/                 # User, Influencer, Booking, Thread, ...
│   ├── controllers/            # business logic per resource
│   ├── routes/                 # /api/v1 route definitions
│   ├── validators/             # Zod request schemas (body, query, params)
│   ├── middleware/             # auth, validation, errors
│   ├── services/               # Cloudinary, notifications, threads
│   ├── data/                   # static catalog/location/FAQ configuration
│   ├── utils/                  # pricing, serializers, pagination, codes, logger
│   └── scripts/check-syntax.js # pre-deploy syntax check
└── README.md
```

---

## Responses

Success:

```json
{
  "success": true,
  "data": {},
  "message": "Optional message",
  "meta": { "total": 12, "page": 1, "limit": 20, "pages": 1 }
}
```

Error:

```json
{
  "success": false,
  "message": "Please check the highlighted fields.",
  "errors": [{ "field": "email", "message": "Enter a valid email address" }]
}
```

Protected routes require:

```
Authorization: Bearer <token>
```

---

## API reference (base: `/api/v1`)

### Auth

| Method | Route | Description |
| --- | --- | --- |
| POST | `/auth/signup` | Create a business account |
| POST | `/auth/login` | Get JWT + user |
| POST | `/auth/google` | Verify Auth0 Google identity and get JWT + user |
| GET | `/auth/me` | Current profile |
| PATCH | `/auth/me` | Update profile (name, phone, business, city, area, bio, avatar) |
| POST | `/auth/change-password` | Change password |
| DELETE | `/auth/me` | Delete account (requires password) |
| POST | `/auth/logout` | Stateless logout acknowledgement |

Signup body:

```json
{
  "name": "Your Name",
  "email": "you@business.com",
  "password": "your-password",
  "phone": "+91 98765 43210",
  "businessName": "Your Business",
  "businessType": "Fashion & Retail",
  "city": "Bhilai",
  "area": "Sector 1"
}
```

`POST /auth/login` works for both roles and returns `user.role`
(`business` or `creator`) plus `user.influencerId` for creators. Business
endpoints require the `business` role; creator endpoints require a `creator`
account.

`POST /auth/google` accepts `{ "idToken": "..." }`, verifies its signature,
issuer and audience against the configured Auth0 tenant JWKS, requires a
verified email, then links an existing business account by that verified email
or creates a business account with profile details left blank for later completion.

### Creator API

Creators get their own studio endpoints, all under `/creator`. Every route except
signup requires `Authorization: Bearer <token>` with a creator account.

| Method | Route | Description |
| --- | --- | --- |
| POST | `/creator/signup` | Public creator onboarding |
| GET | `/creator/profile` | Creator profile + account (incl. `payoutUpi`) |
| PATCH | `/creator/profile` | Update name, handle, city, area, price, categories, bio, portfolio, UPI… |
| PATCH | `/creator/availability` | Toggle `online` (accepting requests) |
| GET | `/creator/dashboard` | Stats, next shoot, pending requests, recent payouts |
| GET | `/creator/counts` | Badge counts: pending requests, unread chats, unread notifications |
| GET | `/creator/requests?status=pending` | Request inbox (`pending`, `accepted`, `history`, `all`) |
| GET | `/creator/requests/:id` | Request detail (`id` is the `CB...` code) |
| PATCH | `/creator/requests/:id/accept` | Accept a pending request |
| PATCH | `/creator/requests/:id/decline` | Decline (`{ "reason": "..." }`) + wallet refund |
| PATCH | `/creator/bookings/:id/complete` | Complete a shoot (`{ "otp": "1234", "reelUrl": "...", "cashCollected": true }`) + settle payout/fee |
| GET | `/creator/earnings` | Wallet balance, summary, UPI and transactions |
| POST | `/creator/earnings/withdraw` | Withdraw (`{ "amount": 500, "upi": "name@upi" }`, minimum ₹500; blocked for negative balance) |
| GET | `/creator/threads` | Conversations with businesses |
| GET | `/creator/threads/:id` | Thread with messages |
| POST | `/creator/threads/:id/messages` | Send message (`{ "text": "Hi" }`) |
| PATCH | `/creator/threads/:id/read` | Clear creator unread count |

Creator signup body:

```json
{
  "name": "Your Name",
  "email": "you@creator.com",
  "password": "your-password",
  "handle": "your.handle",
  "city": "Bhilai",
  "area": "Sector 1",
  "categoryIds": ["fashion", "beauty"],
  "price": 2000,
  "gender": "Female"
}
```

Handles are normalised to `@handle`. Categories are 1–5 existing category ids,
price must be at least ₹500 and passwords at least 8 characters.

Bookings now carry a `requestStatus` (`pending` / `accepted` / `declined`) while
the business-facing `status` stays `upcoming` / `completed` / `cancelled` for
backwards compatibility. New business bookings start as `pending`; accepting
keeps them `upcoming`. Declining a paid request refunds the business
automatically (wallet payments to wallet, online payments to the original
method).

### Payments, platform fee and wallet settlement

CreatorBook uses a configurable creator platform fee. Set
`PLATFORM_FEE_PERCENT` in `backend/.env` (default `10`, range `0`–`100`,
decimals allowed, e.g. `12.5`); the business pays only the creator's listed
package price (no customer platform fee). Restart the backend after changing
the value. New bookings use the new percentage; existing bookings keep the
fee rate stored in their pricing snapshot, so historical totals and settlements
never change when `.env` is edited. If the value is missing the default `10` is
used; an invalid value stops the server from starting with a clear error.

- **Pricing snapshot**: each new booking stores `pricingVersion: 2`,
  `basePrice`, `platformFee` (`PLATFORM_FEE_PERCENT`% of base, rounded to the
  nearest rupee), `feeRate` (fraction, e.g. `0.1`), and `creatorEarning`
  (base − fee). `amount` equals the base price because the customer pays no
  extra fee. API responses expose the booking's own `feePercent`.
- **Payment methods**: `paymentMethod` is `after` (pay after the shoot/cash),
  `wallet`, or `online`.
  - `wallet`: the customer's wallet is debited immediately at booking
    creation; the booking starts with `paymentStatus: "paid"`.
  - `online`: treated as an external gateway payment. A booking-payment ledger
    entry is recorded with `walletAffected: false` (it does not change the
    wallet balance) and the booking starts as paid.
  - `after`: no upfront debit; `paymentStatus: "pending"` until completion.
- **Cancellations/declines**: a paid booking is refunded once using an
  idempotent ledger key. Wallet refunds credit the customer's wallet; online
  refunds are recorded as external ledger entries (`walletAffected: false`).
- **Creator settlement on completion**: the creator submits the customer's
  4-digit OTP and delivered reel link. For `after` bookings they must also send
  `cashCollected: true` confirming they received the full base price in cash.
  - `wallet` / `online`: creator wallet is credited the gross base price
    (`booking_payout`) and debited the booking's platform fee (`platform_fee`),
    leaving the creator's net `creatorEarning`.
  - `after` (cash): creator already received 100% from the business, so only
    the booking's platform fee is debited from their wallet (`platform_fee`).
    Creator wallets are allowed to go **negative** for unpaid fees; negative
    balances are automatically offset by future payouts. The fee ledger entry
    title includes the booking's actual fee percentage (e.g. `Platform fee (10%)`).
  - Legacy bookings (`pricingVersion !== 2`) keep the original full-payout
    rule with no creator platform fee so historical records are not rewritten.
- **Ledger**: every balance change creates a `Transaction` with a deterministic
  `key` (e.g. `booking:{code}:payment`, `:refund`, `:payout`,
  `:platform_fee`, `withdrawal:{ref}`, `topup:{ref}`), `kind`, `method`,
  `reference`, and `walletAffected`. On MongoDB replica sets / Atlas the
  booking creation, refund and settlement writes run inside a transaction;
  standalone MongoDB falls back to the same idempotent operations.
- **Withdrawals**: allowed only when the wallet is non-negative and at least
  ₹500. Withdrawals cannot make the wallet negative.
- **Simulation**: there is no Razorpay/Stripe integration yet. Online payments
  and refunds are simulated through the ledger; replace them with real gateway
  webhooks when moving to production.

### Catalog

| Method | Route | Description |
| --- | --- | --- |
| GET | `/cities` | Cities with area lists |
| GET | `/stats` | Live platform counts for welcome screens (creators, businesses, completed campaigns, avg rating) |
| GET | `/categories` | All categories (static platform config) |
| GET | `/promotions` | Active promotion packages (static platform config) |
| GET | `/influencers` | Search + filter + sort + paginate creators |
| GET | `/influencers/:id` | Full creator profile |
| GET | `/influencers/:id/portfolio` | Portfolio media URLs (images and videos) |
| GET | `/influencers/:id/reviews` | Reviews (paginated) |
| POST | `/influencers/:id/reviews` | Add a review (auth) |

`GET /influencers` query parameters:

| Param | Values |
| --- | --- |
| `search` | Name, handle, city or area |
| `category` | Category id, e.g. `fashion`, or `all` |
| `city` | City name or `All` |
| `gender` | `Female`, `Male`, or `All` |
| `rating` | Minimum rating, e.g. `4.5` |
| `price` | `under1500`, `1500to2500`, `above2500` |
| `minPrice` / `maxPrice` | Number range |
| `sort` | `popular`, `priceLow`, `priceHigh`, `followers`, `rating`, `newest` |
| `page` / `limit` | Pagination (max 50) |

Example:

```
GET /api/v1/influencers?search=riya&city=Bhilai&category=fashion&sort=rating
```

### Favourites (auth)

| Method | Route |
| --- | --- |
| GET | `/favorites` |
| POST | `/favorites/:influencerId` |
| DELETE | `/favorites/:influencerId` |

### Bookings (auth)

| Method | Route | Description |
| --- | --- | --- |
| POST | `/bookings` | Create a booking |
| GET | `/bookings?status=upcoming` | List (`upcoming`, `completed`, `cancelled`, `all`) |
| GET | `/bookings/stats` | Counts + total booked |
| GET | `/bookings/:id` | Booking detail (`id` is the `CB...` code) |
| PATCH | `/bookings/:id/cancel` | Cancel upcoming booking (+ wallet refund) |
| PATCH | `/bookings/:id/reschedule` | Change date/time |

Create body:

```json
{
  "influencerId": "riya-sharma",
  "promotionId": "reel",
  "date": "2026-12-19",
  "time": "12:00 PM",
  "businessName": "The Fashion Hub",
  "address": "123 Market Road, Sector 1",
  "city": "Bhilai",
  "area": "Sector 1",
  "instructions": "Focus on the winter collection",
  "paymentMethod": "after"
}
```

The server calculates `basePrice` from the creator's price × promotion multiplier (rounded to the nearest ₹10), prevents double booking, and stores the pricing snapshot with the configured creator platform fee. Customers pay only `basePrice` (no extra platform fee). `paymentMethod` accepts `after`, `wallet`, or `online`; wallet bookings debit the customer's wallet immediately with an idempotent ledger entry, online bookings are recorded as simulated external payments, and pay-after bookings remain pending until completion. See **Payments, platform fee and wallet settlement** above.

Allowed time slots: `10:00 AM`, `11:00 AM`, `12:00 PM`, `02:00 PM`, `04:00 PM`, `06:00 PM`.

Cancellation body (optional):

```json
{ "reason": "Plans changed" }
```

### Chat (auth)

| Method | Route | Description |
| --- | --- | --- |
| GET | `/threads` | All conversations with unread counts |
| POST | `/threads` | Ensure a thread (`{ "influencerId": "riya-sharma" }`) |
| GET | `/threads/:id` | Thread with messages |
| POST | `/threads/:id/messages` | Send message (`{ "text": "Hi" }`) |
| PATCH | `/threads/:id/read` | Clear unread count |

Messages are stored relative to the business (`me` = business, `them` =
creator). The creator API inverts this, so each side always sees its own
messages as `me`.

### Notifications (auth)

| Method | Route | Description |
| --- | --- | --- |
| GET | `/notifications?unreadOnly=true` | List + `meta.unreadCount` |
| PATCH | `/notifications/:id/read` | Mark one read |
| PATCH | `/notifications/read-all` | Mark all read |
| DELETE | `/notifications/:id` | Delete one |

### Wallet (auth)

| Method | Route | Description |
| --- | --- | --- |
| GET | `/wallet?type=all` | Balance, summary, transactions |
| POST | `/wallet/topup` | Add money (`{ "amount": 1000, "method": "upi" }`) |

Top-up limits: ₹100 – ₹1,00,000. Methods: `upi`, `card`, `netbanking`. Top-ups write an idempotent `topup` ledger entry. The wallet response also returns `upcomingTotal` (unpaid upcoming pay-after bookings only) and `summary` totals that exclude external `walletAffected: false` entries.

### Settings (auth)

| Method | Route |
| --- | --- |
| GET | `/settings` |
| PATCH | `/settings` |

Editable: `pushBooking`, `pushMessages`, `offers`, `theme` (`light`/`dark`/`system`), `language`.

### Help & support

| Method | Route | Description |
| --- | --- | --- |
| GET | `/support` | FAQ groups + contact options (public) |
| POST | `/support/tickets` | Create a ticket (auth) |
| GET | `/support/tickets` | My tickets (auth) |
| GET | `/support/tickets/:id` | Ticket detail (auth) |

### Uploads (auth + Cloudinary)

| Method | Route | Description |
| --- | --- | --- |
| POST | `/uploads/image?kind=avatar\|cover\|portfolio\|general` | Upload one image (`multipart/form-data`, field `image`, max 5 MB) |
| POST | `/uploads/video?kind=portfolio\|general` | Upload one video (`multipart/form-data`, field `video`, max 50 MB) |
| DELETE | `/uploads/media` (alias `/uploads/image`) | Delete uploaded media (`{ "publicId": "...", "type": "image\|video" }` or `{ "url": "..." }`) |

Image upload response:

```json
{
  "success": true,
  "message": "Image uploaded",
  "data": {
    "url": "https://res.cloudinary.com/demo/image/upload/v173.../creatorbook/avatar/abc.jpg",
    "publicId": "creatorbook/avatar/abc",
    "width": 800,
    "height": 800,
    "format": "jpg",
    "bytes": 45210,
    "kind": "avatar",
    "type": "image"
  }
}
```

Video upload response (videos are always stored under the `portfolio` folder unless `kind=general`):

```json
{
  "success": true,
  "message": "Video uploaded",
  "data": {
    "url": "https://res.cloudinary.com/demo/video/upload/v173.../creatorbook/portfolio/reel.mp4",
    "thumbnailUrl": "https://res.cloudinary.com/demo/video/upload/f_jpg,so_0/creatorbook/portfolio/reel.jpg",
    "publicId": "creatorbook/portfolio/reel",
    "width": 1080,
    "height": 1920,
    "format": "mp4",
    "bytes": 8452100,
    "duration": 24.5,
    "kind": "portfolio",
    "type": "video"
  }
}
```

Use the returned `url` when updating `avatar` (`PATCH /auth/me`), `image`,
`cover` or `portfolio` (`PATCH /creator/profile`). Portfolio items are plain
URL strings, so add either an image `url` or a video `url` to the `portfolio`
array (max 12 items).

---

## Data model highlights

- **User** — business or creator account (`role`), hashed password, wallet balance (creators may go negative for platform-fee dues), favourite creator ids, settings. Creator users link to an `Influencer` document.
- **Influencer** — string id derived from the creator's handle (e.g. `riya-sharma`), pricing, portfolio and social stats; `categoryIds` reference the static category ids in `src/data/catalog.js`.
- **Booking** — public `CB...` code exposed as `id`, linked to user + creator, pricing snapshot (`pricingVersion`, `basePrice`, `platformFee`, `creatorEarning`), `requestStatus`, `paymentMethod` (`after`/`wallet`/`online`), `paymentStatus`, `paid`, `paidAt`, `paymentReference`, `refunded`, `cashCollected`, `earningCredited`, `settledAt`, and cancellation state.
- **Thread** — one per user/creator pair, with embedded messages and unread counts for both sides.
- **Notification** — stores timestamps; the API returns friendly labels such as `2h ago`.
- **Transaction** — wallet ledger; `amount` is positive with `type: credit|debit`, plus `method`, `reference`, `kind` (`topup`, `booking_payment`, `booking_refund`, `booking_payout`, `platform_fee`, `withdrawal`), `walletAffected`, and a unique sparse `key` for idempotency. Online payments/refunds are recorded with `walletAffected: false`.
- **Review** — creator review; adding one updates the creator's average rating and review count.

---

## Connecting the Expo apps

There are two Expo clients sharing this API:

| App | Folder | Purpose |
| --- | --- | --- |
| Business app | `reel/` | Brands discover creators and book shoots |
| Creator app | `createrapp/creatorapp/` | Creators manage requests, chats, earnings and profile |

1. Start the API on your machine (`npm run dev`).
2. Use the machine's LAN IP instead of `localhost` when testing on a physical phone, e.g. `http://192.168.1.10:5000/api/v1`.
3. Both apps store the JWT from login and send it as `Authorization: Bearer <token>`.
4. The API returns the same field shapes as each app's `src/constants/types.ts`.
5. Creator `image`, `cover` and `portfolio` fields are Cloudinary URLs (absolute `http(s)` only); `portfolio` entries can be images or videos.

### Creator app

```bash
cd createrapp/creatorapp
npm install
npm run web   # or: npx expo start
```

The creator app talks to the same backend. It derives the API host from
`EXPO_PUBLIC_API_URL` when set, otherwise from the Expo host / web hostname on
port 5000 (Android emulator falls back to `10.0.2.2:5000`). Login rejects
business accounts, and the studio is guarded by the creator role.

### Business app

```bash
cd reel
npm install
npm run web   # or: npx expo start
```

The business app is fully wired to this backend: catalog, auth, bookings,
favourites, chat, wallet, notifications, settings, support, change password and
account deletion all call the API. It resolves the API host the same way as the
creator app (`EXPO_PUBLIC_API_URL` first, then Expo host / web hostname on port
5000, with `10.0.2.2:5000` for the Android emulator). Set
`EXPO_PUBLIC_API_URL=http://<your-LAN-IP>:5000` in `.env.local` if you want to
pin it explicitly. Welcome and splash screens read live data from `/stats` and
`/influencers`; nothing is hardcoded.

---

## Production checklist

- Use MongoDB Atlas or a secured MongoDB instance.
- Set `NODE_ENV=production`, a strong `JWT_SECRET` and restrict `CORS_ORIGIN` to your app/web origins.
- Serve the API over HTTPS behind a reverse proxy (the app trusts one proxy hop for real client IPs in production).
- User photos and portfolio videos are stored on Cloudinary; set a production Cloudinary account and `CLOUDINARY_FOLDER`.
- Every route validates body, query and route params with Zod and returns per-field `errors`; keep the validators in sync with the apps' forms.
- Add real payment-gateway webhooks if you replace the current wallet flow.
- Consider refresh tokens / token rotation for long-lived sessions.
- Set up backups, logging and monitoring for MongoDB.

