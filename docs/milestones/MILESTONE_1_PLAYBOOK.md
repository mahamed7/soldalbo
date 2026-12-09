# Milestone 1 — Foundation · Wednesday 9 December 2026 · 15 marks

BSE 6415 Mobile Application II. This is what the group shows in its 12-minute slot, and how to get ready tonight.
Rule from the assessment plan: **what is not shown is not marked.** The pitch is stopped at 5:00.

The pitch script and the question bank are in [MILESTONE_1_PITCH_AND_QA.md](MILESTONE_1_PITCH_AND_QA.md). Who does what, and each member's GitHub steps, are in [MILESTONE_1_TEAM_SPLIT.md](MILESTONE_1_TEAM_SPLIT.md).

---

## 1. Rubric → what we show

| # | Attribute (marks) | What we show | Where it lives | Status |
|---|---|---|---|---|
| 1 | Pitch: the idea (2) | Problem, users, main data item (**menu item** and the **order** made from it), screens, third-party API | Pitch script §1 | Script ready. **The API named at the 2 Dec briefing must be filled in** |
| 2 | GitHub repository (3) | ONE repo, every member a collaborator, **at least one commit from each member's own account**, no `node_modules`, no `.env` | `.gitignore` at the root | `.gitignore` checked (§4). **Repo, invites and commits: the owner and members** |
| 3 | App screens (3) | ≥ 2 screens styled with **NativeWind**, built from ≥ 3 of our own components that receive props | Welcome `mobile/app/(auth)/welcome.tsx`, Login `mobile/app/(auth)/login.tsx`; components `Button`, `TextLink`, `Banner` in `mobile/src/components/ui/` | Done (§2) |
| 4 | Server and database (3) | Our own model in **MongoDB Atlas**; create + read in Postman; update + delete with the right status codes | Model `server/src/models/MenuItem.js`; collection `server/postman/` | Collection ready and checked against the live server. **Atlas cluster: the owner creates it (§3)** |
| 5 | Individual question (4) | Each member answers one question in one minute | Question bank | Each member studies it tonight |

---

## 2. App screens with NativeWind (attribute 3)

- NativeWind 4.2.7 (Tailwind 3) is set up in `mobile/`:
  - `tailwind.config.js`: our colour, font and radius tokens, e.g. `bg-primary`, `text-ink`, `font-poppins-semibold`;
  - `global.css`, imported first in `app/_layout.tsx`;
  - `babel.config.js` (`jsxImportSource: 'nativewind'`), `metro.config.js` (`withNativeWind`), `nativewind-env.d.ts`.
- **Screens to show:** **Welcome** and **Login** are styled entirely with `className`. The admin **Customers** and **Profile** screens (`app/(admin)/customers/`, `app/(admin)/account.tsx`) and the customer profile edit, password and address screens also use NativeWind for layout.
- **Our own components, styled with NativeWind, and their props:**
  - `Button`: `title`, `variant` (primary / secondary / outline / ghost / danger), `size`, `loading`, `disabled`, `inverse`, `className`. Each `variant` picks a set of classes (`variantClasses()` in the file), which is a good thing to point at.
  - `TextLink`: `label`, `onPress`, `inverse`, `muted`, `className`.
  - `Banner`: `message`, `title`, `tone` (info / success / warning / error / dark), `className`.
  - Also used on these screens, still styled with StyleSheet: `Logo`, `Screen`, `AppHeader`, `TextField`, `PasswordField`.
- **What to show on the phone, in about 40 seconds:**
  1. Welcome.
  2. Tap **Log in**.
  3. Submit the form empty: the field errors appear.
  4. Type a wrong password: the red `Banner` (tone="error") appears.
  5. Open `Button.tsx` on the laptop and show `className` and the `variant` → classes map.

## 3. MongoDB Atlas (attribute 4) — owner, tonight

Our code needs **no change** for Atlas. Only `MONGODB_URI` in `server/.env` changes. Atlas is a replica set, so the server switches to MongoDB transactions automatically. The order, payment and end-to-end tests were also run on a replica set (`TEST_REPLSET=1 npx jest --runInBand tests/orders tests/payments tests/e2e`: 46/46 pass).

1. **Create the cluster.** Sign in at cloud.mongodb.com and create a free **M0** cluster in a region close to us (e.g. Europe or Middle East).
2. **Database user.** Under *Database Access*, add a user, e.g. `sodalbo-app`, with a strong generated password and the "Read and write to any database" role.
3. **Network access.** Under *Network Access*, add your current IP address. For class, the Wi-Fi IP will differ: either add it there on the day, or add `0.0.0.0/0` for the demo week and remove it afterwards. The second is less safe; the database user's password is then the only protection.
4. **Connection string.** Click *Connect → Drivers* and copy the `mongodb+srv://…` string. Put it in `server/.env` with the database name `sodalbo`:
   ```
   MONGODB_URI=mongodb+srv://sodalbo-app:<password>@<cluster-host>/sodalbo?retryWrites=true&w=majority
   ```
   This line is a secret. It stays in `.env` only: never in code, chat, screenshots or the slides.
