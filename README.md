# SoDalbo — Restaurant Ordering & Management App
Hi

Final-year project: a mobile app for Somaliland, launching first in Borama, that connects customers with restaurants (Customer Portal) and lets restaurant admins run their operations (Admin Portal).

Stack: React Native + Expo + NativeWind (mobile), Node.js + Express (server), MongoDB Atlas (database), SifaloPay (third-party payment API, called only by our server).

## What you can do

- **Customer:** register, browse restaurants and menus, order for pickup or delivery, pay with ZAAD, eDahab or cash, and follow the order.
- **Restaurant admin:** accept and update orders, check payments, and add, edit and delete dishes.

## Run the project

You need [Node.js](https://nodejs.org) 20 or newer, Git, a MongoDB database (a free [Atlas](https://www.mongodb.com/atlas) cluster, or MongoDB installed on your PC), and Expo Go on an Android phone or just a web browser. The commands are for PowerShell on Windows.

### 1. Get the code

```powershell
git clone https://github.com/mahamed7/soldalbo.git
cd soldalbo
```

### 2. Start the server

```powershell
cd server
npm install
copy .env.example .env
```

Open `server/.env` and set:

| Setting | Value |
|---|---|
| `MONGODB_URI` | Your Atlas address, with `/sodalbo` as the database name. Keep the example value for MongoDB on your PC. |
| `JWT_ACCESS_SECRET` | Any random text of 32 characters or more |
| `SEED_ADMIN_PASSWORD` | The password for the demo accounts: 8 characters or more, with a letter and a number |

With Atlas, also allow your IP address under **Network Access**.

Add the demo data the first time only. **This deletes everything already in that database:**

```powershell
npm run seed
```

For Atlas use `npm run seed -- --allow-remote`. Then start the server and leave it running:

```powershell
npm run dev
```

It works when http://localhost:4000/api/v1/health shows `"db":"up"`.

### 3. Start the app

In a second terminal, from the project folder:

```powershell
cd mobile
npm install
copy .env.example .env
npx expo start
```

- **Phone:** use the same Wi-Fi as the PC and scan the QR code with Expo Go.
- **Browser:** press `w`.

### 4. Log in

| Who | Login |
|---|---|
| Customer | `amina@example.test`, or create an account |
| Admin of Barwaaqo Kitchen | `admin.barwaaqo@sodalbo.test`, from **Sign in here** on the first screen |

The password is your `SEED_ADMIN_PASSWORD`. Each admin sees only the orders of their own restaurant.

### 5. Turn on SifaloPay (optional)

Without it, the customer sends a payment reference and the restaurant checks it. To pay inside the app, create a test key at [pay.sifalo.net](https://pay.sifalo.net), then set these in `server/.env` and restart the server:

```
PAYMENT_PROVIDER=sifalopay
SIFALO_MODE=staging
SIFALO_API_USER=your username
SIFALO_API_KEY=your key
```

Test numbers: `63 1111111` is paid, `63 2222222` is declined. More in `docs/PAYMENT_INTEGRATION_GUIDE.md`.

### Run the tests

```powershell
cd server; npm test
cd ../mobile; npm test
```

### If something goes wrong

| Problem | Try this |
|---|---|
| The phone cannot connect | Use the same Wi-Fi, allow Node.js through Windows Firewall, and check that the QR address is your Wi-Fi address |
| The server cannot reach Atlas | Read the advice the server prints. Usually: allow your IP address in Atlas under **Network Access**, or correct the password in `MONGODB_URI` |
| Port 4000 is in use | Close the other server. The app looks for port 4000 |
| An order is missing from the admin screen | Log in as the admin of the restaurant you ordered from |

**Keys and passwords belong only in `.env` files, which Git ignores. Never commit them.**

## Folder layout

```
qado-restaurant-app/
├── README.md        this file
├── .gitignore
├── docs/            project plan: architecture, database, API, UI/UX, tasks, testing, payments, team split
│   └── agent-prompts/   AI assistant prompts for team members
├── design/          Figma exports: screenshots, prototype links, design notes
├── mobile/          Expo app (React Native, expo-router, TypeScript)
└── server/          Express API (Node.js, Mongoose)
```

More setup detail is in `docs/INTEGRATION_GUIDE.md` §7. What is done so far is in `docs/DEVELOPMENT_PROGRESS.md`.

**Milestone 1 (9 Dec 2026):** `docs/milestones/MILESTONE_1_PLAYBOOK.md` (what to show, Atlas, Postman, GitHub) `docs/milestones/MILESTONE_1_PITCH_AND_QA.md` (pitch script, question bank) and `docs/milestones/MILESTONE_1_TEAM_SPLIT.md` (who does what, GitHub steps for each member). Postman files: `server/postman/`. Pitch deck: `docs/milestones/SoDalbo-Pitch-Milestone1.pptx`.

**Milestone 2 (23 Dec 2026):** `docs/milestones/MILESTONE_2_PLAYBOOK.md`. **Milestone 3 (30 Dec 2026):** `docs/milestones/MILESTONE_3_PLAYBOOK.md` (both: demo script, setup, question bank).

## Read more

1. `docs/PROJECT_MASTER.md`: scope, decisions, team rules
2. `docs/SYSTEM_ARCHITECTURE.md`: the full folder structure and how the parts connect
3. `docs/UI_UX_GUIDE.md`: design system and every screen
4. `docs/TEAM_WORK_SPLIT.md`: who does what over the 21 days (schedule image: `docs/team-schedule.png`)
