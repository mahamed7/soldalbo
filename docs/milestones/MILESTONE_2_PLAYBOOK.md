# Milestone 2: Connected app with login · Wednesday 23 December 2026 · 20 marks

Our slot: check the timetable in the assessment plan (section 7). Be set up and tested **before** the group ahead of us finishes.

The rule that matters most: **what is not shown is not marked.** Everything below is shown live on a phone.

---

## 1. Rubric → what we show

| # | Marks | The lecturer asks | We show |
|---|---|---|---|
| 1 | 3 | A record added on the phone is saved in Atlas; the list comes from the server; it appears without restarting | Admin adds a dish on the phone → it appears in the menu list at once → refresh Atlas, the dish is in `menuitems` |
| 2 | 3 | A record changed and deleted on the phone; both visible in the database | Change the dish's price → Atlas shows the new `priceCents`. Delete it → it leaves the list, and Atlas shows `isDeleted: true` (see §5) |
| 3 | 3 | Loading sign; clear message when the server is off, no crash; message when there is no data | Pull to refresh (spinner). Stop the server → "Can't reach SoDalbo" with **Try again**. Start it → Try again works. Empty: a new customer's **Orders** tab, or a search with no result |
| 4 | 4 | Register from the phone with a hashed password; login gives a token the app keeps; protected routes refuse no token; logout works | Register a new customer → Atlas `users` shows `passwordHash` starting with `$2`. Close and reopen the app: still logged in. Postman `GET /api/v1/me` without a token → **401**. Log out → back to Welcome |
| 5 | 2 | Live progress; what changed since Milestone 1; what is left | Script in §2 |
| 6 | 5 each | Individual question | Question bank in §4 |

---

## 2. Pitch: 5 minutes (aim for 4:40)

Replace "Member N" with real names. Each member presents the part they built and can explain.

| Time | Who | What to say and show |
|---|---|---|
| 0:00–0:30 | Member 1 | "SoDalbo lets people in Borama order food from local restaurants and pay with ZAAD, eDahab or cash. **Since Milestone 1** the screens talk to our server, users log in, and the data lives in MongoDB Atlas." |
| 0:30–1:30 | Member 2 | **Register and login (row 4).** Register a new customer on the phone. Show Atlas `users`: the password is a bcrypt hash. Close the app fully and reopen it: still logged in, because the token is kept in SecureStore. |
| 1:30–2:45 | Member 5 | **CRUD from the phone (rows 1–2).** Log in as the Barwaaqo Kitchen admin. **Add** a dish → it appears in the list. **Edit** its price → saved. Member 4 refreshes Atlas each time. **Delete** it → gone from the list, `isDeleted: true` in Atlas. |
| 2:45–3:30 | Member 3 | **Protected routes (row 4).** Postman `GET /api/v1/me` with no token → 401 "Please log in". **Server off (row 3):** stop the server, pull to refresh on the phone → clear message, no crash. Start it, tap Try again → the list is back. |
| 3:30–4:00 | Member 2 | **Empty and loading states (row 3).** The new customer's Orders tab: "No orders yet". Log out → Welcome screen. |
| 4:00–4:40 | Member 1 | **What is left:** SifaloPay for paying ZAAD and eDahab inside the app (Milestone 3, already built and tested against a test server), final testing on more phones, the final pitch. "Order. Pay. Eat." |

If time is short, skip the customer order and keep rows 1–4: they carry the marks.

---

## 3. Demo-day setup (do it the night before, then again before the slot)

