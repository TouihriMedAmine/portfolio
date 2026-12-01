import { useMemo, useState, type FormEvent } from 'react'
import { DemoShell } from '../../components/DemoShell'
import { isoDay, money, monthKey, monthLabel, shiftMonth, uid, usePersistentState } from '../../lib/storage'

type Kind = 'income' | 'expense'
type Period = 'weekly' | 'monthly' | 'trimester' | 'semester'

type Txn = { id: string; date: string; desc: string; amount: number; cat: string; kind: Kind }
type Planned = { id: string; name: string; amount: number; period: Period; cat: string }
type BudgetState = { txns: Txn[]; planned: Planned[] }

const CATEGORIES = ['Housing', 'Food', 'Transport', 'Study', 'Leisure', 'Health', 'Other']
const PERIODS: { id: Period; label: string }[] = [
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'trimester', label: 'Trimester' },
  { id: 'semester', label: 'Semester' },
]
const TRIMESTER_WEEKS = 13

function perMonth(p: Planned) {
  if (p.period === 'weekly') return (p.amount * TRIMESTER_WEEKS) / 3
  if (p.period === 'trimester') return p.amount / 3
  if (p.period === 'semester') return p.amount / 6
  return p.amount
}

function seed(): BudgetState {
  const today = new Date().getDate()
  const day = (ago: number) => isoDay(Math.max(1, today - ago))
  return {
    txns: [
      { id: uid(), date: day(0), desc: 'Rent — studio', amount: 480, cat: 'Housing', kind: 'expense' },
      { id: uid(), date: day(1), desc: 'ESPRIT semester instalment', amount: 620, cat: 'Study', kind: 'expense' },
      { id: uid(), date: day(2), desc: 'Freelance — landing page', amount: 350, cat: 'Other', kind: 'income' },
      { id: uid(), date: day(3), desc: 'Weekly groceries', amount: 74.3, cat: 'Food', kind: 'expense' },
      { id: uid(), date: day(4), desc: 'Navigo / metro top-up', amount: 28, cat: 'Transport', kind: 'expense' },
      { id: uid(), date: day(5), desc: 'GPU cloud credits', amount: 42.5, cat: 'Other', kind: 'expense' },
      { id: uid(), date: day(6), desc: 'Dinner with housemates', amount: 36, cat: 'Leisure', kind: 'expense' },
      { id: uid(), date: day(7), desc: 'Pharmacy', amount: 19.8, cat: 'Health', kind: 'expense' },
    ],
    planned: [
      { id: uid(), name: 'Rent', amount: 480, period: 'monthly', cat: 'Housing' },
      { id: uid(), name: 'Groceries', amount: 85, period: 'weekly', cat: 'Food' },
      { id: uid(), name: 'Transport pass', amount: 28, period: 'monthly', cat: 'Transport' },
      { id: uid(), name: 'Sport club', amount: 210, period: 'semester', cat: 'Leisure' },
    ],
  }
}

