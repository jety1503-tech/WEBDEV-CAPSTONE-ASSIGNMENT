# 🏠 HostelEase – Hostel Room Allocation & Complaints

A full-stack MERN web application where **wardens allocate hostel rooms** and **students raise and track maintenance complaints**.

| | |
|---|---|
| **Backend** | Node.js, Express, MongoDB (Mongoose), dotenv, bcrypt, jsonwebtoken (+ cors) |
| **Frontend** | React 18 (Vite), react-router-dom, Fetch API, Context API |
| **Roles** | Student, Warden, Admin |
| **Collections** | `User`, `Room`, `Allocation`, `Complaint` |

---

## ✨ Features

- **Role-based access (JWT)** – student, warden, admin. Every protected route is checked on the server, not just hidden in the UI.
- **Hostel → Block → Room management** with a **capacity check** (a room can never be over-filled, capacity can never be set below current occupancy, occupied rooms cannot be deleted).
- **Room request → allotment → vacating flow**
  `requested → allotted → vacated` or `requested → rejected / cancelled`
- **Complaint tickets** with category (electrical, plumbing, furniture, cleaning, internet, other), priority (low → urgent) and status (open → in-progress → resolved → closed), plus a resolution note from the warden.
- **Warden dashboard** – open complaints, vacant rooms, pending requests, occupancy per hostel.
- **Statistics with MongoDB aggregation** – occupancy by hostel and block, complaints grouped by status / category / priority, average resolution time.
- Passwords hashed with **bcrypt**, tokens signed with **JWT**, central error handler returning clean JSON errors.

### Who can do what

| Action | Student | Warden | Admin |
|---|:--:|:--:|:--:|
| Register / login | ✅ | ✅ | ✅ |
| Request / cancel a room, vacate own room | ✅ | – | – |
| Raise complaint (needs an allotted room), withdraw an *open* complaint | ✅ | – | – |
| See only own complaints & allocations | ✅ | – | – |
| Add / edit rooms | – | ✅ | ✅ |
| Allot / reject requests, vacate any student | – | ✅ | ✅ |
| Update complaint status & priority, view stats | – | ✅ | ✅ |
| Delete rooms / complaints | – | – | ✅ |
| Create wardens/admins, list & delete users | – | – | ✅ |

---

## 📁 Project structure

```
hostelease/
├── backend/                 Express + MongoDB REST API
│   ├── config/db.js
│   ├── controllers/         auth, user, room, allocation, complaint, stats
│   ├── middleware/          auth.js (JWT + roles), error.js
│   ├── models/              User, Room, Allocation, Complaint
│   ├── routes/index.js      every endpoint in one place
│   ├── utils/               seed.js, token.js, ApiError.js
│   ├── server.js
│   └── .env.example
├── frontend/                React (Vite) single-page app
│   ├── src/
│   │   ├── api.js           Fetch API wrapper (adds JWT, handles errors)
│   │   ├── context/AuthContext.jsx
│   │   ├── components/      Layout (sidebar + route guard), UI helpers
│   │   └── pages/           Login, Register, Dashboard, MyRoom, MyComplaints,
│   │                        Allocations, Rooms, Complaints, Users
│   ├── vercel.json          SPA rewrite for Vercel
│   └── .env.example
├── postman/                 Collection (81 requests with tests) + environments
├── docs/
│   ├── DEPLOYMENT.md        Atlas + Render + Vercel step by step
│   └── POSTMAN_GUIDE.md     How to test every API
├── render.yaml              Optional one-click Render blueprint
└── README.md
```

---

## 🚀 Run it locally

### Prerequisites
- **Node.js 18+** (`node -v`)
- **MongoDB** – either local MongoDB Community Server, or a free **MongoDB Atlas** cluster (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), Part 1)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows (cmd): copy .env.example .env
```

Open `backend/.env` and set:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/hostelease      # or your Atlas string
JWT_SECRET=put_a_long_random_string_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Load demo data, then start the server:

```bash
npm run seed      # ⚠️ wipes the 4 collections and inserts demo data
npm run dev       # auto-restarts on change   (or: npm start)
```

Check it: open <http://localhost:5000/api/health> → `{"success":true,"status":"ok",...}`

### 2. Frontend (new terminal)

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm run dev
```

Open <http://localhost:5173>

### Demo accounts (created by `npm run seed`)

| Role | Email | Password | Notes |
|---|---|---|---|
| Admin | admin@hostelease.com | admin123 | |
| Warden | warden@hostelease.com | warden123 | |
| Student | student1@hostelease.com | student123 | has a room + complaints |
| Student | student4@hostelease.com | student123 | pending room request |
| Student | student6@hostelease.com | student123 | no request yet |

> The login page has one-click chips that fill these in.

