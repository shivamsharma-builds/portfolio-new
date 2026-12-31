# SEO deployment guide

This archive adds SEO metadata and crawler files while preserving the existing React/Vite app, API routes, database code, admin React application, dependencies, and visual components.

## Changes included
- Improved homepage title, meta description, canonical URL, Open Graph and X/Twitter metadata.
- Person JSON-LD using the name, role and profile URLs already present in the supplied project data.
- `public/robots.txt` and `public/sitemap.xml`.
- Separate `admin.html` Vite entry with `noindex` directives.
- Vite multi-page build configuration and Vercel admin rewrites.
- More descriptive alt text for the hero profile image.
- Improved title, description and social metadata targeting the portfolio's listed development skills.
- Expanded Person structured data with a factual description and skills/topics.
- Added a high-priority preload hint for the hero profile image.
- Fixed the public loading state so a failed or timed-out API request exits the spinner and shows a useful retry screen.
- Added a dedicated CSS spinner animation with a reduced-motion fallback.

## Before deployment
1. Review the profile/social URLs in `index.html` and confirm they are your current public profiles.
2. Confirm that `/images/profile1.webp` is the image you want used in social previews.
3. Review all content in your admin/database. Replace placeholder project links such as `https://github.com` and `https://demo.com` with real URLs. Remove or correct any experience, certificates, dates, metrics, or claims that are not accurate. SEO metadata cannot verify those facts.
4. Do not put passwords, database credentials, API keys, or other secrets in public files.

## Local test
```bash
npm install
npm run build
npm run preview
```

The site data request now times out after 15 seconds rather than leaving the loading screen active indefinitely. If it times out, check the `/api/site` deployment and database environment variables. The loading indicator rotates when motion is allowed by the operating system; users who request reduced motion see a stationary indicator by design.

Check the build output for both `dist/index.html` and `dist/admin.html`. Confirm that your portfolio and `/admin` both load and that API/database-backed content and admin login still work.

## Deploy
Commit and push the changes to the branch connected to Vercel, or deploy the project using your existing Vercel workflow. Keep the existing Vercel environment variables and database configuration unchanged.

## Google Search Console
1. Add the URL-prefix property `https://shivamsharma-builds.vercel.app/`.
2. Verify ownership using the exact method and token Google provides. If using the HTML tag method, add Google's exact meta tag to the `<head>` of `index.html`, then redeploy.
3. Submit `sitemap.xml` under Sitemaps.
4. Inspect the homepage URL and use Test Live URL, then Request Indexing if available.
5. Check Page indexing and Performance reports over time.

## Important limitations
- Sitemap currently lists only the homepage because the supplied portfolio is a single-page app with section anchors, not independently indexable project pages.
- React content is still fetched from `/api/site` after the app starts. This package does not convert the app to SSR or prerendering, since doing so safely would require a larger architecture change and testing of the database/admin flow.
- `noindex` on `/admin` is not authentication. Keep the existing admin login and server-side authorization enabled.
- Google controls crawling, indexing and rankings. Submission does not guarantee indexing or a particular ranking.


## Local loading and server notes

The loader animation now explicitly overrides the global reduced-motion animation reset, so the progress spinner continues rotating. The backend root (`http://localhost:5000/`) returns a JSON status response instead of a generic Not Found. Run both services with `npm run dev:full` and open the frontend at `http://localhost:5173`; the backend remains on port 5000.
