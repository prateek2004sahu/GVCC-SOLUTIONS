# GVCC Learning Portal

A full-stack learning portal built for the GVCC assignment. Students log in, browse recorded
lecture videos, and drop multiple named bookmarks on any video to jump straight back to that
exact timestamp later. The portal also deters casual screenshotting of lecture content and
remembers watch progress across sessions.

**Stack:** React (Vite) frontend + Node.js/Express REST API, JWT auth, JSON-file storage via
`lowdb` (swap-in ready for MongoDB/Postgres — see [Swapping the database](#swapping-the-database)).

---

## 1. What's implemented

| Requirement | Status | Notes |
|---|---|---|
| Video portal | ✅ | Dashboard grid of lecture videos with category, description, thumbnail |
| Screenshot protection | ✅ (best-effort) | See [Screenshot protection approach](#3-screenshot-protection-approach) |
| Multiple bookmarks per video | ✅ | Name (optional) + timestamp + video ID, stored per user |
| View all bookmarks for a video | ✅ | Rendered as a chronological "margin notes" timeline next to the player |
| Click bookmark → resume from that timestamp | ✅ | Sets `video.currentTime` and resumes playback |
| Persistent storage | ✅ | Backend API + JSON file (`backend/data/db.json`) |
| Student-friendly UI | ✅ | Dashboard, player page, auth pages |
| **Bonus:** Edit/delete bookmarks | ✅ | Inline rename + delete |
| **Bonus:** Continue Watching | ✅ | Dashboard row of in-progress videos |
| **Bonus:** Watch progress indicator | ✅ | Progress bar on video cards + on the player page |
| **Bonus:** Authentication | ✅ | Signup/login with JWT, bcrypt-hashed passwords |
| **Bonus:** Responsive UI | ✅ | Single-column layout on mobile, sidebar collapses under the player |

---

## 2. Project structure

```
learning-portal/
├── backend/                 Express REST API
│   ├── data/db.json          lowdb JSON "database" (created on first run)
│   ├── middleware/auth.js    JWT verification middleware
│   ├── routes/               auth.js, videos.js, bookmarks.js, progress.js
│   ├── utils/db.js           lowdb connection + default schema
│   ├── utils/seed.js         seeds sample videos + a demo user
│   └── server.js             app entry point
└── frontend/                 React (Vite) client
    └── src/
        ├── api/client.js      axios instance, attaches JWT to every request
        ├── context/AuthContext.jsx
        ├── components/        Navbar, VideoCard, VideoPlayer, BookmarkForm,
        │                      BookmarkList, ScreenshotGuard, ProtectedRoute
        ├── pages/              Login, Signup, Dashboard, VideoPage
        └── styles/             one CSS file per feature area
```

---

## 3. Screenshot protection approach

**Important context first:** no browser exposes an API to block OS-level screenshots
(PrintScreen, Win+Shift+S, macOS Cmd+Shift+4, a phone camera pointed at the monitor, or OS/GPU
level screen recording). Any product that claims to fully "prevent screenshots" in a normal
browser tab is either lying or relying on native app sandboxing that doesn't exist on the web.
Netflix/Coursera-style protection for high-value paid video actually works differently — see
the "production-grade upgrade path" at the bottom of this section.

Given that constraint, the portal implements the strongest set of **deterrents** the DOM/CSS
actually support, all in `frontend/src/components/ScreenshotGuard.jsx`:

1. **Traceable watermark** — a tiled, semi-transparent overlay showing the logged-in student's
   name and email is rendered on top of every video. Any screenshot or phone photo carries the
   leaker's identity, which is usually the single biggest real-world deterrent.
2. **Auto-blur + pause on focus loss** — when the browser tab is hidden or the window loses
   focus (the most common "switch to Snipping Tool / screen recorder" flow), the player
   immediately blurs and shows a "Content protected" overlay.
3. **PrintScreen / dev-tools interruption** — a `keyup` listener detects the `PrintScreen` key
   and a `keydown` listener blocks `F12` and the common dev-tools shortcuts
   (`Ctrl+Shift+I/J/C`), macOS capture shortcuts (`Cmd+Shift+3/4/5`), and `Ctrl+Shift+S`,
   flashing a warning. This can't remove what the OS clipboard already captured, but it
   interrupts the flow and is logged.
4. **No easy save path** — right-click/context menu, drag-to-save, and text selection are
   disabled over the player; the `<video>` element sets `controlsList="nodownload"` and
   `disablePictureInPicture` to remove Chromium's built-in one-click download/PiP buttons.

**Production-grade upgrade path (documented, not implemented here):** for content where
leakage is a real financial risk, the correct architecture is server-side: encrypted adaptive
streaming (HLS/DASH) behind short-lived signed URLs, DRM via the browser's Encrypted Media
Extensions (Widevine/FairPlay/PlayReady) with a license server, and per-session forensic
watermarking baked into the video pixels server-side (survives screenshots/re-recording,
unlike a CSS overlay). That's a paid-infrastructure decision (e.g. a CDN like Mux, Cloudflare
Stream, or AWS MediaPackage) and was out of scope for an assignment-sized JSON-backed API, but
it's the honest answer to "how would this actually be unbeatable."

---

## 4. Bookmark feature — how it works

- Each bookmark is `{ id, userId, videoId, name, timestamp, createdAt }`, stored server-side
  and scoped to the logged-in user, so two students watching the same video keep separate
  bookmark sets.
- `POST /api/bookmarks` captures `video.currentTime` at the moment "+ Bookmark this moment" is
  clicked and rounds nothing — the exact second is stored.
- Bookmarks render in a chronological "margin notes" rail next to the player. Clicking a
  bookmark's timestamp chip sets `videoRef.current.currentTime = bookmark.timestamp` and calls
  `.play()`, exactly matching the assignment's example (clicking 10:45 resumes at 10:45, not
  00:00).
- The bookmark nearest the current playhead (±2s) is highlighted live as the video plays.
- Rename and delete are inline (bonus feature), via `PUT`/`DELETE /api/bookmarks/:id`.

---

## 5. Setup instructions

### Prerequisites
- Node.js 18+ and npm

### Backend

```bash
cd backend
npm install
cp .env.example .env        # defaults are fine for local dev
npm run seed                # creates backend/data/db.json with sample videos + a demo user
npm run start                # or: npm run dev (nodemon, auto-restart)
```

The API runs at `http://localhost:5000`. Health check: `GET http://localhost:5000/api/health`.

**Demo login:** `student@demo.com` / `password123` (created by `npm run seed`).

### Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env         # VITE_API_URL defaults to http://localhost:5000/api
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`).

### Production build

```bash
cd frontend
npm run build      # outputs static files to frontend/dist
npm run preview    # serve the production build locally to sanity-check it
```

Deploy `frontend/dist` to any static host (Netlify, Vercel, GitHub Pages) and the `backend/`
folder to any Node host (Render, Railway, Fly.io), pointing `VITE_API_URL` at the deployed API
URL before building.

---

## 6. API reference

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | – | Create account, returns JWT |
| POST | `/api/auth/login` | – | Log in, returns JWT |
| GET | `/api/auth/me` | ✅ | Current user profile |
| GET | `/api/videos` | – | List all videos |
| GET | `/api/videos/:id` | – | Single video |
| GET | `/api/videos/meta/continue-watching` | ✅ | Partially-watched videos, most recent first |
| GET | `/api/bookmarks/:videoId` | ✅ | All of the current user's bookmarks for a video |
| POST | `/api/bookmarks` | ✅ | Create `{ videoId, timestamp, name }` |
| PUT | `/api/bookmarks/:id` | ✅ | Rename and/or move a bookmark |
| DELETE | `/api/bookmarks/:id` | ✅ | Remove a bookmark |
| GET | `/api/progress/:videoId` | ✅ | Last saved playback position |
| PUT | `/api/progress/:videoId` | ✅ | Upsert playback position (called every ~4s while playing) |

---

## 7. Swapping the database

Every route talks to `backend/utils/db.js`, which exposes a single lowdb instance backed by
`backend/data/db.json`. To move to MongoDB or Postgres for a real deployment, replace the
contents of `db.js` with your driver/ORM of choice and keep the same `db.get("collection")...`
call sites, or introduce a thin repository layer — the route files never touch the file system
directly, so the swap is isolated to one file.

---

## 8. Known limitations

- Screenshot **prevention** is not technically possible in a standard browser tab; this project
  implements the deterrents described above, not a hard block. See section 3.
- Sample videos are small public-domain clips (from MDN's CC0 sample media) rather than real
  lecture recordings, so the seeded portal has something playable out of the box — swap
  `backend/utils/seed.js` with real video URLs for actual coursework.
- `lowdb` (JSON file) is intentionally simple for an assignment; it is not meant for concurrent
  production traffic.

---

## 9. Screenshots / recording

Add screenshots or a short screen recording of the running app here before submission
(dashboard, video player with bookmarks, and the screenshot-protection blur/watermark in
action).
