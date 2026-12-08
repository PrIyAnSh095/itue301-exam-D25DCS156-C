# SwiftParcel — Full-Stack Parcel Booking & Dispatch System

**Submitted by:** Priyansh Kakkad  
**Roll No:** D25DCS156  
**Batch:** C  
**Repository:** `itue301-exam-D25DCS156-C`

---

## Project Structure

```text
itue301-exam-D25DCS156-C/
├── backend/
│   ├── config/
│   │   ├── cache.js                 # node-cache instance (60s TTL, key hubs:all)
│   │   └── db.js                    # Mongoose MongoDB connection helper
│   ├── events/
│   │   └── parcelEvents.js          # Custom EventEmitter singleton
│   ├── listeners/
│   │   └── notificationListener.js  # Async 2s SMS notification listener
│   ├── middleware/
│   │   ├── authGuard.js             # Bearer JWT verification
│   │   ├── authorize.js             # Role-based access guard (403)
│   │   ├── errorHandler.js          # 404 + Mongoose/global JSON error handler
│   │   ├── requestLogger.js         # [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
│   │   └── validateParcel.js        # Pre-DB parcel payload validation
│   ├── models/
│   │   ├── Customer.js              # Customer schema (timestamps)
│   │   ├── Hub.js                   # Hub schema (6-digit pincode, timestamps)
│   │   └── Parcel.js                # Parcel schema + { customerId: 1, createdAt: -1 } index
│   ├── routes/
│   │   ├── adminRoutes.js           # Admin-only parcels, stats, and hub management
│   │   ├── authRoutes.js            # POST /auth/register, POST /auth/login
│   │   ├── hubRoutes.js             # GET /hubs (cached), PATCH /hubs/:id (agent)
│   │   └── parcelRoutes.js          # POST /parcels, GET /parcels/my, PATCH cancel/status
│   ├── .env.example
│   ├── app.js                       # Middleware order & route mounting
│   ├── package.json
│   ├── seed.js                      # Seeds 4 hubs (1 non-operational), demo accounts, parcels
│   └── server.js                    # DB connect, listener registration, HTTP listen
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx       # Pure presentational card with status colour map
│   │   │   └── ProtectedRoute.jsx   # Auth & role route guard
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # Context + useState { customer, token, role }
│   │   ├── pages/
│   │   │   ├── AdminPanel.jsx       # Lazy-loaded restricted admin dashboard
│   │   │   ├── AgentPanel.jsx       # Lazy-loaded restricted agent operations panel
│   │   │   ├── BookParcelPage.jsx   # Live derived charge + POST /parcels
│   │   │   ├── LoginPage.jsx        # Login & Customer registration
│   │   │   └── MyParcelsPage.jsx    # Fetch /parcels/my, filter, cancel in-place
│   │   ├── utils/
│   │   │   └── api.js               # Reads VITE_API_URL
│   │   ├── App.jsx                  # React Router + React.lazy + Suspense
│   │   ├── index.css                # Clean flat + selective glassmorphism theme
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .env.example                     # Combined environment reference
├── .gitignore
├── D25DCS156_SetA_Report.html       # Printable report source
├── D25DCS156_SetA_Report.pdf        # Generated examination report PDF
└── README.md
```

---

## Setup & Run Instructions

### 1. Environment Variables

Copy the example environment files into `backend/.env` and `frontend/.env` (see `.env.example` at the repository root):

