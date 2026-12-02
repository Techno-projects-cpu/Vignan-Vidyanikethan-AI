# Demo script

For the person standing at the table. Two lengths, both ending in the same place.
Nothing here is a script to read out word for word — it is a route through the app
with the one sentence that matters at each stop.

**Before the room fills**

- Open the site once and leave it ten seconds so the service worker caches it.
- Wake the backend: open `/api/health` in a tab. A free Render instance sleeps and
  the first request can take thirty seconds. Do this five minutes before, not in
  front of the judges.
- Have one PDF or a few paragraphs of notes on the device, ready to add.
- Turn on **Offline mode** in Settings only if you are about to demo it. Leave it
  off otherwise — it turns off web search and accounts.
- Open `/judge` in a second tab. You will end there.

---

## Sixty seconds

Use this when someone walks past the table and asks what it is.

> **"School AI projects all answer questions. Mine shows you the page it answered
> from — and refuses when it can't."**

1. **Ask something covered by a starter book.** The four shelf books are already
   installed, so this works on a fresh device: ask *what is photosynthesis?* It
   answers from **Starter Biology, p. 3** — "the process in which green plants use
   light energy to make food from carbon dioxide and water" — with a `[1]` you can
   tap. Point at the citation, not the answer. The page reader opens to that page.
2. **Ask something it cannot know.** *Who won the 2011 Cricket World Cup final?*
   It says **"I could not find this in your textbooks. I will not invent an
   answer."** This is the important one. Most projects cannot show you a failure,
   because theirs are trained to always produce something.
3. **Turn the Wi-Fi off.** Say the question again. The book is on the device, so
   the cited answer still comes back — and step 2 still refuses honestly.

That is the whole pitch: *a citation you can check, and a refusal you can trust.*

---

## Three minutes

For a judge with a scoring sheet.

| Time | Where | What to do | The sentence |
| --- | --- | --- | --- |
| 0:00 | Ask | Ask a question from a starter book | "The answer must name a book, a chapter and a page — otherwise it doesn't render." |
| 0:20 | Reader | Tap the `[1]` | "That's the page, not a summary of the page." |
| 0:40 | Ask | Ask about the cricket final | "It refuses. A model that always answers cannot tell you when it doesn't know." |
| 1:00 | Anywhere | Turn Wi-Fi off, ask again | "Retrieval runs on the device. The citation survives with no network." |
| 1:30 | Library | Add the note/PDF you brought | "Upload is local too. Nothing is sent to a server to be indexed." |
| 2:00 | Settings | Language → తెలుగు | "Thirty-three languages, and the interface actually translates — including the labels a fallback table used to overwrite." |
| 2:20 | `/judge` | Hand them the tab | "Don't take my word for any of this. The verification page lists each claim with the check that proves it." |
| 2:50 | `/qr` | Point at the code | "Scan that and you have it on your phone." |

---

## The four questions you will be asked

**"Did you build the AI?"**
No, and say so first. It orchestrates existing models and refuses to let them
answer without evidence. The contribution is the grounding rule, the refusal, and
the fact that it all works offline — not a trained model. `/judge` says this on
the page, so agreeing with them costs nothing and buys credibility.

**"What happens if the model is wrong?"**
The citation is the check. Answers are built from sentences on the page, not
generated free-form, so a wrong answer is usually a wrong page — which you can
see. When retrieval finds nothing, it refuses rather than guessing.

**"Does it work without internet?"**
With Wi-Fi off: saved pages, cited answers from the local index, quizzes,
flashcards, exams and reading all work. The eight *optional* on-device models need
WebGPU and download once; the default engine does not, and that is the one to
demo.

**"Is this ready for real students?"**
No, and say why: it's a preview APK, one student built it, the free hosts sleep,
and there is no formal audit. `/security` lists the limits in the project's own
words. Judges reward knowing your own edges far more than an inflated claim.

---

## Traps to avoid

- **Do not say "our own AI model."** It is the fastest way to lose the room.
- **Do not demo the on-device models** unless you have already downloaded one on
  that device. They need WebGPU and a download; the default engine needs neither.
- **Do not demo a sleeping backend.** Wake it before, or demo offline.
- **Do not read the slides aloud.** `/presentation` is the pretty version; the app
  is the argument.
- **If something breaks, say so and move on.** A project that documents its own
  failures — and has 916 tests proving the rest — survives a broken demo. One that
  claims perfection doesn't.

---

## If it breaks in front of them

| Symptom | Cause | Say this |
| --- | --- | --- |
| Answer never arrives | Backend asleep | "That's the free tier waking up — about thirty seconds. The offline engine still answers." Then switch to an offline question. |
| "Web search could not be reached" | No network for search | "Search needs a connection; the books don't." Ask a question from the shelf. |
| Nothing cited | Question outside the books | "It refuses rather than inventing — try this instead." Have a known-good question ready. |
| Phone camera won't scan | QR too small on screen | Use the `/qr` page's own image, or hand them the URL. |
