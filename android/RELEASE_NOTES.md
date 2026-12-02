# Vignan Vidyanikethan AI — Android 2.62.3 preview

This preview matches the web release 2.62.3. It is the same WebView shell; the
app it loads is the hosted build, so a phone and a browser now run the same code.

- Fixes the language strings. Twenty-five curated English labels were being
  overwritten by the short "essential" table — a panel headed "Documents to
  analyse" read "Sources", and the answer disclaimer lost its caveat. The app
  now merges the full table over the short one, so English reads as written.
  The About line also claimed 3 languages where the app ships 33.
- Adds printable QR codes for the website and the backend at `/qr`, linked from
  the legal pages.
- Carries the PPTX slide-text import from 2.61: slide order and numbers are kept
  for citations. No slide rendering, images/OCR, speaker notes, charts,
  animations or old .ppt/.pptm. Macro, embedded-object and path-traversal
  archives are rejected, and the ten-book / 50 MB batch limit is unchanged.
- Carries the prior Stop/chat watchdog and atomic book-save fixes.
- Selected document access only; no broad storage grant and no `file://` access.
- Preview/debug-signed: export important local data first. If Android rejects an
  update because the debug signing key differs, uninstall may be needed, and that
  clears local books, login and history.
- Installing the APK does not deploy anything. Render must be running main for the
  hosted code, and the APK carries no AI or search credentials.

## Which link to use

The site's download button points at the newest published release. If it opens a
"not found" page, the preview for that version has not been published yet — build
one with the `Android preview APK` workflow and the `publish_preview` input, then
the link resolves.
