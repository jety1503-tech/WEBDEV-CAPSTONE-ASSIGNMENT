# Testing the HostelEase API with Postman

Two ways: **A) run the ready-made collection (2 minutes)** or **B) test manually, request by request**.

> Before anything: the backend must be running and the database seeded (`npm run seed`).
> The seed gives you `admin@hostelease.com`, `warden@hostelease.com`, `student1…6@hostelease.com`.

---

## A. Import and run the ready-made collection

1. Open Postman → **Import** → drag in the three files from the `postman/` folder:
   - `HostelEase.postman_collection.json`
   - `HostelEase-Local.postman_environment.json`
   - `HostelEase-Render.postman_environment.json`
2. Top-right environment dropdown → select **HostelEase – Local** (`baseUrl = http://localhost:5000`).
   For the deployed API: open **HostelEase – Render**, set `baseUrl` to your Render URL (no trailing slash), save, select it.
3. Right-click the collection **HostelEase API → Run collection** (or the **Run** button).
4. Keep the folders in their original order, click **Run HostelEase API**.
5. Expected result: **81 requests, all tests green**. Each request has test scripts that
   - assert status codes and response fields,
   - **save tokens / ids automatically** (`adminToken`, `wardenToken`, `studentToken`, `roomId`, `allocationId`, `complaintId`…), so you never copy/paste them.

The run is **repeatable**: the last folder (Cleanup) vacates the room and deletes the test room and test student.
If a run is interrupted half-way, re-run `npm run seed` to reset the data.

> The collection covers every endpoint, every role restriction (403), validation errors (400), duplicates (409), the **room-full capacity check** and the aggregation endpoints.
> Run **folder 1 (Auth) first** whenever you run a single folder – it stores the tokens.

---

## B. Manual testing (step by step)

Set an environment variable `baseUrl = http://localhost:5000` and use `{{baseUrl}}` in the URLs.
For protected routes: **Authorization tab → Type: Bearer Token → paste the token**. For POST/PUT: **Body → raw → JSON**.

### Step 1 – Health
`GET {{baseUrl}}/api/health` → **200** `{"success":true,"status":"ok"}`

### Step 2 – Authentication

**Login as admin** – `POST {{baseUrl}}/api/auth/login`
```json
{ "email": "admin@hostelease.com", "password": "admin123" }
```
→ **200**, copy the `token`. In the **Tests** tab you can automate saving it:
```js
pm.environment.set("adminToken", pm.response.json().token);
```
Do the same for the warden (`warden@hostelease.com / warden123` → `wardenToken`) and a student
(`student6@hostelease.com / student123` → `studentToken`).

**Register a student** – `POST {{baseUrl}}/api/auth/register`
```json
{ "name": "Test Student", "email": "test1@mail.com", "password": "secret123", "rollNo": "CS999", "phone": "9000000000" }
```
→ **201**, `user.role` is `student` (even if you send `"role":"admin"`).

**Who am I** – `GET {{baseUrl}}/api/auth/me` with the Bearer token → **200**.

Negative tests:
| Request | Expect |
|---|---|
| login with wrong password | 401 |
| register the same email again | 409 |
| register without `name` | 400 |
| `/auth/me` with no token | 401 |

### Step 3 – Rooms (warden token)

**Create a room** – `POST {{baseUrl}}/api/rooms`
```json
{ "hostel": "Test Hostel", "block": "z", "roomNumber": "901", "floor": 9, "capacity": 1 }
```
→ **201**. Save `room._id` as `roomId` (`pm.environment.set("roomId", pm.response.json().room._id)`). Note `block` is upper-cased to `Z`.

| Request | Expect |
|---|---|
| `GET /api/rooms` (warden) | 200, each room has `vacancies` and `status` (`empty/partial/full`) |
| `GET /api/rooms?hostel=Test Hostel&block=Z&vacant=true` | 200, filtered |
| `GET /api/rooms/vacant` (student token) | 200 |
| `GET /api/rooms/hostels` (student token) | 200, array of names |
| `GET /api/rooms/{{roomId}}` | 200 |
| `PUT /api/rooms/{{roomId}}` body `{ "capacity": 2 }` | 200 |
| same room created twice | 409 duplicate |
| `capacity: 0` or `capacity: 99` | 400 |
| `POST /api/rooms` with the **student** token | 403 |
| `DELETE /api/rooms/{{roomId}}` with the **warden** token | 403 (admin only) |

