# Vignan Vidyanikethan AI — Android 2.60.0 preview

- DOCX is now offered in the native system document picker alongside PDF/text.
- Selected content-provider documents can be read by the WebView importer; no
  broad storage permission or file:// access is added. Native/web batch caps remain
  ten books and 50 MB total. Native file-provider behaviour needs physical testing.
- Hosted chat now has Stop and a 45-second end-to-end watchdog; stalled requests
  release the send button and spinner instead of trapping the conversation.
- Safe local DOCX text extraction supports standard, non-macro Word documents,
  not old .doc files, arbitrary ZIPs, image-only text or full Word page layout.
- Retains 2.59 launcher, splash and toolbar logos, progress indicator and isolated
  offline notes. Offline notes are not a bundled neural LLM.

Install this APK AND redeploy Render from main for the hosted chat/import changes.
Groq/OpenRouter and optional search keys stay on the Render server, never in the APK.

CI compiles, runs Android lint and verifies the APK signature. Browser regression
uses mocked API failure/success responses and real local DOCX extraction, not live
model keys or physical Android hardware. This remains a DEBUG-SIGNED PREVIEW, not a
production/store release. CI signing keys may differ: export existing books/chats
before uninstalling an older preview. Browser/PWA and WebView storage are separate.
No TLS bypass, cleartext, native JavaScript bridge or bundled provider credentials.
