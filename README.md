# Scan Sphere

**A full-stack QR code platform: create beautiful QR codes, make them trackable, and control them after you print them.**

Most QR generators stop at "type a link, get an image". Scan Sphere goes further. A *dynamic* QR code points to a short link, so you can **see how many people scanned it, change where it leads, set an expiry date, or lock it with a password** without ever reprinting the code.

> **Live demo:** [client-rho-fawn-14.vercel.app](https://client-rho-fawn-14.vercel.app)  
> **Author:** [Bhoomi Singh](https://github.com/01-bhoomi) · [LinkedIn](https://www.linkedin.com/in/bhoomisingh08/)

---

## Screenshots

| Generator | Dashboard |
|---|---|
| ![Generator](docs/screenshots/generator.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Scan analytics | Login |
|---|---|
| ![Analytics](docs/screenshots/analytics.png) | ![Login](docs/screenshots/login.png) |

---

## Features

**Create**
- 7 QR types: **URL, Text, WiFi, Email, Phone, Contact (vCard), UPI payment**
- Custom colours, one-click colour themes, dot styles (square, rounded, dots, classy) and corner styles
- Centre logo upload, with error correction raised automatically so the code still scans
- Warns you when colours are too close to scan reliably
- Download as **PNG or SVG**, or copy the image to the clipboard
- Works for guests without an account; dark and light theme; responsive on mobile

**Manage** (after login)
- Save QR codes to your account, then search, filter by type, mark favourites, rename and delete them
- **Dynamic links:** the QR holds a short link (`/r/abc1234`), so the destination can be changed later without changing the image
- **Scan analytics:** total scans, last 7 days, a 30-day chart, device / browser / OS breakdown and a recent-scans list
- **Expiry:** after the date, the link shows a friendly "expired" page
- **Password-protected links:** visitors must enter the password before they are redirected

---

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, qr-code-styling, Recharts, plain CSS (theme variables) |
| Backend | Node.js, Express 5, Mongoose |
| Database | MongoDB Atlas |
| Auth and security | JWT (access + refresh tokens), bcrypt, Helmet, CORS, express-rate-limit |
| Hosting | Render (API) and Vercel (client) |

Plain JavaScript and plain CSS throughout. No UI framework and no TypeScript, so every file is easy to read.

---

## How a dynamic QR code works

```mermaid
flowchart LR
    A[Phone scans QR] --> B["GET /r/abc1234 (API)"]
    B --> C{Link status}
    C -->|not found| D[Not found page]
    C -->|expired| E[Expired page]
    C -->|password set| F[Password page]
    F -->|correct password| G
    C -->|active| G[Record the scan]
    G --> H[Redirect to the destination]
```

The QR image contains only the short link. The destination, expiry and password live in the database, which is why they can be changed at any time. Each real scan is stored as device, OS and browser, and **no IP address is saved**. Link-preview bots (WhatsApp, Slack and similar) are redirected but not counted.

---

## Project structure

```
scan-sphere-fullstack/
├── client/                    React app (Vite)
│   ├── public/favicon.svg
│   ├── vercel.json            SPA rewrite so deep links work
│   └── src/
│       ├── api/axios.js       API client + automatic token refresh
│       ├── context/           AuthContext (login state)
│       ├── components/        QrForm, QrPreview, QrCard, AnalyticsView, ...
│       ├── pages/             Home, Login, Signup, Dashboard, QrDetail, Unlock, LinkStatus
│       └── utils/qrContent.js builds the text for each QR type
└── server/                    Express API
    ├── server.js              app setup, security middleware, routes
    ├── scripts/smoke-test.js  automatic end-to-end API test (67 checks)
    └── src/
        ├── config/            MongoDB connection
        ├── models/            User, Qr, Scan
        ├── controllers/       auth, qr, redirect, public
        ├── routes/            auth, qr, redirect, public
        ├── middleware/        JWT protection
        └── utils/             tokens, short codes, user-agent parser, scan recorder
```

---

## API overview

| Method | Endpoint | Auth | What it does |
|---|---|---|---|
| POST | `/api/auth/signup` | – | Create an account |
| POST | `/api/auth/login` | – | Log in, receive access + refresh tokens |
| POST | `/api/auth/refresh` | – | Get a new access token |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/qrs` | Yes | List QR codes (`?search=`, `?type=`, `?favourite=true`) |
| POST | `/api/qrs` | Yes | Create a static or dynamic QR |
| GET | `/api/qrs/:id` | Yes | One QR code |
| PATCH | `/api/qrs/:id` | Yes | Rename, favourite, change destination, expiry or password |
| DELETE | `/api/qrs/:id` | Yes | Delete a QR code and its scan history |
| GET | `/api/qrs/:id/analytics` | Yes | 30-day chart and device / browser / OS breakdown |
| GET | `/r/:code` | – | The short link inside every dynamic QR (redirects) |
| POST | `/api/public/unlock/:code` | – | Check a link password and return the destination |
| GET | `/health` | – | Health check |

---

## Security and privacy

- Passwords are hashed with **bcrypt**. Link passwords are hashed the same way, and no hash is ever sent back by the API.
- Login uses a **15-minute access token** and a **7-day refresh token**. The client refreshes the access token automatically.
- A user can only read, change or delete their **own** QR codes (checked by the automated test).
- **Rate limits:** 300 requests per 15 minutes on the API, 30 on signup / login, and 10 on password unlock attempts.
- Helmet security headers, CORS restricted to the client URL, request size limit, and input validation on the API.
- **No IP addresses are stored.** Analytics only keep device, OS and browser.
- Short codes are random (7 characters, no look-alike characters such as `0` and `O`).
- Tokens are kept in `localStorage`, which is simple and fine for a project like this. Moving them to `httpOnly` cookies is on the roadmap.

---

## Run it locally

**You need:** Node.js 20.19 or newer, and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/01-bhoomi/Scan-Sphere-Fullstack.git
cd Scan-Sphere-Fullstack
```

**1. Backend**

```bash
cd server
cp .env.example .env      # then fill in the values (see the table below)
npm install
npm run dev               # http://localhost:5000
```

**2. Frontend** (new terminal)

```bash
cd client
cp .env.example .env
npm install
npm run dev               # http://localhost:5173
```

**3. Check everything works** (with the backend running)

```bash
cd server
npm run test:smoke        # 67 automatic checks: auth, QR CRUD, scans, expiry, passwords, data isolation
```

### Environment variables

**`server/.env`**

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | Port of the API |
| `MONGO_URI` | `mongodb+srv://USER:PASS@cluster.mongodb.net/scansphere` | MongoDB Atlas connection string |
| `JWT_ACCESS_SECRET` | long random string | Signs access tokens |
| `JWT_REFRESH_SECRET` | a different long random string | Signs refresh tokens |
| `CLIENT_URL` | `http://localhost:5173` | Allowed origin (CORS) and where redirects to status pages go. No trailing slash |
| `BASE_URL` | `http://localhost:5000` | Public URL of the API, used to build the short links inside QR codes |

**`client/.env`**

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000` | Where the frontend finds the API |

Never commit your real `.env` files. Both are already in `.gitignore`.

---

## Deployment

- **API on Render:** root directory `server`, build command `npm install`, start command `npm start`, and the six environment variables above. `BASE_URL` must be the public Render URL.
- **Client on Vercel:** root directory `client`, environment variable `VITE_API_URL` set to the Render URL. `client/vercel.json` makes refreshes on pages like `/link/expired` work.
- Render's free plan sleeps when idle, so a monitor (for example UptimeRobot) pings `/health` every few minutes to keep scans fast.

---

## Roadmap

- Forgot-password and email verification
- Automated unit and integration tests with CI
- Move tokens to `httpOnly` cookies
- QR folders and tags, and CSV export of analytics
- Bulk creation

---

## Author

**Bhoomi Singh**
GitHub: [@01-bhoomi](https://github.com/01-bhoomi) · LinkedIn: [bhoomisingh08](https://www.linkedin.com/in/bhoomisingh08/)
