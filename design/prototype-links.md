# SoDalbo — Figma links

Figma file: https://www.figma.com/design/jN6AMUTZNlYP5NQ8mB0skN

The file is in the owner's Figma drafts and stays private until the owner shares it (Share → invite the team, or "Anyone with the link can view").

## Clickable prototypes

| Prototype | Link | Starts at |
|---|---|---|
| Customer: order a meal | https://www.figma.com/proto/jN6AMUTZNlYP5NQ8mB0skN?node-id=8-294&starting-point-node-id=8%3A294 | C1 Welcome |
| Admin: handle the same order | https://www.figma.com/proto/jN6AMUTZNlYP5NQ8mB0skN?node-id=15-293&starting-point-node-id=15%3A293 | A1 Admin login |

**Demo video:** [sodalbo-demo.mp4](sodalbo-demo.mp4) is a 67 s, 1080p captioned walkthrough of both flows in order (customer, then admin), built from the Figma frames exported to `screens/customer/` and `screens/admin/`.

If a link opens on the wrong screen, open the Figma file, go to the page (02 Customer Portal or 03 Admin Portal) and press **Present** (▶). Each page has one flow starting point.

Both prototypes tell one story: order **SD-261206-0042**, Amina Yusuf, 2× Bariis iskukaris + 1× Fresh mango juice, delivery to Sheikh Osman, paid with ZAAD, total **$12.50**.

### Customer path (page 02)

C1 Welcome → **Log in** → C2 Login → **Log in** → C5 Home → tap **Barwaaqo Kitchen** card → C7 Restaurant → tap **Bariis iskukaris** → C8 Food → **Add to cart · $10.00** → C9 Cart → **Continue to checkout** → C10 Checkout → **Place order · $12.50** → C11 Confirmation → **Submit payment reference** → C12 Tracking (Preparing).

Also wired: tab bar (Home / Explore / Orders / Profile), header back buttons, Create account, Forgot password → Reset, Profile → Edit profile / Saved addresses → Add address, Orders card → Tracking.

### Admin path (page 03)

A1 Login → **Sign in** → A2 Dashboard → **New orders** (or the pending card) → A3 Orders → tap the order → A4 Pending → **Accept** → ready-time sheet → **Accept · ready in 30 min** → A4 Accepted → **Start preparing** → A4 Preparing → **Out for delivery** → A4 Out for delivery (Mark completed disabled until paid) → **Review & confirm** (Payment card; scroll down) → A9 Payment details → **Confirm payment** → confirm dialog → **Yes, confirm** → A4 Out for delivery (paid) → **Mark completed** → A4 Completed.

Also wired: admin tab bar (Dashboard / Orders / Menu / More), back buttons, Menu → Add item / Manage categories, More → Payments / Restaurant settings / Customers / My profile, Payments row → A9, Customers row → A12.

## File structure (Figma Starter plan: 3 pages max)

| Page | Contents |
|---|---|
| 01 Design System | Cover, Foundations (colour, type, spacing, radius, elevation, 44 icons), Components (all reusable components with variants) |
| 02 Customer Portal | Row A: C1–C4b · Row B: C5–C12 (prototype flow, incl. C8b new-cart dialog) · Row C: C13–C17 + states (search results, no results, restaurant closed, empty cart, loading, payment rejected, offline) |
| 03 Admin Portal | Row A: A1–A4 states, ready-time sheet, A9 + confirm dialog (prototype flow) · Row B: A5–A8, More hub, A10–A13, empty Orders state |

Variables: `Color` (22 colours, mode Light) and `Spacing & Radius` (8 spacing + 5 radius). Text styles: 10 (Poppins). Effect styles: Elevation/Card, Elevation/Sheet. Each colour variable's description names its key in `mobile/src/theme/colors.ts`.

## Still placeholders

- **Food and restaurant photos** are labelled placeholders ("Photo: …"). Replace with real, licensed photos the team takes or buys.
- **Merchant number** shows `5 xxx xxx`. The real public merchant number is entered by each restaurant in A10 settings; never put PINs, passwords or API keys in designs or code.
- Phone numbers, names and order data are fictional demo data.
