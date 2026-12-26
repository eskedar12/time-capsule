# T:ME — Time Capsule

A digital time capsule app. Write a message, attach photos, and lock them until a future date. Seal a capsule for yourself or send one to someone else—they can't open it until the unlock date arrives, and they receive an email when it is sealed and when it unlocks.

**Live demo:** https://time-capsule-dfw5.onrender.com/

## Screenshots

### Home
![T:ME Home Page](docs/home.png)

### Sealed Capsule Countdown
![Sealed Capsule Countdown](docs/sealed-capsule.png)

## Features

- Create capsules with a title, message, up to 5 photos, and an unlock date
- Seal capsules for yourself or send them to any email address with a private access link (`/open/:token`)
- Real server-side lock: before `unlockAt`, the API never returns the message or photo URLs
- Live server-synced countdown on sealed capsules, revealing the note and photos once unlocked
- Automatic email notifications when a capsule is sent and when it unlocks
- Vault dashboard with three views: **My Capsules**, **Sent**, and **Received**
- Profile page to edit your display name and change your password
- JWT authentication, rate limiting, Zod validation, and image magic-byte upload checks

## Tech stack

| Layer      | Tools                                              |
| ---------- | -------------------------------------------------- |
| Frontend   | React (Vite), React Router, Axios                  |
| Backend    | Node.js, Express                                   |
| Database   | MongoDB Atlas, Mongoose                            |
| Images     | Cloudinary (authenticated delivery + signed URLs)  |
| Email      | Brevo (HTTP API)                                   |
| Scheduling | node-cron                                          |
| Security   | bcryptjs, JWT, helmet, express-rate-limit, zod     |
| Hosting    | Render (API & Frontend), MongoDB Atlas             |

## Project structure

```text
time-capsule/
├── backend/     # Express API, models, cron job, email service
├── frontend/    # React + Vite frontend
└── docs/        # Screenshots used in this README
```

## Getting started

### Prerequisites

- Node.js 18+
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- A [Cloudinary](https://cloudinary.com/) account
- A [Brevo](https://www.brevo.com/) account (with a verified sender email and v3 API key)

### 1. Clone the repository

```bash
git clone https://github.com/eskedar12/time-capsule.git
cd time-capsule
```

### 2. Backend setup

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `backend/.env`:

```env
PORT=5000
MONGO_URI=
JWT_SECRET=
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
EMAIL_API_KEY=
EMAIL_FROM=
```

Start the API server:

```bash
npm run dev
```

### 3. Frontend setup

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the Vite dev server:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

## API overview

| Method  | Endpoint                    | Description                                          |
| ------- | --------------------------- | ---------------------------------------------------- |
| `GET`   | `/api/health`               | Health check                                         |
| `POST`  | `/api/auth/register`            | Create an account and send verification email        |
| `POST`  | `/api/auth/login`               | Log in and receive a JWT                             |
| `POST`  | `/api/auth/verify-email`        | Verify an email address using the email token        |
| `POST`  | `/api/auth/resend-verification` | Resend the email verification link                   |
| `GET`   | `/api/auth/me`              | Get current user                                     |
| `PATCH` | `/api/auth/me`              | Update display name                                  |
| `PATCH` | `/api/auth/password`        | Change password                                      |
| `POST`  | `/api/capsules`             | Create a capsule (multipart form with photos)        |
| `GET`   | `/api/capsules`             | List capsules (`mine`, `sent`, `received`; redacted) |
| `GET`    | `/api/capsules/:id`             | Get a capsule (content returned only if unlocked)    |
| `DELETE` | `/api/capsules/:id`             | Delete a capsule permanently (sender only)           |
| `GET`    | `/api/capsules/open/:token`     | Open a capsule by email token (verified recipient)   |

## Deployment (Render)

Both the API and the frontend are hosted on **Render**:

- **Database:** MongoDB Atlas (allow network access from `0.0.0.0/0` for Render)
- **Backend (Render Web Service):**
  - Root Directory: `backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Set `NODE_ENV=production`, `CLIENT_URL` to your Render frontend URL, and the remaining variables from `backend/.env.example`
  - **Keep-alive for unlock emails (free tier):** Render sleeps free web services after ~15 minutes idle, which pauses the `node-cron` unlock scheduler. An **UptimeRobot** monitor pings `GET /api/health` every 5 minutes to keep the service awake.
- **Frontend (Render Static Site):**
  - Root Directory: `frontend`
  - Build Command: `npm install && npm run build`
  - Publish Directory: `dist`
  - Set `VITE_API_URL` to `https://<your-render-api>.onrender.com/api`
  - Add a **Rewrite** rule (`/*` -> `/index.html`) so client-side routes like `/open/:token` work on reload
