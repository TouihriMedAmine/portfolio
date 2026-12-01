import { useMemo, useState, type FormEvent } from 'react'
import { DemoShell } from '../../components/DemoShell'
import { money, uid, usePersistentState } from '../../lib/storage'

type Student = { id: string; name: string; level: string; subject: string }
type Tutor = { id: string; name: string; subjects: string }
type Session = {
  id: string
  studentId: string
  tutorId: string
  subject: string
  startsAt: string
  durationMin: number
  fee: number
  status: 'scheduled' | 'completed' | 'cancelled'
  paid: boolean
}
type TutorState = { students: Student[]; tutors: Tutor[]; sessions: Session[] }

function at(dayOffset: number, hour: number, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() + dayOffset)
  d.setHours(hour, minute, 0, 0)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

function seed(): TutorState {
  const students: Student[] = [
    { id: 'st1', name: 'Yasmine Mansouri', level: 'Terminale', subject: 'Mathematics' },
    { id: 'st2', name: 'Omar El Fassi', level: '1ère année', subject: 'Physics' },
    { id: 'st3', name: 'Leila Ben Salah', level: 'Terminale', subject: 'Computer science' },
  ]
  const tutors: Tutor[] = [
    { id: 'tu1', name: 'Amine Touihri', subjects: 'Mathematics · CS' },
    { id: 'tu2', name: 'Salma Kacem', subjects: 'Physics' },
  ]
  const sessions: Session[] = [
    { id: uid(), studentId: 'st1', tutorId: 'tu1', subject: 'Mathematics', startsAt: at(0, 19), durationMin: 60, fee: 45, status: 'scheduled', paid: false },
    { id: uid(), studentId: 'st2', tutorId: 'tu2', subject: 'Physics', startsAt: at(1, 17, 30), durationMin: 90, fee: 60, status: 'scheduled', paid: false },
    { id: uid(), studentId: 'st3', tutorId: 'tu1', subject: 'Computer science', startsAt: at(-2, 18), durationMin: 60, fee: 45, status: 'completed', paid: true },
    { id: uid(), studentId: 'st1', tutorId: 'tu1', subject: 'Mathematics', startsAt: at(-5, 19), durationMin: 60, fee: 45, status: 'completed', paid: false },
  ]
  return { students, tutors, sessions }
}

const TODAY = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long' })