### Step 4 – Room request → allot → vacate

1. **Student requests** – `POST /api/allocations/request` (student token)
   ```json
   { "preferredHostel": "Test Hostel", "note": "Please give me a quiet room" }
   ```
   → **201**, save `allocation._id` as `allocationId`. Sending it again → **409** (already pending).
2. **Warden lists pending** – `GET /api/allocations?status=requested` → **200**.
3. **Warden allots** – `PUT /api/allocations/{{allocationId}}/allot` (warden token)
   ```json
   { "roomId": "{{roomId}}" }
   ```
   → **200**, `status: "allotted"`. Check `GET /api/rooms/{{roomId}}` → `occupied: 1`, `status: "full"`.
4. **Capacity check** – register/login a second student, request a room, then allot **that** request into the same room →
   **409 "Room is full"**. ✅ This is the feature to show your examiner.
5. **Reject** – `PUT /api/allocations/{{allocationId2}}/reject` body `{ "remarks": "Room full" }` → 200.
6. **Cancel own pending request** – `PUT /api/allocations/{{id}}/cancel` (student token) → 200.
7. **Vacate** – `PUT /api/allocations/{{allocationId}}/vacate` (student or warden token) → 200, room `occupied` back to 0.

### Step 5 – Complaints

1. A student **without** a room: `POST /api/complaints` → **400** "You need an allotted room…".
2. Student **with** a room (after Step 4.3): `POST /api/complaints`
   ```json
   { "title": "Tap leaking", "description": "Bathroom tap leaks all night", "category": "plumbing", "priority": "high" }
   ```
   → **201**, `status: "open"`, room attached automatically. Save `complaint._id` as `complaintId`.
3. `GET /api/complaints` (student) → only own complaints. (warden) → all, with filters:
   `GET /api/complaints?status=open&priority=high&category=plumbing&page=1&limit=10`
4. **Warden updates status** – `PUT /api/complaints/{{complaintId}}/status`
   ```json
   { "status": "in-progress" }
   ```
   then
   ```json
   { "status": "resolved", "resolutionNote": "Washer replaced" }
   ```
   → 200, `resolvedAt` is set.
5. Negative tests:

   | Request | Expect |
   |---|---|
   | invalid `category` | 400 |
   | missing `title` | 400 |
   | status `"weird"` | 400 |
   | student changes status | 403 |
   | another student `GET /api/complaints/{{complaintId}}` | 403 |
   | student `DELETE` a resolved complaint | 400 (only open ones can be withdrawn) |
   | warden `DELETE` a complaint | 403 (admin only) |
   | admin `DELETE` a complaint | 200 |

### Step 6 – Statistics (aggregation)
| Request | What to look for |
|---|---|
| `GET /api/stats/dashboard` | `summary.occupancyPercent`, `occupancyByHostel[]`, `openComplaints[]`, `vacantRooms[]` |
| `GET /api/stats/occupancy` | `byHostel[]` and `byBlock[]` with `occupancyPercent` |
| `GET /api/stats/complaints` | `byStatus`, `byCategory`, `byPriority`, `resolution.avgResolutionHours` |
| any of them with a student token | 403 |

### Step 7 – Users (admin token)
| Request | Expect |
|---|---|
| `POST /api/users` `{ "name":"New Warden","email":"nw@hostelease.com","password":"warden123","role":"warden" }` | 201 |
| `GET /api/users?role=warden&search=new` | 200 |
| `DELETE /api/users/<id>` | 200 |
| `DELETE /api/users/<your own id>` | 400 |
| any `/api/users` call with warden/student token | 403 |

---

## Status codes used by the API

| Code | Meaning here |
|---|---|
| 200 / 201 | OK / created |
| 400 | validation error, bad id, invalid state (e.g. already allotted) |
| 401 | missing, invalid or expired token; wrong login |
| 403 | role not allowed, or not your record |
| 404 | not found / unknown route |
| 409 | duplicate (email, room number), room full, already has a room/request |

Every error response has the shape `{ "success": false, "message": "…" }`.
