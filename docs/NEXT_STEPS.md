# Next steps: server online, APK, and what is left

Written 18 December 2026. Tick each box when it is done.

**Where we are:** the project is ready for hosting, but the server is **not online** and the APK is **not built**. The server comes first, because the APK stores its address.

**Checked:** 227 server tests pass, the server starts in production mode on the PC, and the Android app code bundles without errors.
**Not checked:** anything on Render, the APK itself, and a real SifaloPay payment.

---

## Part 1: Put the server online

- [ ] **1. Push the hosting changes.** Render takes the code from GitHub. In the project folder, run these one at a time:

  ```powershell
  git add -A
  ```
  ```powershell
  git status
  ```
  There must be no `.env` file in the list. Then:
  ```powershell
  git commit -m "Prepare the server for hosting and the APK build"
  ```
  ```powershell
  git push origin main
  ```

- [ ] **2. Create the server on Render.** Sign in at https://render.com with GitHub. Choose **New > Blueprint**, then the `soldalbo` repository. Render reads `render.yaml` by itself.
- [ ] **3. Paste the database address.** When Render asks for `MONGODB_URI`, copy the value from `server/.env`. Never put it in a chat or on GitHub.
- [ ] **4. Let Render reach Atlas.** In Render, open the service, then **Connect > Outbound**. Add each address range in Atlas under **Network Access**. The first start can fail before this is done: choose **Manual Deploy** to try again.
- [ ] **5. Check it.** Open `https://YOUR-ADDRESS.onrender.com/api/v1/health`. It must show `"db":"up"`.
- [ ] **6. Check the visitor address.** Use the app or the health page, then look at the Render log. The address at the start of the line must be your own public address. If it is not, add `TRUST_PROXY` = `2` in Render under Environment, then try `3`. Otherwise all users share one request limit.

## Part 2: Build the APK

- [ ] **1. Check the Expo account.** This PC is signed in as `jamaal3`. If that is not yours, run `eas logout`, then `eas login`.
- [ ] **2. Check the address** in `mobile/eas.json`. It now says `https://sodalbo-api.onrender.com`. Change it if Render gave you another one.
- [ ] **3. Build.** Answer yes when it offers to create the project and a signing key.

  ```powershell
  cd mobile; eas build -p android --profile preview
  ```
- [ ] **4. Install.** Open the link from Expo on an Android phone and install the app.
- [ ] **5. Test on mobile data**, with Wi-Fi off: register, order, log in as admin, accept the order, add a dish with a photo.
- [ ] **6. Commit** the change Expo makes to `mobile/app.json` (the project ID).

If the server address changes, build the APK again.

---

## Part 3: What is left for the course

### Before Milestone 2 (Wednesday 23 December)
- [ ] Every teammate has **real work on GitHub from their own account**. Only one author is there now. This is the biggest risk to the marks.
- [ ] Run the full demo on a real phone: [MILESTONE_2_PLAYBOOK.md](milestones/MILESTONE_2_PLAYBOOK.md)
- [ ] Allow the class network in Atlas, and have a phone hotspot ready
- [ ] Put real names in the script and rehearse twice with a stopwatch

### Before Milestone 3 (Wednesday 30 December)
- [ ] Get SifaloPay **test** keys from https://pay.sifalo.net
- [ ] Test a paid and a declined payment on a phone
- [ ] Check every screen on the phone
- [ ] A teammate sets up the app on another laptop using only the README
- [ ] Rehearse three times and record a backup video: [MILESTONE_3_PLAYBOOK.md](milestones/MILESTONE_3_PLAYBOOK.md)

---

## Good to know

- **The laptop uses live SifaloPay keys.** Payments there take real money. Test numbers such as `63 1111111` may belong to real people in live mode.
- **The online server does not charge anyone yet.** Customers type a payment reference. To turn on SifaloPay, set these in Render under Environment: `PAYMENT_PROVIDER=sifalopay`, `SIFALO_MODE=staging`, `SIFALO_API_USER` and `SIFALO_API_KEY` (the test keys).
- **The free server sleeps** after 15 minutes without use and takes about a minute to wake. Open the health address a few minutes before a demo.
- **Use the laptop server for the Milestone 3 demo.** Its wrong-key step needs a quick restart, which is slow on Render. Open the app with Expo Go for that demo, because the APK talks only to the online server.
- **Admin logins work from anywhere** once the server is online. Use a strong password for each one.
- **"Forgot password" does not send codes online yet.** It needs an SMS or email service.
- **Delete the `MONGODB_URI` line from `mobile/.env`.** The app does not need it. It is not on GitHub or inside the app.

More detail: [server/DEPLOYMENT.md](../server/DEPLOYMENT.md)

---

## To continue with Claude

Say: *"Read docs/NEXT_STEPS.md and continue."* Add the Render address if you have it.
