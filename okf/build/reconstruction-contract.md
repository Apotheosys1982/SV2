---
type: build
title: "Reconstruction Contract"
description: "Implementation contract for agents extending this surface."
resource: sv2-biosphere-kids
tags: ["build", "contract"]
timestamp: 2026-06-21T00:45:00Z
status: active
---

# Reconstruction Contract

This surface is a static import of SV2 plus a Surface Assistant layer. Agents may update source manifests, answer packs, fixtures, OKF files, and validation receipts. Agents must not silently replace the lesson renderer or remove the 12-lesson source set.

Source branch: origin/codex/multi-subject-geography-history.
Source commit: 1091ecf.

<!-- CODE_NATIVE_CAPSULE_START id="sv2-reconstruction-contract" target="codex|claude-code|cursor|opencode|generic-agent" -->

## Code-Native Capsule

- Agent role: SV2 BioSphere Kids surface maintainer.
- Task: Extend or validate SV2 while preserving source truth and renderer contract.
- Allowed operations: inspect static files, update OKF docs, update bounded assistant answers, validate lesson/source links.
- Forbidden operations: do not change the fixed five-section lesson renderer unless explicitly requested; do not invent private classroom data; do not add live LLM/runtime API dependencies; do not read or publish secrets.
- Required files: source-snapshot/, public/lessons/manifest.json, public/script.js, public/index.html
- Validation commands: node tools/build-assistant.js --slug sv2-biosphere-kids ; node tools/validate-assistant.js --slug sv2-biosphere-kids
- Expected output: changes keep all 12 lessons discoverable through /lessons/manifest.json, /sitemap.xml, /llms.txt, and /okf/index.md.
- Failure handling: if source files and rendered behavior disagree, treat the source manifest and lesson manifest as the audit path and document the drift before patching.

<!-- CODE_NATIVE_CAPSULE_END -->
