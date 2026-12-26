# Gervie Asilo Portfolio V2

A minimalist, responsive portfolio for Gervie Asilo, built with React and Vite.

## Highlights

- Optional walkable studio at `/studio`, built with Three.js and loaded on demand
- Responsive profile, projects, experience, impact, stack, and contact sections
- Dedicated projects and tech stack pages
- Light and dark themes with a circular reveal transition
- Optional keyboard and mouse-style interface sounds
- Contact form prepared for Google Sheets and email notifications through Google Apps Script

## Core stack

React, Vite, JavaScript, CSS, Node.js, .NET, PHP, MySQL, and modern AI-assisted development tools.

## Run locally

```powershell
npm install
npm run dev
```

## Interactive studio

Choose **Switch to interactive 3D** in the sidebar or **Explore 3D** on mobile. Use WASD, the arrow keys, the joystick, or click or tap the floor to walk. Selecting a station walks to it and opens its contents. Press E near a station to open it, or use the index to go directly to a section. Escape closes a panel or cancels a walk.

The camera moves to the selected object. Use the left and right arrows, swipe, or select the page counter to browse. Select a print for a closer look. A URL such as `/studio?view=designs` opens an exhibit directly.

The studio uses the regular portfolio’s public CMS data. On a failed feed request only, the gallery shows the separate Sole District PH studio prints bundled in `public/designs`, and the workstation shows the home page’s engineering highlights. A successful empty collection stays empty. No cached project cards or case studies are served. Without WebGL the same sections remain accessible from the index.

Run `node --test tests/studio-paths.test.mjs` to check collisions and routes between stations.

## Production build

```powershell
npm run build
```

Copy `.env.example` to `.env` and configure the contact-form endpoint when deploying the Google Apps Script integration.

Set `VITE_CMS_API_URL` to the public `/api/public` URL of Gervie Portfolio CMS. Project publish and unpublish changes are read from this API; if it is unavailable, the frontend intentionally hides project cards instead of showing stale unpublished content.

## Visitor analytics

Visitor statistics are recorded by the CMS at `VITE_CMS_API_URL/traffic` and viewed in the private admin's **Visitor analytics** menu (`/Analytics`). Set `VITE_CMS_API_URL` to `https://admin.gervieasilo.com/api/public` in the production build. Deploy the CMS analytics migration before this frontend release. Tracking is enabled in production builds only and respects DNT/GPC opt-outs.

Counts are anonymous session estimates, not identified people. Data includes clean page paths, referring hostnames, device categories and Resume/Contact/Email/Phone/Project clicks. Query strings, fragments and contact-form contents are not collected. No Vercel Pro plan is needed.
