# One4All — Production & $0/Month Multi-Tenant Blueprint
*Aligned with the One4All Official Delivery Plan (v1.0 — Third Spot Pilot & Paying Cafe Rollout)*

This blueprint translates your **Official Delivery Plan** into a production-ready, **multi-tenant**, **$0/month** architecture that works for **The Third Spot pilot (free, Jan 2027)** and scales safely to **paying cafes (Shimpoli cluster, Feb 2027+)** without surprise hosting bills or terms-of-service violations.

---

## 1. Your Core System & Scope Boundaries (From Official Delivery Plan)

Your production product is a **three-part QR system** operating completely outside the cafe's POS, billing, and kitchen hardware:

1. **Feature 1 — Photo-Led QR Menu (`/menu/[cafe-slug]`)**
   - Scanned at the table via QR (`<3s` load on 4G, zero app download, zero login).
   - **2–3 photos** for top `15–20` hero items, crisp 1-line descriptions, prices, **top 5–6 bestseller markers**, and **dietary & allergen tags** (`Veg / Non-Veg, Nuts, Dairy, Gluten, Jain, Vegan, Eggless`).
   - **No calorie/nutrition counts** in the pilot build (explicit locked decision: avoids lab-testing liability and keeps dessert conversion high).
2. **Feature 2 — Table Order Sheet ("My List", NOT Checkout)**
   - Guest taps **`+ Add`** → sticky bottom bar (`"3 items · ₹640 est. · Show to staff"`).
   - Opens a full-screen **"Show to Staff" Order Sheet**: **item name + quantity in large font, NO prices, plus a 4-digit session code** and explicit copy: *"Show this to the cashier. Pay at counter as usual."*
   - Saves a `sessionId` in `localStorage` + `POST /api/session` so you know which real dine-in dishes the guest selected.
3. **Feature 3 — Item-Level Review Engine (`/api/rating` & `/api/feedback`)**
   - **No QR re-scan required**: The full-screen **Show to Staff** Order Sheet includes a **`Rate the items`** button (*"Rate after your meal"*) right below the ordered items and 4-digit code.
   - **Wake-up reminder**: If a guest locks their phone and unlocks/returns to the open tab after eating (`visibilitychange` / `pageshow` ≥ 15–20 min after `orderedAt` in `localStorage`), an automatic **"How was your meal?"** pop-up prompts 5-star ratings per ordered dish *(also works on QR re-scan)*.
   - **Equal Funnel (Never Gate by Score)**: Every guest (5★ or 2★) sees both options:
     - **Share Private Feedback** → submits private message / routes to cafe's WhatsApp (`whatsapp_number`).
     - **Leave a Google Review** → one-tap deep link via the cafe's `google_place_id` (`https://search.google.com/local/writereview?placeid=<PLACE_ID>`).

### Explicitly Excluded (Do Not Build for Pilot)
- No online checkout / Razorpay / Cashfree / payment gateways.
- No automated kitchen display or POS integration.
- No Swiggy/Zomato cross-platform review syncing (violates Google/platform ToS).
- **Table Booking Backend**: Handled separately by your friend as an independent module (`POST /api/reservations`) — keep it decoupled from `/menu/[cafe-slug]` so the 3-part QR pilot ships on schedule without dependency risk.

---

## 2. Critical $0/Month Tech Stack Review (Pilot vs. Paying Cafes)

Your Delivery Plan (§9) proposes **Next.js on Vercel + Supabase/Neon + Vercel Blob/Cloudinary**. Here is the exact cost/licensing check you must know before February when cafes start paying:

