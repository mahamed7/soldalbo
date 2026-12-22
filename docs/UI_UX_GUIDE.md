# UI_UX_GUIDE.md — SoDalbo design system & screen specification

> Owner: **Main Agent**. Status: **DRAFT — awaiting approval.**
> Tokens here are implemented once in `mobile/src/theme/*` (Main Agent). Components never hardcode colors, sizes or fonts.
> The Figma file (phase D1) mirrors this document exactly.

---

## 1. Brand

- **Personality:** warm, trustworthy, local, fast. Premium but not flashy.
- **Logo (concept):** wordmark "sodalbo" in Poppins Bold, lowercase, orange; the dot of a stylized bowl/steam mark above the "a". App icon: white bowl mark on orange `#F47B35`.
- **Photography:** real, warm-toned close-ups of Somali dishes (bariis, suqaar, canjeero, sambuusa, shaah) and bright restaurant interiors. 16:9 for restaurant covers, 1:1 for food. Rounded corners always. Never stock images of food unfamiliar to the market as hero images.
- **Tone of copy:** short, friendly, plain English (Somali localization is a stretch goal; keep all strings in one place per screen to ease it later).

## 2. Color tokens (`theme/colors.ts`)

| Token | Hex | Use |
|---|---|---|
| `primary` | `#F47B35` | Brand, primary button fill, active tab, selected chips, icons |
| `primaryPressed` | `#DB6421` | Pressed state of primary |
| `primaryText` | `#B84E14` | Orange **text** on light backgrounds (links, prices emphasis) — AA compliant (see D-15) |
| `primarySoft` | `#FEF1E9` | Tinted backgrounds, selected card fill, badges |
| `charcoal` | `#252525` | Headings, primary text, dark buttons, admin header |
| `textSecondary` | `#6B6B6B` | Body secondary, meta |
| `textMuted` | `#9A9A9A` | Placeholders, disabled text |
| `background` | `#FAFAF8` | App background |
| `surface` | `#FFFFFF` | Cards, sheets, inputs |
| `border` | `#ECEAE6` | Dividers, input borders |
| `success` / `successSoft` | `#1F9D61` / `#E8F6EF` | Completed, payment confirmed |
| `error` / `errorSoft` | `#E5484D` / `#FDECEC` | Cancelled, rejected, errors |
| `warning` / `warningSoft` | `#D98B00` / `#FFF5E0` | Pending, awaiting verification |
| `info` / `infoSoft` | `#2F6FED` / `#EAF1FE` | Accepted |
| `violet` / `violetSoft` | `#7A5AF8` / `#F1EDFF` | Ready / out for delivery |
| `overlay` | `rgba(37,37,37,0.5)` | Modal backdrop |

Text on `primary` fill: white `#FFFFFF`, SemiBold 16. Text on soft fills uses the strong color of the same family.

## 3. Typography (`theme/typography.ts`) — Poppins

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 28 / 36 | Bold 700 | Welcome headline, dashboard revenue |
| `h1` | 24 / 32 | SemiBold 600 | Screen titles |
| `h2` | 20 / 28 | SemiBold 600 | Section headers, restaurant name |
| `h3` | 17 / 24 | SemiBold 600 | Card titles |
| `body` | 15 / 22 | Regular 400 | Default text |
| `bodyMedium` | 15 / 22 | Medium 500 | Emphasis, list titles |
| `caption` | 13 / 18 | Regular 400 | Meta, helper text |
| `label` | 12 / 16 | Medium 500 | Badges, tab labels, overlines |
| `button` | 16 / 24 | SemiBold 600 | Buttons |
| `price` | 16 / 24 | SemiBold 600 | Prices (charcoal; offers use `primaryText` + struck-through `compareAt` in `textMuted`) |

Respect system font scaling up to 1.3×; layouts must not clip.

## 4. Spacing, radius, elevation

