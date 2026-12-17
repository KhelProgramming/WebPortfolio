# Between Deadlines

[![Between Deadlines opening screen with clouds and the Enter the room button](https://raw.githubusercontent.com/KhelProgramming/KhelProgramming/main/assets/selected-work-web-portfolio.svg)](https://michaelreybelga.pages.dev/)

Between Deadlines is my interactive 3D portfolio, modeled after the desk where I do my schoolwork. I built it in the hours between school deadlines as a place to share my projects and the work behind them.

[Enter the room](https://michaelreybelga.pages.dev/) · [Open MiniOS directly](https://michaelreybelga-os.pages.dev/) · [MiniOS source](https://github.com/KhelProgramming/MiniOs)

## Explore the room

- Click the room to move to the desk. Hover over the monitor to zoom in, then move away to return to the desk. The zoom can reverse while the camera is moving.
- On a touch screen, tap the room and then the monitor. The **Back to desk** and **Back to room** buttons work alongside the pointer controls.
- Switch between **Daylight** and **After hours** to change the lighting. Use **Room audio** to toggle sound.

The monitor runs MiniOS inside an iframe positioned on the 3D screen. The room handles the camera, lighting, and audio. MiniOS handles its windows, project demos, and desktop controls. The desktop sends messages to the room when it is ready and when it shuts down.

## Run locally

Use Node.js **22.12 or newer** and npm. Run each app in its own terminal.

**Terminal 1 — MiniOS**

```sh
git clone https://github.com/KhelProgramming/MiniOs.git
cd MiniOs/mini-os-sandbox
npm ci
npm run dev -- --port 5173 --strictPort
```

**Terminal 2 — Between Deadlines**

```sh
git clone https://github.com/KhelProgramming/WebPortfolio.git
cd WebPortfolio
npm ci
npm run dev -- --port 5174 --strictPort
```

Open <http://localhost:5174/>. The room loads MiniOS from <http://localhost:5173/> in development. If you use a different MiniOS URL, set `VITE_MINIOS_URL` in `.env.local` at the WebPortfolio root and restart Vite.

```dotenv
VITE_MINIOS_URL=http://localhost:5173/
```

`npm run lint` checks the source. `npm run build` writes the production build to `dist/`, and `npm run preview` serves that build locally.

## Deployment

The room uses **React, Three.js, React Three Fiber, Vite, and Sass**. It is hosted on Cloudflare Pages using the repository root, `npm run build` as the build command, and `dist` as the output directory. Set `VITE_MINIOS_URL` to the deployed MiniOS URL in the build environment.

The notebook visit counter uses the Cloudflare Pages Function at [`functions/api/visits.js`](functions/api/visits.js) and the D1 schema in [`db/visits.sql`](db/visits.sql). To enable the counter on a new deployment, initialize a D1 database with that schema and bind it to the Pages project as `VISITS_DB`. The 3D room and MiniOS run locally with Vite, and the visit count appears when the counter endpoint is available.

## Credits

Built by Michael Rey Belga. Henry Heffernan’s portfolio inspired the desk-to-monitor interaction, and Soo-ah’s Room Folio helped shape the room and its day-to-night lighting. The **Credits** app inside MiniOS lists the full set of references and asset credits.
