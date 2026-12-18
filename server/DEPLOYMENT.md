# Public API deployment

The mobile app can reach the API from any internet-connected phone after the API is deployed at a public HTTPS address. A LAN address such as `192.168.x.x` only works on the same Wi-Fi.

## Render and the APK (our setup)

**Server**, from [`render.yaml`](../render.yaml):

1. Push the code to GitHub. Sign in at https://render.com with GitHub and choose **New > Blueprint** and this repository.
2. Paste the Atlas address into `MONGODB_URI`. Render makes its own `JWT_ACCESS_SECRET`.
3. In the new service open **Connect > Outbound** and add those address ranges under **Network Access** in Atlas. The server cannot start before this.
4. Open `https://<service>.onrender.com/api/v1/health`. It must show `"db":"up"`.
5. Look at one request from a phone in the Render log. The address at the start of the line must be the phone's public address. If it is not, raise `TRUST_PROXY` one step at a time, or everyone shares one rate limit.

The free server sleeps after 15 minutes without visitors and needs about a minute to wake. Open the health address a few minutes before a demo.

**APK**: put the real server address in [`mobile/eas.json`](../mobile/eas.json), then in `mobile`:

```powershell
eas build -p android --profile preview
```

Expo gives a link that installs the app on any Android phone. The APK keeps its server address, so a new address needs a new build.

**Payments:** the online server starts with `PAYMENT_PROVIDER=manual`. For the Milestone 3 demo set `sifalopay`, `SIFALO_MODE=staging` and the staging keys in the Render dashboard.

## Before deployment (any host)

1. Create a managed MongoDB database and copy its connection string. Configure database network access so the API host can connect; use a database user with access only to this app's database.
2. Choose a Node.js host that supports a long-running web service. Set its project/root directory to `server`, install with `npm ci`, and start with `npm start`.
3. Set the environment variables listed in [`.env.example`](.env.example) in the host dashboard. Set `NODE_ENV=production`, use the hosted MongoDB URI, and generate a unique random `JWT_ACCESS_SECRET` with at least 32 characters. Never commit `.env` or real credentials.
4. Keep `STORAGE=database`: photos are saved in MongoDB, so a host without a permanent disk does not lose them. With `STORAGE=disk`, `UPLOAD_DIR` must be a permanent folder.
5. Wait for the deployment, then open `https://YOUR_API_HOST/api/v1/health`. A healthy response reports `status: "ok"` and `db: "up"`.
6. Set `EXPO_PUBLIC_API_URL=https://YOUR_API_HOST` in the Expo build environment. Keep the value free of `/api/v1`; the app adds that path itself. Restart Expo for local development, or create a new app build/update for a distributed app. A release build without a public `https` address shows a "not set up" screen instead of trying to connect.

`HOST` defaults to `0.0.0.0` so the server accepts connections through the host's network interface. `PORT` is read from the environment so hosting platforms can assign it. Native mobile requests do not depend on browser CORS, but set `CORS_ORIGINS` to the exact web app origins if the web client is used; avoid `*` in production.

Do not run `npm run seed` against a database containing data: the seed script replaces existing records. Create or promote the first administrator using the documented admin workflow after deployment.

## Local network testing

For a phone on the same Wi-Fi, run the API on the development computer, allow its port through the computer firewall, and leave `EXPO_PUBLIC_API_URL` empty in the mobile `.env`: the app then uses port 4000 on the computer that runs Expo. Set an address only when the API runs somewhere else. This is a development-only setup; it does not make the server available over cellular or other Wi-Fi networks.