| Layer | Plan Draft (§9) | Free-Tier Catch for Paying Clients | Recommended $0/Mo Production Choice |
| :--- | :--- | :--- | :--- |
| **Frontend + API Hosting** | Next.js on **Vercel** | **Vercel Hobby strictly prohibits commercial apps.** Fine only for unpaid demos; paying cafes require Vercel Pro (`$20/mo`). | **Cloudflare Pages + Cloudflare Workers** (Commercial use **allowed on Free tier**, unlimited bandwidth, 100K API requests/day, zero cold starts). Supports Next.js (`@opennextjs/cloudflare`) **or** Vite React + Hono API. |
| **Database (Multi-tenant)** | **Supabase** or **Neon Postgres** | **Supabase Free pauses after 7 days** of zero DB queries. | **Neon Postgres (Free Tier)**: `0.5 GB` storage, `190` compute hrs/mo, scales cleanly to zero and wakes automatically in ~300–500ms—never locks out after 7 days. |
| **Food Photos & Video CDN** | **Vercel Blob** or **Cloudinary** | Vercel Blob free tier is tiny (`250 MB` / `1 GB` bandwidth) and tied to Vercel Hobby. | **Cloudinary Free** (`25` credits/mo, automatic WebP/AVIF & 4G resizing for `<3s` loads) **or Cloudflare R2** (`10 GB` storage, **zero egress fees**). |
| **Session & Return-Scan State** | `localStorage` + API | Browser clears if guest uses private/incognito mode. | `localStorage` (`one4all_session_<cafeSlug>`) + Postgres `sessions` table (`POST /api/session`) + optional `?code=1234` fallback. |
| **Admin Auth** | Simple password per cafe | Plaintext passwords or client-side checks are insecure. | Per-cafe hashed password verified on the server (`POST /api/admin/login`) issuing an `HttpOnly` signed session cookie. |
| **Analytics** | Vercel Analytics | Vercel Analytics is Hobby-capped and non-commercial. | **Cloudflare Web Analytics** (free, cookieless) **+ lightweight `menu_scans` counter** in Neon (`cafes` / `events` table) for QR scans/day & views/day. |
| **Error Monitoring & Uptime** | *(Not listed)* | Silent mobile Safari/Android crashes hurt pilot trust. | **Sentry Free** (`5,000` errors/mo) + **UptimeRobot Free** (5-min pings to `/api/health`). |

> [!TIP]
> **Best Long-Term $0/Month Stack Summary**:
> **Cloudflare Pages + Cloudflare Workers (Hono) + Neon Postgres + Cloudinary (or Cloudflare R2) + Cloudflare Web Analytics + Sentry Free**.
> Total fixed monthly cost = **$0/month**, legally safe for **paying restaurant clients**, and scales across dozens of cafes (`cafe_id` multi-tenancy).

---

## 3. Multi-Tenant Database Schema & API Contracts

Use this exact schema in **Neon Postgres** (compatible with Drizzle ORM or raw parameterized SQL in your Worker/Next API):

### Tables

