# Exhibition chart pack

Print artefacts for the school science exhibition. Nothing here is served by the
web app — `tools/generate-precache.mjs` skips this directory on purpose, so a
student's phone never downloads a poster.

## `scan-plate.png`

1800 × 2500 px, A4 portrait at ~217 dpi. Print at A4 or A5 and paste it into the
empty right-hand side of the chart.

- QR points at <https://vignanvidyanikethanai.vercel.app/> and is drawn by the
  repo's own encoder (`vendor/qr/qrcode.js`) — no third-party service, no
  watermark, free to use. `tools/make-qr.mjs` builds the same symbol.
- Error correction M, four-module quiet zone on every side, dark ink on white.
  Verified to decode with OpenCV's `QRCodeDetector`, not merely to look correct.
- The two panels are **real product behaviour**, copied from the code, not
  marketing copy:
  - the citation line matches `js/answer.js` `citation()` — `"quote" — Book, p. N. [1]`
  - the refusal matches `js/answer.js:132` verbatim

Regenerate after any change to the copy:

```sh
node tools/make-qr.mjs        # refresh qr/ symbols
```

The plate itself is composed with Pillow from the matrix that
`vendor/qr/qrcode.js` produces; keep the text edits and re-render rather than
editing the PNG.

## Re-verify before printing

```sh
/tmp/pv/bin/python -c "import cv2; print(cv2.QRCodeDetector().detectAndDecode(cv2.imread('docs/chart/scan-plate.png'))[0])"
```

Expect `https://vignanvidyanikethanai.vercel.app/`. A code that looks right but
does not scan is worse than no code, so check the print too — laminate first if
the chart sits outdoors.