- Spacing scale (4-pt): `xxs 4 · xs 8 · sm 12 · md 16 · lg 20 · xl 24 · xxl 32 · xxxl 40`.
- Screen horizontal padding: **20**. Gap between sections: **24**. Gap between cards in a list: **12**.
- Radius: `sm 8` (chips, small images) · `md 12` (inputs, buttons) · `lg 16` (cards) · `xl 24` (bottom sheets, hero images) · `pill 999`.
- Elevation: `card` → shadow `0 4 12 rgba(37,37,37,0.06)`, Android `elevation: 2`. `sheet` → `0 -4 24 rgba(37,37,37,0.10)`, `elevation: 8`. Max two elevation levels on a screen.
- Touch targets ≥ **48 × 48 dp**. Icons 20/24 dp (Ionicons, outline style; filled for active tab).

## 5. Components (built by Subagent 1 in `components/ui`; admin-specific by Subagent 4)

| Component | Spec |
|---|---|
| **Button** | Variants: `primary` (orange fill, white text), `secondary` (charcoal fill, white), `outline` (1.5 px border `border`, charcoal text), `ghost` (text `primaryText`), `danger` (error fill). Sizes: `lg` 52 h (default, full width), `md` 44 h, `sm` 36 h. States: pressed (darken), disabled (40 % opacity), loading (spinner replaces label, width fixed). Optional left icon. |
| **TextField** | 52 h, radius 12, `surface` fill, 1 px `border`; focus border `primary` 1.5 px; error border `error` + caption below; label above (label token); helper text below. Variants: `PasswordField` (eye toggle), `PhoneField` (fixed `+252` prefix chip), multiline (min 96 h). |
| **SearchBar** | 48 h, pill radius, `surface`, search icon left, clear button right. |
| **Chip / CategoryPill** | 36 h pill; default `surface` + border; selected `primarySoft` fill, `primary` border and `primaryText` label (readable contrast, D-15). Horizontal scroll rows with 8 gap. |
| **RestaurantCard** | Full-width card, cover 16:9 radius 16 top; overlay availability badge top-left ("Open" success / "Closed" error-soft); logo avatar 40 overlapping bottom-left; body: name (h3), cuisines (caption), meta row: ★ 4.6 (128) · 20–30 min · icons for Pickup/Delivery. Closed restaurants: image desaturated 60 %. |
| **RestaurantCardCompact** | 240 w horizontal card for Featured carousel. |
| **FoodCard** | 160 w vertical card for Popular/Offers: 1:1 image radius 12, name (bodyMedium, 2 lines), restaurant (caption), price + round `+` button 32 (primary). Offer: "-20 %" badge top-left. |
| **FoodRow** | Menu list row: text left (name, 2-line description, price), 88×88 image right with `+` button overlapping bottom-right. Unavailable: 50 % opacity, "Unavailable" label, no `+`. |
| **QuantityStepper** | `–` value `+`, 40 h, pill, buttons 40×40; min 1 (cart: `–` at 1 becomes trash icon), max 50. |
| **CartItemRow** | 64 image, name, instructions (caption italic), price, stepper; swipe-left or trash to remove (with undo toast). |
| **StatusBadge** | Pill 24 h, `label` token, soft background + strong text + 6 px dot. Mapping in §6. |
| **PaymentBadge** | Same shape; mapping in §6. Method logos as text badges "ZAAD", "eDahab", "Cash" (no third-party logos unless owner provides licensed assets). |
| **OrderTimeline** | Vertical stepper: completed steps `success` filled circle + check, current step `primary` ring with pulse, upcoming `border` outline; each step shows title + time. Rejected/cancelled: timeline stops with red ✕ step and reason. |
| **OrderCard** | Restaurant logo, name, order number, date, item count, total, StatusBadge; active orders show progress bar. |
| **Pressable** | Use `components/ui/Pressable` when `style` is `({ pressed }) => ...`: NativeWind drops function styles on React Native's own Pressable, so the element loses its background and layout on phones. |
| **StatCard** (admin) | Icon in soft circle, value (h1), label (caption), optional one-line note. 2×2 grid, all four cards the same size. |
| **SalesChart** (admin) | 7 vertical bars (react-native-svg), today highlighted `primary`, others `primarySoft`; tap bar → tooltip with orders + revenue. |
| **AdminOrderCard** | Order number + elapsed time ("4 min ago", turns `warning` after 10 min pending), customer name, items summary ("2× Bariis, 1× Shaah"), total, fulfillment icon, StatusBadge + PaymentBadge; pending cards have inline **Reject** (outline) / **Accept** (primary) buttons. |
| **StatusUpdateSheet** (admin) | Bottom sheet with only the valid next statuses as large buttons; cancel requires reason. |
| **ConfirmDialog** | Centered modal, radius 24, title, message, two buttons (outline + primary/danger). Used for: reject order, cancel order, delete menu item, confirm/reject payment, logout. |
| **Toast** | Bottom, charcoal fill, white text, 3 s; success variant has green check icon. |
| **EmptyState** | Illustration (simple line icon in `primarySoft` circle 96), title (h3), message (caption), optional action button. |
| **LoadingState** | Skeleton blocks matching the final layout (shimmer), never a bare spinner for lists. Buttons use inline spinner. |
| **ErrorState** | Icon in `errorSoft` circle, message, **Try again** button. |
| **AppHeader** | 56 h, back chevron, centered title (h3), optional right action. Admin variant: charcoal background, white text. |
| **Bottom navigation** | 64 h + safe area, `surface`, top border; 4 items icon + label; active = `primary` filled icon + label. The cart is not a tab: it is a floating "View cart" bar (see §7). |

