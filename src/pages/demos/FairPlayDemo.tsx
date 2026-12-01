import { useCallback, useEffect, useRef, useState } from 'react'
import { DemoShell } from '../../components/DemoShell'
import { matchHashes, type CatalogIndex, type Fingerprint, type MatchResult, type Peak } from '../../lib/dsp'
import {
  SR,
  buildCatalogIndex,
  degrade,
  fingerprintClip,
  slice,
  synthesizeCatalog,
  type DemoTrack,
  type IndexedTrack,
} from '../../lib/catalog'

type Catalog = { tracks: DemoTrack[]; indexed: IndexedTrack[]; index: CatalogIndex }

let catalogPromise: Promise<Catalog> | null = null
function getCatalog() {
  if (!catalogPromise) {
    catalogPromise = new Promise<Catalog>((resolve) => {
      setTimeout(() => {
        const tracks = synthesizeCatalog()
        setTimeout(() => {
          const { indexed, index } = buildCatalogIndex(tracks)
          resolve({ tracks, indexed, index })
        }, 40)
      }, 40)
    })
  }
  return catalogPromise
}

type Query = {
  label: string
  truth?: string
  peaks: Peak[]
  hashCount: number
  durationMs: number
  match: MatchResult
  elapsedMs: number
  clip: Float32Array
}

type Busy = 'boot' | 'idle' | 'clip' | 'record' | 'file'

