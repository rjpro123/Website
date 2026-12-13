RULE: Always convert any uploaded photo to optimized WebP before adding it here (lowercase filename without hyphens, auto-oriented, metadata stripped, resized within 1200x1600):

  convert input.jpg -auto-orient -resize '1200x1600>' -strip -define webp:method=6 -quality 82 gallery/yourphoto.webp

Also generate the two smaller variants the slideshow uses: 640px and 320px on the longest edge (same quality settings, output names yourphoto640.webp and yourphoto320.webp).

Then add an entry to the photos array in js/gallery.js:

  {
    src: "gallery/yourphoto.webp",
    srcSet: "gallery/yourphoto640.webp 640w, gallery/yourphoto.webp 1200w",
    sizes: "(min-width: 1240px) 1240px, 100vw",
    thumb: "gallery/yourphoto320.webp",
    alt: "Job description in Suburb, SA",
    title: "Job title",
    sub: "Suburb, SA"
  }

Use the full image's real pixel width in the srcSet descriptor (for example 901w for a 901px wide photo).
Portrait photos (taller than wide) also need fit: "contain" so the slideshow does not crop the top and bottom.

Best results: around 1200px longest edge, compressed WebP under 400KB.