## 6. Status mapping

| Order status | Customer label | Badge colors |
|---|---|---|
| pending | Waiting for restaurant | warning |
| accepted | Accepted | info |
| preparing | Preparing | primarySoft / primaryText |
| ready_for_pickup | Ready for pickup | violet |
| out_for_delivery | Out for delivery | violet |
| completed | Completed | success |
| rejected | Rejected | error |
| cancelled | Cancelled | error |

| Payment status | Label | Colors |
|---|---|---|
| pending (zaad/edahab) | Payment needed | warning |
| pending (cash) | Pay on pickup / delivery | neutral (`border` bg, `textSecondary`) |
| submitted | Awaiting verification | warning |
| confirmed | Paid | success |
| rejected | Payment rejected | error |
| refunded | Refunded | neutral |

Timeline steps shown to the customer: **Placed (pending) → Accepted → Preparing → Ready for pickup / Out for delivery → Completed**.

## 7. Customer Portal screens

Bottom tabs: **Explore · Orders · Profile** (Ionicons `compass`, `receipt`, `person`). When the cart has items, a floating **View cart bar** (charcoal, 56 h, "3 items · $11.50 · View cart") sits above the tab bar on Home, Explore, Restaurant and Food screens.

| # | Screen | Key content |
|---|---|---|
| C1 | **Welcome** | Full-bleed food photo with dark gradient, logo, headline "Borama's favourite meals, ready when you are", buttons **Log in** (primary) / **Create account** (outline, white), small link "Restaurant admin? Sign in here" → A1 |
| C2 | **Login** | Back, title "Welcome back", Phone or email, Password, "Forgot password?" link, **Log in**, footer "New here? Create account" |
| C3 | **Register** | Full name, Phone (+252), Email (optional), Password (with strength hint), Confirm password, terms caption, **Create account** |
| C4 | **Forgot password** | Phone or email → **Send code**; step 2 (C4b Reset): 6-digit code boxes, new password, confirm, **Reset password**; success toast → Login |
| C5 | *Removed* | Merged into Explore (22 December 2026): both pages listed the same restaurants and dishes. |
| C6 | **Explore** | The landing page. Title with notification bell, SearchBar, Restaurants / Dishes switch (dishes have a quick **+** to add to the cart), filter chips: All · Open now · Pickup · Delivery, cuisine pills, results count, RestaurantCard list; search results split "Restaurants" / "Dishes"; empty state "No restaurants match your search" + Clear filters |
| C7 | **Restaurant details** | Collapsible 16:9 cover with back/share buttons, logo, name, cuisines, ★ rating, open status + today's hours ("Open · closes 10:30 PM"), info row (prep time, pickup/delivery, delivery fee, min order); description (expandable); sticky category tabs; FoodRow list grouped by category; Closed state: banner "Closed now — opens 7:00 AM", add buttons disabled |
| C8 | **Food details** | 1:1 hero image (bottom sheet style over image), name (h1), restaurant link, description, price (offer shows struck original), Special instructions field (optional, 200 chars), sticky bottom: QuantityStepper + **Add to cart · $10.00**. Dishes from other restaurants stay in the cart |
| C9 | **Cart** | One section per restaurant: header (logo + name), CartItemRows with a tick box (only ticked dishes are ordered, the rest stay in the cart), "Add more items" link, note field, Subtotal, min-order / closed warnings and its own **Continue to checkout · $11.50**, because each restaurant gets its own order. "Order from another restaurant" link; empty state "Your cart is empty" + Browse restaurants |
| C10 | **Checkout** | Sections as cards: 1) **Contact** (name, phone — prefilled, editable); 2) **How do you want it?** segmented: Pickup / Delivery (disabled option shows "Not offered"); pickup shows restaurant address + landmark; delivery shows saved address selector + "Add new address" + restaurant delivery note; 3) **Payment** radio cards: ZAAD, eDahab, Cash (only enabled methods) with helper text "You'll pay the restaurant's ZAAD merchant number after placing the order"; 4) **Order summary** collapsible items, subtotal, delivery fee, **Total**; sticky **Place order · $12.50** |
| C11 | **Order confirmation** | Success check animation, "Order placed!", order number SD-261206-0042, restaurant, ETA text; **For ZAAD/eDahab:** payment instruction card: "Send **$12.50** via ZAAD to merchant **5 xxx xxx**, then enter your transaction reference" + fields (Transaction reference, Phone you paid from) + **Submit payment reference** + "I'll do it later"; **Cash:** "Pay $12.50 in cash on pickup/delivery"; buttons **Track order** / **Back to your cart** (when other restaurants are still in it) / Back to home |
| C12 | **Order tracking** | Header with order number, StatusBadge, OrderTimeline with timestamps, ETA card, restaurant contact row (call button `tel:`), fulfillment info, items + totals, **Payment card** (method, PaymentBadge, reference, rejection reason + resubmit form when rejected), Cancel order (only pending), rating stars after completion |
| C13 | **Orders tab** | Segmented: Active / Past; OrderCards; empty states ("No active orders" + Browse) |
| C14 | **Profile** | Avatar initials, name, phone, email; list: Edit profile, Saved addresses, Order history, Change password, Help (static contact), **Log out** (ConfirmDialog) |
| C15 | **Edit profile** | Name, phone, email, Save |
| C16 | **Saved addresses** | Address cards (label, district, landmark, Default badge), edit/delete, **Add address** → C17 form (Label chips Home/Work/Other, District picker with Borama districts, Street, Landmark, Notes, Set as default) |

