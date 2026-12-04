# Time Capsule

A digital time capsule app. Write a message, add photos, and lock them until a future date.
## Features

- Create capsules with a message, photos and an unlock date
- Real server-side lock: before the unlock date, the API never returns the message or photos, even to the owner
- Send a capsule to any email address; recipients without an account can open it through a secure link
- Live countdown on locked capsules and a reveal when they open
- Dashboard with three views: My capsules, Sent, Received
- JWT authentication, rate limiting, input validation and upload limits

## Tech stack

| Layer      | Tools                                              |
| ---------- | -------------------------------------------------- |
| Frontend   | React (Vite), React Router, Axios                  |
| Backend    | Node.js, Express                                   |
| Database   | MongoDB Atlas, Mongoose                            |
| Images     | Cloudinary                                         |
| Email      | Resend                                             |
| Scheduling | node-cron                                          |
| Security   | bcryptjs, JWT, helmet, express-rate-limit, zod     |
| Hosting    | Render (API), Vercel (frontend), MongoDB Atlas     |

## Project structure


time-capsule/
├── frontend/    # React frontend
└── backend/     # Express API, models, cron job, email