**`backend/.env`**
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=swiftparcel_exam_secret_2026
CLIENT_ORIGIN=http://localhost:5173
```

**`frontend/.env`**
```env
VITE_API_URL=http://localhost:5000
```

### 2. Start MongoDB

Ensure MongoDB Community Server is running locally on `127.0.0.1:27017` (or set `MONGO_URI` in `backend/.env` to your MongoDB Atlas connection string).

### 3. Install Dependencies, Seed Database & Run Backend

```bash
cd backend
npm install
npm run seed
npm run dev
```

The seed script inserts **4 hubs** (including 1 non-operational maintenance hub: `Vadodara Maintenance Hub`), 3 sample users (`customer`, `agent`, `admin`), and 3 sample parcels:

| Role     | Email                               | Password       |
| -------- | ----------------------------------- | -------------- |
| customer | `priyansh.customer@swiftparcel.in`  | `Customer@123` |
| agent    | `agent@swiftparcel.in`              | `Agent@123`    |
| admin    | `admin@swiftparcel.in`              | `Admin@123`    |

#### Creating or Promoting an Admin via MongoDB Compass (Manual Alternative)
Because `POST /api/v1/auth/register` always creates `role: "customer"`, an admin can also be provisioned manually:
1. Register a normal customer account on `/` (which stores a bcrypt-hashed password).
2. Open **MongoDB Compass** → `swiftparcel` → `customers` collection.
3. Locate the user document, click **Edit Document**, change `"role": "customer"` to `"role": "admin"`, and click **Update**.
4. Log in again via `POST /api/v1/auth/login` to receive a JWT containing `"role": "admin"`.

---

## Role-Access Summary

| Role       | Frontend Routes Accessible             | NavBar Links        | Backend Endpoints Allowed |
| ---------- | -------------------------------------- | ------------------- | ------------------------- |
| `customer` | `/`, `/book`, `/my-parcels` (`/agent` & `/admin` redirect to `/my-parcels`) | `My Parcels`, `Book Parcel` | `POST /parcels`, `GET /parcels/my`, `PATCH /parcels/:id/cancel`, `GET /hubs` |
| `agent`    | `/`, `/agent` (`/admin` redirects to `/my-parcels`) | `Agent Panel` | `GET /parcels`, `PATCH /parcels/:id/status`, `GET /hubs`, `PATCH /hubs/:id` |
| `admin`    | `/`, `/admin` (`/agent` redirects to `/my-parcels`) | `Admin` | `GET /admin/parcels`, `GET /admin/stats`, `GET /admin/hubs`, `PATCH /admin/hubs/:id`, `GET /hubs` |

### 4. Install Dependencies & Run Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser. To verify production code splitting:

```bash
cd frontend
npm run build
```

---

## REST Architecture (Richardson Maturity Model)

SwiftParcel’s backend conforms to **Richardson Maturity Model Level 2** because it organizes endpoints around distinct domain resources (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`) rather than a single RPC endpoint. It consistently pairs semantic HTTP verbs (`GET`, `POST`, `PATCH`) with standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`) to express operation outcomes.

---

## Bundle-Size Comparison (Lazy Loading `AgentPanel`)

Measured via `npm run build` (`vite build`, Vite v8.4.2):

| Configuration                           | Main Entry Chunk (`index-*.js`) | Lazy Route Chunk (`AgentPanel-*.js`) | Total Initial JS Downloaded |
| --------------------------------------- | ------------------------------- | ------------------------------------ | --------------------------- |
| **Before lazy loading** (static import) | `279.69 kB` (`87.26 kB` gzip)   | None (`0 kB`, bundled into main)     | `279.69 kB` (`87.26 kB` gzip) |
| **After lazy loading** (`React.lazy`)   | `276.92 kB` (`87.10 kB` gzip)   | `4.98 kB` (`1.74 kB` gzip)           | `276.92 kB` (`87.10 kB` gzip) |

---

## `GET /api/v1/hubs` Cache Timing Analysis (`node-cache`, 60s TTL)

Measured end-to-end against the running Express API (`hubs:all` cache key, invalidated via `PATCH /api/v1/hubs/:id` between MISS runs):

| Run   | `X-Cache: MISS` Timing (ms) | `X-Cache: HIT` Timing (ms) |
| ----- | --------------------------- | -------------------------- |
| Run 1 | `10.94 ms`                  | `1.57 ms`                  |
| Run 2 | `11.10 ms`                  | `3.91 ms`                  |
| Run 3 | `11.99 ms`                  | `2.74 ms`                  |
| **Average** | **`11.34 ms`**        | **`2.74 ms`**              |

**Interpretation:** Serving `GET /api/v1/hubs` from `node-cache` reduces average response latency by roughly 4.1× (from `11.34 ms` to `2.74 ms`) by eliminating MongoDB query round-trips and BSON-to-JS deserialization on repeated reads.

---

## Horizontal Scaling Analysis (3 Load-Balanced Instances)

If SwiftParcel is scaled behind a load balancer across three Node.js instances, an in-process `node-cache` causes cache divergence because a `PATCH /api/v1/hubs/:id` request only invalidates memory on the single instance that handled it, leaving the other two serving stale hub statuses for up to 60 seconds. Likewise, an in-process `EventEmitter` cannot coordinate across processes and silently loses pending 2-second `parcel-booked` notifications if that specific instance restarts or crashes, while potentially risking uneven load or dropped retries. Replacing `node-cache` with a centralized **Redis** cache and replacing `EventEmitter` with a durable message broker such as **RabbitMQ** or **Apache Kafka** decouples state from individual Node processes. This keeps all three API containers strictly **stateless**, allowing any instance to handle any request identically and scale horizontally without data inconsistency.

---

## API Testing Examples (`curl`)

### 1. Register Customer (`POST /api/v1/auth/register`)
```bash
curl -i -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Priyansh Kakkad\",\"email\":\"priyansh.new@swiftparcel.in\",\"password\":\"Customer@123\",\"phone\":\"9876543210\",\"role\":\"agent\"}"
```
*(Client-supplied `role: "agent"` is ignored; server creates `role: "customer"` and returns `201`.)*

### 2. Login (`POST /api/v1/auth/login`)
```bash
curl -i -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"priyansh.customer@swiftparcel.in\",\"password\":\"Customer@123\"}"
```

### 3. List Hubs & Observe Cache Headers (`GET /api/v1/hubs`)
```bash
curl -i http://localhost:5000/api/v1/hubs
# First call returns X-Cache: MISS; subsequent calls within 60s return X-Cache: HIT
```

### 4. Toggle Hub Operational Status — Agent Only (`PATCH /api/v1/hubs/:id`)
```bash
curl -i -X PATCH http://localhost:5000/api/v1/hubs/<HUB_ID> \
  -H "Authorization: Bearer <AGENT_JWT>"
