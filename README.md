# Tianlin Huang Portfolio

Bilingual game-development portfolio built with Eleventy and Nunjucks. Essential text, styles, JavaScript and images are local; external project links are supplementary.

## Development

Use a supported Node.js LTS release compatible with Eleventy 3 and pnpm with lockfile-v9 support.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm run check
pnpm run dev
```

`pnpm run build` generates `dist/`. Do not edit generated output. Project content is in `src/_data/projects.json` and `src/_data/caseStudies.json`; bilingual templates are in `src/_includes/`; assets are in `src/assets/`.

## EdgeOne import settings

- Git repository: CoffeeTheBlackCat/Portfolio
- Production branch: main
- Root directory: repository root
- Install command: `pnpm install --frozen-lockfile`
- Build command: `pnpm run build`
- Output directory: `dist`

Confirm the selected build environment supplies a compatible pnpm before deploying. No deployment is triggered by these instructions. Do not add setup commands unless required by that environment.

The normal build targets a domain root (EdgeOne). For GitHub Pages at `/Portfolio/`, use `pnpm run check:github` (builds and validates `dist/` with that prefix). Both commands replace `dist/`; run the appropriate build for your host. Do not publish the source tree as an HTML-only site.

After approving publication, select Settings → Pages → Build and deployment → Source → GitHub Actions. The included workflow builds and publishes pushes to `main`; do not push to `main` until ready to publish. The workflow has not been executed remotely during preparation. Custom-domain Pages hosting would require revisiting the fixed `/Portfolio/` prefix.

## Content and privacy

Public source contains reviewed descriptions and the owner-approved recruiter contact address only. No resumes, private authoring documents, coursework PDFs, or raw model-review inventory are included. Keep new assets and credits reviewed. An empty model inventory is intentional. Private source material and model ownership must not be inferred from public descriptions.

Engine and Night of the Forge remain distinct related records. Carnival's trailer contribution is separate from game-system ownership. Dream Wonder uses mostly owner-created models and a course-provided code framework.
