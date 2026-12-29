# BioSphere Kids · SV2

[Review the candidate](https://6b3300bdb07eac3655ee240e--ariya-science.netlify.app/) · [Release notes](RELEASE-NOTES.md) · [Evidence and rollback](BLACKBOX.md)

![Lesson library](docs/qualification/home1440.jpg)

SV2 is a static lesson engine for elementary science and social-studies learning surfaces. The current surface includes six original science lessons plus expanded geography and history lesson tracks, SEO snapshots, agent-readable source posture, and a bounded in-browser assistant layer.

## Repository

- GitHub: `https://github.com/Apotheosys1982/SV2`
- Default branch: `main`
- Use Node 22.12 or later and Python 3.

## Run Locally

```bash
npm ci --ignore-scripts
npm run build
python3 -m http.server 8272 --bind 127.0.0.1 -d dist
```

Open:

```bash
http://127.0.0.1:8272/index.html
```

Run the browser checks from a second shell with Chrome installed. Worksheet checks also need Poppler. Model tests require a separate explicit opt-in described in BLACKBOX.md.

```sh
node tests/coordinator.mjs
node tests/guide.cjs
node tests/interaction.cjs
node tests/reader.cjs
node tests/worksheets.cjs
```

## Project CLI

Use the project CLI instead of ad hoc scripts:

```bash
npm run doctor
npm run seo:check
npm run validate:ci
npm run pr-ready
```

The direct CLI form is also available:

```bash
node scripts/sv2.js pr-ready
```

## Current Surface Areas

- Lesson renderer: `index.html`, `script.js`, `styles.css`
- Lesson data: `lessons/`
- Static images: `assets/images/`
- SEO snapshots: `seo-snapshots/`
- Source/agent posture: `okf/`, `llms.txt`, `source-manifest.json`
- Assistant runtime data: `assistant/`, `answer-pack.json`

## Workflow Rules

- Keep `.env`, `.herenow/`, `.DS_Store`, and local generated noise out of commits.
- Use `sv2 pr-ready` before pushing a branch.
- Preserve the fixed five-section lesson renderer unless a renderer refactor is explicitly requested.
- After lesson, image, route, or print-asset changes, run SEO and validation through the CLI.