export default function FairPlayDemo() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [query, setQuery] = useState<Query | null>(null)
  const [busy, setBusy] = useState<Busy>('boot')
  const [error, setError] = useState('')
  const [playing, setPlaying] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const [recPct, setRecPct] = useState(0)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  const mountedRef = useRef(true)
  const recTimerRef = useRef(0)
  const recRef = useRef<MediaRecorder | null>(null)

  useEffect(() => {
    mountedRef.current = true
    getCatalog().then((c) => {
      if (!mountedRef.current) return
      setCatalog(c)
      setBusy('idle')
    })
    return () => {
      mountedRef.current = false
      cancelAnimationFrame(recTimerRef.current)
      clearInterval(recTimerRef.current)
      sourceRef.current?.stop()
      audioCtxRef.current?.close().catch(() => {})
    }
  }, [])

  const ctx = useCallback(() => {
    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext()
    return audioCtxRef.current
  }, [])

  const play = useCallback(
    async (samples: Float32Array, label: string) => {
      const ac = ctx()
      await ac.resume()
      sourceRef.current?.stop()
      const buffer = ac.createBuffer(1, samples.length, SR)
      buffer.copyToChannel(new Float32Array(samples), 0)
      const src = ac.createBufferSource()
      src.buffer = buffer
      src.connect(ac.destination)
      src.onended = () => setPlaying((p) => (p === label ? null : p))
      src.start()
      sourceRef.current = src
      setPlaying(label)
    },
    [ctx],
  )

  const draw = useCallback((peaks: Peak[], durationMs: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const w = canvas.width
    const h = canvas.height
    const g = canvas.getContext('2d')
    if (!g) return
    g.clearRect(0, 0, w, h)
    g.strokeStyle = 'rgba(255,255,255,0.06)'
    g.lineWidth = 1
    for (let i = 1; i < 8; i++) {
      const x = (i / 8) * w
      g.beginPath()
      g.moveTo(x, 0)
      g.lineTo(x, h)
      g.stroke()
    }
    for (let i = 1; i < 5; i++) {
      const y = (i / 5) * h
      g.beginPath()
      g.moveTo(0, y)
      g.lineTo(w, y)
      g.stroke()
    }
    const fMin = 55
    const fMax = 5000
    for (const p of peaks) {
      const x = Math.min(1, p.t / durationMs) * w
      const y = h - (Math.log(Math.max(p.f, fMin) / fMin) / Math.log(fMax / fMin)) * h
      g.fillStyle = 'rgba(185, 168, 255, 0.85)'
      g.beginPath()
      g.arc(x, y, Math.max(1.6, (p.mag / Math.max(...peaks.map((q) => q.mag))) * 3), 0, Math.PI * 2)
      g.fill()
    }
  }, [])

  useEffect(() => {
    if (query) draw(query.peaks, query.durationMs)
  }, [query, draw])

  const identifySlice = useCallback(
    async (clip: Float32Array, opts: { label: string; truth?: string; seed: number }) => {
      if (!catalog) return
      setBusy(opts.label.startsWith('record') ? 'record' : opts.label.startsWith('file') ? 'file' : 'clip')
      setError('')
      const t0 = performance.now()
      await new Promise((r) => setTimeout(r, 20))
      try {
        const degraded = degrade(clip, opts.seed)
        const fp: Fingerprint = fingerprintClip(degraded)
        const match = matchHashes(fp.hashes, catalog.index)
        const elapsedMs = performance.now() - t0
        if (!mountedRef.current) return
        setQuery({
          label: opts.label,
          truth: opts.truth,
          peaks: fp.peaks,
          hashCount: fp.hashes.length,
          durationMs: (clip.length / SR) * 1000,
          match,
          elapsedMs,
          clip: degraded,
        })
      } catch (e: any) {
        setError(e?.message || 'Could not analyse this audio.')
      } finally {
        if (mountedRef.current) setBusy('idle')
      }
    },
    [catalog],
  )

  const toMono44 = useCallback(async (buf: AudioBuffer) => {
    if (buf.sampleRate === SR) {
      if (buf.numberOfChannels === 1) return buf.getChannelData(0)
      const a = buf.getChannelData(0)
      const b = buf.getChannelData(1)
      const mono = new Float32Array(a.length)
      for (let i = 0; i < a.length; i++) mono[i] = (a[i] + b[i]) / 2
      return mono
    }
    const off = new OfflineAudioContext(1, Math.ceil(buf.duration * SR), SR)
    const src = off.createBufferSource()
    src.buffer = buf
    src.connect(off.destination)
    src.start()
    const rendered = await off.startRendering()
    return rendered.getChannelData(0)
  }, [])

  const randomClip = useCallback(() => {
    if (!catalog) return
    const track = catalog.tracks[Math.floor(Math.random() * catalog.tracks.length)]
    const start = 0.6 + Math.random() * Math.max(0.1, track.seconds - 6.6)
    const clip = slice(track.samples, start, 6)
    identifySlice(clip, {
      label: `random 6 s excerpt · ${track.title} @ ${start.toFixed(1)}s`,
      truth: track.title,
      seed: Math.floor(start * 1000),
    })
  }, [catalog, identifySlice])

  const identifyTrackStart = useCallback(
    (track: DemoTrack) => {
      const clip = slice(track.samples, 1.2, 6)
      identifySlice(clip, { label: `6 s excerpt · ${track.title}`, truth: track.title, seed: 42 })
    },
    [identifySlice],
  )

  const record = useCallback(async () => {
    if (busy !== 'idle' || recording) return
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const rec = new MediaRecorder(stream)
      recRef.current = rec
      const chunks: BlobPart[] = []
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        setRecording(false)
        setRecPct(0)
        if (!mountedRef.current) return
        try {
          const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
          const arr = await blob.arrayBuffer()
          const decoded = await ctx().decodeAudioData(arr)
          const mono = await toMono44(decoded)
          await identifySlice(mono, { label: 'microphone · 5 s', seed: 99 })
        } catch (e: any) {
          setError(e?.message || 'Could not decode the recording.')
        }
      }
      rec.start()
      setRecording(true)
      setQuery(null)
      const started = performance.now()
      const tick = () => {
        const pct = Math.min(1, (performance.now() - started) / 5000)
        setRecPct(pct)
        if (pct < 1 && mountedRef.current) {
          recTimerRef.current = requestAnimationFrame(tick)
        } else {
          rec.stop()
        }
      }
      recTimerRef.current = requestAnimationFrame(tick)
    } catch (e: any) {
      setError(e?.name === 'NotAllowedError' ? 'Microphone permission denied.' : e?.message || 'Microphone unavailable.')
    }
  }, [busy, ctx, identifySlice, recording, toMono44])

  const onFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return
      setError('')
      try {
        setBusy('file')
        const arr = await file.arrayBuffer()
        const decoded = await ctx().decodeAudioData(arr)
        const mono = await toMono44(decoded)
        const start = Math.floor(Math.random() * Math.max(1, mono.length / SR - 6))
        const clip = mono.slice(start * SR, (start + 6) * SR)
        await identifySlice(clip, { label: `upload · ${file.name}`, seed: 5 })
      } catch (e: any) {
        setError(e?.message || 'Could not decode this file.')
        setBusy('idle')
      }
    },
    [ctx, identifySlice, toMono44],
  )

  const truthTitle = query?.truth
  const bestTitle = query
    ? catalog?.tracks.find((t) => t.id === query.match.trackId)?.title ?? '—'
    : '—'
  const accepted = query ? query.match.inliers >= 8 && query.match.confidence >= 0.12 : false
  const maxHist = query ? Math.max(1, ...query.match.histogram.map((h) => h.count)) : 1
  const totalHashes = catalog?.indexed.reduce((n, it) => n + it.fp.hashes.length, 0) ?? 0

  return (
    <DemoShell
      tone="tone-violet"
      kicker="FAIRPLAY"
      projectSlug="fairplay"
      title={
        <>
          Recognition by <em>landmarks</em>, not luck.
        </>
      }
      lede={
        <>
          This is a TypeScript port of FairPlay's fingerprint engine: STFT → log-spaced peaks → landmark hashes →
          offset histogram. Pick a synthesised track, cut a noisy six-second excerpt, and the matcher recovers which
          track it is <em>and where in the song</em> the excerpt started. You can also record five seconds from your
          microphone or upload a file.
        </>
      }
      badges={[
        { text: 'Real DSP · runs in this tab', kind: 'live' },
        { text: 'Synthesised catalog · no copyrighted audio' },
        { text: 'MediaRecorder + upload', kind: 'sim' },
      ]}
    >
      <div className="stage tone-violet">
        <div className="stage-bar">
          <span>FairPlay // identifier</span>
          <span className="dot-row">
            <i />
            <i />
            <i />
          </span>
        </div>
        <div className="stage-body fp-view">
          <div className="fp-steps">
            <div className={`fp-step ${catalog ? 'is-done' : ''}`}>
              <span className="n">01</span>
              <strong>Synthesise catalog</strong>
              <span className="mono" style={{ fontSize: 9.5, color: 'var(--dim)' }}>
                3 tracks · 12 s
              </span>
            </div>
            <div className={`fp-step ${catalog ? 'is-done' : ''}`}>
              <span className="n">02</span>
              <strong>Fingerprint</strong>
              <span className="mono" style={{ fontSize: 9.5, color: 'var(--dim)' }}>
                STFT → peaks → hashes
              </span>
            </div>
            <div className={`fp-step ${query ? 'is-done' : ''}`}>
              <span className="n">03</span>
              <strong>Match</strong>
              <span className="mono" style={{ fontSize: 9.5, color: 'var(--dim)' }}>
                offset histogram
              </span>
            </div>
            <div className={`fp-step ${query ? 'is-done' : ''}`}>
              <span className="n">04</span>
              <strong>Verdict</strong>
              <span className="mono" style={{ fontSize: 9.5, color: 'var(--dim)' }}>
                confidence ≥ 0.12
              </span>
            </div>
          </div>

          <div className="fp-canvas-wrap">
            <canvas ref={canvasRef} width={960} height={300} aria-label="Query constellation: peak time against log frequency" />
            <div className="fp-caption">
              <span>query constellation · time → / log-freq ↑</span>
              <span>{query ? `${query.peaks.length} peaks · ${query.hashCount} hashes` : 'waiting for audio'}</span>
            </div>
          </div>

          <div className="pblock" style={{ padding: 12 }}>
            <h2>
              Catalog <span>{catalog ? `${catalog.tracks.length} tracks linked` : 'building…'}</span>
            </h2>
            <div className="track-list">
              {(catalog?.tracks ?? []).map((t) => (
                <div className="track-row" key={t.id}>
                  <button
                    type="button"
                    className="play-btn"
                    aria-label={`Play ${t.title}`}
                    onClick={() => (playing === t.id ? (sourceRef.current?.stop(), setPlaying(null)) : play(t.samples, t.id))}
                  >
                    {playing === t.id ? '■' : '▶'}
                  </button>
                  <div className="meta">
                    <b>{t.title}</b>
                    <span>
                      {t.bpm} bpm · {t.seconds}s · synthesised
                    </span>
                  </div>
                  <button type="button" className="btn-sm" onClick={() => identifyTrackStart(t)} disabled={busy !== 'idle'}>
                    Identify
                  </button>
                </div>
              ))}
              {!catalog && (
                <div className="empty">{busy === 'boot' ? 'Synthesising audio and building the index…' : 'Catalog failed to load.'}</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <aside className="panel">
        <section className="pblock">
          <h2>
            Query <span>{busy === 'idle' ? 'ready' : busy}</span>
          </h2>
          <div className="btn-row">
            <button className="btn-sm is-primary" type="button" onClick={randomClip} disabled={!catalog || busy !== 'idle' || recording}>
              Random 6 s excerpt
            </button>
            <button className="btn-sm" type="button" onClick={record} disabled={!catalog || busy !== 'idle' || recording}>
              {recording ? `Recording ${Math.round(recPct * 100)}%` : 'Record 5 s'}
            </button>
            <label className="btn-sm" style={{ cursor: 'pointer' }}>
              Upload clip
              <input
                type="file"
                accept="audio/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  onFile(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </label>
          </div>
          {recording && (
            <div className="meter" style={{ marginTop: 10 }}>
              <i style={{ width: `${recPct * 100}%` }} />
            </div>
          )}
          {query && (
            <button
              className="btn-sm"
              type="button"
              style={{ marginTop: 10 }}
              onClick={() => {
                if (playing === 'query') {
                  sourceRef.current?.stop()
                  setPlaying(null)
                } else {
                  play(query.clip, 'query')
                }
              }}
            >
              {playing === 'query' ? 'Stop clip' : 'Play the degraded clip'}
            </button>
          )}
          {error && (
            <p className="status-line is-err" style={{ marginTop: 10 }}>
              <span className="spark" /> {error}
            </p>
          )}
          <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--dim)' }}>
            Excerpts are degraded with broadband noise and a gentle low-pass before matching, so a perfect score is not
            the point — the offset histogram is.
          </p>
        </section>

        <section className="pblock">
          <h2>
            Match <span>{query ? `${Math.round(query.match.confidence * 100)}% conf.` : '—'}</span>
          </h2>
          {!query ? (
            <div className="empty">{busy === 'boot' ? 'Building catalog…' : 'Run a query to see the verdict.'}</div>
          ) : (
            <>
              <div className="match-card">
                <div className="verdict">
                  <small>{accepted ? 'match accepted' : 'below threshold'}</small>
                  {accepted ? bestTitle : 'No confident match'}
                </div>
                <div className="kv">
                  <div>
                    <span className="k">True source</span>
                    <span className="v">{truthTitle ?? 'unknown (live audio)'}</span>
                  </div>
                  <div>
                    <span className="k">Inlier hashes</span>
                    <span className="v">
                      {query.match.inliers} / {query.hashCount}
                    </span>
                  </div>
                  <div>
                    <span className="k">Recovered offset</span>
                    <span className="v">{(query.match.offsetMs / 1000).toFixed(2)} s</span>
                  </div>
                  <div>
                    <span className="k">Search time</span>
                    <span className="v">{query.elapsedMs.toFixed(0)} ms</span>
                  </div>
                </div>
              </div>
              <div className="offset-hist" aria-label="Offset histogram">
                {query.match.histogram.slice(0, 90).map((h) => {
                  const hot = h.count >= maxHist * 0.98
                  return <i key={h.offset} className={hot ? 'hot' : ''} style={{ height: `${Math.max(3, (h.count / maxHist) * 100)}%` }} />
                })}
              </div>
              <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--dim)' }}>
                Offset histogram · the tall bar is the consensus position, not a raw similarity score.
              </p>
              {query.match.candidates.length > 1 && (
                <div style={{ marginTop: 10 }}>
                  <div className="bar-list">
                    {query.match.candidates.slice(1).map((c) => {
                      const t = catalog?.tracks.find((x) => x.id === c.trackId)
                      return (
                        <div className="bar-item" key={c.trackId}>
                          <div className="lbl">
                            <span>{t?.title ?? c.trackId}</span>
                            <b>{c.inliers} inliers</b>
                          </div>
                          <div className="bar">
                            <i style={{ width: `${Math.min(100, (c.inliers / Math.max(1, query.match.inliers)) * 100)}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
              <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--dim)' }}>
                Source: {query.label}
              </p>
            </>
          )}
        </section>

        <section className="pblock">
          <h2>Engine</h2>
          <div className="kv">
            <div>
              <span className="k">Catalog hashes</span>
              <span className="v">{totalHashes.toLocaleString()}</span>
            </div>
            <div>
              <span className="k">FFT</span>
              <span className="v">2048 · hop 512</span>
            </div>
            <div>
              <span className="k">Peaks</span>
              <span className="v">6 log bands / 300 ms</span>
            </div>
            <div>
              <span className="k">Rate</span>
              <span className="v">44.1 kHz mono</span>
            </div>
          </div>
        </section>

        <p className="demo-note">
          <strong>Faithful to the repo:</strong> the same stages as <span className="mono">audio_engine/</span> — STFT,
          log-spaced spectral peaks, landmark pairs, 50 ms offset buckets and a confidence gate of 0.12. The sample rate
          (44.1 kHz) matches the Python engine, not the 16 kHz classifier. <strong>Different by necessity:</strong> songs
          are synthesised deterministically in your browser so no copyrighted audio is hosted, and the Django API is not
          involved in this page. FairPlay's real classifier (40 MFCCs → BiLSTM) is shown in the project dossier.
        </p>
      </aside>
    </DemoShell>
  )
}
