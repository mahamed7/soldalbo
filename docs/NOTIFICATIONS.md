# Notifications

Added 18 December 2026.

## What users get

| Who | When |
|---|---|
| Restaurant admins | A new order · the customer cancels · a payment reference to check · a SifaloPay payment that needs checking or was paid in the app |
| Customer | The restaurant accepts, prepares, finishes, rejects or cancels the order · the payment is received, not accepted or refunded |

Each user has a **bell** with the number of unread notifications: on the customer Home screen, and on the admin Dashboard. It opens the list. Tapping a notification marks it read and opens the order. **Mark all read** clears the count.

While the app is open, it checks every 20 seconds. A new notification then:
- **on a phone** (Expo Go or an installed app): shows as a normal phone notification. Tapping it opens the order. The app asks for permission once, after login.
- **in a browser**: shows as a message at the bottom of the screen, with a **View** button.

The order and payment screens also refresh at once when a notification arrives.

## How it works

- `server/src/services/notification.service.js` writes a notification when an order or payment changes. It is written right after the action answers, so it never slows it down. A failure is only logged.
- Model `Notification`. A customer's notifications belong to them; the admins of a restaurant share one list. Each is deleted after 30 days.
- `GET /api/v1/notifications` → `{ notifications, unread }` (the newest 30). `POST /api/v1/notifications/read` with `{ ids }`, or `{}` for all → `{ unread }`. Both need a login. Each user only ever sees their own, or their restaurant's.
- App: `src/hooks/useNotifications.ts`, `src/components/NotificationAlerts.tsx` (alerts and taps), `NotificationBell.tsx`, `NotificationsScreen.tsx`.

## Limits

- Notifications arrive only while the app is open, or just after it went to the background. A phone notification when the app is **fully closed** needs push notifications. On Android, Expo Go cannot receive those since SDK 53. They need an installed build of the app (EAS), Firebase keys and an Expo account. The server would then also send each notification to the Expo push service. The list behind the bell works either way.
- Up to 20 seconds of delay, because the app asks the server rather than the server telling the app.
