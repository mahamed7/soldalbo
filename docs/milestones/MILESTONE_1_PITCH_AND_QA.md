# Milestone 1: pitch script and question bank

Rule from the assessment plan: code written with an AI tool is allowed **only if the student can explain how it works**. Every member should read this whole page and open each file it names.

---

## 1. Pitch: 5 minutes at most (aim for 4:40)

Who says what, and the GitHub steps for tonight, are in [MILESTONE_1_TEAM_SPLIT.md](MILESTONE_1_TEAM_SPLIT.md). The deck's speaker notes say the same thing, slide by slide.

| Time | Who | Slide | What to say / show |
|---|---|---|---|
| 0:00–1:00 | Member 1 | 1–3 | **Problem.** We start in **Borama**, where we study and where our first users are. Ordering means phoning, waiting, repeating the order and guessing when it will be ready. Restaurants note orders on paper and check ZAAD or eDahab payments by reading SMS messages. **Data:** 73% of Somali adults use mobile money, 15% have a bank account, 78% in Somaliland use ZAAD. |
| 1:00–1:35 | Member 5 | 4–5 | **Users.** Amina, the customer, and Hassan, the restaurant. **Solution: SoDalbo**, one app with two portals. Each restaurant sees only its own data. |
| 1:35–2:45 | Member 2 | 6–7 + phone | **The five steps, then the screens live.** Welcome → Log in, styled with **NativeWind** and built from our own components `Button`, `TextLink` and `Banner`, which change their look from props such as `variant="outline"` and `tone="error"`. Submit empty (field errors), then a wrong password (red banner). |
| 2:45–3:15 | Member 4 | 8 | **Server and main data item.** Express server with routes, controllers and middleware. The **menu item** (name, price in cents, category, available or not) belongs to a restaurant; customers turn menu items into orders. |
| 3:15–4:15 | Member 3 | 8 + Postman | **CRUD live.** CREATE → **201**, READ → **200**, UPDATE → **200** (Member 4 refreshes Atlas to show the new price), DELETE → **200**, READ again → **404**. |
| 4:15–4:40 | Member 1 | 9–10 | **Third-party API:** "*[name the service]*: the phone calls OUR server, our server calls the service with a key kept in `.env`." **What's next:** Milestone 2 connects the screens with login; Milestone 3 adds the API. Close: "Order. Pay. Eat." |
| 4:40 | All | | Stop. A short pitch is better than a long one. |

**Show in the GitHub repo while the questions run:** *Insights → Contributors* (every member has commits) and the `.gitignore` (no `node_modules`, no `.env`).

---

## 2. Question bank: one minute each, short answers

### Mobile app and NativeWind
1. **What is NativeWind?** Tailwind CSS for React Native. We write classes such as `className="flex-row gap-2 bg-primary"`, and at build time NativeWind turns them into React Native styles. It needs `tailwind.config.js` for our colours and fonts, `global.css`, the Babel preset (`jsxImportSource: 'nativewind'`) and `withNativeWind` in `metro.config.js`.
2. **Where do the colours come from?** From `tailwind.config.js` → `theme.extend.colors`: `primary` is our orange `#F47B35`, `ink` is charcoal, `danger` is red. They are the same values as `src/theme/colors.ts`, so every screen matches.
3. **What is a component? What are props?** A reusable function that returns UI. Props are its inputs. `Button` takes `title`, `onPress`, `variant`, `size`, `loading` and `disabled`. `variant="danger"` picks red classes; `loading` shows a spinner and ignores taps.
4. **Why does `Button` keep the label while loading?** The label is hidden with `opacity-0` and stays in the layout, so the button's width doesn't jump when the spinner appears.
5. **How does navigation work?** Expo Router uses files: every file in `mobile/app/` is a screen. `(auth)`, `(customer)` and `(admin)` are groups with their own `_layout.tsx`, which checks the user's role and redirects.
6. **How does the login form check input?** `react-hook-form` with a `zod` schema. Errors show under each field. A server error such as `INVALID_CREDENTIALS` is shown in a `Banner`.

