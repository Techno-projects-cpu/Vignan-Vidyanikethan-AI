/**
 * The Android preview is built away from this repository's test run, so the
 * things that go wrong with it go wrong quietly:
 *
 * 1. The version in `build.gradle` drifts from `package.json`, and a phone
 *    installs an app that is older than the site it loads.
 * 2. The download link on the home page points at a release that no longer
 *    matches, so the button is a promise the project does not keep.
 * 3. The published link and the published asset name disagree.
 *
 * These are static checks: they cannot build an APK, and they do not claim to.
 * That is the workflow's job. These stop the shell around it from rotting.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const version = JSON.parse(read("package.json")).version;
const gradle = read("android/app/build.gradle");
const home = read("index.html");

test("the Android preview claims the version the app actually ships", () => {
  const name = /versionName\s+'([^']+)'/.exec(gradle)?.[1];
  assert.ok(name, "build.gradle names a version");
  assert.equal(name.replace(/-preview$/, ""), version, `the APK says ${name}, the app ships ${version}`);
});

test("the Android version code only ever goes up", () => {
  // Android refuses an "upgrade" whose code is not higher, which presents as a
  // failed install rather than a version mistake. 26203 is 2.62.3 with the patch
  // padded, so the code follows the release name.
  const code = Number(/versionCode\s+(\d+)/.exec(gradle)?.[1]);
  assert.ok(Number.isInteger(code), "there is a version code");
  const [major, minor, patch] = version.split(".").map(Number);
  assert.equal(code, major * 10000 + minor * 100 + patch, `versionCode ${code} should track ${version}`);
});

test("the home page never offers a download that does not exist", () => {
  // This test used to assert the opposite: that the Start page linked to
  // releases/download/android-preview-v<package.json version>. But the tag only
  // appears when somebody publishes that release, and the workflow was pinned
  // to an older one — so for a whole release the button was a 404 that opened
  // GitHub's error page. A test that demands a URL exist cannot know that it
  // does. Until publishing is automatic, the button must send people to the
  // build instructions instead of to an asset that may not be there.
  const link = /id="start-apk"[^>]*href="([^"]+)"/.exec(home)?.[1];
  assert.ok(link, "the home page still explains the Android app");
  assert.doesNotMatch(link, /\/releases\/download\//, "no link to an asset that may not have been published");
  assert.match(link, /^https:\/\/github\.com\//, "the link is HTTPS and on GitHub");
  assert.match(link, /PACKAGING\.md$/, "the link goes to the build instructions");
  assert.match(home, /has to be built once with Android Studio/, "and the page says so plainly");
});

test("the workflow publishes the tag the download names", () => {
  // The root cause of the 404: the tag was typed into the workflow as a
  // literal and left behind when package.json moved on. It must be derived.
  const workflow = read(".github/workflows/android-apk.yml");
  assert.doesNotMatch(workflow, /android-preview-v\d+\.\d+\.\d+/, "no hard-coded release tag");
  assert.match(workflow, /require\('\.\/package\.json'\)\.version|require\("\.\/package\.json"\)\.version/, "the tag comes from package.json");
  assert.match(workflow, /TAG="android-preview-v\$\{VERSION\}"/, "the tag is built from that version");
  assert.match(workflow, /gh release upload "\$TAG"/, "the upload uses the derived tag");
});

test("the workflow still verifies the APK before it can be published", () => {
  // A preview that is not signature-checked is a file, not an installable app.
  const workflow = read(".github/workflows/android-apk.yml");
  assert.match(workflow, /assembleDebug/, "it builds the debug APK");
  assert.match(workflow, /apksigner'\s+verify|apksigner verify|"\$signer" verify/, "it verifies the signature");
  assert.match(workflow, /sha256sum/, "it publishes a checksum");
  assert.match(workflow, /publish_preview/, "publishing is an explicit choice, not a side effect of a push");
  assert.match(workflow, /if-no-files-found:\s*error/, "a build that produced no APK fails loudly");
});

test("the release notes name the same version", () => {
  const notes = read("android/RELEASE_NOTES.md");
  assert.match(notes, new RegExp(`Android ${version.replace(/\./g, "\\.")} preview`), "the notes match the build");
});
