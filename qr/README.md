# QR codes for Vignan Vidyanikethan AI

Printable codes for the two addresses. **No watermark, no account, no third-party
service** — both are drawn here by `tools/make-qr.mjs` using the encoder already
vendored for the story card (`vendor/qr/qrcode.js`, Kazuhiko Arase, MIT).

Regenerate after a domain change:

```bash
npm run qr
```

| File | What it is | Use it for |
| --- | --- | --- |
| `vignan-website.svg` | Vector poster, main app | **Printing.** Stays sharp at any size |
| `vignan-website-poster.png` | 1200 × 1260 raster poster | Slides, WhatsApp, notice board |
| `vignan-website.png` | Bare square code | Anywhere the label is already written |
| `vignan-backend.svg` | Vector poster, backend | Printing the service address |
| `vignan-backend-poster.png` | 1200 × 1260 raster poster | Slides and handouts |
| `vignan-backend.png` | Bare square code | Bare code for the API host |

## The two addresses

| Poster | Encodes |
| --- | --- |
| Website | `https://vignanvidyanikethanai.vercel.app/` |
| Backend | `https://vignan-vidyanikethan-ai-1.onrender.com/` |

The **website** code is the one to give students, parents and judges — it opens
the study app.

The **backend** code is the Render service the app calls for AI answers and web
search. It has no student-facing page; scanning it shows `{"ok":true,...}` health
JSON. Keep it for your own reference, a project write-up, or a judge checking
that the API is live.

## How the code is built

- Version chosen automatically (website v3 / 29 modules, backend v4 / 33 modules),
  error correction **M** — about 15 % of the symbol can be damaged and still read.
- Dark ink `#14110d` on `#fdf7f2` paper, which is the same pairing as the app, and
  contrast is far above the level a phone camera needs.
- A **four-module quiet zone** on every side. This is the single most common
  reason home-made codes fail to scan; it is drawn as real white space and tested.
- Nothing is drawn inside the symbol or its margin — no logo, no dinosaur.

Verified in `tests/qr.test.mjs`: the matrix is compared module-for-module with the
encoder, the quiet zone and square modules are asserted, and the shipped files are
decoded to confirm they carry the right address.

## Printing

Use the `.svg`. At 1200 units wide with a 4-module margin it is comfortable at
A6 and larger. If you only have the PNG, print the `-poster` file at 10 cm wide or
more; the bare `.png` should not go below about 4 cm.