### Server (Express)
7. **Route vs controller vs middleware?** A **route** maps a method and path to functions: `router.post('/menu-items', validate(...), c.createItem)`. A **controller** handles the request and sends the response (`controllers/admin/menu.controller.js`). **Middleware** runs before the controller: it can stop the request or add to it. Ours are `authenticate`, `requireRole`, `scopeRestaurant`, `validate`, `errorHandler`, `notFound`, `rateLimits` and `upload`.
8. **What does `authenticate` do?** It reads `Authorization: Bearer <token>` and verifies the JWT with the secret from `.env`. It loads the user and refuses with **401** if the token is missing or invalid, or the user is deactivated.
9. **What does `validate` do?** It checks the body or query against a zod schema. If the data is bad it answers **400 `VALIDATION_ERROR`** with a field list, and it removes unknown fields, so a customer can't send `role: "admin"`.
10. **Which status codes do you use?** 200 OK (read, update, delete), 201 Created, 400 bad input, 401 no or bad token, 403 wrong role, 404 not found, 409 conflict (e.g. duplicate name), 422 a business rule failed (e.g. restaurant closed), 429 too many requests, 500 server error.
11. **How are errors handled in one place?** Services throw `ApiError` (status + code). `asyncHandler` passes it to `errorHandler`, which sends `{ success:false, error:{ code, message, details } }`. Internals and stack traces are never shown.
12. **What is the response format?** `{ success: true, data, meta? }`. `meta` holds paging info (page, limit, total).

### Database (MongoDB Atlas and Mongoose)
13. **What is your model?** `server/src/models/MenuItem.js`. Fields: `restaurant` (ref), `categoryId`, `name` (2–80 characters), `description`, `priceCents` (whole number 10–100000), `compareAtPriceCents`, `imageUrl`, `isAvailable`, `isDeleted`, `orderCount`, plus timestamps.
14. **Why price in cents?** Decimals like 0.1 + 0.2 aren't exact in JavaScript. Whole cents are exact. The app converts back to `$2.50` only for display.
15. **Why doesn't delete remove the document?** It is a soft delete (`isDeleted: true`). Past orders still refer to the item, and keeping it keeps order history correct. Every read hides deleted items, so they return 404.
16. **How does the server connect to Atlas?** Mongoose connects with `MONGODB_URI` from `server/.env` (a `mongodb+srv://` string). The string holds a password, so it is never in code or on GitHub.
17. **How do you stop one restaurant seeing another's data?** `scopeRestaurant` takes the restaurant from the logged-in admin's account, not from the request, and every query filters on it. Another restaurant's item gives 404.

### GitHub and security
18. **What does `.gitignore` keep out, and why?** `node_modules` (huge, and rebuilt with `npm install`) and `.env` (secrets: database password, JWT secret, API keys). We commit `.env.example` with placeholders instead.
19. **How are passwords stored?** Hashed with bcrypt (cost 12), never in plain text. Login compares the hash.
20. **What is a JWT?** A signed token carrying the user id and role. The server checks the signature on every request. Ours lasts 15 minutes, and a refresh token gets a new one.

### The idea
23. **Why Borama and not Hargeisa?** Borama is where our team lives and studies (Amoud University), so we can meet restaurant owners in person, test on real phones and collect feedback quickly. The app is built for all of Somaliland: the city is only a default (`city: 'Borama'` in the models), so another city is a data change, not a code change.

### Third-party API (Milestone 3 preview)
21. **Why does the phone call our server instead of the service?** So the API key stays secret in the server's `.env`. Anything inside the app can be read by anyone who downloads it.
22. **What happens if the service fails?** The server catches the error (wrong key, no internet, limit used up) and answers with a clear message. The app shows it and keeps running.

---

## 3. Practise tonight
- Each member answers 5 random questions aloud, with a 1-minute timer.
- Each member opens the files named in their answers: `Button.tsx`, `menu.routes.js`, `menu.controller.js`, `MenuItem.js`, `authenticate.js`, `validate.js`, `errorHandler.js`, `tailwind.config.js`.