export default function BudgetDemo() {
  const [state, setState, reset] = usePersistentState<BudgetState>('portfolio:budget:v1', seed)
  const [tab, setTab] = useState<'overview' | 'tx' | 'plan'>('overview')
  const [month, setMonth] = useState(monthKey())
  const [error, setError] = useState('')

  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [cat, setCat] = useState(CATEGORIES[1])
  const [kind, setKind] = useState<Kind>('expense')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))

  const [planName, setPlanName] = useState('')
  const [planAmount, setPlanAmount] = useState('')
  const [planPeriod, setPlanPeriod] = useState<Period>('monthly')
  const [planCat, setPlanCat] = useState(CATEGORIES[0])

  const monthTx = useMemo(() => state.txns.filter((t) => t.date.startsWith(month)), [state.txns, month])
  const income = monthTx.filter((t) => t.kind === 'income').reduce((n, t) => n + t.amount, 0)
  const spend = monthTx.filter((t) => t.kind === 'expense').reduce((n, t) => n + t.amount, 0)
  const planTotal = state.planned.reduce((n, p) => n + perMonth(p), 0)

  const byCat = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of monthTx) {
      if (t.kind !== 'expense') continue
      m.set(t.cat, (m.get(t.cat) ?? 0) + t.amount)
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [monthTx])
  const maxCat = Math.max(1, ...byCat.map(([, v]) => v))

  const addTxn = (e: FormEvent) => {
    e.preventDefault()
    const value = Number(amount)
    if (!desc.trim()) return setError('Give the transaction a label.')
    if (!Number.isFinite(value) || value <= 0) return setError('Amount must be a positive number.')
    if (!date) return setError('Pick a date.')
    setError('')
    setState((s) => ({ ...s, txns: [{ id: uid(), desc: desc.trim(), amount: value, cat, kind, date }, ...s.txns] }))
    setDesc('')
    setAmount('')
    setMonth(date.slice(0, 7))
  }

  const addPlan = (e: FormEvent) => {
    e.preventDefault()
    const value = Number(planAmount)
    if (!planName.trim()) return setError('Give the planned item a name.')
    if (!Number.isFinite(value) || value <= 0) return setError('Planned amount must be positive.')
    setError('')
    setState((s) => ({
      ...s,
      planned: [...s.planned, { id: uid(), name: planName.trim(), amount: value, period: planPeriod, cat: planCat }],
    }))
    setPlanName('')
    setPlanAmount('')
  }

  const removeTxn = (id: string) =>
    setState((s) => ({ ...s, txns: s.txns.filter((t) => t.id !== id) }))
  const removePlan = (id: string) =>
    setState((s) => ({ ...s, planned: s.planned.filter((p) => p.id !== id) }))

  const recent = [...monthTx].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6)

  return (
    <DemoShell
      tone="tone-blue"
      kicker="BUDGET MANAGER"
      projectSlug="budget-manager"
      title={
        <>
          A ledger that <em>remembers</em>.
        </>
      }
      lede={
        <>
          The real app is Django REST + React with token auth. This browser build keeps the same core model — income and
          expenses, categories, and planned items with weekly / monthly / trimester / semester periods — and persists
          every change to localStorage, so a reload or a new visit finds your ledger intact.
        </>
      }
      badges={[
        { text: 'Functional · writes persist across reloads', kind: 'live' },
        { text: 'localStorage replaces the offline Django API', kind: 'sim' },
        { text: 'Same domain rules as the repo' },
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
          <span className="url">budget-manager.demo / personal ledger · TND</span>
          <span className="pill is-ok">persisted</span>
        </div>
        <div className="app-shell">
          <nav className="app-side" aria-label="Budget sections">
            <div className="brand-line">
              <i>B</i>
              <b>Budget</b>
            </div>
            <button className={`side-link ${tab === 'overview' ? 'is-active' : ''}`} onClick={() => setTab('overview')}>
              Overview <small>{monthTx.length}</small>
            </button>
            <button className={`side-link ${tab === 'tx' ? 'is-active' : ''}`} onClick={() => setTab('tx')}>
              Transactions <small>{state.txns.length}</small>
            </button>
            <button className={`side-link ${tab === 'plan' ? 'is-active' : ''}`} onClick={() => setTab('plan')}>
              Planned <small>{state.planned.length}</small>
            </button>
            <button className="side-link" style={{ marginTop: 12, color: 'var(--dim)' }} onClick={() => { if (window.confirm('Reset the ledger to the demo data?')) reset() }}>
              Reset demo data
            </button>
          </nav>

          <div className="app-main">
            <div className="app-title">
              <h2>{tab === 'overview' ? 'Overview' : tab === 'tx' ? 'Transactions' : 'Planned spending'}</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button className="btn-sm" onClick={() => setMonth((m) => shiftMonth(m, -1))} aria-label="Previous month">
                  ←
                </button>
                <span className="mono" style={{ fontSize: 11, letterSpacing: '0.08em', color: 'var(--muted)' }}>
                  {monthLabel(month)}
                </span>
                <button className="btn-sm" onClick={() => setMonth((m) => shiftMonth(m, 1))} aria-label="Next month">
                  →
                </button>
              </div>
            </div>

            {tab === 'overview' && (
              <>
                <div className="stat-grid">
                  <div className="stat">
                    <span>Income</span>
                    <b>{money(income)}</b>
                  </div>
                  <div className="stat">
                    <span>Spent</span>
                    <b>{money(spend)}</b>
                  </div>
                  <div className={`stat ${income - spend >= 0 ? 'is-tone' : ''}`}>
                    <span>Balance</span>
                    <b>{money(income - spend)}</b>
                  </div>
                  <div className="stat">
                    <span>Plan / month</span>
                    <b>{money(planTotal)}</b>
                  </div>
                </div>

                <div className="split">
                  <div className="pblock">
                    <h2>
                      Spend by category <span>TND</span>
                    </h2>
                    {byCat.length === 0 ? (
                      <div className="empty">No expenses recorded for {monthLabel(month)}.</div>
                    ) : (
                      <div className="bar-list">
                        {byCat.map(([c, v]) => (
                          <div className="bar-item" key={c}>
                            <div className="lbl">
                              <span>{c}</span>
                              <b>{money(v)}</b>
                            </div>
                            <div className="bar">
                              <i style={{ width: `${(v / maxCat) * 100}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="pblock">
                    <h2>Recent activity</h2>
                    {recent.length === 0 ? (
                      <div className="empty">Add a transaction to populate this month.</div>
                    ) : (
                      <table className="mini-table">
                        <tbody>
                          {recent.map((t) => (
                            <tr key={t.id}>
                              <td>
                                {t.desc}
                                <div style={{ fontSize: 10.5, color: 'var(--dim)' }}>{t.date}</div>
                              </td>
                              <td className={`num ${t.kind === 'income' ? 'pos' : ''}`}>
                                {t.kind === 'income' ? '+' : '−'}
                                {money(t.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </>
            )}

            {tab === 'tx' && (
              <>
                <form className="inline-form pblock" onSubmit={addTxn} style={{ marginBottom: 16 }}>
                  <h2>Record a transaction</h2>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="tx-desc">Label</label>
                      <input id="tx-desc" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Café, book, salary…" />
                    </div>
                    <div className="field">
                      <label htmlFor="tx-amount">Amount (TND)</label>
                      <input id="tx-amount" type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
                    </div>
                    <div className="field">
                      <label htmlFor="tx-date">Date</label>
                      <input id="tx-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="tx-cat">Category</label>
                      <select id="tx-cat" value={cat} onChange={(e) => setCat(e.target.value)}>
                        {CATEGORIES.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="tx-kind">Type</label>
                      <select id="tx-kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                        <option value="expense">Expense</option>
                        <option value="income">Income</option>
                      </select>
                    </div>
                  </div>
                  <div className="btn-row">
                    <button className="btn-sm is-primary" type="submit">
                      Add transaction
                    </button>
                  </div>
                </form>

                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Label</th>
                      <th>Category</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {[...state.txns]
                      .sort((a, b) => (a.date < b.date ? 1 : -1))
                      .map((t) => (
                        <tr key={t.id}>
                          <td className="num">{t.date}</td>
                          <td>{t.desc}</td>
                          <td>
                            <span className="pill">{t.cat}</span>
                          </td>
                          <td className={`num ${t.kind === 'income' ? 'pos' : 'neg'}`}>
                            {t.kind === 'income' ? '+' : '−'}
                            {money(t.amount)}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button className="btn-sm is-danger" style={{ padding: '3px 8px' }} onClick={() => removeTxn(t.id)}>
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {state.txns.length === 0 && <div className="empty">Ledger is empty.</div>}
              </>
            )}

            {tab === 'plan' && (
              <>
                <form className="inline-form pblock" onSubmit={addPlan} style={{ marginBottom: 16 }}>
                  <h2>Plan a recurring expense</h2>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="plan-name">Name</label>
                      <input id="plan-name" value={planName} onChange={(e) => setPlanName(e.target.value)} placeholder="Rent, subscriptions…" />
                    </div>
                    <div className="field">
                      <label htmlFor="plan-amount">Amount (TND)</label>
                      <input id="plan-amount" type="number" step="0.01" min="0" value={planAmount} onChange={(e) => setPlanAmount(e.target.value)} placeholder="0.00" />
                    </div>
                    <div className="field">
                      <label htmlFor="plan-period">Period</label>
                      <select id="plan-period" value={planPeriod} onChange={(e) => setPlanPeriod(e.target.value as Period)}>
                        {PERIODS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="plan-cat">Category</label>
                      <select id="plan-cat" value={planCat} onChange={(e) => setPlanCat(e.target.value)}>
                        {CATEGORIES.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="btn-row">
                    <button className="btn-sm is-primary" type="submit">
                      Add planned item
                    </button>
                  </div>
                </form>

                <table className="mini-table">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Category</th>
                      <th>Period</th>
                      <th style={{ textAlign: 'right' }}>Amount</th>
                      <th style={{ textAlign: 'right' }}>Per month</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {state.planned.map((p) => (
                      <tr key={p.id}>
                        <td>{p.name}</td>
                        <td>
                          <span className="pill">{p.cat}</span>
                        </td>
                        <td className="num">{p.period}</td>
                        <td className="num">{money(p.amount)}</td>
                        <td className="num" style={{ color: 'var(--tone)' }}>
                          {money(perMonth(p))}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button className="btn-sm is-danger" style={{ padding: '3px 8px' }} onClick={() => removePlan(p.id)}>
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p style={{ fontSize: 12, color: 'var(--dim)', marginTop: 10 }}>
                  Normalisation uses {TRIMESTER_WEEKS} weeks per trimester: weekly × {TRIMESTER_WEEKS} ÷ 3, trimester ÷ 3,
                  semester ÷ 6. Totals: {money(planTotal)} TND / month.
                </p>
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
        <strong>Why localStorage:</strong> the original deployment pointed the React app at a Django API on Render; that
        free instance is asleep or gone, so a hosted demo could not promise durable storage at zero cost. This build keeps
        the schema (transactions + planned items with period normalisation) and writes to your browser instead — it
        survives reloads and revisits on the same device. <strong>Not shown here:</strong> token auth, user accounts and
        the admin CRUD screens from the Django side.
      </p>
    </DemoShell>
  )
}
