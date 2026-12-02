# Vignan Vidyanikethan AI — Android 2.61.0 preview

- Native document picker now offers PPTX alongside PDF, DOCX and text.
- Hosted importer extracts PowerPoint slide text locally, preserving slide order
  and slide numbers for study citations. No slide rendering, images/OCR, speaker
  notes, charts, animations or old .ppt/.pptm support. Image-only slides need OCR.
- Macro/embedded-object/path-traversal archives and excessive expansion rejected.
  Same ten-book / 50 MB total batch limit. No external relationships are fetched.
- Includes prior Stop/chat watchdog and atomic book-save fixes after hosted deployment.
- Selected document access only; no broad storage grant or file:// access.
- Preview/debug-signed: export important local data first. If Android rejects an
  update due to a different debug signing key, uninstall may be needed and clears
  local books/login/history. Physical phone picker behaviour still needs testing.
- Render main must be redeployed for hosted code; APK installation does not deploy
  the backend or configure missing AI/search credentials.
