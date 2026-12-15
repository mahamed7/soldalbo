# SoDalbo screen-by-screen UI/UX audit

This audit tracks visual review separately from functional acceptance. A screen can only be marked **Tested and approved** after its rendered layout has been inspected at phone sizes and its visible interactions and relevant workflow have been exercised. Source review, typecheck, and component tests alone do not qualify.

## Review criteria

For each route, record findings for layout/spacing, hierarchy/typography, colors/components, navigation, responsiveness (including keyboard and scrolling), loading/empty/error states, and preserved functionality. Capture specific findings and verification evidence in the notes column. Use these statuses: **Not reviewed**, **Reviewed**, **Improvements required**, **Implemented**, **Tested and approved**.

## Customer and authentication screens

| Route | Findings / changes / evidence | Status |
| --- | --- | --- |
| `app/index.tsx` | Signed-out start opens Welcome. Restoring a saved session needs a phone: the web build keeps the session in memory only. | Reviewed |
| `app/(auth)/welcome.tsx` | New brand panel with dish tiles; shorter on small phones so every action fits. Log in, Create account and admin links opened. | Tested and approved |
| `app/(auth)/login.tsx` | Empty and wrong-password errors, successful login and the register/forgot links exercised. | Tested and approved |
| `app/(auth)/register.tsx` | All inline errors, duplicate phone and a new account exercised; lands on Home with the customer's name. | Tested and approved |
| `app/(auth)/admin-login.tsx` | Empty submit, a customer account being refused, admin sign-in and the back link exercised. | Tested and approved |
| `app/(auth)/forgot-password.tsx` | Aligned with the other sign-in forms and reworded. Sends to the reset screen. | Tested and approved |
| `app/(auth)/reset-password.tsx` | Reworded. Wrong code refused, right code accepted, login with the new password works. The code came from the development log: real SMS/email delivery is not connected. | Tested and approved |
| `app/(customer)/(tabs)/home.tsx` | Dish and cover placeholders replaced with food icons. Search opens Explore; greeting and cards checked. | Tested and approved |
| `app/(customer)/(tabs)/explore.tsx` | Search results, no-results state and offline view with saved data checked. | Tested and approved |
| `app/(customer)/restaurant/[id].tsx` | Cut-off tile removed, fulfilment shown as text, closed state stated once. Add to cart, loading and server-error states checked. | Tested and approved |
| `app/(customer)/food/[id].tsx` | Shorter header when there is no photo. Instructions, add to cart, loading and missing-dish states checked. | Tested and approved |
| `app/(customer)/cart.tsx` | Instructions appear on the row; note, empty and closed-restaurant states checked; higher-contrast hints. | Tested and approved |
| `app/(customer)/checkout.tsx` | Delivery note reads as full sentences. Delivery and pickup orders placed with ZAAD, eDahab and cash. | Tested and approved |
| `app/(customer)/order/confirmation/[id].tsx` | Wallet and cash versions checked; reference sent from here; Track order works. | Tested and approved |
| `app/(customer)/order/[id].tsx` | Payment comes first when money is due; calmer timeline; long restaurant names wrap. Reference, cancel, live status changes, rating and not-found checked. | Tested and approved |
| `app/(customer)/(tabs)/orders.tsx` | Active list and offline state checked. Pull-to-refresh needs a phone. | Tested and approved |
| `app/(customer)/(tabs)/profile.tsx` | Help is now a working row. Links and log out (with confirmation) checked. | Tested and approved |
| `app/(customer)/profile/edit.tsx` | Name change saved and shown on Profile. Saving now returns safely even without a previous screen. | Tested and approved |
| `app/(customer)/profile/password.tsx` | Wrong current password refused; change saved and login with it works. Safe return after saving. | Tested and approved |
| `app/(customer)/profile/addresses.tsx` | Edit, set as default, delete with confirmation and offline state checked. | Tested and approved |
| `app/(customer)/profile/address-form.tsx` | All districts visible without sideways scrolling. Validation, add and edit checked against the database. | Tested and approved |

