---
type: build
title: "Validation Commands"
description: "Expected validation commands for this surface."
resource: sv2-biosphere-kids
tags: ["build", "validation"]
timestamp: 2026-06-21T00:45:00Z
status: active
---

# Validation Commands

Run from the Surface Runtime repo:

```bash
node tools/build-assistant.js --slug sv2-biosphere-kids
node tools/validate-assistant.js --slug sv2-biosphere-kids
node tools/validate-mobile-viewport.js
node tools/validate-motion-ux-contract.js
node tools/validate-surface-runtime.js
npm run validate:checksum
```