function fmt(s: string) {
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return s
  return d.toLocaleString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function TutorTrackDemo() {
  const [state, setState, reset] = usePersistentState<TutorState>('portfolio:tutortrack:v1', seed)
  const [tab, setTab] = useState<'dash' | 'students' | 'schedule' | 'payments'>('dash')
  const [toast, setToast] = useState('')

  const [name, setName] = useState('')
  const [level, setLevel] = useState('Terminale')
  const [subject, setSubject] = useState('Mathematics')

  const [sid, setSid] = useState('st1')
  const [tid, setTid] = useState('tu1')
  const [sessSubject, setSessSubject] = useState('Mathematics')
  const [startsAt, setStartsAt] = useState(() => at(1, 18))
  const [duration, setDuration] = useState('60')
  const [fee, setFee] = useState('45')
  const [error, setError] = useState('')

  const notify = (m: string) => {
    setToast(m)
    setTimeout(() => setToast(''), 3000)
  }

  const studentById = useMemo(() => new Map(state.students.map((s) => [s.id, s])), [state.students])
  const tutorById = useMemo(() => new Map(state.tutors.map((t) => [t.id, t])), [state.tutors])

  const sorted = [...state.sessions].sort((a, b) => (a.startsAt < b.startsAt ? 1 : -1))
  const upcoming = state.sessions.filter((s) => s.status === 'scheduled').sort((a, b) => (a.startsAt < b.startsAt ? -1 : 1))
  const completed = state.sessions.filter((s) => s.status === 'completed')
  const revenue = completed.filter((s) => s.paid).reduce((n, s) => n + s.fee, 0)
  const outstanding = completed.filter((s) => !s.paid).reduce((n, s) => n + s.fee, 0)

  const addStudent = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Student name is required.')
    setError('')
    const id = uid()
    setState((s) => ({ ...s, students: [...s.students, { id, name: name.trim(), level, subject }] }))
    setName('')
    setSid(id)
    notify(`Student added · ${name.trim()}`)
  }

  const schedule = (e: FormEvent) => {
    e.preventDefault()
    const dur = Number(duration)
    const f = Number(fee)
    if (!startsAt) return setError('Pick a start date and time.')
    if (!Number.isFinite(dur) || dur <= 0) return setError('Duration must be positive.')
    if (!Number.isFinite(f) || f < 0) return setError('Fee must be zero or more.')
    setError('')
    setState((s) => ({
      ...s,
      sessions: [
        ...s.sessions,
        { id: uid(), studentId: sid, tutorId: tid, subject: sessSubject, startsAt, durationMin: dur, fee: f, status: 'scheduled', paid: false },
      ],
    }))
    notify(`Session scheduled · ${fmt(startsAt)} · reminder set`)
  }

  const setStatus = (id: string, status: Session['status']) =>
    setState((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === id ? { ...x, status } : x)) }))

  const togglePaid = (id: string) =>
    setState((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === id ? { ...x, paid: !x.paid } : x)) }))

  return (
    <DemoShell
      tone="tone-amber"
      kicker="TUTORTRACK"
      projectSlug="tutortrack"
      title={
        <>
          Sessions, fees and <em>follow-through</em>.
        </>
      }
      lede={
        <>
          The production app is an Expo client over an Express + SQLite API (live at tutortrack.enzonic.dev). This browser
          mirror keeps the everyday loop: register students, schedule sessions, close them, and track which fees are
          settled. Everything persists locally, and the reminder rule (19:00 for tomorrow, 19:05 retry) is shown as a
          simulated scheduler.
        </>
      }
      badges={[
        { text: 'Functional · scheduling + payments', kind: 'live' },
        { text: 'Push reminders simulated', kind: 'sim' },
        { text: 'Production API linked in the dossier', kind: 'live' },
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
          <span className="url">tutortrack.demo / dashboard · tutor session</span>
          <span className="pill is-ok">localStorage</span>
        </div>
        <div className="app-shell">
          <nav className="app-side" aria-label="TutorTrack sections">
            <div className="brand-line">
              <i>T</i>
              <b>TutorTrack</b>
            </div>
            <button className={`side-link ${tab === 'dash' ? 'is-active' : ''}`} onClick={() => setTab('dash')}>
              Dashboard <small>{upcoming.length}</small>
            </button>
            <button className={`side-link ${tab === 'students' ? 'is-active' : ''}`} onClick={() => setTab('students')}>
              Students <small>{state.students.length}</small>
            </button>
            <button className={`side-link ${tab === 'schedule' ? 'is-active' : ''}`} onClick={() => setTab('schedule')}>
              Schedule
            </button>
            <button className={`side-link ${tab === 'payments' ? 'is-active' : ''}`} onClick={() => setTab('payments')}>
              Payments <small>{outstanding > 0 ? '!' : '✓'}</small>
            </button>
            <button className="side-link" style={{ marginTop: 12, color: 'var(--dim)' }} onClick={() => { if (window.confirm('Reset TutorTrack demo data?')) reset() }}>
              Reset demo data
            </button>
          </nav>

          <div className="app-main">
            {toast && <div className="toast-row" style={{ marginBottom: 12 }}>✓ {toast}</div>}

            {tab === 'dash' && (
              <>
                <div className="app-title">
                  <h2>Dashboard</h2>
                  <p>{TODAY}</p>
                </div>
                <div className="stat-grid">
                  <div className="stat">
                    <span>Upcoming</span>
                    <b>{upcoming.length}</b>
                  </div>
                  <div className="stat">
                    <span>Completed</span>
                    <b>{completed.length}</b>
                  </div>
                  <div className="stat is-tone">
                    <span>Collected</span>
                    <b>{money(revenue)}</b>
                  </div>
                  <div className="stat">
                    <span>Outstanding</span>
                    <b>{money(outstanding)}</b>
                  </div>
                </div>

                <div className="split">
                  <div className="pblock">
                    <h2>
                      Next sessions <span>scheduled</span>
                    </h2>
                    {upcoming.length === 0 ? (
                      <div className="empty">No scheduled sessions.</div>
                    ) : (
                      <table className="mini-table">
                        <tbody>
                          {upcoming.slice(0, 4).map((s) => (
                            <tr key={s.id}>
                              <td>
                                {studentById.get(s.studentId)?.name ?? s.studentId}
                                <div style={{ fontSize: 10.5, color: 'var(--dim)' }}>
                                  {s.subject} · {tutorById.get(s.tutorId)?.name ?? s.tutorId}
                                </div>
                              </td>
                              <td className="num">{fmt(s.startsAt)}</td>
                              <td style={{ textAlign: 'right' }}>
                                <button className="btn-sm" onClick={() => { setStatus(s.id, 'completed'); notify('Session marked completed') }}>
                                  Complete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                  <div className="pblock">
                    <h2>
                      Reminder scheduler <span>simulated</span>
                    </h2>
                    <div className="log">
                      <div>
                        <time>19:00</time> Reminder sweep · tomorrow&apos;s {upcoming.length} session(s) → push queue
                      </div>
                      <div>
                        <time>19:05</time> Retry pass · dedupe key = student + session date
                      </div>
                      <div>
                        <time>now</time> Browser demo: no Expo push credentials, no network call
                      </div>
                    </div>
                    <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--dim)' }}>
                      In production an Express scheduler runs at 19:00 and retries at 19:05 with deduplication before
                      calling Expo Push. The static demo cannot send device notifications.
                    </p>
                  </div>
                </div>
              </>
            )}

            {tab === 'students' && (
              <>
                <div className="app-title">
                  <h2>Students</h2>
                  <p>{state.students.length} enrolled</p>
                </div>
                <form className="inline-form pblock" onSubmit={addStudent} style={{ marginBottom: 16 }}>
                  <h2>Register a student</h2>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="st-name">Full name</label>
                      <input id="st-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Student name" />
                    </div>
                    <div className="field">
                      <label htmlFor="st-level">Level</label>
                      <select id="st-level" value={level} onChange={(e) => setLevel(e.target.value)}>
                        {['Terminale', '1ère année', '2ème année', 'Licence', 'Other'].map((l) => (
                          <option key={l}>{l}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="st-subj">Main subject</label>
                      <select id="st-subj" value={subject} onChange={(e) => setSubject(e.target.value)}>
                        {['Mathematics', 'Physics', 'Computer science', 'French', 'English'].map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="btn-row">
                    <button className="btn-sm is-primary" type="submit">
                      Add student
                    </button>
                  </div>
                </form>

                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Level</th>
                      <th>Subject</th>
                      <th>Sessions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.students.map((s) => (
                      <tr key={s.id}>
                        <td>{s.name}</td>
                        <td>{s.level}</td>
                        <td>
                          <span className="pill">{s.subject}</span>
                        </td>
                        <td className="num">{state.sessions.filter((x) => x.studentId === s.id).length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            {tab === 'schedule' && (
              <>
                <div className="app-title">
                  <h2>Schedule</h2>
                  <p>{state.sessions.length} sessions on record</p>
                </div>
                <form className="inline-form pblock" onSubmit={schedule} style={{ marginBottom: 16 }}>
                  <h2>New session</h2>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="se-student">Student</label>
                      <select id="se-student" value={sid} onChange={(e) => setSid(e.target.value)}>
                        {state.students.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="se-tutor">Tutor</label>
                      <select id="se-tutor" value={tid} onChange={(e) => setTid(e.target.value)}>
                        {state.tutors.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="se-subject">Subject</label>
                      <input id="se-subject" value={sessSubject} onChange={(e) => setSessSubject(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="se-when">Starts at</label>
                      <input id="se-when" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="se-dur">Minutes</label>
                      <input id="se-dur" type="number" min="15" step="15" value={duration} onChange={(e) => setDuration(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="se-fee">Fee (TND)</label>
                      <input id="se-fee" type="number" min="0" step="5" value={fee} onChange={(e) => setFee(e.target.value)} />
                    </div>
                  </div>
                  <div className="btn-row">
                    <button className="btn-sm is-primary" type="submit">
                      Schedule session
                    </button>
                  </div>
                </form>

                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Student · tutor</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Fee</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map((s) => (
                      <tr key={s.id}>
                        <td className="num">{fmt(s.startsAt)}</td>
                        <td>
                          {studentById.get(s.studentId)?.name ?? '—'}
                          <div style={{ fontSize: 10.5, color: 'var(--dim)' }}>
                            {s.subject} · {tutorById.get(s.tutorId)?.name ?? '—'}
                          </div>
                        </td>
                        <td>
                          <span className={`pill ${s.status === 'completed' ? 'is-ok' : s.status === 'cancelled' ? 'is-warn' : ''}`}>{s.status}</span>
                        </td>
                        <td className="num">{money(s.fee)}</td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {s.status === 'scheduled' && (
                            <>
                              <button className="btn-sm" style={{ marginRight: 6 }} onClick={() => { setStatus(s.id, 'completed'); notify('Session marked completed') }}>
                                Complete
                              </button>
                              <button className="btn-sm" onClick={() => { setStatus(s.id, 'cancelled'); notify('Session cancelled') }}>
                                Cancel
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            {tab === 'payments' && (
              <>
                <div className="app-title">
                  <h2>Payments</h2>
                  <p>{money(outstanding)} outstanding</p>
                </div>
                <div className="stat-grid">
                  <div className="stat is-tone">
                    <span>Collected</span>
                    <b>{money(revenue)}</b>
                  </div>
                  <div className="stat">
                    <span>Outstanding</span>
                    <b>{money(outstanding)}</b>
                  </div>
                  <div className="stat">
                    <span>Completed</span>
                    <b>{completed.length}</b>
                  </div>
                </div>
                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Session</th>
                      <th>Student</th>
                      <th style={{ textAlign: 'right' }}>Fee</th>
                      <th>Payment</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {completed.map((s) => (
                      <tr key={s.id}>
                        <td className="num">{fmt(s.startsAt)}</td>
                        <td>{studentById.get(s.studentId)?.name ?? '—'}</td>
                        <td className="num">{money(s.fee)}</td>
                        <td>
                          <span className={`pill ${s.paid ? 'is-ok' : 'is-warn'}`}>{s.paid ? 'paid' : 'unpaid'}</span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn-sm" onClick={() => togglePaid(s.id)}>
                            {s.paid ? 'Mark unpaid' : 'Mark paid'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {completed.length === 0 && <div className="empty">Complete a session to record its fee.</div>}
              </>
            )}

            {error && (
              <p className="status-line is-err" style={{ marginTop: 12 }}>
                <span className="spark" /> {error}
              </p>
            )}
          </div>
        </div>
      </div>

      <p className="demo-note">
        <strong>Production surface:</strong> the real app pairs an Expo React Native client with an Express 5 API and
        SQLite (JWT sessions, bcrypt, photo uploads, Expo Push). The API answers health checks at{' '}
        <span className="mono">tutortrack.enzonic.dev/api/health</span>. <strong>This page:</strong> the same entities and
        workflows in React/DOM with localStorage persistence — no account isolation and no push delivery. Reminder timing
        and dedupe are described, not executed.
      </p>
    </DemoShell>
  )
}
