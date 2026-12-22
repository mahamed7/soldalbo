# Milestone 3: Third-party API and final demo · Wednesday 30 December 2026 · 25 marks

Our third-party API is **SifaloPay**: the customer pays with ZAAD or eDahab inside the app.

**What is not shown is not marked.** The pitch is stopped at 5:00. Being late costs 1 mark for every 5 minutes.

| Slot | Group | Slot | Group |
|---|---|---|---|
| 11:00–11:12 | 5 | 12:40–12:52 | 2 |
| 11:12–11:24 | 6 | 12:52–1:04 | 3 |
| 11:24–11:36 | 7 | 1:04–1:16 | 4 |
| 11:36–11:48 | 8 | | |
| 11:48–12:00 | 1 | | |

---

## 1. Must be done before the day

| # | What | Who | By | Why |
|---|---|---|---|---|
| 1 | **Every member has real work on GitHub from their own account** (§7) | All | 27 Dec | On 18 Dec the history shows only one author. A member with no work gets 0 for the 6-mark question, and the repository row (3 marks) needs everyone |
| 2 | Get **staging** keys from [pay.sifalo.net](https://pay.sifalo.net) (Merchant > API) and put them in `server/.env` with `SIFALO_MODE=staging` | Member 1 | 22 Dec | Staging uses no real money and has test numbers for "paid" and "declined" |
| 3 | Do the whole §3 demo on the real phones | Members 2, 3, 5 | 26 Dec | In-app payment has not yet been tested with working SifaloPay keys or on a real phone |
| 4 | Open every screen on the phone and check colours, spacing, text and taps (§6) | Member 5 | 27 Dec | Screen quality is worth 3 marks |
| 5 | Follow the README on another laptop, from `git clone` to a running app | Member 4 | 27 Dec | "Does a README say how to run the project?" |
| 6 | Full rehearsal with a stopwatch, three times | All | 28–29 Dec | Aim for 4:40 |

**No new features after 27 December.** Only fix what the rehearsals break.

---

## 2. Rubric → what we show

| # | Marks | The lecturer asks | We show |
|---|---|---|---|
| 1 | 6 | Does the service fit? Does the phone call our own server? Is the key in `.env` only? Is the result clear? Does a second request with another input work? | Pay with `63 2222222` → declined. Pay with `63 1111111` → **Paid**. Say: "phone → our server → SifaloPay". The code and `.env.example` show the key is only on the server |
| 2 | 2 | Wrong key, no internet or a used-up limit: clear message, nothing stops | The server starts with a **wrong key** → "In-app payment is not available right now. You were not charged." The app and the server keep running |
| 3 | 5 | Clear presentation; register or log in on a real phone; add, change, delete; the API works; no help, inside the time | The script in §3, on two phones |
| 4 | 3 | Same colours and spacing; readable text; every tap responds | Every screen in the demo, after the check in §6 |
| 5 | 3 | Final code on GitHub, work from every member, README, no keys | GitHub open on the commits page and the README (§7) |
| 6 | 6 each | One question per member, one minute | Question bank in §5 |

---

## 3. The pitch: 5 minutes (aim for 4:40)

Replace "Member N" with real names. Speak as if to a restaurant owner, not a programmer.

**Two phones.** Phone A is the customer (Member 2). Phone B is already logged in as the admin of Geed Cambe Juice Bar (Member 5). Geed Cambe is open 9:00 to 22:00, has no minimum order and accepts ZAAD.

| Time | Who | Say | Do |
|---|---|---|---|
| 0:00–0:25 | Member 1 | "In Borama, ordering food means calling, waiting, and paying by hand. The restaurant writes it on paper and mistakes happen. **SoDalbo** puts the menu, the order and the payment in one app." | Welcome screen on the projector |
| 0:25–1:00 | Member 2 | "I'm a new customer. I register with my phone number." | Phone A: **Create account** → the Explore screen opens |
| 1:00–1:35 | Member 2 | "I choose a juice bar, add a mango juice for $1.50, and pay with ZAAD." | Geed Cambe → Fresh mango juice → cart → checkout → **ZAAD** → **Place order** |
| 1:35–2:05 | Member 3 | "The phone never talks to SifaloPay. It asks **our** server, and our server calls SifaloPay with a key kept in `.env`. Right now the key is **wrong on purpose**." | Pay with `63 1111111` → **"In-app payment is not available right now. You were not charged."** |
| 2:05–2:20 | Member 3 | "The app still works, the order is safe, and nobody was charged. I start the server with the right key." | Laptop: `Ctrl+C` in window 1, Enter in window 2 (§4) |
| 2:20–2:40 | Member 2 | "This customer does not approve the payment." | Change the number to `63 2222222` → **"The payment was declined or not approved."** |
| 2:40–3:05 | Member 2 | "The same order, another number." | Change it to `63 1111111` → **Paid** |
| 3:05–3:25 | Member 5 | "The restaurant sees the order, already paid, and accepts it." | Phone B: Orders → open it → **Accept** |
| 3:25–4:10 | Member 5 | "The owner also controls the menu: add, change, delete." | Phone B: add "Ginger tea" for $1.00 → change it to $1.25 → delete it |
| 4:10–4:40 | Member 4 | "The data is in MongoDB Atlas, the code is on GitHub with everyone's work, and our automatic tests pass. Next: hosting it online and signing up the first restaurants. **Order. Pay. Eat.**" | GitHub commits page |

**The numbers are test numbers.** They work only in staging. In live mode `63 1111111` could be a real person's phone.

**The app fills in the customer's own number on the Pay form.** Delete it and type the test number. Practise this.

### If we are running late

| Clock | We should be at | If behind |
|---|---|---|
| 1:35 | Order placed | Member 2 logs in as a ready-made customer instead of registering |
| 2:20 | Server restarted | Keep going: the next two payments are worth the most marks |
| 3:05 | Paid | Skip Accept and go straight to add, change, delete |
| 4:10 | Dish deleted | Say only the last line |

Never cut: a payment that works, a second payment with another number, the wrong-key message, and add/change/delete.

---

## 4. Demo-day setup

### The night before
1. `server/.env`: `PAYMENT_PROVIDER=sifalopay`, `SIFALO_MODE=staging`, **staging** keys. Keep the live keys out of the active lines.
2. Atlas > **Network Access**: allow the IP address of the network we will use. If we can't know it, add `0.0.0.0/0` for the day and **remove it afterwards**.
3. Do the full demo once. Delete the test dish if it is still there.
4. Charge both phones and the laptop. Turn off sleep on all three.

### 30 minutes before the slot
1. Laptop and phones on the same network. University Wi-Fi often blocks phone-to-laptop traffic, so a phone hotspot is safer.
2. Start the app and leave it running:
   ```powershell
   cd mobile; npx expo start
   ```
3. Open the app in Expo Go on both phones. Phone A: logged out. Phone B: logged in as `admin.geedcambe@sodalbo.test`.
4. Test the projector with Phone A. Decide how to switch to Phone B.
5. Open browser tabs: the GitHub commits page, the README, and Atlas.
6. Have ready a phone number that is not registered yet, the passwords, and one ready-made customer login.

### While the group before us presents
**Window 1**, in the `server` folder. This changes the key for this window only, so `.env` stays correct:
```powershell
$env:SIFALO_API_KEY='wrong-key'; npm run dev
```
Wait for `SoDalbo API listening`. Then open http://localhost:4000/api/v1/health: it must show `"db":"up"`.

**Window 2**, a **new** window in the `server` folder. Type this and do **not** press Enter:
```powershell
npm run dev
```
During the pitch: `Ctrl+C` in window 1 (answer `Y` if it asks), then Enter in window 2. Wait for `SoDalbo API listening` before paying again.

Only one server can run at a time. If window 2 says the port is in use, window 1 is still running.

**Never show `server/.env` on the projector.** Show `server/.env.example`: it has the names without the keys.

---

## 5. Question bank: one minute each

The lecturer may ask anyone about anything. Everyone reads all of it, plus the questions in [Milestone 2](MILESTONE_2_PLAYBOOK.md).

### The third-party API
1. **Which API do you use, and why?** SifaloPay. One API covers ZAAD and eDahab, the two wallets our customers use.
2. **What happens when I tap Pay?** The app sends `POST /api/v1/orders/:id/pay` with the wallet number to our server. The server marks the payment `processing`, calls SifaloPay, and saves the result. The app asks our server every 3 seconds until there is a result.
3. **Why doesn't the phone call SifaloPay directly?** Anything inside an app can be read by whoever downloads it. The key would be stolen. On our server nobody sees it.
4. **Where is the key?** In `server/.env`, which Git ignores. `server/src/config/env.js` reads it. `.env.example` has only the names.
5. **Which file calls SifaloPay?** `server/src/services/payment/sifalopay.client.js`. `charge()` asks for the money and `verify()` asks for the result.
6. **How do you know the customer really paid?** We trust only SifaloPay's *verify* answer: status success, code 601, and the right amount and currency. The phone can never say "I paid".
7. **Who decides the amount?** The server, from the order in the database. The app sends only the wallet number.

### When it fails
8. **What if the key is wrong?** SifaloPay answers "invalid api key". The server writes a note in its log and tells the customer that in-app payment is not available and they were not charged.
9. **What if SifaloPay can't be reached?** If no connection was made, the customer is told at once and can try again.
10. **What if the connection is lost in the middle?** The money may have moved, so we do **not** say it failed. The payment stays `processing` and the server keeps checking every few seconds. With no answer after 15 minutes, the restaurant checks it.
11. **Can a customer pay twice by mistake?** No. While a payment is `processing`, the server refuses a second one.
12. **What about too many requests?** Each account can start 10 payments in 15 minutes. After that: "Too many requests. Please try again later."

### The app
13. **What is NativeWind?** Tailwind class names for React Native. Our colours are in `mobile/tailwind.config.js`, so screens share the same ones.
14. **Can I order from two restaurants?** Yes. The cart has one part per restaurant, and each is its own order and payment. See `mobile/src/store/CartContext.tsx`.
15. **How does the restaurant learn about a new order?** The order list asks the server every 20 seconds while it is open, and there is a notification bell.
16. **What if our own server is off?** The app says it can't reach SoDalbo and offers **Try again**. It does not crash.

### Server and database
17. **What is middleware?** Code that runs before the controller: `authenticate` checks the token, `requireRole` checks admin or customer, `validate` checks the data.
18. **Can one restaurant see another's orders?** No. The server takes the restaurant from the admin's account, not from the phone, and filters every query by it.
19. **Why save prices in cents?** `150` is exact. Decimal numbers give small rounding errors, which is bad for money.
20. **Where does a deleted dish go?** It is marked `isDeleted: true` and leaves every list. Old orders keep their own copy of the name and price.
21. **How are passwords stored?** As a bcrypt hash (cost 10), never as text. Changing a password signs out every other device.

### The project
22. **How did you test it?** Automatic tests: `npm test` in `server` and in `mobile`. The payment tests use a local stand-in for SifaloPay, so they never move money.
23. **Did you use AI?** Answer honestly. The rules allow it if you can explain the code.
24. **What is missing?** The server runs on a laptop, not online. All money arrives in one SifaloPay account, so the owner pays the restaurants. Refunds are made in the SifaloPay portal.

---

## 6. Screen check (Member 5, on a real phone)

Open each screen: Welcome, Register, Login, Explore, Restaurant, Dish, Cart, Checkout, Order, Orders, Notifications, Profile, then all admin screens.

- [ ] No text is cut off or hidden behind the keyboard
- [ ] Buttons and cards look the same on every screen
- [ ] Every tap does something you can see
- [ ] Every list has a loading sign and an empty message
- [ ] Every error says what to do next
- [ ] No test text such as "asdf" in dish names or orders

Write each problem down with a screenshot. Fix the ones in the demo path first.

---

## 7. Repository check (3 marks)

- [ ] Every member is a collaborator and has **their own real work** in the history, from their own account
- [ ] Each member can explain the files they changed
- [ ] The latest code is on `main`
- [ ] No `.env` file and no `node_modules` on GitHub
- [ ] The README works on another laptop

Checked on 18 December: no `.env` was ever committed, and the current keys and passwords are not in the Git history.

Real tasks still open, one per member:

| Member | Task to do and commit |
|---|---|
| Member 1 | Test payment with staging keys and write the results in `docs/TESTING_REPORT.md` |
| Member 2 | Fix problems found on the customer screens (§6) |
| Member 3 | Make a Postman collection for Milestone 3: login, place order, pay, and a request without a token |
| Member 4 | Test the README on a second laptop and correct what is unclear |
| Member 5 | Do the screen check, record the results, and fix problems on the admin screens |

---

## 8. If something goes wrong

| Problem | Do this |
|---|---|
| The phone can't reach the server | Use the hotspot, and allow Node.js in Windows Firewall. If the laptop's network changed, restart Expo and scan the QR code again |
| The server can't reach Atlas | Allow the new IP address under Network Access |
| The right key also says "not available" | Window 2 still has the wrong key (it must be a **new** window), or `.env` has live keys with `SIFALO_MODE=staging` |
| The payment stays on "Approve the payment on your phone" | Wait 10 seconds. If nothing changes, place a new order and continue |
| SifaloPay staging is down | Show its error message (row 2), then be honest and play a screen recording of the payment made in rehearsal |
| The registration number is already used | Use the spare number |
| Phone A dies | Continue on Phone B: log out and log in as the customer |
| The classroom has no internet | Use mobile data through the hotspot. Atlas and SifaloPay both need internet |

**Make the backup recording on 28 December**, when the rehearsal works. It may not earn the marks, so it is the last choice.

---

## 9. After the pitch

1. Remove `0.0.0.0/0` from Atlas Network Access.
2. Stop the server and the app.
3. Use live mode again only for real customers. Live payments move real money.
