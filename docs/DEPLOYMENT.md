# Deployment guide – MongoDB Atlas + Render (backend) + Vercel (frontend)

Order matters: **database → backend → frontend → connect them (CORS)**.

You need a GitHub account and the project pushed to a repository.

---

## Part 0 – Push the project to GitHub

From the `hostelease` folder:

```bash
git init
git add .
git commit -m "HostelEase initial commit"
git branch -M main
git remote add origin https://github.com/<your-username>/hostelease.git
git push -u origin main
```

`.gitignore` files already exclude `node_modules` and `.env` – **never commit your `.env`**.

---

## Part 1 – MongoDB Atlas (free cloud database)

1. Go to <https://www.mongodb.com/cloud/atlas> → sign up → **Create** a free **M0** cluster (any region).
2. **Database Access** → *Add New Database User* → username + password (autogenerate and copy it) → role *Read and write to any database*.
3. **Network Access** → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`). Render's IPs change, so this is required on the free tier.
4. **Database** → *Connect* → *Drivers* → copy the connection string:
   ```
   mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. Insert the database name before the `?`, and replace `<password>` (URL-encode special characters such as `@` → `%40`):
   ```
   mongodb+srv://hostel_user:MyPass123@cluster0.xxxxx.mongodb.net/hostelease?retryWrites=true&w=majority
   ```
   This is your **`MONGO_URI`** for production.

### Load the demo data into Atlas (once)

Run the seed script from your computer, pointing at Atlas:

```bash
cd backend
# macOS / Linux
MONGO_URI="mongodb+srv://hostel_user:MyPass123@cluster0.xxxxx.mongodb.net/hostelease?retryWrites=true&w=majority" npm run seed

# Windows PowerShell
$env:MONGO_URI="mongodb+srv://hostel_user:MyPass123@cluster0.xxxxx.mongodb.net/hostelease?retryWrites=true&w=majority"; npm run seed
```

> Environment variables passed this way win over `backend/.env`, so your local `.env` stays untouched.
> The seed **wipes** the four collections – run it only on a fresh/demo database.

You should see *Seed complete. Login credentials…* and the `hostelease` database appear in Atlas → *Browse Collections*.

---

## Part 2 – Backend on Render

1. Go to <https://render.com> → sign up with GitHub.
2. **New +** → **Web Service** → select your `hostelease` repository.
3. Fill the form:

   | Field | Value |
   |---|---|
   | Name | `hostelease-api` (this becomes the URL) |
   | Region | closest to you |
   | Branch | `main` |
   | **Root Directory** | `backend` |
   | Runtime | `Node` |
   | **Build Command** | `npm install` |
   | **Start Command** | `npm start` |
   | Instance type | Free |

4. Scroll to **Environment Variables** → add:

   | Key | Value |
   |---|---|
   | `MONGO_URI` | your Atlas string from Part 1 |
   | `JWT_SECRET` | a long random string (e.g. run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
   | `JWT_EXPIRES_IN` | `7d` |
   | `CLIENT_URL` | `http://localhost:5173` for now – you'll change it in Part 4 |
   | `NODE_VERSION` | `20` |

   *(Do not set `PORT` – Render provides it automatically.)*

5. (Optional but recommended) **Advanced** → *Health Check Path* → `/api/health`.
6. Click **Create Web Service**. Wait for the log to show `MongoDB connected` and `HostelEase API listening…` (status **Live**).
7. Copy your service URL, e.g. `https://hostelease-api.onrender.com`, and test it in the browser:
   `https://hostelease-api.onrender.com/api/health` → `{"success":true,"status":"ok"}`

> ⏱ **Free tier sleeps after ~15 minutes idle.** The first request afterwards takes 30–60 s to wake the server. Open the health URL a minute before a demo.

**Blueprint alternative:** the repo contains `render.yaml`. In Render choose **New + → Blueprint**, pick the repo, and it pre-fills the service; you still enter `MONGO_URI`, `JWT_SECRET` and `CLIENT_URL` when prompted.

---

## Part 3 – Frontend on Vercel

1. Go to <https://vercel.com> → sign up with GitHub → **Add New… → Project** → import `hostelease`.
2. Configure:

   | Field | Value |
   |---|---|
   | Framework Preset | **Vite** (auto-detected) |
   | **Root Directory** | `frontend` (click *Edit* and choose the folder) |
   | Build Command | `npm run build` (default) |
   | Output Directory | `dist` (default) |

3. Open **Environment Variables** and add:

   | Key | Value |
   |---|---|
   | `VITE_API_URL` | your Render URL, **no trailing slash**, e.g. `https://hostelease-api.onrender.com` |

   > Vite bakes this value in **at build time**. If you change it later you must **redeploy**.

4. Click **Deploy**. When finished you get a URL like `https://hostelease.vercel.app`.

`frontend/vercel.json` already contains the rewrite that sends every path to `index.html`, so refreshing `/rooms` or `/complaints` does not give a 404.

---

## Part 4 – Connect them (CORS)

The backend only accepts browser requests from origins listed in `CLIENT_URL`.

1. Render → your service → **Environment** → edit `CLIENT_URL` to your Vercel URL, **exact origin, no trailing slash**:
   ```
   https://hostelease.vercel.app
   ```
   Multiple origins (e.g. a custom domain too) are comma-separated:
   ```
   https://hostelease.vercel.app,https://hostelease-git-main-yourname.vercel.app
   ```
2. Save → Render redeploys automatically.
3. Open your Vercel URL → log in with `admin@hostelease.com / admin123`. 🎉

Postman/curl are not affected by CORS, so you can test the API before this step.

---

## Verification checklist

- [ ] `https://<render-url>/api/health` returns ok
- [ ] Postman collection with the **Render** environment passes (see POSTMAN_GUIDE.md)
- [ ] Vercel site loads, login works, dashboard shows data
- [ ] Refreshing a deep link like `/complaints` still works

## Common deployment problems

| Symptom | Cause / fix |
|---|---|
| Render logs: `MongoDB connection failed … ENOTFOUND / bad auth` | Wrong password or user in `MONGO_URI`; special characters not URL-encoded |
| Render logs: `Could not connect to any servers` | Atlas Network Access doesn't include `0.0.0.0/0` |
| Render deploy fails: `Cannot find module` | *Root Directory* not set to `backend` |
| Site loads but login says **Cannot reach the server** | `VITE_API_URL` missing/wrong → fix in Vercel and **Redeploy**; or Render is still waking up |
| Browser console: **CORS blocked for origin …** | `CLIENT_URL` on Render doesn't exactly match the Vercel origin (watch `http` vs `https`, trailing `/`, preview URLs) |
| Vercel build fails: `vite: command not found` | *Root Directory* not set to `frontend` |
| 404 when refreshing a page on Vercel | `vercel.json` missing from the `frontend` folder |
| Login says invalid credentials in production | The seed was only run against your local DB – run it against Atlas (Part 1) |
