# Rezide MIS dashboard

Next.js dashboard for the Rezide MIS reports. It reads everything from the MIS API
(`rezide_mis_service`); it has no database of its own.

Built one module at a time, as each is approved. Current modules:

- **Users**: people, logins, plan (free/paid), new users by month, sign-up completion, who logged in.
- **Firms & teams**: firm list with plan, each firm's team in reporting order, and each person's numbers.

## Run locally

1. Start MIS: in `rezide_mis_service`, run `npm run dev` (port 3002).
2. Copy `.env.example` to `.env.local`.
3. Get a test login: in `rezide_mis_service`, run `npm run dev:dashboard-token` (admin, all firms),
   or `npm run dev:dashboard-token -- --as <userId>` to see the dashboard as that manager or agent.
   It writes an 8-hour token into this folder's `.env.local`.
4. `npm install`, then `npm run dev` and open http://localhost:3000.

## Login

The dashboard's server reads the Rezide login cookie (`accessToken`) and sends it to MIS as a Bearer
token, the same way the broker app does. The token never reaches the browser's JavaScript. MIS
decides what each person may see (admin: all firms; owner: their firm; manager: their team; agent:
themself). `MIS_DEV_ACCESS_TOKEN` is used only outside production, when there is no login cookie.

## Design

Rezide black and white, matching the broker app: Montserrat, black `#0A0A0A` on white and light grey,
the Rezide logo from the broker app (`rezide-logo.png`). Colours are in `src/app/globals.css`; red is
used only for errors.
