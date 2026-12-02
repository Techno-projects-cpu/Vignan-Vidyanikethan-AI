# Open-source and asset credits

The monochrome interface and animations are original CSS and JavaScript. They run locally without a paid runtime dependency. Interaction ideas were informed by these projects; their code is **not** bundled:

- [AOS — Animate On Scroll](https://github.com/michalsnik/aos), MIT — IntersectionObserver-based reveal patterns.
- [Motion One](https://github.com/motiondivision/motionone), MIT — small, performant animation ideas and easing.
- [Motion Primitives](https://github.com/ibelick/motion-primitives), MIT — restrained interface transitions.
- [css-motion](https://github.com/epavanello/css-motion), MIT — accessible CSS motion and reduced-motion awareness.

- [eklavya.io](https://www.eklavya.io/) — the funded learning product built by the team behind Apni Pathshala with Malpani Ventures. Its public pages were **read, not copied**: their source code is not published anywhere, so none of it could be. Three interface ideas were taken from reading them, and each was rebuilt in this project's own words and rules: (1) opening with a question and a short list of sentences instead of an empty box (`js/goal-cards.js`), (2) showing each language as a character in its own script rather than a line in a menu (`languageGlyph` in `js/languages.js`), and (3) marking an unbuilt feature "coming soon" instead of leaving a button that fails (the SCERT/NCERT slot in the Library). The sentences, the destinations, the CSS and the citation rules are original to this project.

- [Eklavya](https://github.com/visheshpandey/Eklavya) — an independent weekend hackathon repository, **not** the funded product at eklavya.io, which is a different project that happens to share the name (that one is built by the team behind Apni Pathshala with Malpani Ventures, and no code of theirs was read or used). This repository was read for the idea of a viva examiner that probes an answer and names the misconception, and of a voice-first study loop. It publishes **no licence**, so no code, text or prompt was copied: the viva rules in `js/viva.js` and the speech helpers in `js/voice.js` were written for this project, the marks, bands and probe rules are our own, and every line the examiner says comes from the student's cited page. Its `backend/app/config.py` also confirms the same foundation used here: a hosted model (Gemini, described there as "the only model/vendor") plus a layer around it, with no model trained in either project.

The command menu and prompt-first layout were also informed by [Arena.ai](https://arena.ai/); Vignan uses its own implementation and AI nicknames. No Arena source, fonts, images, API keys or paid dependencies are included.

## Bundled assets and code

- [Space Grotesk](https://github.com/floriankarsten/space-grotesk), copyright 2020 The Space Grotesk Project Authors, and [Manrope](https://github.com/sharanda/manrope), copyright 2019 The Manrope Project Authors. Latin variable WOFF2 subsets come from Fontsource 5.3.0; both use the SIL Open Font License 1.1. Full notices are in `assets/fonts/`. Other scripts fall back to device fonts. No remote font service is needed.
- [QR Code Generator for JavaScript](https://github.com/kazuhikoarase/qrcode-generator), version 2.0.4, copyright 2009 Kazuhiko Arase, MIT. `vendor/qr/qrcode.js` renders the optional Zero Vast QR entirely on device; its license is in `vendor/qr/LICENSE.txt`. “QR Code” is a registered trademark of DENSO WAVE INCORPORATED.
- The **Vignan Vidyanikethan AI** logo was supplied by the project owner and redrawn as vectors in `assets/brand/vignan-ai-mark.svg` and `icons/icon.svg`; the PNG and ICO icons are rasterizations of that mark. The **Nezaad Industries** mark was also supplied by the project owner; its transparent version is a crop of the supplied image. These marks are not covered by the application's MIT code license.
- **Glass Morphism material** — [glasswork](https://github.com/kubai087/glasswork), copyright kubai087 and contributors, MIT. A small part of it is vendored: `js/glass-lens.js` is a port of its `lens.js` (the SVG displacement filter that bends what is behind a sheet, with red bent more than blue, and the `isLensSupported()`/`cornerExponent()`/`rimDisplacement()` helpers), and `styles-glass.css` follows its six-layer recipe — shadow, blur-and-lift, rim refraction, density tint, rim light, blended ink. **Deliberately not vendored:** the project's WebGL renderer and its fallback path for Safari and Firefox, and its Apple wallpaper photographs. The filter is built in JavaScript at runtime and needs no image, no network request and no shader; where the browser cannot run it (anything but Chromium), the sheet falls back to the CSS frost and looks like frosted glass rather than refracting it. The licence text is in `LICENSES/glasswork.txt`.
- [PDF.js](https://github.com/mozilla/pdf.js) 4.2.67 and its CMaps/fonts are vendored in `vendor/pdfjs/` under Apache-2.0 and their respective included notices.
- [WebLLM](https://github.com/mlc-ai/web-llm) is vendored in `vendor/webllm/` under its included Apache-2.0 license. Optional model weights are downloaded separately and have their own licenses.

## fflate 0.8.2

Vendored `vendor/fflate/fflate.js` is the browser ES module from the npm package
`fflate@0.8.2` by Arjun Barrett (https://github.com/101arrowz/fflate), MIT licensed.
Full license: `vendor/fflate/LICENSE.txt`. Used only to extract explicitly allowed,
bounded XML parts from local DOCX uploads; never executes embedded content.

## Lucide study icons

Fourteen icons in `assets/icons/study.svg` are vendored from Lucide commit `7541cdc742308767a270f9e3741d2f9d2a0661da` (https://github.com/lucide-icons/lucide). ISC license, with applicable Feather MIT notices, is preserved in `assets/icons/LICENSE.txt`. Only inert SVG shapes were copied; no Lucide JavaScript, runtime, build tool, remote CDN or third-party script is executed.

The same MIT-licensed fflate module is also used by `js/pptx.js` for bounded,
locally selected PPTX slide-text extraction. No presentation viewer or external
Office service is bundled or contacted.

### Study workspace 2.62.0
The already-pinned Lucide sprite above is reused in command-menu navigation and
Library/Quiz/Settings headings. Study shelf, bookmark/focus/progress reader tools,
command matching and finishing CSS are original code; no additional UI framework,
CDN, paid component, remote font, telemetry or skill runtime was installed.
