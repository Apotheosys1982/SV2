# BioSphere Kids 0.2.0-rc.1 · BRS-SV2-SURFACE-001

[Draft preview](https://6b3300bdb07eac3655ee240e--ariya-science.netlify.app/) · [Release notes](RELEASE-NOTES.md) · [Guide architecture](docs/SURFACE_ASSISTANT.md)

## Recovery and rollback

The six-lesson main revision 29b16a2c7848f9554064c1c75e893442682f6917 was incomplete. Geography and history came from 1091ecfe18409af2bfd8bbaf8a5f96138b6ab8d0. The candidate starts at recovered branch codex/sv2-biosphere-kids-surface, commit c35475cb6dda523afdf3c68816c4ad50cba7f8d8. The original CLI deploy lacked a Git revision. Independent file comparison recovered all 203 entries, including the deployed Netlify configuration. See [production SHA-1 inventory](docs/qualification/production.json). The deployment inventory normalizes Backups to lowercase.

No production promotion. To abandon the candidate, close the draft and leave the existing site unchanged. If a later promotion must be reversed, restore the [original Netlify deploy](https://6a376b63aa88e25cfb12a4fc--ariya-science.netlify.app/) on ariya-science after operator approval. Check lesson routes and existing saved responses. Never clear browser storage during rollback.

## Evidence from the December 28 Pacific test session

| Gate | Result and limits |
|---|---|
| G00 | Original inventory recovered. Verify the pinned curriculum with `node scripts/package-site.js --frozen`. [Candidate SHA-256 inventory](docs/qualification/distribution.json) includes 208 files with the routing file. |
| G01 | [Desktop before](docs/qualification/before1440.jpg) and [after](docs/qualification/home1440.jpg). [Phone before](docs/qualification/before390.jpg) and [after](docs/qualification/home390.jpg). The first view pairs a nature photograph with a reading action. Library filters replace the lesson-only entry. Forest controls use Surface v0.1.0 tokens. Fraunces and Plus Jakarta Sans retain the textbook identity. [Surface control](docs/qualification/surface-challenge.json) exercises original, changed and disconnected colors in two consumers. |
| G02–03 | Chrome reader suite checked 6 science, 3 geography and 3 history lessons, 60 sections, card contents and 72 photo/print mappings. Search, empty state, subject filtering and back/forward navigation exercised. [Reading](docs/qualification/lesson-011440.jpg), [focus](docs/qualification/focus-lesson-01.jpg). |
| G04 | Existing synthetic responses, 71 labeled fields, reload, lesson separation, denied storage and [Teacher Mode](docs/qualification/teacher-lesson-01.jpg) checked. No real student data used. |
| G05 | [24 PDF receipts](docs/qualification/print.json). 149 Letter pages, six illustrations per document, zero words outside a 30 pt inset. All section titles, prompt labels, synthetic answer and teacher key separation checked with remote images blocked. [Sample](docs/qualification/worksheet.jpg). Physical printer quality and exhaustive visual review remain open. |
| G06 | All 12 guide contexts exercised for student and teacher questions, unsupported questions and denied edits. Retained original pack, source manifest, llms.txt, OKF and SEO. See interactive checks below. |
| G07 | Chrome layout sweep from 320 to 1440 CSS pixels with reduced motion and keyboard focus. Four guide widths and 640×400 at device scale 2 checked. Native 200% browser zoom, comprehensive contrast and screen-reader review, physical iOS and cold/warm performance comparison remain open. |
| G08 | Doctor, syntax, SEO 19/19 and validation 55/55 passed. See README for reproduction. |
| G09 | Icon sizes 32/180/192/512, stable launch manifest, share card and server HTML metadata. Preview is noindex. |
| G10 | [Independent earlier reader evaluation](docs/qualification/independent.md). Includes initial fixes. New speech and model controls were tested by the implementer and still need independent device review. No claim of learning outcomes. |
| G11 | Draft only. SHA-256 comparison of 207 served files, root and 15 clean routes passed on the review URL. Netlify consumes _redirects internally. Production needs separate operator approval. |

## Interactive checks

[Phone guide](docs/qualification/guide390.jpg). The site uses the same CognitionForge rc.10 package as Fieldnote rc.20, pinned by package-lock.json. The release archive SHA-256 is 80d533007499c367922096d81ab5a9788cf3869e12efadbdb77c06506b56bfa2. Build checks also pin the loaded executive and model modules. A Fieldnote adapter control using that implementation returned 68 remaining from 52 applicable credits and flagged conflicting course evidence. BioSphere received a fresh vocabulary challenge, lost the answer when evidence was removed, changed the selected lesson for a controlled second choice and rejected invalid model text. This tests reuse without changing the shared owner.

The first hosted attempt exposed a launch race while answer-pack.json loaded. Binding controls immediately and queuing the question fixed it. The revised preview passed the delayed response case. In a disposable regular Chrome profile, Qwen 2.5 1.5B Q2_K downloaded, verified, reloaded, chose Plants & Animals for an animal request, and was removed. The first ephemeral browser attempt stopped before initialization. Use a normal browser with private file storage. A numeric ranking with a terminal period is accepted. Invalid votes fall back to the built-in order.

Speech APIs were simulated at 320, 390, 768 and 1280 pixels. The headless Chrome probe reported downloadable English recognition and no local English synthesis voices. Live microphone and audible playback remain unverified. No cloud voice fallback. The controls are opt-in.

Run the README tests after a clean build. To check this preview, set SV2_URL to the draft link including its trailing slash and run `node tests/preview.cjs`, `node tests/guide.cjs` and `node tests/interaction.cjs`. Only with explicit download consent run `SV2_MODEL_TEST=yes node tests/local-model.cjs` (753 MB, temporary profile). No weights belong in Git.