## 8. Admin Portal screens

Dashboard-style navigation for mobile: charcoal **AppHeader** with restaurant name + open/closed switch pill; bottom tabs **Dashboard · Orders · Menu · More** (`grid`, `receipt`, `restaurant`, `menu`). Orders tab shows a red count badge for pending orders. "More" is a list hub: Payments, Restaurant settings, Customers, Profile, Log out.

| # | Screen | Key content |
|---|---|---|
| A1 | **Admin login** | Charcoal background, logo + "Restaurant Portal" overline, white card with Phone or email, Password, **Sign in** (primary), "Back to customer app" link |
| A2 | **Dashboard** | "Welcome back, Hassan" + restaurant name + Open toggle; 2×2 StatCards: Today's orders, Today's revenue, Pending, Completed; **Quick actions** row: New orders, Add menu item, Payments to verify (with count), Restaurant status; **Sales overview** 7-day SalesChart; **Recent orders** (5 AdminOrderCards) + "View all" |
| A3 | **Orders** | Status filter chips with counts: Active · Pending · Accepted · Preparing · Ready · Completed · Cancelled; search by order number/phone; AdminOrderCard list; pull to refresh; polling every 20 s; empty state "No pending orders right now" |
| A4 | **Order details** | Order number, placed time, StatusBadge; Customer card (name, phone with call button, fulfillment + address/landmark); Items list (qty × name, instructions highlighted in `warningSoft`, line totals), totals; Payment card (method, PaymentBadge, reference, payer phone, **Confirm** / **Reject** when submitted); Timeline; sticky action bar by status: pending → **Reject** / **Accept** (accept opens sheet with ETA chips 10/15/20/30/45 min); accepted → **Start preparing**; preparing → **Ready for pickup** or **Out for delivery**; ready/out → **Mark completed** (cash: ConfirmDialog "Confirm $12.50 cash received?"; mobile money not confirmed: button disabled with hint "Confirm payment first"); secondary "Cancel order" (reason required) |
| A5 | **Menu** | Category tabs + "Manage categories", search, MenuItemRow (image, name, price, availability Switch inline, edit), FAB **+ Add item**; empty state per category |
| A6 | **Add / Edit item** | Image picker (tap to upload, 1:1 crop, progress), Name, Description, Price ($), Original price (optional, "shows as special offer"), Category select, Available switch, **Save**; edit mode adds **Delete item** (danger, ConfirmDialog) |
| A7 | **Manage categories** | Reorderable list (up/down buttons), rename, delete (blocked if has items), add |
| A8 | **Payments** | Tabs: To verify (submitted) · All; filters method/status/date; PaymentRow (order number, customer, method, amount, reference, PaymentBadge, time) |
| A9 | **Payment details** | Amount, method, reference (copy button), payer phone, order link, attempts history, guidance box "Check your ZAAD/eDahab merchant account for this reference before confirming. Confirming is a manual check; the app does not verify payments automatically.", **Reject** (reason) / **Confirm payment**; refunded flow for cancelled orders |
| A10 | **Restaurant settings** | Sections: Profile (cover, logo, name, description, cuisines), Contact (phone, email, address/landmark), Opening hours (HoursEditor: 7 rows with switch + open/close time pickers), Availability (Accepting orders switch), Fulfillment (pickup switch, delivery switch, delivery fee, min order, delivery area note, avg prep time), Payment methods (ZAAD switch + merchant number, eDahab switch + merchant number, Cash switch) |
| A11 | **Customers** | Search, CustomerRow (initials, name, phone, orders count, total spent, last order) |
| A12 | **Customer details** | Contact card with call button, stats, order history list |
| A13 | **Admin profile** | Name, phone, email, change password, Log out |