1. **Server:** `server/.env` uses the long Atlas address (`mongodb://…mongodb.net:27017,…`). The short `mongodb+srv://` one does not work on our network. Start it with `npm run dev` and open `http://localhost:4000/api/v1/health`: it must say `"db":"up"`.
2. **Atlas:** in *Network Access*, allow the IP of the network you will use in class. A new Wi-Fi has a new IP. If you can't know it in advance, add `0.0.0.0/0` for the day and remove it afterwards.
3. **Phone:** on the same Wi-Fi as the laptop. Open the app with Expo Go and log in once to check. If the phone cannot connect, allow Node.js in Windows Firewall. University Wi-Fi often blocks phone-to-laptop traffic: then use the laptop's own hotspot.
4. **Atlas open** in a browser tab on the `sodalbo` database, with the `users` and `menuitems` collections ready.
5. **Postman open** with a `GET /api/v1/me` request and **no** Authorization header.
6. **Logins written down:** the admin `admin.barwaaqo@sodalbo.test` and its password. A fresh phone number and email for the live registration (one that is not registered yet).
7. **Rehearse with a stopwatch** at least twice.

---

## 4. Question bank: one minute each

### Login and security
1. **How is the password stored?** As a bcrypt hash (`hashPassword` in `server/src/services/auth.service.js`, cost 10). bcrypt adds a random salt and is slow on purpose, so a leaked database does not reveal passwords. At login, `bcrypt.compare` checks the typed password against the hash.
2. **What does login give back?** An **access token** (a JWT, valid 15 minutes) and a **refresh token** (30 days, stored hashed in the `refreshtokens` collection).
3. **Where does the app keep the tokens?** `mobile/src/api/tokenStore.ts`: Expo **SecureStore** on the phone (encrypted by Android). That is why the user stays logged in after closing the app.
4. **What happens when the access token expires?** The axios client (`src/api/client.ts`) gets a 401, calls `/auth/refresh` once with the refresh token, saves the new pair and repeats the request. If refreshing fails, the app goes to the Welcome screen.
5. **How do protected routes refuse a request?** The `authenticate` middleware reads `Authorization: Bearer <token>` and verifies the JWT with `JWT_ACCESS_SECRET`. No token or a bad token → **401**. `requireRole('admin')` then gives **403** to a customer.
6. **What does logout do?** The app sends its refresh token to `/auth/logout`. The server revokes it, so it can't be used again, and the app deletes both tokens from SecureStore.

### Data from the server
7. **How does the list come from the server?** TanStack Query: `useQuery` calls our API (`src/api/*.ts`) and caches the answer. No sample data is used.
8. **Why does a new dish appear without restarting?** After a successful add, edit or delete, the hook (`src/hooks/admin/useMenu.ts`) calls `invalidateQueries`, so the list is fetched again.
9. **How does a new order reach the admin?** The order screens poll the server every few seconds while they are open (`useFocusPolling`).
10. **Why is a deleted dish still in Atlas?** Old orders point to it. We set `isDeleted: true` (a "soft delete"), and every list filters with `isDeleted: false`. The API still answers DELETE with 200, and the dish disappears from the app.

### States
11. **Where are loading, error and empty states?** Shared components in `src/components/ui`: `ErrorState`, `EmptyState`, `OfflineBanner`, spinners in `Button` and pull-to-refresh. Every list screen uses them.
12. **What happens when the server is off?** axios gets a network error. The app turns it into a clear message ("Can't reach SoDalbo") with Try again, and keeps the last data it had. Nothing crashes.

### Database
13. **Why Atlas?** A cloud MongoDB everyone in the team can reach. The connection string is in `server/.env`, which Git ignores.
14. **What is in a menu item?** `restaurant`, `categoryId`, `name`, `description`, `priceCents` (whole cents, so no rounding errors), `imageUrl`, `isAvailable`, `isDeleted`.

---

## 5. Risks

| Risk | What we do |
|---|---|
| Atlas refuses the class network | Add the class IP in Network Access before the slot. Have a phone hotspot ready |
| `mongodb+srv` does not resolve | Use the long `mongodb://` address already in `server/.env` |
| Phone cannot reach the laptop | Same Wi-Fi, firewall allowed, or the laptop's hotspot |
| The registration phone or email is already used | Prepare two fresh ones |
| The lecturer wants the deleted dish gone from Atlas | Explain the soft delete (question 10): it keeps old orders correct |
| A member has no commit | That member gets 0 for the individual question. Every member commits real work before 23 December |
