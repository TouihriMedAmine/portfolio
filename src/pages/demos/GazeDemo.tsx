import { useCallback, useEffect, useRef, useState } from 'react'
import { DemoShell } from '../../components/DemoShell'
import {
  VoteWindow,
  classify,
  gazeFeatures,
  normaliseSignal,
  type Calibration,
  type Pt,
  type Side,
} from '../../lib/gaze'

const VISION_CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task'

const MONITORS = ['Reference', 'Editor', 'Chat'] as const
const SIDE_TO_MONITOR: Record<Side, number> = { left: 0, center: 1, right: 2 }
const STEP_MS = 2500
const DWELL_MS = 280

type Status = 'idle' | 'loading' | 'ready' | 'error'

type CalibState = { active: boolean; step: number; pct: number }

export default function GazeDemo() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const landmarkerRef = useRef<any>(null)
  const rafRef = useRef(0)
  const runningRef = useRef(false)

  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const [delegate, setDelegate] = useState('—')
  const [fps, setFps] = useState(0)
  const [face, setFace] = useState(false)
  const [raw, setRaw] = useState(0)
  const [x, setX] = useState<number | null>(null)
  const [side, setSide] = useState<Side>('center')
  const [dwell, setDwell] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [switching, setSwitching] = useState(true)
  const [cal, setCal] = useState<Calibration | null>(null)
  const [calib, setCalib] = useState<CalibState>({ active: false, step: 0, pct: 0 })
  const [logs, setLogs] = useState<{ t: string; text: string }[]>([])

  const calRef = useRef<Calibration | null>(null)
  const switchingRef = useRef(switching)
  const selectedRef = useRef(selected)
  const voteRef = useRef(new VoteWindow(9))
  const candidateRef = useRef<{ side: Side; since: number }>({ side: 'center', since: 0 })
  const committedRef = useRef<Side>('center')
  const calibRef = useRef<{ active: boolean; step: number; start: number; samples: number[]; means: number[] }>({
    active: false,
    step: 0,
    start: 0,
    samples: [],
    means: [],
  })

  useEffect(() => {
    switchingRef.current = switching
  }, [switching])

  useEffect(() => {
    selectedRef.current = selected
  }, [selected])

  const pushLog = useCallback((text: string) => {
    const t = new Date().toLocaleTimeString([], { hour12: false })
    setLogs((prev) => [{ t, text }, ...prev].slice(0, 6))
  }, [])

  const stopAll = useCallback(() => {
    runningRef.current = false
    cancelAnimationFrame(rafRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    try {
      landmarkerRef.current?.close()
    } catch {
      /* already closed */
    }
    landmarkerRef.current = null
  }, [])

  useEffect(() => stopAll, [stopAll])

  const draw = useCallback((lm: Pt[] | null) => {
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video) return
    const w = video.videoWidth || 640
    const h = video.videoHeight || 480
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, w, h)
    if (!lm) return
    const iris = 'rgba(201, 242, 91, 0.95)'
    ctx.strokeStyle = 'rgba(201, 242, 91, 0.45)'
    ctx.fillStyle = iris
    ctx.lineWidth = Math.max(1.5, w / 400)

    const eyes: [number, number][] = [
      [468, 473],
    ]
    for (const [a, b] of eyes) {
      for (const i of [a, b]) {
        const p = lm[i]
        if (!p) continue
        ctx.beginPath()
        ctx.arc(p.x * w, p.y * h, Math.max(3, w / 160), 0, Math.PI * 2)
        ctx.fill()
      }
    }
    const midL = { x: (lm[33].x + lm[133].x) / 2, y: (lm[33].y + lm[133].y) / 2 }
    const midR = { x: (lm[362].x + lm[263].x) / 2, y: (lm[362].y + lm[263].y) / 2 }
    ctx.beginPath()
    ctx.moveTo(midL.x * w, midL.y * h)
    ctx.lineTo(lm[1].x * w, lm[1].y * h)
    ctx.lineTo(midR.x * w, midR.y * h)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.beginPath()
    ctx.arc(lm[1].x * w, lm[1].y * h, Math.max(2, w / 320), 0, Math.PI * 2)
    ctx.fill()
  }, [])

  const applySelection = useCallback(
    (voted: Side, now: number) => {
      const target = SIDE_TO_MONITOR[voted]
      if (switchingRef.current && target !== selectedRef.current) {
        selectedRef.current = target
        setSelected(target)
        const t = new Date().toLocaleTimeString([], { hour12: false })
        setLogs((prev) =>
          [{ t, text: `Focus → ${MONITORS[target]} (simulated SetForegroundWindow)` }, ...prev].slice(0, 6),
        )
      }
      candidateRef.current = { side: voted, since: now }
    },
    [],
  )

  const processLandmarks = useCallback(
    (lm: Pt[] | null, now: number) => {
      if (!lm) {
        setFace(false)
        setX(null)
        voteRef.current.clear()
        return
      }
      setFace(true)
      const f = gazeFeatures(lm)
      setRaw(f.raw)

      const c = calibRef.current
      if (c.active) {
        if (c.start === 0) c.start = now
        c.samples.push(f.raw)
        const pct = Math.min(1, (now - c.start) / STEP_MS)
        setCalib({ active: true, step: c.step, pct })
        if (pct >= 1) {
          c.means.push(c.samples.reduce((a, b) => a + b, 0) / c.samples.length)
          c.samples = []
          c.start = 0
          if (c.step < 2) {
            c.step += 1
            setCalib({ active: true, step: c.step, pct: 0 })
          } else {
            c.active = false
            const next: Calibration = { center: c.means[0], left: c.means[1], right: c.means[2] }
            calRef.current = next
            setCal(next)
            setCalib({ active: false, step: 3, pct: 1 })
            voteRef.current.clear()
            committedRef.current = 'center'
            candidateRef.current = { side: 'center', since: now }
            pushLog(`Calibration stored · centre ${next.center.toFixed(3)}`)
          }
        }
        return
      }

      const nx = normaliseSignal(f.raw, calRef.current)
      setX(nx)
      const voted = voteRef.current.push(classify(nx))
      setSide(voted)

      const cand = candidateRef.current
      if (voted !== cand.side) {
        candidateRef.current = { side: voted, since: now }
        setDwell(0)
      } else {
        const p = Math.min(1, (now - cand.since) / DWELL_MS)
        setDwell(p)
        if (p >= 1 && voted !== committedRef.current) {
          committedRef.current = voted
          applySelection(voted, now)
        }
      }
    },
    [applySelection, pushLog],
  )

  const loop = useCallback(() => {
    const video = videoRef.current
    const lm = landmarkerRef.current
    if (!runningRef.current || !video || !lm) return
    let frames = 0
    let windowStart = performance.now()
    let lastDetect = 0

    const tick = (now: number) => {
      if (!runningRef.current) return
      if (video.readyState >= 2 && now - lastDetect >= 32) {
        lastDetect = now
        try {
          const result = lm.detectForVideo(video, now)
          const landmarks = result?.faceLandmarks?.[0] as Pt[] | undefined
          processLandmarks(landmarks ?? null, now)
          draw(landmarks ?? null)
        } catch {
          /* transient detect error, keep the loop alive */
        }
        frames += 1
        if (now - windowStart >= 1000) {
          setFps(frames)
          frames = 0
          windowStart = now
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [draw, processLandmarks])

  const start = useCallback(async () => {
    setStatus('loading')
    setError('')
    try {
      const vision: any = await import(/* @vite-ignore */ `${VISION_CDN}/vision_bundle.mjs`)
      const fileset = await vision.FilesetResolver.forVisionTasks(`${VISION_CDN}/wasm`)
      let landmarker
      let usedDelegate = 'GPU'
      try {
        landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numFaces: 1,
        })
      } catch {
        usedDelegate = 'CPU'
        landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'CPU' },
          runningMode: 'VIDEO',
          numFaces: 1,
        })
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      })
      const video = videoRef.current
      if (!video) throw new Error('Video element missing')
      video.srcObject = stream
      await video.play()
      streamRef.current = stream
      landmarkerRef.current = landmarker
      setDelegate(usedDelegate)
      setStatus('ready')
      runningRef.current = true
      pushLog(`Face Landmarker ready (${usedDelegate}) · camera on`)
      loop()
    } catch (e: any) {
      stopAll()
      setStatus('error')
      setError(
        e?.name === 'NotAllowedError'
          ? 'Camera permission was denied. Allow camera access for this site and try again.'
          : e?.message || 'Could not start the camera or load the model.',
      )
    }
  }, [loop, pushLog, stopAll])

  const stop = useCallback(() => {
    stopAll()
    setStatus('idle')
    setFace(false)
    setX(null)
    setFps(0)
    pushLog('Camera stopped')
  }, [pushLog, stopAll])

  const startCalibration = useCallback(() => {
    if (status !== 'ready') return
    voteRef.current.clear()
    calibRef.current = { active: true, step: 0, start: 0, samples: [], means: [] }
    setCalib({ active: true, step: 0, pct: 0 })
    setCal(null)
    calRef.current = null
    pushLog('Calibration started · 3 targets × 2.5 s')
  }, [pushLog, status])

  const targetMonitor = SIDE_TO_MONITOR[side]
  const cursorPct = x === null ? null : Math.max(2, Math.min(98, ((x + 1) / 2) * 100))
  const steps = ['Look at the centre', 'Look at your left', 'Look at your right']

  return (
    <DemoShell
      tone="tone-lime"
      kicker="GAZESWITCH"
      projectSlug="gazeswitch"
      title={
        <>
          Eyes become the <em>only input</em>.
        </>
      }
      lede={
        <>
          A real on-device pipeline: MediaPipe Face Landmarker runs in your browser, head yaw and iris offset are
          fused into one horizontal signal, three-target calibration anchors it, and a majority vote plus dwell timer
          commits a selection. Nothing is uploaded — the model and the video stay on your machine.
        </>
      }
      badges={[
        { text: 'Real inference · MediaPipe FaceLandmarker', kind: 'live' },
        { text: 'Window focus simulated', kind: 'sim' },
        { text: 'Video never leaves the browser' },
      ]}
    >
      <div className="stage tone-lime">
        <div className="stage-bar">
          <span>GazeSwitch // session</span>
          <span className="dot-row">
            <i />
            <i />
            <i />
          </span>
        </div>
        <div className="stage-body gaze-stage">
          <div className="gaze-viewport">
            <video ref={videoRef} playsInline muted />
            <canvas ref={canvasRef} />
            <div className="gaze-hud">
              <span className={`hud-chip ${status === 'ready' ? 'live' : ''}`}>
                {status === 'ready' ? `live · ${fps} fps` : status === 'loading' ? 'loading model' : 'standby'}
              </span>
              <span className="hud-chip">{face ? 'face locked' : 'no face'}</span>
            </div>
            {status !== 'ready' && (
              <div className="gaze-placeholder">
                <span className="mono" style={{ color: 'var(--tone)', fontSize: 11, letterSpacing: '0.12em' }}>
                  {status === 'loading' ? 'FETCHING MODEL + CAMERA' : status === 'error' ? 'CAMERA UNAVAILABLE' : 'CAMERA OFF'}
                </span>
                <p>
                  {status === 'error'
                    ? error
                    : 'Start the camera to run the landmarker. First load downloads the model (~2 MB) from Google storage; it is cached by the browser afterwards.'}
                </p>
              </div>
            )}
          </div>

          <div className="gaze-monitors">
            {MONITORS.map((m, i) => (
              <button
                key={m}
                type="button"
                className={`gaze-monitor ${targetMonitor === i ? 'is-target' : ''} ${selected === i ? 'is-selected' : ''}`}
                onClick={() => {
                  selectedRef.current = i
                  setSelected(i)
                  pushLog(`Manual select → ${m}`)
                }}
                aria-label={`Monitor ${i + 1}: ${m}`}
              >
                <span>{m}</span>
              </button>
            ))}
          </div>

          <div className="gaze-gauge" aria-hidden="true">
            <div className="track">
              <div className="zone l" />
              <div className="zone r" />
            </div>
            {cursorPct !== null && <div className="cursor" style={{ left: `${cursorPct}%` }} />}
          </div>

          <div className="status-line" style={{ justifyContent: 'space-between' }}>
            <span>
              <span className="spark" />
              signal {x === null ? 'uncalibrated' : x.toFixed(2)} · raw {raw.toFixed(3)}
            </span>
            <span className="mono" style={{ fontSize: 10, color: 'var(--dim)' }}>
              left ← → right
            </span>
          </div>
        </div>
      </div>

      <aside className="panel">
        <section className="pblock">
          <h2>
            Engine <span>{status === 'ready' ? 'running' : status}</span>
          </h2>
          <div className="kv">
            <div>
              <span className="k">Model</span>
              <span className="v">face_landmarker.task</span>
            </div>
            <div>
              <span className="k">Delegate</span>
              <span className="v">{delegate}</span>
            </div>
            <div>
              <span className="k">Face</span>
              <span className="v">{face ? 'detected' : '—'}</span>
            </div>
            <div>
              <span className="k">Detection rate</span>
              <span className="v">{fps ? `${fps} fps` : '—'}</span>
            </div>
          </div>
          <div className="btn-row" style={{ marginTop: 12 }}>
            {status === 'ready' ? (
              <button className="btn-sm" type="button" onClick={stop}>
                Stop camera
              </button>
            ) : (
              <button className="btn-sm is-primary" type="button" onClick={start} disabled={status === 'loading'}>
                {status === 'loading' ? 'Loading…' : 'Start camera'}
              </button>
            )}
            <button className="btn-sm" type="button" onClick={startCalibration} disabled={status !== 'ready' || calib.active}>
              {calib.active ? 'Capturing…' : 'Calibrate'}
            </button>
          </div>
          {status === 'error' && (
            <p className="status-line is-err" style={{ marginTop: 10 }}>
              <span className="spark" /> {error}
            </p>
          )}
        </section>

        <section className="pblock">
          <h2>
            Calibration <span>{cal ? 'stored' : 'pending'}</span>
          </h2>
          <div className="calib-steps">
            {steps.map((label, i) => {
              const done = cal ? true : calib.active ? i < calib.step : false
              const value = cal ? [cal.center, cal.left, cal.right][i].toFixed(3) : '—'
              return (
                <div key={label} className={`calib-step ${done ? 'is-done' : ''}`}>
                  <span>
                    {i + 1}. {label}
                  </span>
                  <b>{calib.active && i === calib.step ? 'capturing' : value}</b>
                </div>
              )
            })}
          </div>
          {calib.active && (
            <div className="meter" style={{ marginTop: 10 }}>
              <i style={{ width: `${calib.pct * 100}%` }} />
            </div>
          )}
          {!cal && !calib.active && (
            <p style={{ margin: '10px 0 0', fontSize: 12, color: 'var(--dim)' }}>
              Without calibration the gaze zones are inert — the raw signal still moves the cursor.
            </p>
          )}
        </section>

        <section className="pblock">
          <h2>
            Output <span>{switching ? 'switching on' : 'observe only'}</span>
          </h2>
          <div className="kv">
            <div>
              <span className="k">Gaze target</span>
              <span className="v">{MONITORS[targetMonitor]}</span>
            </div>
            <div>
              <span className="k">Focused window</span>
              <span className="v">{selected === null ? 'none' : MONITORS[selected]}</span>
            </div>
            <div>
              <span className="k">Dwell</span>
              <span className="v">{Math.round(dwell * 100)}%</span>
            </div>
          </div>
          <div className="meter" style={{ marginTop: 10 }}>
            <i style={{ width: `${dwell * 100}%` }} />
          </div>
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, fontSize: 12.5, color: 'var(--muted)' }}>
            <input type="checkbox" checked={switching} onChange={(e) => setSwitching(e.target.checked)} />
            Commit focus when dwell completes (simulated)
          </label>
        </section>

        <section className="pblock">
          <h2>Event log</h2>
          {logs.length === 0 ? (
            <div className="empty" style={{ padding: '18px 10px' }}>
              No events yet.
            </div>
          ) : (
            <div className="log">
              {logs.map((l, i) => (
                <div key={`${l.t}-${i}`}>
                  <time>{l.t}</time>
                  {l.text}
                </div>
              ))}
            </div>
          )}
        </section>

        <p className="demo-note">
          <strong>What is real here:</strong> landmark detection, the yaw + iris fusion, calibration, voting and dwell
          logic all run live in this tab. <strong>What is simulated:</strong> bringing another window to the foreground
          mirrors the Win32 call in the desktop build — the browser cannot focus OS windows. Thresholds ({STEP_MS} ms
          calibration windows, 0.42 zone, 280 ms dwell) are browser retunes of the desktop config.
        </p>
      </aside>
    </DemoShell>
  )
}