## Restaurant-admin screens

| Route | Findings / changes / evidence | Status |
| --- | --- | --- |
| `app/(admin)/(tabs)/dashboard.tsx` | Two-by-two quick actions, clearer new-order notice. Accepting-orders switch turned off and on. | Tested and approved |
| `app/(admin)/(tabs)/order-queue.tsx` | Card rebuilt so buttons are no longer nested. Accept with ready time done; reject with a reason submitted. | Tested and approved |
| `app/(admin)/orders/[id].tsx` | Payment shown as label/value rows; order number stays on one line. Status moved on to Out for delivery. | Tested and approved |
| `app/(admin)/(tabs)/menu.tsx` | Items grouped in cards. Search and availability switch checked. Very long names still shorten at 320 px. | Tested and approved |
| `app/(admin)/menu/new.tsx` | New photo drop area. Validation, photo upload and save checked. Fixed: photo upload failed in the web version. | Tested and approved |
| `app/(admin)/menu/[id].tsx` | Price edit saved; delete with confirmation removes the item. | Tested and approved |
| `app/(admin)/menu/categories.tsx` | Add, rename and delete checked. Moving a category up and down checked. | Tested and approved |
| `app/(admin)/payments/index.tsx` | Method chips fit; badges match the order. List to detail checked. | Tested and approved |
| `app/(admin)/payments/[id].tsx` | Confirm and reject with a reason and Mark refunded all exercised. | Tested and approved |
| `app/(admin)/restaurant.tsx` | Section chips jump to each part. Profile, hours, fulfilment and payment saves checked and restored. Logo upload saved; the cover uses the same uploader. | Tested and approved |
| `app/(admin)/customers/index.tsx` | Names and details wrap. Layout and search checked. | Tested and approved |
| `app/(admin)/customers/[id].tsx` | Short date and clearer totals. Layout and order history checked. Long emails shorten at 320 px. | Tested and approved |
| `app/(admin)/account.tsx` | Name save and log out checked. Admin password change checked. | Tested and approved |
| `app/(admin)/(tabs)/more.tsx` | Rows inset; layout checked at all three sizes. | Tested and approved |

## Development screen

| Route | Findings / changes / evidence | Status |
| --- | --- | --- |
| `app/dev/components.tsx` | Development only. Renders with the updated shared components. | Reviewed |

## Navigation and layout files

These are not standalone screens, but are included because they control safe areas, headers, route transitions, and tab navigation.

| File | Findings / changes / evidence | Status |
| --- | --- | --- |
| `app/_layout.tsx` | Signed-out access to customer and admin routes is redirected. | Reviewed |
| `app/(auth)/_layout.tsx` | Moves between sign-in screens checked. | Reviewed |
| `app/(customer)/_layout.tsx` | Blocked after log out. | Reviewed |
| `app/(customer)/(tabs)/_layout.tsx` | Tabs render at all three sizes. | Reviewed |
| `app/(admin)/_layout.tsx` | Blocked after log out; customers cannot enter. | Reviewed |
| `app/(admin)/(tabs)/_layout.tsx` | Tab bar height now follows the phone's safe area; not seen on a phone yet. | Implemented |

## How this was checked (15-16 December 2026)

Every screen was rendered in the running web version (Chrome) against a separate local review database, at 390x844, 320x640 and 430x932, and the listed actions were carried out through the interface. **Tested and approved** covers layout, spacing, typography, colors, components, navigation, responsiveness, functionality and visual finish in that version. It does not cover a physical phone.

## Summary

- Discovered: **36 screen routes** and **6 navigation/layout files**.
- Tested and approved: **34** screens. Reviewed only: **2** (app entry, development gallery).
- Not verified anywhere: Android/iOS rendering, the on-screen keyboard, pull-to-refresh, phone dialer, session restore after closing the app, real SMS/email delivery.
- Still open: there are no real food photos, so dishes and covers show icons until restaurants upload some.
