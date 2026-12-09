# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Production build (BUG000314)

Verify the HTTPS backend API base URL (including `/api`) from the deployment
configuration. Verify backend `FRONTEND_ORIGIN` matches the portal origin and
that the Google OAuth client allows that origin. Do not guess these values.

Copy `.env.production.example` to ignored `.env.production.local` and fill both
values. Vite also reads `.env.local` during builds; production values must be
explicit. Shell `VITE_*` variables take precedence over files, so check the build
shell for stale overrides. Never put secrets in `VITE_*` values; they are public.

Run `node --test tests/loginConfiguration.test.js tests/buildEnvironment.integration.test.js`, then `npm run build`.
Every deployment build validates the effective API URL and Google client ID. Localhost,
loopback, HTTP, missing and malformed configuration will fail before bundling.
Local development remains `npm run dev` with the existing `.env.local`.

Before delivery, inspect generated JavaScript for the verified API URL and ensure
no local API destination is present. Record `git rev-parse HEAD`, `git diff`
(if uncommitted), and SHA-256 checksums of the output. Archive the previous live
artifact before a separately authorized deployment. After deployment verify the
browser requests the HTTPS backend and test affected live and training accounts.
If verification fails, restore that previous artifact and investigate logs.
A successful build alone does not mean the live login bug is resolved.
## Local development build

Run `npm run build:local` to generate `dist/` with the API fixed to
`http://localhost:81/api`. This explicit local mode overrides `VITE_API_URL`
for the bundle; `.env.local` still supplies the Google OAuth client ID.
Serve the output with `npm run preview -- --port 5173` and keep the local
backend running on port 81. This replaces the existing `dist/` output.
Use `npm run build` with verified production environment values for deployment.
