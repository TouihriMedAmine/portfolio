# Amine Touihri — AI / ML portfolio

Personal portfolio for **Amine Touihri**, final-year artificial-intelligence engineering student at ESPRIT (Tunisia).
Static React + TypeScript site, hosted on GitHub Pages. One project demo runs in the portfolio itself; the other four
apps are deployed as standalone web apps on their own addresses.

**Live:** https://touihrimedamine.github.io/portfolio/

[![Build and deploy](https://github.com/TouihriMedAmine/portfolio/actions/workflows/deploy.yml/badge.svg)](https://github.com/TouihriMedAmine/portfolio/actions/workflows/deploy.yml)

## What is inside

| Route | Content |
| --- | --- |
| `/` | Home: intro, five selected projects, skills, education, contact |
| `/work/fairplay` | Project dossier: problem, approach, architecture, contributions, evidence, limits |
| `/work/gazeswitch` | Same structure, gaze-tracking desktop system |
| `/work/med-case` | Clinical case platform (Django + React) |
| `/work/tutortrack` | Tutoring management (Express + SQLite + Expo) |
| `/work/budget-manager` | Personal budget ledger (Django + React) |
| `/demos/gaze` | **Real** MediaPipe FaceLandmarker gaze pipeline with 3-target calibration and dwell selection |
| `/demos/fairplay` | Redirects to the hosted FairPlay airplay dashboard |
| `/demos/medcase` | Redirects to the hosted MED CASE app |
| `/demos/tutortrack` | Redirects to the hosted TutorTrack app |
| `/demos/budget` | Redirects to the hosted Budget Manager app |

## Hosted apps

| App | URL | What it is |
| --- | --- | --- |
| FairPlay dashboard | https://fairplay-airplay-qvfmip5oruz.qoder.website | 30-day airplay capture: searchable log, top artists, station share, hourly/daily charts, print report |
| MED CASE | https://med-case-qvfmip5oruz.qoder.website | Clinical case workspace: four steps, weighted 40/30/20/10 self-evaluation, trainer grading |
| TutorTrack | https://tutortrack-qvfmip5oruz.qoder.website | Tutor / student / parent views: sessions, prepaid balances, homework photos, evening reminders |
| Budget Manager | https://budget-manager-qvfmip5oruz.qoder.website | Accounts, transactions, budgets; weekly/monthly/trimester/semester planner |

Each hosted app runs the project's business rules in the browser and stores changes in that browser's `localStorage`
(Qoder Sites static plan: no shared backend). The in-app banner says so. Every demo states what is real and what is
simulated. No copyrighted audio, no private datasets, no credentials.

## Stack

- React 19 + TypeScript, Vite 8
- Hand-rolled history-API router (no router dependency), GitHub Pages `404.html` fallback
- Google Fonts (Inter, Instrument Serif, JetBrains Mono)
- MediaPipe Tasks Vision loaded at runtime from a CDN (only when the gaze demo starts)
- No backend in the portfolio: the gaze demo runs on-device; hosted apps keep their data in `localStorage`

## Local development

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # tsc -b
npm run lint       # oxlint
npm run build      # tsc + vite build + postbuild (404.html, .nojekyll)
npm run preview
```

## Deploy

`main` triggers `.github/workflows/deploy.yml`:

1. `quality` job — install, lint, typecheck, build with `VITE_BASE=/portfolio/`, uploads `dist`.
2. `deploy` job — only if quality passed and the ref is `main`; publishes to GitHub Pages.

Pages must use **GitHub Actions** as its source. No secrets are required and none are printed.

## Structure

```
src/
  content/        site identity, projects, verified metrics
  components/     Nav, Footer, UI, DemoShell, Icons
  lib/            router, reveal, DSP, catalog synthesis, gaze math, storage
  pages/          Home, Project, NotFound
  pages/demos/    GazeDemo, FairPlayDemo, MedCaseDemo, TutorTrackDemo, BudgetDemo
  styles/         global.css design system, demos.css
scripts/postbuild.mjs   copies index.html to 404.html, writes .nojekyll
```

## Honesty notes

- **FairPlay**: the demo ports the fingerprint engine (FFT/STFT, log-band peaks, landmark hashes, offset histogram,
  0.12 confidence gate) to TypeScript. Songs are synthesised deterministically in-browser; the Django API, the
  BiLSTM classifier and real radio streams are documented on the project page, not faked here.
- **GazeSwitch**: landmark detection is real (MediaPipe, on-device). Window focus is simulated because a web page
  cannot call Win32 `SetForegroundWindow`. Thresholds are browser retunes of the desktop configuration.
- **MED CASE / TutorTrack / Budget Manager**: workflows and persistence are functional but run on `localStorage`
  instead of their real backends; AI/Ollama features stay disabled rather than mocked.