## 9. Shared states (every data screen must design all four)

| State | Pattern |
|---|---|
| Loading | Skeleton of the final layout |
| Empty | EmptyState with a clear next action |
| Error | ErrorState with Try again; offline banner "You're offline" (charcoal) on top |
| Success | Toast for actions; success screens for order placement |

Forms: inline validation on blur, submit button disabled while submitting, server errors mapped to fields, keyboard-avoiding scroll.

## 10. Prototype flows (Figma)

**Customer:** C1 Welcome → C2 Login → C6 Explore → C7 Restaurant (Barwaaqo Kitchen) → C8 Food (Bariis iskukaris) → *Add to cart* → C9 Cart → C10 Checkout (Delivery + ZAAD) → C11 Confirmation (submit reference) → C12 Tracking (Preparing).

**Admin:** A1 Login → A2 Dashboard → A3 Orders (Pending) → A4 Order details → *Accept* (ETA sheet) → A4 status Accepted → *Start preparing* → *Out for delivery* → *Confirm payment* (A9) → *Mark completed* → A4 Completed state.

Both prototypes use the **same order** (SD-261206-0042, Amina Yusuf, 2× Bariis iskukaris + 1× Fresh mango juice, delivery to Sheikh Osman, ZAAD) so the defense demo tells one story from both sides.

## 11. Figma file structure (phase D1)

The owner's Figma account is on the Starter plan (3 pages max), so the planned 8 pages were merged into 3:

```
📄 01 Design System    cover, foundations (colors, type, spacing, radius, elevation, icons) and all components
📄 02 Customer Portal  C1–C17 (360×800) + states; the customer prototype starts at C1
📄 03 Admin Portal     A1–A13 (360×800) + states; the admin prototype starts at A1
```

Responsive checks (360×640 and 412×915) are not drawn yet; do them in code with the device preview. Links: `design/prototype-links.md`.

## 12. Accessibility & responsiveness

- Base frame 360×800 dp; test 320 w and 412 w. Use flex, never fixed screen heights; cards are full-width minus padding.
- Contrast: body text ≥ 4.5:1. See D-15 for orange button text.
- Every icon-only button has an `accessibilityLabel`. Status is never color-only (badge has text).
- Android back button behaves like the header back; bottom sheets close on back.
