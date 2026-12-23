# Member 3: use abdihamid-branch

- Student ID: 19339
- GitHub username: ahamidosmn
- Role: Backend API
- In the Milestone 2 demo I present:

## Files I can explain
- `server/src/middleware/authenticate.js`: checks the Bearer access token and identifies the signed-in user before a protected request continues.
- `server/src/routes/index.js`: mounts the API route groups and adds authentication, role checks, and database checks to protected routes.
- `server/src/routes/admin/index.js`: protects every admin route and applies the admin role and restaurant scope.
- `mobile/src/api/client.ts`: converts network failures into an offline app error and prevents the phone app from crashing when the server cannot answer.
- `mobile/src/components/customer/OfflineBanner.tsx`: shows the saved-data offline banner with a prompt to refresh when the connection returns.

## My answers

### What happens when a request has no token? Which file decides that?
The request reaches `server/src/middleware/authenticate.js`, which reads the `Authorization` header. If there is no `Bearer` token, it throws an unauthenticated `401` error before the route handler runs. The route is protected because the route file places `authenticate` before the requested route handler.

### What is the difference between 401 and 403?
`401 Unauthorized` means the request is not authenticated or its token is missing, expired, or invalid. `403 Forbidden` means the user is authenticated, but their account role or permissions do not allow that action.

### What does the phone show when the server is off, and why does the app not crash?
The phone shows the `You're offline` banner with the message that saved information may be out of date and asks the user to pull down to refresh. The API client catches Axios network errors and creates a network `AppError` instead of letting the request throw an unhandled failure, so the UI can render a clear offline state.
