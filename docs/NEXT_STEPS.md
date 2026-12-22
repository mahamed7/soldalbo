# Next steps

Updated 22 December 2026. The server runs on the laptop, with the database in MongoDB Atlas.

## Run the app

Two terminals. Keep both open.

```powershell
cd "C:\Users\hp\OneDrive\Desktop\School\qado-restaurant-app\server"; npm run dev
```
```powershell
cd "C:\Users\hp\OneDrive\Desktop\School\qado-restaurant-app\mobile"; npx expo start
```

Check that http://localhost:4000/api/v1/health shows `"db":"up"`. Then press `w` for the browser, or scan the QR code with Expo Go on the same Wi-Fi.

| Who | Login | Password: the line in `server/.env` |
|---|---|---|
| Customer | `amina@example.test` | `DEMO_CUSTOMER_PASSWORD` |
| Admin of Barwaaqo Kitchen | `admin.barwaaqo@sodalbo.test` | `SEED_ADMIN_PASSWORD` |

Each admin sees only the orders of their own restaurant.

## Before Milestone 2 (Wednesday 23 December)

- [ ] Every teammate has **real work on GitHub from their own account**. With no work there, they get 0 on their own question.
- [ ] Run the full demo on a real phone: [MILESTONE_2_PLAYBOOK.md](milestones/MILESTONE_2_PLAYBOOK.md)
- [ ] Allow the class network in Atlas, and have a phone hotspot ready
- [ ] Put real names in the script and rehearse twice with a stopwatch

## Before Milestone 3 (Wednesday 30 December)

- [ ] Get SifaloPay **test** keys from https://pay.sifalo.net and set `SIFALO_MODE=staging`
- [ ] Test a paid and a declined payment on a phone
- [ ] Check every screen on the phone
- [ ] A teammate sets up the app on another laptop using only the README
- [ ] Rehearse three times and record a backup video: [MILESTONE_3_PLAYBOOK.md](milestones/MILESTONE_3_PLAYBOOK.md)

## Be careful

- **The laptop uses live SifaloPay keys.** Payments take real money. Choose **cash** when you test. Test numbers such as `63 1111111` may belong to real people in live mode.
- **`npm run seed` deletes everything in the database.** Use it only for an empty one.
- **Never share `server/.env`.** It has all the passwords and keys.
- **"Forgot password" does not send codes yet.** It needs an SMS or email service.
- **An APK needs a public server.** There is none now, so use Expo Go. See [server/DEPLOYMENT.md](../server/DEPLOYMENT.md).
