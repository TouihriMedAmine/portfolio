import { useEffect, useMemo, useState } from 'react'
import { DemoShell } from '../../components/DemoShell'
import { uid, usePersistentState } from '../../lib/storage'

type CaseDef = {
  id: string
  title: string
  specialty: string
  level: string
  prompt: string
  keywords: string[]
  mapTargets: number
  options: string[]
  correct: string
}

type Draft = { keywords: string; summary: string; map: string; diagnosis: string }
type Breakdown = { k: number; s: number; m: number; d: number }
type Submission = {
  id: string
  caseId: string
  student: string
  submittedAt: string
  auto: number
  breakdown: Breakdown
  words: number
  matched: number
  over: number
  final: number | null
  comment: string
  publishedAt: string | null
}

type MedState = { drafts: Record<string, Draft>; submissions: Submission[] }

const STUDENT = 'etudiant@medcase.ma'
const WEIGHTS = { k: 40, s: 30, m: 20, d: 10 }

const CASES: CaseDef[] = [
  {
    id: 'chest-pain-58',
    title: 'Crushing chest pain in a 58-year-old',
    specialty: 'Cardiology',
    level: 'Intermediate',
    prompt:
      'A 58-year-old smoker arrives with 40 minutes of crushing retrosternal pain radiating to the left arm, nausea and sweating. BP 148/92, HR 104. The ECG shows ST elevation in V2–V4. You have ten minutes before the cath lab is ready.',
    keywords: ['crushing chest pain', 'left arm', 'diaphoresis', 'ST elevation', 'troponin', 'aspirin'],
    mapTargets: 5,
    options: ['STEMI', 'Unstable angina', 'Acute pericarditis', 'Gastro-oesophageal reflux'],
    correct: 'STEMI',
  },
  {
    id: 'fever-neck',
    title: 'Fever and neck stiffness in a student',
    specialty: 'Infectious disease',
    level: 'Foundation',
    prompt:
      'A 20-year-old student presents with 12 hours of fever, severe headache, photophobia and neck stiffness. Kernig sign is positive. No rash. You must decide the next investigation and the first treatment.',
    keywords: ['fever', 'neck stiffness', 'photophobia', 'kernig', 'lumbar puncture', 'antibiotics'],
    mapTargets: 5,
    options: ['Bacterial meningitis', 'Viral meningitis', 'Migraine with aura', 'Tension headache'],
    correct: 'Bacterial meningitis',
  },
]

function emptyDraft(): Draft {
  return { keywords: '', summary: '', map: '', diagnosis: '' }
}

function seed(): MedState {
  const drafts: Record<string, Draft> = {}
  for (const c of CASES) drafts[c.id] = emptyDraft()
  const caseId = CASES[0].id
  return {
    drafts,
    submissions: [
      {
        id: uid(),
        caseId,
        student: 'yasmine.mansouri@med.ma',
        submittedAt: '2026-11-24 18:42',
        auto: 75.2,
        breakdown: { k: 83, s: 100, m: 60, d: 0 },
        words: 134,
        matched: 5,
        over: 0,
        final: null,
        comment: '',
        publishedAt: null,
      },
    ],
  }
}

function scoreAttempt(c: CaseDef, d: Draft) {
  const tokens = d.keywords
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
  const matched = c.keywords.filter((k) => tokens.some((t) => t.includes(k.toLowerCase()) || k.toLowerCase().includes(t))).length
  const over = Math.max(0, tokens.length - c.keywords.length)
  const k = Math.min(100, (matched / c.keywords.length) * 100)

  const words = d.summary.trim() ? d.summary.trim().split(/\s+/).length : 0
  const s = words === 0 ? 0 : words < 50 ? (words / 50) * 100 : words > 400 ? Math.max(0, 100 - (words - 400) * 2) : 100

  const nodes = d.map.split(',').map((t) => t.trim()).filter(Boolean).length
  const m = Math.min(100, (nodes / c.mapTargets) * 100)
  const ds = d.diagnosis === c.correct ? 100 : 0

  const auto = (k * WEIGHTS.k + s * WEIGHTS.s + m * WEIGHTS.m + ds * WEIGHTS.d) / 100
  return {
    auto: Math.round(auto * 10) / 10,
    breakdown: { k: Math.round(k), s: Math.round(s), m: Math.round(m), d: ds },
    words,
    matched,
    over,
    nodes,
  }
}