### Suggested demo script (for your presentation)
1. Log in as **student6** → *My Room* → request a room (pick a hostel).
2. Log in as **warden** → *Room Requests* → allot a room to student6. Try allotting into a full room to show the capacity check.
3. Back as **student6** → *My Complaints* → raise a complaint (now allowed because a room is allotted).
4. As **warden** → *Complaints* → move it to *in-progress*, then *resolved* with a note. Show the *Dashboard* statistics update.
5. As **admin** → *Users* → create a new warden.

---

## 🔌 API overview

Base URL: `http://localhost:5000/api` · Auth header: `Authorization: Bearer <token>`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Register (always creates a **student**) |
| POST | `/auth/login` | public | Login → JWT |
| GET | `/auth/me` | any | Current user |
| GET / POST | `/users` | admin | List users (`?role=&search=`) / create warden or admin |
| DELETE | `/users/:id` | admin | Delete user (+ their history) |
| GET | `/rooms` | warden, admin | List (`?hostel=&block=&floor=&vacant=true&full=true`) |
| GET | `/rooms/vacant` | any | Rooms with a free bed |
| GET | `/rooms/hostels` | any | Distinct hostel names |
| POST | `/rooms` | warden, admin | Create room |
| GET / PUT | `/rooms/:id` | warden, admin | Read / update (capacity ≥ occupancy) |
| DELETE | `/rooms/:id` | admin | Delete (only if empty) |
| POST | `/allocations/request` | student | Request a room |
| GET | `/allocations/my` | student | My allocation history |
| GET | `/allocations` | warden, admin | List (`?status=requested`) |
| PUT | `/allocations/:id/allot` | warden, admin | Allot `{ roomId }` – atomic capacity check |
| PUT | `/allocations/:id/reject` | warden, admin | Reject `{ remarks }` |
| PUT | `/allocations/:id/cancel` | student | Cancel own pending request |
| PUT | `/allocations/:id/vacate` | student (own), warden, admin | Vacate a room |
| POST | `/complaints` | student | Raise complaint |
| GET | `/complaints` | any | List (students: own only) `?status=&priority=&category=&page=&limit=` |
| GET | `/complaints/:id` | owner, warden, admin | Read one |
| PUT | `/complaints/:id/status` | warden, admin | `{ status, resolutionNote, priority }` |
| DELETE | `/complaints/:id` | student (own & open), admin | Withdraw / delete |
| GET | `/stats/dashboard` | warden, admin | Everything the dashboard needs |
| GET | `/stats/occupancy` | warden, admin | Aggregation: by hostel & by block |
| GET | `/stats/complaints` | warden, admin | Aggregation: by status / category / priority + avg resolution time |

Full testing instructions: [docs/POSTMAN_GUIDE.md](docs/POSTMAN_GUIDE.md).

---

## 🧠 Design notes (good answers for viva)

- **Why is the capacity check atomic?** `allot` uses a single `findOneAndUpdate({ _id, $expr: { $lt: ['$occupied','$capacity'] } }, { $inc: { occupied: 1 } })`. The check and the increment happen in one database operation, so two wardens clicking *Allot* at the same time can never overfill a room. If saving the allocation fails afterwards, the increment is rolled back.
- **Why can't someone register as admin?** `/auth/register` ignores any `role` in the body and always creates a student. Only an admin can create wardens/admins via `/users`.
- **Where is authorization enforced?** In `middleware/auth.js`: `protect` verifies the JWT and loads the user, `authorize(...roles)` guards each route. The React route guards are only for UX.
- **Where is aggregation used?** `controllers/statsController.js` – `$group`, `$project`, `$cond`, `$sum`, `$avg`, `$round`, `$sort` for occupancy percentages and complaint counts.
- **Why Context API?** Authentication state (user, login, logout) is needed everywhere; `AuthContext` keeps it in one place and restores the session from the stored token on page load.
- **Security basics:** bcrypt password hashing (10 rounds), password field `select: false`, JWT expiry, CORS restricted to `CLIENT_URL`, validation errors converted to 400, duplicates to 409.

## 🛠 Troubleshooting

| Problem | Fix |
|---|---|
| `MongoDB connection failed` | Check `MONGO_URI`; for Atlas allow your IP (or `0.0.0.0/0`) under *Network Access* and URL-encode special characters in the password |
| `JWT_SECRET is not set` | You forgot to create `backend/.env` |
| Frontend shows "Cannot reach the server" | Backend not running, or `VITE_API_URL` wrong. Restart `npm run dev` after editing `.env` |
| CORS error in browser | `CLIENT_URL` in the backend must exactly match the frontend origin (no trailing slash) |
| `bcrypt` install fails on Windows | Use Node 18/20 LTS; as a last resort `npm i bcryptjs` and change the `require('bcrypt')` in `models/User.js` |
| "You need an allotted room before raising a complaint" | Intended – ask the warden to allot a room first |
