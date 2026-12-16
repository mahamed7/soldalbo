# INTEGRATION_GUIDE.md

> Owner: **Main Agent**. Describes how work moves between the five chats and the owner's GitHub repository.

---

## 1. Roles in the integration loop

```
 Owner (you)                    Main Agent chat                  Subagent chat (1–4)
 ───────────                    ───────────────                  ───────────────────
 pastes init prompt + docs ───────────────────────────────────▶  builds task
                                                                  returns code + HANDOFF REPORT
 copies report + files  ─────▶ reviews (checklist §4)
                               ├─ APPROVED → integration notes ─▶ owner copies files into repo,
                               │                                  runs install/tests, commits, pushes
                               └─ CHANGES REQUESTED → feedback ──▶ owner pastes feedback to subagent
```

Agents never commit, push, merge or claim to have done so. The owner runs every command.

## 2. Starting a subagent chat

Paste, in this order:
1. The subagent's prompt from `docs/agent-prompts/SUBAGENT_N_*.md`.
2. The documents it lists under "Attach these documents" (current versions from the repo).
3. Any existing source files it must build on (the prompt lists them per task; the owner pastes the latest committed versions).
4. The task instruction, e.g. `Start task S2-01.`

Keep one chat per subagent for the whole project. If a chat gets too long, start a new one with the same prompt + latest docs + the last approved handoff report.

## 3. Task Handoff Report (mandatory template)

```markdown
# TASK HANDOFF REPORT
- **Agent:** Subagent N — <role>
- **Task(s):** <IDs + titles>
- **Status:** Complete | Partial | Blocked
- **Files created:** <exact paths>
- **Files modified:** <exact paths + one-line reason each>
- **Proposed new files (not in structure):** <path + why> — needs Main approval
- **Dependencies requested:** <package@range + why> — needs Main approval
- **Implementation summary:** <5–15 bullets>
- **API or database changes:** None | <exact change + reason> — needs Main approval
- **Testing performed:** <commands + what they cover>
- **Testing results:** <pass/fail counts, pasted summary output; state clearly if tests were NOT executed>
- **Known bugs / limitations:**
- **Outstanding work:**
- **Integration instructions:** <copy steps, install commands, env vars, seed steps>
- **Decisions requiring Main Agent approval:**
```

A report that says tests passed must include the actual output. If the agent could not run tests (no execution environment), it must say **"Tests written, not executed"** — the owner then runs them and pastes the output to the Main Agent.

## 4. Main Agent review checklist

| # | Check |
|---|---|
| R-1 | Only owned files touched; protected files untouched |
| R-2 | Matches API_DOCUMENTATION / DATABASE_SCHEMA exactly (paths, fields, codes, envelope) |
| R-3 | Uses shared constants, theme tokens, `ApiError`, `asyncHandler`, `validate`, `respond` |
| R-4 | Admin queries scoped by `restaurantId`; customer queries scoped by `req.user.id` |
| R-5 | Input validated; no raw `req.body` into queries; no secrets; no `console.log` of personal data |
| R-6 | Loading / empty / error / success states present (mobile) |
| R-7 | Tests exist for happy path + main failures + authorization; results provided |
| R-8 | No unapproved dependencies, folders or endpoints |
| R-9 | Code readable: small functions, clear names, no dead code, no TODO without task ID |
| R-10 | Docs impact identified |

Outcome recorded in `DEVELOPMENT_PROGRESS.md`: ✅ Approved / 🟥 Changes requested (numbered list of required fixes).

## 5. Contract change procedure

1. Requester describes the change + reason in the handoff ("Decisions requiring approval").
2. Main Agent approves/rejects; if approved, updates the doc(s) and the change log, and lists affected agents.
3. Owner pastes the updated doc to affected chats before they continue.

## 6. Repository setup (owner runs)

```powershell
git clone <your-repo-url> sodalbo
cd sodalbo
# copy docs/ from the Main Agent output into the repo, then:
git add docs
git commit -m "docs: initial project plan"
```

Suggested branches (owner's choice): `main` (stable, demo-ready), `develop` (integration), `feature/<task-id>-<short-name>` per approved handoff, e.g. `feature/S2-01-catalog`.

## 7. Local development setup (filled in at M1 by Main Agent, 2026-12-08)

Prerequisites: Node.js 20 or newer (owner's PC: Node 24), npm, MongoDB Community running as a service (owner's PC: 8.3) or an Atlas free cluster, Expo Go on an Android phone (or the Android Studio emulator), Git.

```powershell
# server (first time)
cd server
npm install
copy .env.example .env     # then set JWT_ACCESS_SECRET and SEED_ADMIN_PASSWORD
npm run seed               # replaces ALL data in the local sodalbo database with demo data
npm run dev                # http://localhost:4000/api/v1/health
npm test                   # Jest + in-memory MongoDB (uses the installed mongod if found)
```

`npm run seed` prints the demo accounts. Every seeded account uses SEED_ADMIN_PASSWORD (8+ characters, a letter and a digit). The seed refuses to run in production, with an empty password, or against a non-local database unless you pass `--allow-remote`.

New restaurant admin (D-11):
```powershell
npm run create-admin -- --restaurant barwaaqo-kitchen --name "Faisal Ahmed" --phone 0637001234
```
The password is typed at a hidden prompt (or read from the ADMIN_PASSWORD environment variable). Run the command with no arguments to see the new-restaurant options in `scripts/create-admin.js`.

```powershell
# mobile
cd mobile
npm install
copy .env.example .env     # leave EXPO_PUBLIC_API_URL empty: the address is found automatically
npx expo start             # scan the QR code with Expo Go
npm test                   # jest-expo unit tests
```

Phone and PC must be on the same Wi-Fi. With `EXPO_PUBLIC_API_URL` empty, the app uses port 4000 on the same computer the QR code points to, so nothing needs changing when the PC's address changes. If the QR code shows a VMware address (192.168.146.x, 192.168.211.x on the owner's PC), a phone cannot reach it: disable those adapters, or set the **Wi-Fi** adapter's address from `ipconfig` in `mobile/.env`. Windows Firewall may ask to allow Node.js on private networks: allow it, or the phone cannot reach port 4000.

**Transactions.** A plain local MongoDB is standalone, so it has no transactions. `config/db.js` detects this at boot ("standalone: ordered writes"). The order service then writes in order and deletes the order if creating its payment fails. Atlas, or a local single-node replica set, turns transactions on automatically. To set up a local replica set, add `replication: { replSetName: rs0 }` to `mongod.cfg`, restart the MongoDB service, run `rs.initiate()` once in mongosh, and add `?replicaSet=rs0` to MONGODB_URI.

## 8. Integration order per milestone

1. Main Agent core (scaffold, middleware, constants) →
2. S3 models →
3. S4 test helpers →
4. S2 endpoints + Main auth/orders/payments →
5. Mobile shell (Main) →
6. S1 UI kit → S1/S4 screens →
7. S4 E2E + regression → Main sign-off.

After each integration the owner runs: `npm test` (server), `npx expo start` smoke test of affected screens, and reports output to the Main Agent.