function fmtDate() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export default function MedCaseDemo() {
  const [state, setState, reset] = usePersistentState<MedState>('portfolio:medcase:v1', seed)
  const [role, setRole] = useState<'student' | 'teacher'>('student')
  const [openCase, setOpenCase] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [selectedSub, setSelectedSub] = useState<string | null>(null)
  const [grade, setGrade] = useState('')
  const [comment, setComment] = useState('')

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const caseById = useMemo(() => new Map(CASES.map((c) => [c.id, c])), [])

  const latestFor = (caseId: string, student = STUDENT) =>
    [...state.submissions].reverse().find((s) => s.caseId === caseId && s.student === student)

  const updateDraft = (caseId: string, patch: Partial<Draft>) =>
    setState((s) => ({
      ...s,
      drafts: { ...s.drafts, [caseId]: { ...(s.drafts[caseId] ?? emptyDraft()), ...patch } },
    }))

  const submit = (c: CaseDef) => {
    const d = state.drafts[c.id] ?? emptyDraft()
    if (!d.diagnosis) {
      setToast('Choose a diagnosis before submitting.')
      return
    }
    const result = scoreAttempt(c, d)
    setState((s) => ({
      ...s,
      submissions: [
        ...s.submissions,
        {
          id: uid(),
          caseId: c.id,
          student: STUDENT,
          submittedAt: fmtDate(),
          auto: result.auto,
          breakdown: result.breakdown,
          words: result.words,
          matched: result.matched,
          over: result.over,
          final: null,
          comment: '',
          publishedAt: null,
        },
      ],
    }))
    setToast(`Submitted · provisional ${result.auto.toFixed(1)}/100`)
  }

  const openGrading = (sub: Submission) => {
    setSelectedSub(sub.id)
    setGrade(sub.final !== null ? String(sub.final) : String(sub.auto))
    setComment(sub.comment)
  }

  const publish = () => {
    const value = Number(grade)
    if (!selectedSub) return
    if (!Number.isFinite(value) || value < 0 || value > 100) {
      setToast('Final grade must be between 0 and 100.')
      return
    }
    setState((s) => ({
      ...s,
      submissions: s.submissions.map((sub) =>
        sub.id === selectedSub ? { ...sub, final: value, comment, publishedAt: fmtDate() } : sub,
      ),
    }))
    setToast('Grade published · notification queued for the student')
  }

  const sub = state.submissions.find((s) => s.id === selectedSub)
  const open = openCase ? caseById.get(openCase) : undefined
  const draft = openCase ? state.drafts[openCase] ?? emptyDraft() : emptyDraft()
  const latest = openCase ? latestFor(openCase) : undefined
  const words = draft.summary.trim() ? draft.summary.trim().split(/\s+/).length : 0

  return (
    <DemoShell
      tone="tone-teal"
      kicker="MED CASE"
      projectSlug="med-case"
      title={
        <>
          Clinical reasoning, <em>scored</em>.
        </>
      }
      lede={
        <>
          Two real workflows from the Django app: a student records keywords, a summary, a concept map and a diagnosis,
          submits for the deterministic score, and a formateur publishes the final grade with a comment. Drafts and
          submissions persist in your browser; the scoring formula mirrors the 40 / 30 / 20 / 10 rubric.
        </>
      }
      badges={[
        { text: 'Functional · student + formateur', kind: 'live' },
        { text: 'Deterministic scorer (no LLM)', kind: 'live' },
        { text: 'Ollama features disabled in this static demo', kind: 'sim' },
      ]}
      wide
    >
      <div className="app-frame">
        <div className="app-chrome">
          <span className="dots">
            <i />
            <i />
            <i />
          </span>
          <span className="url">medcase.demo / cases · session {role === 'student' ? STUDENT : 'formateur@medcase.ma'}</span>
          <span className="pill is-ok">localStorage</span>
        </div>
        <div className="app-shell">
          <nav className="app-side" aria-label="MED CASE sections">
            <div className="brand-line">
              <i>M</i>
              <b>MED CASE</b>
            </div>
            <button className={`side-link ${role === 'student' ? 'is-active' : ''}`} onClick={() => { setRole('student'); setOpenCase(null) }}>
              Student
            </button>
            <button className={`side-link ${role === 'teacher' ? 'is-active' : ''}`} onClick={() => { setRole('teacher'); setSelectedSub(null) }}>
              Formateur <small>{state.submissions.length}</small>
            </button>
            <div style={{ height: 1, background: 'var(--line)', margin: '10px 8px' }} />
            {CASES.map((c) => (
              <button
                key={c.id}
                className={`side-link ${openCase === c.id && role === 'student' ? 'is-active' : ''}`}
                onClick={() => {
                  setRole('student')
                  setOpenCase(c.id)
                }}
              >
                {c.title.split(' ').slice(0, 2).join(' ')}…
                <small>{latestFor(c.id) ? 'sub' : '—'}</small>
              </button>
            ))}
            <button className="side-link" style={{ marginTop: 10, color: 'var(--dim)' }} onClick={() => { if (window.confirm('Reset MED CASE demo data?')) { reset(); setOpenCase(null); setSelectedSub(null) } }}>
              Reset demo data
            </button>
          </nav>

          <div className="app-main">
            {toast && <div className="toast-row" style={{ marginBottom: 12 }}>✓ {toast}</div>}

            {role === 'student' && !open && (
              <>
                <div className="app-title">
                  <h2>Assigned cases</h2>
                  <p>{STUDENT}</p>
                </div>
                <div className="split">
                  {CASES.map((c) => {
                    const last = latestFor(c.id)
                    const d = state.drafts[c.id]
                    const started = !!d && (d.keywords || d.summary || d.map || d.diagnosis)
                    return (
                      <div className="pblock" key={c.id} style={{ alignSelf: 'start' }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                          <span className="pill is-info">{c.specialty}</span>
                          <span className="pill">{c.level}</span>
                          {last ? (
                            last.publishedAt ? (
                              <span className="pill is-ok">graded {last.final}/100</span>
                            ) : (
                              <span className="pill is-warn">submitted · provisional</span>
                            )
                          ) : started ? (
                            <span className="pill">draft saved</span>
                          ) : (
                            <span className="pill">not started</span>
                          )}
                        </div>
                        <h3 style={{ margin: '0 0 8px', fontSize: 16, fontWeight: 550 }}>{c.title}</h3>
                        <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--muted)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                          {c.prompt}
                        </p>
                        <button className="btn-sm is-primary" onClick={() => setOpenCase(c.id)}>
                          {last ? 'Review submission' : started ? 'Continue draft' : 'Open case'}
                        </button>
                      </div>
                    )
                  })}
                </div>
                <p className="demo-note" style={{ marginTop: 18 }}>
                  <strong>Not shown:</strong> the Ollama tutor, debrief, replay and case-generation endpoints. The dossier
                  documents them; this page deliberately keeps only the deterministic path that works with no model.
                </p>
              </>
            )}

            {role === 'student' && open && (
              <>
                <div className="app-title">
                  <h2>{open.title}</h2>
                  <button className="btn-sm" onClick={() => setOpenCase(null)}>
                    ← All cases
                  </button>
                </div>
                <div className="pblock" style={{ marginBottom: 14 }}>
                  <h2>
                    Stem <span>{open.specialty}</span>
                  </h2>
                  <p style={{ margin: 0, fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.65 }}>{open.prompt}</p>
                </div>

                <div className="split">
                  <div className="pblock">
                    <h2>
                      Workspace <span>autosaved</span>
                    </h2>
                    <div className="inline-form">
                      <div className="field">
                        <label htmlFor="mc-kw">Keywords (comma separated)</label>
                        <input
                          id="mc-kw"
                          value={draft.keywords}
                          onChange={(e) => updateDraft(open.id, { keywords: e.target.value })}
                          placeholder="chest pain, radiation, ECG…"
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="mc-sum">Summary ({words} words · full credit 50–400)</label>
                        <textarea
                          id="mc-sum"
                          value={draft.summary}
                          onChange={(e) => updateDraft(open.id, { summary: e.target.value })}
                          placeholder="Reasoning, findings, differential, plan…"
                          rows={6}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="mc-map">Concept map (comma separated nodes, target {open.mapTargets})</label>
                        <input
                          id="mc-map"
                          value={draft.map}
                          onChange={(e) => updateDraft(open.id, { map: e.target.value })}
                          placeholder="risk factors, ECG, troponin, reperfusion…"
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="mc-diag">Diagnosis</label>
                        <select id="mc-diag" value={draft.diagnosis} onChange={(e) => updateDraft(open.id, { diagnosis: e.target.value })}>
                          <option value="">Select…</option>
                          {open.options.map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      </div>
                      <div className="btn-row">
                        <button className="btn-sm is-primary" onClick={() => submit(open)}>
                          Submit for scoring
                        </button>
                        <span className="status-line" style={{ alignSelf: 'center' }}>
                          <span className="spark" /> draft stored as you type
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="panel">
                    <section className="pblock">
                      <h2>
                        Rubric <span>40/30/20/10</span>
                      </h2>
                      <div className="kv">
                        <div>
                          <span className="k">Keywords</span>
                          <span className="v">40%</span>
                        </div>
                        <div>
                          <span className="k">Summary</span>
                          <span className="v">30%</span>
                        </div>
                        <div>
                          <span className="k">Concept map</span>
                          <span className="v">20%</span>
                        </div>
                        <div>
                          <span className="k">Diagnosis</span>
                          <span className="v">10%</span>
                        </div>
                      </div>
                    </section>

                    {latest ? (
                      <section className="pblock">
                        <h2>
                          Latest submission <span>{latest.publishedAt ? 'published' : 'provisional'}</span>
                        </h2>
                        <div style={{ fontFamily: 'var(--serif)', fontSize: 34, lineHeight: 1 }}>
                          {latest.publishedAt ? latest.final : latest.auto}
                          <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--dim)' }}> / 100</span>
                        </div>
                        <div className="bar-list" style={{ marginTop: 10 }}>
                          {(
                            [
                              ['Keywords', latest.breakdown.k, WEIGHTS.k],
                              ['Summary', latest.breakdown.s, WEIGHTS.s],
                              ['Concept map', latest.breakdown.m, WEIGHTS.m],
                              ['Diagnosis', latest.breakdown.d, WEIGHTS.d],
                            ] as const
                          ).map(([label, axis, weight]) => (
                            <div className="bar-item" key={label}>
                              <div className="lbl">
                                <span>
                                  {label} · {weight}% weight
                                </span>
                                <b>{Math.round((axis * weight) / 10) / 10} pts</b>
                              </div>
                              <div className="bar">
                                <i style={{ width: `${axis}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="truth-table" style={{ marginTop: 12 }}>
                          <span>Words</span>
                          <b>{latest.words}</b>
                          <span>Keywords matched</span>
                          <b>{latest.matched} / {open.keywords.length}</b>
                          {latest.over > 0 && (
                            <>
                              <span>Extra keywords (flagged)</span>
                              <b>+{latest.over}</b>
                            </>
                          )}
                          <span>Submitted</span>
                          <b>{latest.submittedAt}</b>
                        </div>
                        {latest.publishedAt && (
                          <div className="toast-row" style={{ marginTop: 12 }}>
                            Final: {latest.final}/100 · “{latest.comment || 'no comment'}”
                          </div>
                        )}
                      </section>
                    ) : (
                      <section className="pblock">
                        <h2>Latest submission</h2>
                        <div className="empty">Submit the three axes and a diagnosis to see the provisional score.</div>
                      </section>
                    )}

                    <section className="pblock">
                      <h2>
                        Local AI <span>off</span>
                      </h2>
                      <div className="btn-row">
                        <button className="btn-sm" disabled>
                          Tutor hint
                        </button>
                        <button className="btn-sm" disabled>
                          Debrief
                        </button>
                        <button className="btn-sm" disabled>
                          Generate case
                        </button>
                      </div>
                      <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--dim)' }}>
                        These endpoints need the local Ollama host (AI_ENABLED=true). A static page has no model, so the
                        buttons stay disabled rather than faking a response.
                      </p>
                    </section>
                  </div>
                </div>
              </>
            )}

            {role === 'teacher' && (
              <>
                <div className="app-title">
                  <h2>Submissions to grade</h2>
                  <p>formateur@medcase.ma</p>
                </div>
                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Case</th>
                      <th style={{ textAlign: 'right' }}>Auto</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {[...state.submissions].reverse().map((s) => {
                      const c = caseById.get(s.caseId)
                      return (
                        <tr key={s.id}>
                          <td>{s.student}</td>
                          <td>{c?.title ?? s.caseId}</td>
                          <td className="num">{s.auto.toFixed(1)}</td>
                          <td>
                            {s.publishedAt ? (
                              <span className="pill is-ok">published {s.final}</span>
                            ) : (
                              <span className="pill is-warn">pending</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button className="btn-sm" onClick={() => openGrading(s)}>
                              {s.publishedAt ? 'Edit' : 'Grade'}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {state.submissions.length === 0 && <div className="empty">No submissions yet.</div>}

                {sub && (
                  <div className="pblock" style={{ marginTop: 16 }}>
                    <h2>
                      Grade submission <span>{caseById.get(sub.caseId)?.title}</span>
                    </h2>
                    <div className="split">
                      <div className="inline-form">
                        <div className="field">
                          <label htmlFor="gr-final">Final grade (0–100)</label>
                          <input id="gr-final" type="number" min="0" max="100" value={grade} onChange={(e) => setGrade(e.target.value)} />
                        </div>
                        <div className="field">
                          <label htmlFor="gr-comment">Comment for the student</label>
                          <textarea id="gr-comment" rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What was strong, what was missing…" />
                        </div>
                        <div className="btn-row">
                          <button className="btn-sm is-primary" onClick={publish}>
                            Publish grade
                          </button>
                          {sub.publishedAt && (
                            <button className="btn-sm" onClick={() => setSelectedSub(null)}>
                              Close
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="kv">
                          <div>
                            <span className="k">Student</span>
                            <span className="v">{sub.student}</span>
                          </div>
                          <div>
                            <span className="k">Auto score</span>
                            <span className="v">{sub.auto.toFixed(1)} / 100</span>
                          </div>
                          <div>
                            <span className="k">Submitted</span>
                            <span className="v">{sub.submittedAt}</span>
                          </div>
                        </div>
                        <div className="bar-list" style={{ marginTop: 12 }}>
                          {(
                            [
                              ['Keywords', sub.breakdown.k],
                              ['Summary', sub.breakdown.s],
                              ['Concept map', sub.breakdown.m],
                              ['Diagnosis', sub.breakdown.d],
                            ] as const
                          ).map(([label, axis]) => (
                            <div className="bar-item" key={label}>
                              <div className="lbl">
                                <span>{label}</span>
                                <b>{axis}%</b>
                              </div>
                              <div className="bar">
                                <i style={{ width: `${axis}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                        {sub.publishedAt && (
                          <p style={{ fontSize: 11.5, color: 'var(--dim)', marginTop: 12 }}>
                            Published {sub.publishedAt} · notification delivered to the student dashboard in the Django app.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <p className="demo-note">
        <strong>Scoring:</strong> keyword coverage, summary band 50–400 words, concept-map nodes and exact diagnosis, weighted
        40/30/20/10 — the deterministic scorer from the repo, re-implemented in TypeScript. The decay outside the summary
        band is simplified here; the Django implementation is the reference. <strong>Persistence:</strong> drafts and
        submissions live in localStorage on this device, not in the Django/SQLite backend.
      </p>
    </DemoShell>
  )
}