5. **Load the demo data.** The seed **replaces all data** in that database.
   ```powershell
   cd server
   npm run seed
   ```
6. **Start the server.** Run `npm start`. The log must say `MongoDB connected (transactions on)`.
7. **Check in Atlas.** In *Browse Collections*, open `sodalbo › menuitems` during the Postman demo: the created item appears, the update changes `priceCents`, and the delete sets `isDeleted: true`.

> **Why the delete is a "soft delete".** The record stays, with `isDeleted: true`, because past orders still point at the item. Every read route hides deleted items, so they return **404**. Be ready to say this; Milestone 2 asks to see the change in the database.

## 4. Postman (attribute 4)

- **Files to import:**
  - `server/postman/SoDalbo-Milestone1.postman_collection.json`
  - `server/postman/SoDalbo-local.postman_environment.json`
- **Environment.** Select **SoDalbo local**. Set `adminPassword` to the `SEED_ADMIN_PASSWORD` value from `server/.env`, typed into Postman's *Current value* only, never saved to the file. `adminEmail` is `admin.barwaaqo@sodalbo.test`.
- **Run the requests in order.** Each has tests that check the status code:

| Request | Expect |
|---|---|
| 0 Health | 200, `db: "up"` |
| 1 Admin login | 200; saves the token |
| 2 Categories | 200; saves a category id |
| **3 CREATE** menu item | **201 Created** |
| **4 READ** all · **5 READ** one | **200** |
| **6 UPDATE** (PATCH) | **200**; price 250 → 300 |
| **7 DELETE** | **200** |
| 8 READ deleted | **404 Not Found** |
| 9 CREATE with bad data | **400** with field details |
| 10 READ without a token | **401 Unauthorized** |

- Checked on 8 Dec 2026 against the local server: 11/11 as expected.
- **For the demo:** run 3 → 4 → 6 → 7 → 8 with Atlas open in a browser tab. Then show 9 and 10 if time allows; they show the middleware.

## 5. GitHub (attribute 2) — owner and every member

The project folder is not a git repository yet. The owner creates the repo; nothing here was committed or pushed by the agents.

- **Already checked in `.gitignore`:**
  - `node_modules/` at any depth;
  - `.env` and `.env.*` (except `.env.example`);
  - `server/uploads/`, `mobile/.expo/`, build output, `*.apk`.
- **Check before the first push:**
  - Run `git status` and confirm no `.env` appears.
  - Run `git check-ignore -v server/.env mobile/.env` and confirm both are ignored.
- **Every member** must accept the invite and make **at least one commit from their own GitHub account**. Example: each member writes their own section of the README (name, ID, role) and pushes it. The repository history is checked live, and a member with no commit gets 0 for the individual question.
- `server/.env.example` and `mobile/.env.example` contain placeholders only. Keep it that way.

## 6. Demo-day setup (before our slot)

The next group must be running and tested while the group before it presents. Setting up is not part of the 12 minutes.

1. **Network.** The phone and the laptop must be on the same network. Classroom Wi-Fi often blocks device-to-device traffic, so the safest choice is the laptop joined to **a member's phone hotspot**.
2. **Point the app at the laptop.** Set `mobile/.env` to `EXPO_PUBLIC_API_URL=http://<laptop IP on that network>:4000`. Find the IP with `ipconfig`; use the Wi-Fi adapter, not the VMware ones. Restart Expo after changing it.
3. **Start the server.** In `server`, run `npm start` and wait for `transactions on`.
4. **Start the app.** In `mobile`, run `npx expo start` and scan the QR code with Expo Go.
5. **Open the laptop tabs in order:** the Postman collection; Atlas *Browse Collections*; the GitHub repo *Insights → Contributors* page; `Button.tsx`.
6. **Do a full run-through once,** with the slot timer at 5:00.

## 7. Risks for tomorrow

- **Third-party API not named yet in this project.** The briefing (2 Dec) asked each group to choose one. It must be said in the pitch, and Milestone 3 needs it working through our server with the key in `.env`. The owner keeps control of any payment API (ZAAD/eDahab) and its credentials.
- **Nothing was checked on a real phone by the agents.** Do the run-through tonight.
- **"Code a student cannot explain earns no marks"** (AI-tools rule). Every member should read the question bank and the files it points to.
