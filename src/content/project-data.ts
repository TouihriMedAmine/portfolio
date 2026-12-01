import type { Project } from './projects'

export const projects: Project[] = [
  {
    slug: 'fairplay',
    index: '01',
    title: 'FairPlay',
    tagline: 'Live radio airplay monitoring with a music gate and spectral fingerprinting.',
    category: 'Audio ML · DSP · Full-stack',
    year: '2024 — 2026',
    role: 'ML & software engineering (with ProgressCode and OTDAV)',
    tone: 'violet',
    order: 1,
    featured: true,
    summary:
      'Listens to 17 live radio streams, decides when music is playing, names the track with a local fingerprint index, and turns every play into dashboard data for royalty reporting.',
    metrics: [
      { value: '17', label: 'live streams monitored' },
      { value: '199/200', label: 'clip check accuracy' },
      { value: '5 s', label: 'analysis window' },
      { value: '0.15', label: 'match confidence gate' },
    ],
    problem:
      'Artists and rights organisations need evidence of when their music is played on radio, but manual monitoring across a country’s stations does not scale. A usable system has to distinguish music from speech and ads, identify the track, decide when one track ends and the next begins, and keep all of that queryable.',
    approach: [
      'Cut each stream into five-second windows with ffmpeg, then pass 40 MFCCs (130 frames, 16 kHz) to a BiLSTM music/non-music classifier. A window counts as music at probability 0.8 or higher.',
      'When a window is music, search a local spectral-fingerprint index first, then fall back to Shazam-compatible APIs only on a miss.',
      'Track song boundaries with YAMNet embeddings: a cosine similarity below 0.4, or three consecutive windows below 0.5, signals a new track. Two non-music windows close the play.',
      'Merge repeat detections of the same song on the same station inside a 120-second window, then expose plays, stations and song details through a Django REST API and a React dashboard.',
    ],
    architecture: {
      caption: 'The monitoring path runs continuously; the dashboard reads the same database the detector writes.',
      stages: [
        { label: 'Radio streams', note: '17 HLS/ICY endpoints' },
        { label: 'ffmpeg', note: '5 s windows, 16 kHz' },
        { label: 'MFCC + BiLSTM', note: 'music / non-music gate' },
        { label: 'Fingerprint index', note: 'SQLite inverted index' },
        { label: 'YAMNet', note: 'boundary detection' },
        { label: 'Django API + React', note: 'plays, filters, PDF export' },
      ],
    },
    contributions: [
      {
        title: 'Detection pipeline',
        body: 'Built the five-second windowing, MFCC feature extraction, classifier gate, Shazam fallback chain and play-merging logic in the live detector.',
      },
      {
        title: 'Fingerprint engine',
        body: 'Implemented the Shazam-style matcher: STFT peaks in six log-spaced bands, landmark hashes, a SQLite inverted index, offset-histogram voting and a confidence gate, with a FastAPI service and a pytest suite.',
      },
      {
        title: 'Product surface',
        body: 'Wired the Django REST models and endpoints, then built the React dashboard with search, artist and station filters, time charts and PDF export.',
      },
    ],
    features: [
      'Music/non-music gate before any expensive identification',
      'Local fingerprint index with Shazam API fallback',
      'Automatic song-boundary detection from audio embeddings',
      'Per-station play history with filters and charts',
      'Song metadata lookup (label, release, writers, artwork)',
      'PDF export for airplay reports',
    ],
    results: {
      rows: [
        ['Live streams configured', '17 (16 Tunisian stations + France Inter)'],
        ['Saved clip check', '199 / 200 clips classified correctly (99 music, 100 non-music)'],
        ['Matcher behaviour', 'Finds indexed clips; rejects random noise in the test suite'],
        ['Engine tests', 'pytest suite covers fingerprinting, matching, database and API'],
      ],
      caveat:
        'The 199/200 figure comes from a saved notebook log over 200 selected clips, not a held-out benchmark; the notebook does not record how the clips were chosen. The fingerprint self-match log scores clips of songs already in the index. Treat both as sanity checks, not estimates of field accuracy.',
    },
    challenges: [
      {
        title: 'False positives are expensive',
        body: 'A wrong fingerprint hit produces a royalty claim for the wrong artist. The matcher therefore requires a minimum number of hash matches and inliers, and scores confidence as inliers divided by query hashes so short clips are not rewarded.',
      },
      {
        title: 'Ads, jingles and speech',
        body: 'The classifier gate runs before identification; without it, the fingerprinter and external APIs would be hammered by non-music windows all day.',
      },
      {
        title: 'Boundaries between songs',
        body: 'Fingerprint hits alone do not say when a song ended. YAMNet embeddings compare consecutive windows, and a hard drop closes or reopens a play without relying on station metadata.',
      },
    ],
    future: [
      'A proper held-out recognition benchmark with clips separated by song and by source',
      'Station-aware scheduling instead of one thread per stream',
      'Operator UI for reviewing low-confidence plays before export',
    ],
    stack: ['Python', 'TensorFlow / Keras', 'librosa', 'YAMNet', 'NumPy', 'SciPy', 'SQLite', 'FastAPI', 'Django REST', 'React', 'Material UI', 'Recharts'],
    links: {
      repo: 'https://github.com/TouihriMedAmine/FairPlay.ai',
      demo: 'https://fairplay-airplay-qvfmip5oruz.qoder.website',
    },
  },
  {
    slug: 'gazeswitch',
    index: '02',
    title: 'GazeSwitch',
    tagline: 'Webcam gaze that switches windows across three monitors.',
    category: 'Computer vision · Desktop',
    year: '2026',
    role: 'Solo — design, ML pipeline, Windows integration',
    tone: 'lime',
    order: 2,
    featured: true,
    summary:
      'Estimates which of three monitors you are looking at from an ordinary webcam, with per-user calibration, temporal smoothing and a packaged Windows tray app that can bring the matching window forward.',
    metrics: [
      { value: '30/30', label: 'monitor selections correct' },
      { value: '208 ms', label: 'median selection → focus' },
      { value: '77', label: 'unit tests' },
      { value: '~30 fps', label: '4K camera, downscaled' },
    ],
    problem:
      'Moving keyboard focus between three monitors normally means reaching for the mouse or cycling shortcuts. For hands-busy or motor-impaired users, that is a real accessibility barrier. Pixel-precise gaze from a webcam is not realistic, but monitor-level intent is.',
    approach: [
      'Track 478 facial landmarks with MediaPipe Face Landmarker, then combine head yaw with iris position relative to each eye socket into one baseline-relative horizontal signal.',
      'Calibrate against the user: look at center, left and right screens while slowly circling the head. A regularised least-squares fit learns how much eye movement compensates for head rotation, and stores one anchor per monitor.',
      'Convert the signal to LEFT / CENTER / RIGHT / UNKNOWN with a deliberate hysteresis band, then require a majority vote over a short window plus a dwell time before the selection is considered stable.',
      'Map the selected monitor to its candidate window through Win32 APIs, and only change focus when targeting is explicitly armed — with guards for typing, foreground locks and an emergency stop.',
    ],
    architecture: {
      caption: 'Observe-only by default; focus changes require a config gate, a CLI flag and a runtime hotkey.',
      stages: [
        { label: 'Camera', note: 'Media Foundation, 4K → 640' },
        { label: 'Face Landmarker', note: 'yaw, pitch, iris, blink' },
        { label: 'Gaze features', note: 'baseline-relative x' },
        { label: 'Calibration', note: '3-monitor linear model' },
        { label: 'Classifier + state', note: 'hysteresis, vote, dwell' },
        { label: 'Win32 targeting', note: 'window → monitor map' },
      ],
    },
    contributions: [
      {
        title: 'End-to-end system',
        body: 'Sole author: capture loop, landmark tracking, gaze features, calibration, classifier, selection state machine, window manager, targeting controller, tray app and packaging.',
      },
      {
        title: 'Measured, not asserted',
        body: 'Built an evaluation script that cues each monitor in random order and records both monitor accuracy and the delay from cue to selection, plus a log-based focus-latency report.',
      },
      {
        title: 'Safety engineering',
        body: 'Default observe-only mode, typing guard, verification of every focus change, backoff after failures, single-instance takeover and an always-available stop hotkey.',
      },
    ],
    features: [
      'Three-monitor calibration with head/eye trade-off learned per user',
      'Hysteresis, majority vote and dwell to suppress accidental switches',
      'Global hotkeys, tray menu and camera preview with live diagnostics',
      'Camera selection by device name, surviving index changes',
      'Packaged portable Windows build with no Python required',
      'All processing local; no frames or biometric data leave the machine',
    ],
    results: {
      rows: [
        ['Monitor accuracy', '30 / 30 cues (10 per monitor)'],
        ['Cue → monitor selected', 'median 1.51 s, p90 1.75 s'],
        ['Selection → window focused', 'median 208 ms, p90 1.097 s (305 daily switches)'],
        ['Test suite', '77 unit tests run without a camera or GUI'],
        ['End-to-end latency', '~0.5–0.6 s from gaze settling to focus at ~30 fps'],
      ],
      caveat:
        'One user, one desk, one camera, measured two minutes after calibration; cues sat mid-monitor, so screen edges and posture drift over a day are not covered. The cue-to-selection time includes the user’s own reaction. Accuracy is heuristic and monitor-level, not a pixel gaze estimate.',
    },
    challenges: [
      {
        title: 'Webcam gaze is noisy',
        body: 'Raw yaw and iris signals drift with posture and blink. The fix was engineering, not a bigger model: baseline subtraction, a learned head/eye mix, hysteresis, voting and dwell.',
      },
      {
        title: 'Windows refuses background focus changes',
        body: 'The foreground process must have received the last input. The controller injects one unassigned virtual key, attaches to the foreground input queue and retries, then verifies the result instead of assuming success.',
      },
      {
        title: 'Do not fight the user',
        body: 'Focus changes wait while typing, are disabled unless armed by three separate switches, and can always be stopped from any app.',
      },
    ],
    future: [
      'Within-monitor position from multi-point calibration, kept explicitly approximate',
      'Per-monitor residual reporting that refuses to act when calibration is stale',
      'Cross-platform window backends behind the existing interfaces',
    ],
    stack: ['Python', 'MediaPipe', 'OpenCV', 'NumPy', 'Win32 (ctypes)', 'PyInstaller', 'pytest'],
    links: {
      repo: 'https://github.com/TouihriMedAmine/GazeSwitch',
      demo: '/demos/gaze',
    },
  },
  {
    slug: 'med-case',
    index: '03',
    title: 'MED CASE',
    tagline: 'Clinical case studies with a deterministic rubric and a local LLM tutor.',
    category: 'AI-assisted education · Full-stack',
    year: '2026',
    role: 'Solo — backend, frontend, AI integration',
    tone: 'teal',
    order: 3,
    featured: true,
    summary:
      'A French-language platform where medical students work through clinical cases — keywords, summary, concept map, diagnosis — and trainers grade with a transparent four-axis rubric. A local Ollama model adds hints and debriefs without touching the grade.',
    metrics: [
      { value: '8', label: 'seeded clinical cases' },
      { value: '40/30/20/10', label: 'rubric weights' },
      { value: '3', label: 'roles: student, trainer, admin' },
      { value: '100%', label: 'deterministic grading' },
    ],
    problem:
      'Students need repeated, low-risk practice with structured feedback; trainers need to grade consistently across cohorts. Most “AI tutor” products blur the line between feedback and certification. This one separates them.',
    approach: [
      'Model the case, the attempt and the review explicitly: a case carries expected keywords, a summary target, a concept-map target and a diagnosis; an attempt stores each student artefact and its score.',
      'Grade deterministically in Python: 40% keyword coverage, 30% summary length band (50–400 words), 20% concept-map nodes, 10% diagnosis match. Extra keywords never subtract points.',
      'Expose AI as an optional layer behind a provider interface — Ollama with qwen3:4b and nomic-embed-text for hints, debriefs, rubric suggestions and concept-map review — with a mock provider and a disabled provider.',
      'If the AI is unavailable or disabled, every screen degrades with an explicit message; grading, dashboards, reviews, messaging and notifications keep working.',
    ],
    architecture: {
      caption: 'The model is advisory. The score is computed by code the trainer can read.',
      stages: [
        { label: 'React 19', note: 'workspace, reviews, reports' },
        { label: 'Django REST', note: 'JWT, roles, workflows' },
        { label: 'Scoring engine', note: '4-axis rubric' },
        { label: 'Provider layer', note: 'Ollama · mock · disabled' },
        { label: 'SQLite', note: 'cases, attempts, feedback' },
      ],
    },
    contributions: [
      {
        title: 'Domain and API',
        body: 'Designed the data model and built the Django REST API: cases, attempts, reviews, messaging, notifications, badges, activity, statistics and role-based permissions.',
      },
      {
        title: 'Explainable grading',
        body: 'Implemented the deterministic rubric and the keyword hit/miss/extra diagnostics that explain exactly why a score was awarded.',
      },
      {
        title: 'Local AI with a safety net',
        body: 'Built the provider abstraction, prompt schemas, structured-output parsing, RAG over uploaded knowledge and a mock mode, so demos work offline and outages never block grading.',
      },
    ],
    features: [
      'Four-step student workspace with draft saving',
      'Transparent auto-score plus trainer final grade and comment',
      'Concept-map editor with drag-and-drop notions',
      'AI hints at five levels, debrief, replay and “why” views',
      'Case generation and rubric suggestions for trainers, never auto-published',
      'Notifications, messages, badges and per-specialty statistics',
    ],
    results: {
      rows: [
        ['Seeded content', '8 published cases, 3 demo attempts, 4 badges'],
        ['Grading', 'Deterministic; reproducible without any model'],
        ['AI layer', 'Optional Ollama provider with mock and disabled fallbacks'],
        ['Demo accounts', 'Student, trainer and admin accounts created by seed'],
      ],
      caveat:
        'This is a course/portfolio platform, not a clinical tool. AI suggestions are labelled advisory and are not used for certification. The hosted demo runs without the AI layer: cases, vocabulary and the weighted rubric are the originals, scoring is deterministic, and everything is stored in your browser.',
    },
    challenges: [
      {
        title: 'Keeping AI out of the grade',
        body: 'Every AI feature is an annotation on the attempt, stored separately from the rubric score. The trainer sees both, but only the rubric contributes to the final grade.',
      },
      {
        title: 'Structured output from a small local model',
        body: 'Schemas and defensive parsing reject malformed JSON; when the model fails, the feature reports unavailability instead of inventing feedback.',
      },
      {
        title: 'One codebase, three audiences',
        body: 'Students, trainers and admins share resources but not actions; permissions are enforced server-side on every route, not hidden in the UI.',
      },
    ],
    future: [
      'Cohort analytics with per-competency trends',
      'Exportable case packs for instructors',
      'Server-backed demo deployment with the AI layer behind a queue',
    ],
    stack: ['Django 5', 'Django REST', 'SimpleJWT', 'React 19', 'Vite', 'SQLite', 'Ollama', 'pydantic'],
    links: {
      repo: 'https://github.com/TouihriMedAmine/MED-CASE',
      demo: 'https://med-case-qvfmip5oruz.qoder.website',
    },
  },
  {
    slug: 'tutortrack',
    index: '04',
    title: 'TutorTrack',
    tagline: 'Private tutoring, run from your pocket: sessions, packages, homework approval.',
    category: 'Product engineering · Mobile + API',
    year: '2026',
    role: 'Solo — API, database, mobile app',
    tone: 'amber',
    order: 4,
    featured: true,
    summary:
      'A self-hosted tutoring manager: a moderator creates students and parents, schedules sessions, records prepaid packages, assigns homework and approves photo submissions — while parents get warned before a package runs out.',
    metrics: [
      { value: '3', label: 'linked roles' },
      { value: '19:00 / 19:05', label: 'daily scheduled jobs' },
      { value: '1', label: 'SQLite file, no native deps' },
      { value: 'live', label: 'hosted API, verified' },
    ],
    problem:
      'A solo tutor runs lessons, payments and homework across chat threads and paper. Parents cannot see what is left on a prepaid package, and homework gets lost between sessions.',
    approach: [
      'Model the real relationships: a moderator owns everything, students see their own sessions and homework, parents see their linked children and the remaining session balance.',
      'Keep the server deliberately portable: Express 5 with Node’s built-in SQLite, a single database file, flat uploads and no native modules. It runs on a shared host without a shell.',
      'Run two in-process jobs with once-per-day deduplication: a 19:00 homework reminder that repeats until a photo is submitted, and a 19:05 warning when a child has two sessions left.',
      'Deliver notifications in-app always, and through Expo Push when the app has a token — no FCM/APNs keys to manage.',
    ],
    architecture: {
      caption: 'One small server serves both platforms; the mobile client can change its server address without a rebuild.',
      stages: [
        { label: 'Expo app', note: 'Android + iOS, FR/EN' },
        { label: 'Express 5', note: 'JWT, roles, uploads' },
        { label: 'SQLite', note: 'users, sessions, homework' },
        { label: 'Scheduler', note: '19:00 and 19:05 jobs' },
        { label: 'Expo Push', note: 'reminders and warnings' },
      ],
    },
    contributions: [
      {
        title: 'API and schema',
        body: 'Built the Express API, schema, authentication, role checks, photo upload and review workflow, plus idempotent bootstrap for the moderator account.',
      },
      {
        title: 'Scheduling and notifications',
        body: 'Implemented the daily reminder and payment-watch jobs with deduplication, catch-up when the server wakes late, and timezone handling on a UTC-only host.',
      },
      {
        title: 'Mobile product',
        body: 'Built the Expo application: moderator dashboard, student homework capture, parent view, attention to native design language, and an editable server address.',
      },
    ],
    features: [
      'Moderator, student and parent roles linked by explicit relationships',
      'Prepaid session packages with remaining-balance tracking',
      'Homework assignment, photo submission, approve or redo',
      'Daily reminders that stop only when work is approved',
      'Parent warnings before a package is exhausted',
      'French and English interface, editable locale',
    ],
    results: {
      rows: [
        ['Hosted API', 'healthy at tutortrack.enzonic.dev (verified 1 Dec 2026)'],
        ['Roles', 'moderator, student, parent with server-side permissions'],
        ['Jobs', '19:00 homework reminder, 19:05 payment warning'],
        ['Portability', 'Node 22.5+, no native modules, single SQLite file'],
      ],
      caveat:
        'The mobile client is an Expo app. The hosted API is live and used by the app; the standalone web demo reproduces the tutor, student and parent workflows — sessions, prepaid balances, homework review, evening reminders — with data stored in your browser instead of a shared server.',
    },
    challenges: [
      {
        title: 'No shell on the host',
        body: 'The panel cannot edit files or paste secrets, so the server generates and persists its JWT secret on first boot, derives its public URL at runtime, and pins the UTC offset in configuration.',
      },
      {
        title: 'Schedules on an idle host',
        body: 'The free container stops when idle. A panel schedule wakes it before 19:00, and the scheduler replays a missed job once when it starts late.',
      },
      {
        title: 'Designing for three people at once',
        body: 'The same homework object looks different to a moderator, a student and a parent. The app keeps one API and resolves the role-specific view on the client without leaking data.',
      },
    ],
    future: [
      'Web dashboard for tutors who work from a desktop',
      'Payment receipts and export for tax records',
      'Push deep-links into the exact homework item',
    ],
    stack: ['TypeScript', 'Express 5', 'node:sqlite', 'Expo', 'React Native', 'JWT', 'Expo Push'],
    links: {
      repo: 'https://github.com/TouihriMedAmine/tutortrack',
      demo: 'https://tutortrack-qvfmip5oruz.qoder.website',
      live: 'https://tutortrack.enzonic.dev/api/health',
    },
  },
  {
    slug: 'budget-manager',
    index: '05',
    title: 'Budget Manager',
    tagline: 'A calm monthly planner for planned spending and recurring costs.',
    category: 'Full-stack finance',
    year: '2026',
    role: 'Solo — frontend, API, deployment',
    tone: 'blue',
    order: 5,
    featured: true,
    summary:
      'A planner built around planned items rather than past transactions: categories, quantities, unit prices and weekly-to-semester frequencies, with accounts, email verification and a profile.',
    metrics: [
      { value: '4', label: 'planning frequencies' },
      { value: '5', label: 'domain modules' },
      { value: '3', label: 'auth flows' },
      { value: '2', label: 'deploy targets' },
    ],
    problem:
      'Spreadsheets work until a cost is weekly, a category is nested, or a second person needs an account. People abandon budgeting tools that only look backwards at transactions.',
    approach: [
      'Model planning directly: categories can nest and carry a frequency; planned items have quantity, unit price and their own frequency, so a weekly bus pass and a semester fee live in the same plan.',
      'Use Django REST with token authentication, explicit per-user filtering for categories and planned items, and an email verification step before an account is created.',
      'Build the planner as a React 18 SPA with drag-to-order categories and items, live totals and a compact profile/settings area.',
      'Ship with Dockerfiles for both services, a Render blueprint for the API, and a GitHub Actions workflow that builds the frontend for Pages.',
    ],
    architecture: {
      caption: 'Small, conventional, and deployable: a Django API, a Vite SPA, and configuration for two free hosts.',
      stages: [
        { label: 'React + Vite', note: 'planner, settings, auth' },
        { label: 'Django REST', note: 'token auth, per-user data' },
        { label: 'SQLite → Postgres', note: 'planner model' },
        { label: 'Docker / Render', note: 'API deployment' },
        { label: 'GitHub Pages', note: 'SPA deployment' },
      ],
    },
    contributions: [
      {
        title: 'Financial model',
        body: 'Designed categories, planned items and budgets with frequency-aware amounts and per-user isolation.',
      },
      {
        title: 'Planner experience',
        body: 'Built the category and item editor with drag ordering, quantity × price arithmetic and immediate totals.',
      },
      {
        title: 'Operations',
        body: 'Added Docker builds, a Render blueprint, CORS/CSRF configuration and a GitHub Actions pipeline for the SPA.',
      },
    ],
    features: [
      'Nested categories with weekly, monthly, trimester or semester frequency',
      'Planned items with quantity, unit price and frequency',
      'Accounts, email verification with a six-digit code, password reset',
      'Profile with avatar upload and change password',
      'Dockerfiles, Render blueprint and Pages deployment workflow',
    ],
    results: {
      rows: [
        ['Backend', 'Django 5.0 + DRF 3.15, token authentication'],
        ['Frontend', 'React 18 + Vite 5 + Tailwind/daisyUI'],
        ['Data', 'SQLite locally; Postgres-ready via DATABASE_URL'],
        ['Deployment', 'Frontend on GitHub Pages; API blueprint on Render'],
      ],
      caveat:
        'The hosted demo is a standalone web version of the planner: the same ledger, period normalisation and budget rules, with persistent local storage. The repository contains the full Django API; the previous hosted API is offline, so the demo runs without it.',
    },
    challenges: [
      {
        title: 'Frequency arithmetic',
        body: 'Weekly, monthly, trimester and semester items must be comparable without lying about precision. The planner normalises only where it is meaningful and keeps the original frequency visible.',
      },
      {
        title: 'Demo-friendly security',
        body: 'The API isolates user-owned rows while keeping a few resources open for the original assignment demo; the README states exactly which endpoints are open so this is not mistaken for production hardening.',
      },
    ],
    future: [
      'Server-backed deployment with Postgres and persisted media',
      'Transaction import to compare plan against actuals',
      'Shared household budgets',
    ],
    stack: ['Django 5', 'Django REST', 'React 18', 'Vite', 'Tailwind', 'daisyUI', 'SQLite', 'Docker'],
    links: {
      repo: 'https://github.com/TouihriMedAmine/Budget-manager',
      demo: 'https://budget-manager-qvfmip5oruz.qoder.website',
    },
  },
]

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug)
