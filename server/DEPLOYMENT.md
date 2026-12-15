# Public API deployment

The mobile app can reach the API from any internet-connected phone after the API is deployed at a public HTTPS address. A LAN address such as `192.168.x.x` only works on the same Wi-Fi.

## Before deployment

1. Create a managed MongoDB database and copy its connection string. Configure database network access so the API host can connect; use a database user with access only to this app's database.
2. Choose a Node.js host that supports a long-running web service. Set its project/root directory to `server`, install with `npm ci`, and start with `npm start`.
3. Set the environment variables listed in [`.env.example`](.env.example) in the host dashboard. Set `NODE_ENV=production`, use the hosted MongoDB URI, and generate a unique random `JWT_ACCESS_SECRET` with at least 32 characters. Never commit `.env` or real credentials.
4. Set `UPLOAD_DIR` to a persistent mounted directory, or implement and configure an object-storage adapter before relying on uploaded menu images. The current local adapter writes to disk; temporary host filesystems can lose those images during restarts or redeploys.
5. Wait for the deployment, then open `https://YOUR_API_HOST/api/v1/health`. A healthy response reports `status: "ok"` and `db: "up"`.
6. Set `EXPO_PUBLIC_API_URL=https://YOUR_API_HOST` in the Expo build environment. Keep the value free of `/api/v1`; the app adds that path itself. Restart Expo for local development, or create a new app build/update for a distributed app.

`HOST` defaults to `0.0.0.0` so the server accepts connections through the host's network interface. `PORT` is read from the environment so hosting platforms can assign it. Native mobile requests do not depend on browser CORS, but set `CORS_ORIGINS` to the exact web app origins if the web client is used; avoid `*` in production.

Do not run `npm run seed` against a database containing data: the seed script replaces existing records. Create or promote the first administrator using the documented admin workflow after deployment.

## Local network testing

For a phone on the same Wi-Fi, run the API on the development computer, allow its port through the computer firewall, and set the mobile `.env` value to the computer's LAN IP, for example `EXPO_PUBLIC_API_URL=http://192.168.1.20:4000`. This is a development-only setup; it does not make the server available over cellular or other Wi-Fi networks.
