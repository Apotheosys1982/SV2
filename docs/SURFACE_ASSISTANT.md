# SV2 Surface Assistant Notes

The SV2 surface assistant is a bounded static assistant layer shipped with the lesson site. The original answer pack handles site questions and Teacher Mode. The following paths extend it.

| Request | Source and operation | Limits |
|---|---|---|
| Choose a lesson | The manifest and JSON learning goals supply ranked lesson links. Only a learner click navigates. | A missing or conflicting lesson stops the catalog lookup. |
| Ask or follow up | CognitionForge executive runs search, choice and answer. Evidence includes title, section lead, first fact card and vocabulary. Follow-up uses only a lesson ID and fact offset. | The guide has no worksheet read or write tool. Teacher Mode is a display control. Keys exist in public static sources. |
| Talk and listen | An explicit Talk action requests local English recognition. A local English synthesis voice reads replies when enabled. | No browser cloud recognition fallback. Use typed questions if local speech, permission or the language pack is unavailable. The OS keyboard has separate policies. |
| Local AI | An explicit download action fetches pinned Qwen weights from Hugging Face. A browser worker verifies size and SHA-256, stores the file in origin-private storage and runs CPU inference. | The model ranks up to three passages. Only an in-range digit with optional terminal period is accepted. No generated prose or actions. Cancel, disable or remove from Local AI. |

The local runtime is the application backend. No server session, audio upload, cloud inference, tracking or new account is involved. Existing external photography and font requests remain. Model hosting sees ordinary download traffic. A complete enabled local model reopens without a new network download. Preview and production have separate storage. Browser storage eviction can require another download. Historical source manifests and OKF describe the imported June surface. BLACKBOX.md describes this revision.

## Files

- `answer-pack.json`
- `assistant/answer-pack.json`
- `assistant/foundational-context.json`
- `assistant/intent-taxonomy.json`
- `assistant/fixtures/`
- `okf/`
- `llms.txt`
- `source-manifest.json`

## Boundaries

- Answers must stay inside the approved SV2 lesson/source context.
- The assistant should route to lesson concepts, source posture, and learning support rather than improvising unsupported claims.
- Source links and agent-readable documents are part of the surface contract.

## Validation

Run:

```bash
npm run pr-ready
```

For no-write CI style checks:

```bash
npm run seo:check
npm run validate:ci
```

