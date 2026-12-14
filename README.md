# Souwest Lawn & Garden Service

Website for Souwest Lawn & Garden Service (Adelaide, SA) featuring a quote enquiry form with automatic photo compression and preview thumbnails, services breakdown, gallery slideshow, and team page.

## Local Development

```bash
npm install
npm run dev
```

Runs on `http://localhost:3000`.

## Project Structure

```text
.
├── index.html          # Quote request page with option chips & photo upload
├── services.html       # Services & FAQ page
├── gallery.html        # Photo slideshow
├── staff.html          # Team profiles
├── thanks.html         # Submission confirmation page
├── 404.html            # Custom 404 page
├── css/
│   └── styles.css      # Site theme, layout, slideshow & responsive styles
├── js/
│   ├── app.js             # Shared nav, hover glow, FormSubmit helpers & page transitions
│   ├── email.js           # Quote chips, suburb pills, draft persistence & client-side photo compression
│   └── gallery.js         # Gallery image preloader, crossfade slideshow
├── assets/
│   ├── logo.png           # Header wordmark & social icon
│   ├── logofooter.webp    # Footer mark
│   └── riley.webp         # Team photo
├── gallery/
│   ├── *.webp           # Full-size photos (<=1200px longest edge)
│   ├── *640.webp        # 640px srcset variants
│   ├── *320.webp        # Slideshow thumbnails
│   └── README.txt       # Photo conversion and adding rules
├── server.js           # Express static server for local & preview hosting
├── robots.txt
├── sitemap.xml
├── brief.md
└── package.json
```

## Notes

- **Naming rule:** Keep custom file names, class names, IDs, and URLs free of hyphens (per `brief.md`).
- **Photo rule:** Any uploaded photo added to `gallery/` or `assets/` must be converted to optimized WebP (`.webp`, auto-oriented, stripped, max `1200x1600`, quality `82`, `method=6`; see `brief.md` and `gallery/README.txt`). Gallery slides also need 640px and 320px variants for `srcset` and thumbnails.
- **Forms:** The quote form submits via FormSubmit (`https://formsubmit.co/7178a5f9a528161930af43634bad8f39`) and redirects to `thanks.html`.
- **Analytics:** No analytics script is included. The old GoatCounter placeholder (`souwest`) was removed because the site code was not registered. To enable it, register a code at goatcounter.com, then add `<script data-goatcounter="https://YOURCODE.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>` to each page head.
- **Gallery lightbox:** `gallery.html` has a full-size photo viewer. Open it with the **Full size** button, or by clicking the photo on desktop. Arrow keys move between photos, Escape closes, and autoplay pauses while it is open. On touch devices, tapping the photo still toggles the slideshow controls.
- **Publishing:** GitHub Pages serves directly from `main` branch root (`https://rjpro123.github.io/Website/`).
