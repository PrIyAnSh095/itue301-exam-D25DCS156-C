# Evidence & Screenshot Checklist — `D25DCS156_SetA_Report.pdf`

**Student:** Priyansh Kakkad (`D25DCS156`, Batch C)  
**Repository:** `itue301-exam-D25DCS156-C`

---

## Prerequisites (App & Database Running)

1. Ensure MongoDB is running (`mongodb://127.0.0.1:27017/swiftparcel`) and seeded (`npm run seed` in `backend`).
2. Start Backend (`npm run dev` in `backend` → `http://localhost:5000`).
3. Start Frontend (`npm run dev` in `frontend` → `http://localhost:5173`).

Seeded Accounts:
- **Customer:** `priyansh.customer@swiftparcel.in` / `Customer@123`
- **Agent:** `agent@swiftparcel.in` / `Agent@123`
- **Admin:** `admin@swiftparcel.in` / `Admin@123`

---

## 8 Required Screenshots & Exact Capture Steps

### 1. `MyParcelsPage` with `ParcelCard`s, Coloured Status Badges, and Status Filter
1. Open `http://localhost:5173/` in Chrome.
2. Sign in as `priyansh.customer@swiftparcel.in` / `Customer@123`.
3. On `/my-parcels`, confirm all seeded/booked parcels render as `ParcelCard`s with colour-mapped badges (`booked` blue, `in-transit` orange, `out-for-delivery` purple, `delivered` green, `cancelled` grey), `EXPRESS` badge on express parcels, and `Cancel Booking` button only on `booked` parcels.
4. Capture the full page showing both the **Status** filter dropdown and the card grid.

### 2. Postman `POST /api/v1/parcels` Successful `201` Response
1. In Postman, send `POST http://localhost:5000/api/v1/auth/login` with customer credentials and copy the returned `token`.
2. Send `GET http://localhost:5000/api/v1/hubs` and copy the `_id` of an operational hub (e.g., `Ahmedabad Central Hub`).
3. Send `POST http://localhost:5000/api/v1/parcels`:
   - Header: `Authorization: Bearer <CUSTOMER_TOKEN>`
   - Body (raw JSON):
     ```json
     {
       "originHubId": "<OPERATIONAL_HUB_ID>",
       "destinationCity": "Bengaluru",
       "weightKg": 2.5,
       "serviceType": "express"
     }
     ```
4. Capture the Postman window showing `201 Created` and the JSON response with generated `trackingId` (`SP...`) and server-computed `charge` (`150`).

### 3. Postman `400` or `409` Validation / Database Error Response
1. **Option A (400 Validation Error):** Send `POST http://localhost:5000/api/v1/parcels` with `Authorization: Bearer <CUSTOMER_TOKEN>` and `"weightKg": "invalid"`.
2. **Option B (409 Duplicate Key Error):** Send `POST http://localhost:5000/api/v1/auth/register` with an already registered email (`priyansh.customer@swiftparcel.in`).
3. Capture the Postman response showing `400 Bad Request` or `409 Conflict` and `{ "success": false, "message": "..." }`.

### 4. Production Build Output Showing Separate `AgentPanel` Chunk
1. Run in terminal:
   ```powershell
   cd frontend
   npm.cmd run build
   ```
2. Capture the terminal output listing `dist/assets/AgentPanel-*.js` as a separate chunk from `dist/assets/index-*.js`.

### 5. Browser DevTools Network Under Slow 3G Proving `AgentPanel` Loads Only at `/agent`
1. Open Chrome DevTools (`F12`) → **Network** tab → filter by **JS** → set throttling to **Slow 3G** and check **Disable cache**.
2. Sign in at `http://localhost:5173/` as `agent@swiftparcel.in` / `Agent@123` (or open `/` first, clear network log, then log in and navigate to `/agent`).
3. Capture the Suspense fallback (`Loading agent tools…`) and the Network waterfall showing `AgentPanel.jsx` / `AgentPanel-*.js` requested only when `/agent` is entered.

### 6. Postman Headers Showing `X-Cache: MISS`, Then `X-Cache: HIT`
1. If hubs were already cached, call `PATCH http://localhost:5000/api/v1/hubs/<HUB_ID>` (with agent JWT) or restart the backend to clear `node-cache`.
2. In Postman, send `GET http://localhost:5000/api/v1/hubs` → open **Headers** tab in the response pane and capture `X-Cache: MISS`.
3. Immediately send `GET http://localhost:5000/api/v1/hubs` again (within 60s) → capture `X-Cache: HIT`.

### 7. Backend Console Showing POST Request Logger Before `[NOTIFY] done`
1. Trigger `POST http://localhost:5000/api/v1/parcels` from the frontend `/book` page or Postman.
2. Capture the backend terminal showing:
   - `[NOTIFY] start | ...`
   - `[POST] [/api/v1/parcels] [201] [XX.XX ms]`
   - `[NOTIFY] done  | ...` (~2 seconds later)

### 8. MongoDB Compass / Atlas Showing Saved `Parcel` Document
1. Open **MongoDB Compass** connected to `mongodb://127.0.0.1:27017/swiftparcel` (or your Atlas cluster).
2. Navigate to `swiftparcel` → `parcels` collection and click **Refresh**.
3. Capture the document view showing `trackingId`, `customerId`, `originHubId`, `destinationCity`, `weightKg`, `serviceType`, `charge`, `status`, `createdAt`, and `updatedAt`.