1. **`cafes`**
   - `id` (UUID PK), `slug` (unique, e.g. `the-third-spot`), `name`, `google_place_id`, `whatsapp_number`, `admin_password_hash`, `booking_enabled` (boolean, default `false` until your friend's module is ready), `created_at`
2. **`categories`**
   - `id` (UUID PK), `cafe_id` (FK → `cafes.id`), `name`, `subtitle`, `description`, `sort_order`
3. **`items`**
   - `id` (UUID PK), `cafe_id`, `category_id` (FK → `categories.id`), `name`, `description` (1-line), `price` (integer, INR), `image_urls` (`text[]`, 1–3 photos), `video_url` (nullable), `is_available` (boolean), `is_bestseller` (boolean — max 5–6 highlighted per cafe), `is_chef_special` (boolean), `tags` (`text[]`, e.g. `['veg', 'nuts', 'jain']`), `sort_order`
4. **`sessions`** (Created when guest adds to Order Sheet)
   - `id` (UUID PK), `cafe_id`, `short_code` (`4-digit` string for cashier reference, e.g. `4821`), `table_label` (nullable, from QR `?table=04`), `items_json` (JSONB: `[{ itemId, name, qty }]`), `ratings_json` (JSONB: `[{ itemId, stars }]`), `created_at`, `rated_at`
5. **`private_feedback`**
   - `id` (UUID PK), `cafe_id`, `session_id` (nullable), `message`, `guest_contact` (nullable), `created_at`
6. **`reservations`** *(Reserved for your friend's Table Booking backend)*
   - `id` (UUID PK), `cafe_id`, `guest_name`, `guest_phone`, `party_size`, `slot_time`, `seating`, `status`, `created_at`

### API Endpoints

| Route | Method | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/menu/[slug]` | `GET` | Public | Returns cafe info, categories, available items, tags, bestsellers (`Cache-Control` short edge cache) |
| `/api/session` | `POST` | Public | Creates or updates a guest's Order Sheet session (`items_json`), returns `sessionId` + `shortCode` |
| `/api/session/[id]` | `GET` | Public | Restores guest's ordered items on tab wake-up or re-scan for `"How was your meal?"` |
| `/api/rating` | `POST` | Public | Saves per-item 5-star ratings onto `sessions.ratings_json` (rate-limited + 1 submission per `sessionId`) |
| `/api/feedback` | `POST` | Public | Saves private guest feedback and formats a one-tap WhatsApp pre-filled link / alert |
| `/api/admin/[slug]/login` | `POST` | Public | Verifies cafe password hash → sets `HttpOnly` cookie |
| `/api/admin/[slug]/dashboard` | `GET` | Admin Cookie | Returns dish-level averages (`"Pasta 4.6★ (12)"`), scan counts, private feedback, and menu editor |
| `/api/admin/[slug]/items` | `PATCH` | Admin Cookie | Toggles `is_available`, `is_bestseller`, `is_chef_special`, prices, and tags |
| `/api/reservations` | `POST` | Public | *(Friend's module)* Connects cleanly when table booking launches without touching menu/order-sheet code |

---

## 4. Adapting Your Existing Prototype (`14All_Client`) to the Pilot

Your current prototype (`React 19` + `Vite 8` deployed at `jayraut123.github.io/Client_Showup`) already nails the tactile cookbook feel, swipe gestures, and mobile polish. Here is the exact delta needed to match the **Official Delivery Plan**:

1. **Multi-Tenant Routing (`/menu/:slug` & `/admin/:slug`)**
   - Add `react-router-dom` (or keep Vite SPA with Cloudflare Pages `_redirects` `/* /index.html 200`, or migrate components into Next.js App Router if your team strongly prefers SSR/SEO).
   - **Important**: Staying on **Vite + React on Cloudflare Pages + Hono Worker** keeps your existing CSS, `DigitalBook.jsx`, swipe physics, sound, and animations 100% intact with zero rewrite delay!
2. **Swap `NutritionPanel.jsx` → Dietary & Allergen Tags + Bestseller Badge**
   - Per §3.1 & §13 of your Delivery Plan, remove calorie/macro estimates on the pilot menu and replace them with clean pills (`Veg` / `Non-Veg`, `Contains Nuts`, `Dairy`, `Gluten`, `Jain`, `Vegan`, `Eggless`) plus `"Bestseller"` markers on the cafe's top 5–6 dishes.
   - *(Keep `NutritionPanel.jsx` archived in case a future enterprise client specifically asks for nutrition labels.)*
3. **Update Tray Sheet → Full-Screen "Show to Staff" Order Sheet**
   - Update `OrderButton.jsx` / sticky bar to show `"3 items · ₹640 est. · Show to staff"`.
   - When tapped, open a **full-screen high-contrast Order Sheet** formatted specifically for the cashier:
     - Large readable **Item Name × Quantity**
     - **No item prices** on the staff-facing sheet (per §3.2)
     - Prominent **4-digit code** (from `POST /api/session`)
     - Clear banner: *"Show this to the cashier. Pay at counter as usual."*
4. **Add On-Sheet & Wake-Up Item-Level Review Flow**
   - Place **`Rate the items`** (*"Rate after your meal"*) directly on the **Show to Staff** Order Sheet, and listen to `visibilitychange` / `pageshow` + `orderedAt` in `localStorage` so unlocking the open tab ≥ 15–20 min later pops up `"How was your meal?"` automatically (no QR re-scan or push permissions needed).
   - Render 5-star tap selectors per dish from `items_json`, followed by the **two equal buttons** (Private Feedback → WhatsApp + One-tap Google Review via `google_place_id`).
5. **Decouple Table Booking (`Book a Table`)**
   - Keep your existing `Book a Table` UI component ready behind a per-cafe feature flag (`cafe.booking_enabled`).
   - Hide/disable it for *The Third Spot* pilot (keeping the bottom bar focused on **Menu**, **Order Sheet**, and **Rate Meal**), and turn it on seamlessly once your friend finishes the `POST /api/reservations` backend.

---

## 5. Production Performance, Security & Launch Checklist

- **4G Load Time (< 3 Seconds)**:
  - Convert all dish photos to **WebP** (`~50–90 KB` per photo, `800px` wide) via Cloudinary or local script; preload only the active category's first hero image.
  - Add `vite-plugin-pwa` for service-worker caching of UI shell and assets over flaky cafe Wi-Fi.
- **Anti-Spam & Data Integrity**:
  - Protect `/api/rating`, `/api/feedback`, and `/api/reservations` with IP rate limiting (Cloudflare Rate Limiting / Worker memory limit) + **Cloudflare Turnstile** (invisible, free).
  - Never allow arbitrary ratings without a valid `sessionId` (or flag self-attested ratings cleanly for post-pilot cashier verification).
- **QR Table Tents & Rollout**:
  - Print QR codes pointing to `https://<your-domain>/menu/the-third-spot?table=01`, `?table=02`, etc.
  - Include a fallback `"Show Menu"` NFC/short URL on the table tent and test on real iOS Safari, Chrome Android, and 4G before Day 1 go-live.
- **Client Ownership & Handover**:
  - Client pays only for their own domain (~₹800/yr if they want a custom `.in`/`.com` domain, or use your unified `menu.one4all.in/the-third-spot` subdomain at **$0 extra domain cost per cafe**!).