```

### 5. Book Parcel (`POST /api/v1/parcels`)
```bash
curl -i -X POST http://localhost:5000/api/v1/parcels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <CUSTOMER_JWT>" \
  -d "{\"originHubId\":\"<HUB_ID>\",\"destinationCity\":\"Bengaluru\",\"weightKg\":2.5,\"serviceType\":\"express\",\"charge\":1}"
```
*(Server ignores `charge: 1`, computes `Math.round((50 + 20 * 2.5) * 1.5) = 150`, returns `201` immediately before the 2-second `[NOTIFY] done` log.)*

### 6. Get Customer’s Parcels (`GET /api/v1/parcels/my`)
```bash
curl -i http://localhost:5000/api/v1/parcels/my \
  -H "Authorization: Bearer <CUSTOMER_JWT>"
```

### 7. Cancel Booked Parcel (`PATCH /api/v1/parcels/:id/cancel`)
```bash
curl -i -X PATCH http://localhost:5000/api/v1/parcels/<PARCEL_ID_OR_TRACKING_ID>/cancel \
  -H "Authorization: Bearer <CUSTOMER_JWT>"
```

### 8. Advance Delivery Status — Agent Only (`PATCH /api/v1/parcels/:id/status`)
```bash
curl -i -X PATCH http://localhost:5000/api/v1/parcels/<PARCEL_ID_OR_TRACKING_ID>/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <AGENT_JWT>" \
  -d "{\"status\":\"in-transit\"}"
```

### 9. Validation & Error Cases (`400` / `409`)
```bash
# 400 Validation Error (non-numeric weightKg)
curl -i -X POST http://localhost:5000/api/v1/parcels \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <CUSTOMER_JWT>" \
  -d "{\"originHubId\":\"<HUB_ID>\",\"destinationCity\":\"Delhi\",\"weightKg\":\"abc\",\"serviceType\":\"standard\"}"

# 409 Duplicate Email
curl -i -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Duplicate\",\"email\":\"priyansh.customer@swiftparcel.in\",\"password\":\"Customer@123\"}"
```

### 10. Admin Endpoints (`authGuard` + `authorize('admin')`)
```bash
# List all parcels (newest first, populated customer + originHub)
curl -i http://localhost:5000/api/v1/admin/parcels \
  -H "Authorization: Bearer <ADMIN_JWT>"

# Parcel counts grouped by status + total
curl -i http://localhost:5000/api/v1/admin/stats \
  -H "Authorization: Bearer <ADMIN_JWT>"

# List all hubs
curl -i http://localhost:5000/api/v1/admin/hubs \
  -H "Authorization: Bearer <ADMIN_JWT>"

# Toggle or update hub operational status (invalidates hubs:all cache)
curl -i -X PATCH http://localhost:5000/api/v1/admin/hubs/<HUB_ID> \
  -H "Authorization: Bearer <ADMIN_JWT>"
```

---

## Evidence Checklist (`D25DCS156_SetA_Report.pdf`)

1. [x] **MyParcels page** with colour-mapped status badges (`booked`, `in-transit`, `out-for-delivery`, `delivered`, `cancelled`) and local status filter dropdown
2. [x] **POST `/api/v1/parcels` 201 response** showing server-computed `charge` and generated `SP...` tracking ID
3. [x] **400 or 409 API error response** in standard `{ "success": false, "message": "..." }` format
4. [x] **Vite build output** proving separate `AgentPanel-*.js` bundle chunk (`4.98 kB` / `1.74 kB` gzip)
5. [x] **DevTools Network tab (Slow 3G)** proving `AgentPanel-*.js` loads only upon navigating to `/agent`
6. [x] **`X-Cache: MISS` then `X-Cache: HIT` headers** on `GET /api/v1/hubs`
7. [x] **Backend console log** proving `[POST] [/api/v1/parcels] [201]` completes before `[NOTIFY] done`
8. [x] **MongoDB Compass / Atlas document** showing saved `Parcel` with `trackingId`, `charge`, `status`, and timestamps
