# Allison Weijia Dai, UX research portfolio

UX researcher and psychology PhD candidate at the University of Minnesota Twin Cities. This repository is the source of my portfolio website: four case studies on AI insight design, personalization, onboarding research and a pre-registered dissertation.

![Opening screen: a point-cloud brain beside the greeting “Hello, I’m Allison”](docs/preview-home.png)

| Selected work | Case study |
| --- | --- |
| ![Selected work list with four case studies](docs/preview-selected.png) | ![Case study page with cover, text and facts](docs/preview-project.png) |
| **About** | |
| ![Dark About section with contact, background and toolkit](docs/preview-profile.png) | |

## Run it locally

Requires [Node.js](https://nodejs.org/) 22 or newer. No `npm install` step.

```sh
DEMO_BASE=/ node scripts/serve.mjs
```

Open http://127.0.0.1:4321/. Restart the server after editing files; it has no hot reload.

## Edit the content

| File | What it holds |
| --- | --- |
| `dist/index.html` | Greeting, Selected work rows and the About section |
| `dist/content/projects.json` | Case study text, facts, links and cover paths |
| `dist/assets/site.js` | Case study order (must match `projects.json`) |
| `dist/fields/fields.js` | The “Method follows the question.” prompt |
| `dist/media/` | Covers (1620 × 971 WebP plus a 768-wide `-small` copy) and portrait |
| `dist/home/pointcloud.js`, `dist/home/zoom.js`, `dist/home/hero.css` | The brain, the scroll flight into it and the opening screen styles |

Run `node scripts/check.mjs` and `node --test scripts/*.test.mjs` after changes.

## Deploy

`.github/workflows/pages.yml` builds the site for this repository's GitHub Pages path and deploys it on every push to `main`. Turn it on once under **Settings → Pages → Source: GitHub Actions**. The site is then at `https://<username>.github.io/<repository>/`.

To build by hand: `node scripts/build-demo.mjs --base=/<repository>/` writes a static copy to `output/releases/`.

## Credits

- Site code: built on [orocoa_web](https://github.com/orocoa/orocoa_web) by orocoa (MIT). The opening point cloud, the scroll flight and all content are replaced; Selected work, the laptop and tablet transition, All work and the case study pages come from the template.
- Brain model: [Brain MRI by Nevit Dilmen](https://3d.nih.gov/entries/3DPX-002739), NIH 3D Print Exchange, CC BY.
- Laptop geometry: Poimandres (MIT). Tablet geometry: Apple iPad Pro 2020 by ArjB (CC BY 4.0).
- Libraries: Three.js and Lenis (MIT), Viscose carousel (MIT), GSAP (GSAP Standard License). Font: Bricolage Grotesque (OFL).

Full notices are in `THIRD_PARTY_NOTICES.md` and `LICENSES/`. The code is MIT; the case study text, covers and portrait are mine, all rights reserved.
