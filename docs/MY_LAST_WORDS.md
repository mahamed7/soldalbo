# My last words: what is left for you after my limit runs out

Written 18 December 2026, 11:55 PM.

**I am not gone for good.** When the limit resets, open the same chat and write **"continue"**. In a new chat, write: *"Read docs/MY_LAST_WORDS.md and continue."*

---

## What is finished

- The app: customers order and pay, restaurant admins manage orders and dishes.
- The server is online: https://sodalbo-api.onrender.com
- The database is in Atlas. The laptop and the online server use the same one.
- The plans for Milestone 2 and Milestone 3 are written.

## What is NOT finished

1. The APK (the app file for phones) was still being built when I wrote this.
2. Nobody has tested the whole app on a real phone.
3. No SifaloPay payment has been confirmed yet.
4. Your teammates have no work on GitHub. All commits are yours.

---

## Do these in order

### 1. Get the APK
1. Open https://expo.dev/accounts/jamaal3/projects/sodalbo/builds/5b2a3932-9014-4d43-98e4-1edc7ec575d1 and sign in to Expo.
2. If it says **Finished**, open the same page on your Android phone, download the APK and install it. Allow the install when Android asks.
3. If it says **Errored**, start it again:

   ```powershell
   cd "C:\Users\hp\OneDrive\Desktop\School\qado-restaurant-app\mobile"; eas build -p android --profile preview
   ```
   If it fails twice, wait for me and write "continue".

Do not build the APK on the laptop. Windows cannot do it, because some file names are too long.

### 2. Test on your phone
Turn Wi-Fi off and use mobile data. The first screen can take a minute.

- [ ] Register a new customer
- [ ] Order something and choose **cash**
- [ ] Log in as that restaurant's admin and accept the order
- [ ] Add a dish with a photo, change its price, delete it
- [ ] Log out

### 3. Tell your teammates today
Each one must do real work and commit it **from their own GitHub account** before **Wednesday 23 December**. With no work there, they get 0 on their own question. A task for each person is in section 7 of [MILESTONE_3_PLAYBOOK.md](milestones/MILESTONE_3_PLAYBOOK.md).

### 4. Practise for Milestone 2 (23 December)
Follow [MILESTONE_2_PLAYBOOK.md](milestones/MILESTONE_2_PLAYBOOK.md). Practise twice with a stopwatch. The pitch stops at 5 minutes.

### 5. Get the SifaloPay test keys
Sign up at https://pay.sifalo.net and make a key. Put it in `server/.env` and set `SIFALO_MODE=staging`. Then the test numbers work and no real money moves.

### 6. Practise for Milestone 3 (30 December)
Follow [MILESTONE_3_PLAYBOOK.md](milestones/MILESTONE_3_PLAYBOOK.md). Practise three times and record a backup video.

### 7. After 30 December
- In Atlas, open **Network Access** and delete `0.0.0.0/0`. First add Render's addresses (in Render: **Connect > Outbound**) and your own.
- Ask me to update two server packages, `mongoose` and `zod`. They have known security problems.

---

## If the online server does not answer

On 18 December Render had a problem: free servers that fell asleep could not wake up.

1. Open https://sodalbo-api.onrender.com/api/v1/health and wait one minute.
2. Still an error? In Render open **sodalbo-api** and choose **Manual Deploy > Deploy latest commit**. Wait for **Live**. This fixed it last time.
3. Still an error? Look at https://status.render.com and use the laptop for now (next section).

On a demo day, do this check 30 minutes before. Then open the health page every 10 minutes so the server stays awake.

## How to run the app on the laptop

Two windows. Keep both open.

**Window 1, the server:**

```powershell
cd "C:\Users\hp\OneDrive\Desktop\School\qado-restaurant-app\server"; npm run dev
```

**Window 2, the app:**

```powershell
cd "C:\Users\hp\OneDrive\Desktop\School\qado-restaurant-app\mobile"; npx expo start
```

Press `w` for the browser, or scan the QR code with Expo Go. The phone must be on the same Wi-Fi.

| Who | Login | Password is in `server/.env`, on the line |
|---|---|---|
| Customer | `amina@example.test` | `DEMO_CUSTOMER_PASSWORD` |
| Admin | `admin.barwaaqo@sodalbo.test` | `SEED_ADMIN_PASSWORD` |

## How to save your work to GitHub

Run these one at a time in the project folder:

```powershell
cd "C:\Users\hp\OneDrive\Desktop\School\qado-restaurant-app"
```
```powershell
git add -A
```
```powershell
git commit -m "Describe what you changed"
```
```powershell
git push origin main
```

---

## Be careful

- **If the server stops answering:** in Render, open **sodalbo-api** and choose **Manual Deploy > Deploy latest commit**.
- **The laptop server uses live SifaloPay.** Choose **cash** when you test, or real money can be taken.
- **Never run `npm run seed`.** It deletes all your data, online too.
- **Never share or show `server/.env`.** It has all your passwords and keys.
- **Before every demo**, open https://sodalbo-api.onrender.com/api/v1/health and wait for `"db":"up"`. The server sleeps when nobody uses it.
- **You may delete `C:\Users\hp\sb`.** It is left over from the failed build.

You did the hard part. Good luck with both demos.
