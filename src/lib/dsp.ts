/**
 * Minimal DSP stack for the FairPlay demo, ported in spirit from audio_engine/:
 * radix-2 FFT -> STFT -> log-spaced band peaks -> landmark hashes ->
 * offset-histogram matching. Runs on Float32 audio, no dependencies.
 */

export function fftInPlace(re: Float64Array, im: Float64Array) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      let t = re[i]
      re[i] = re[j]
      re[j] = t
      t = im[i]
      im[i] = im[j]
      im[j] = t
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len
    const wr = Math.cos(ang)
    const wi = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let cr = 1
      let ci = 0
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k]
        const ai = im[i + k]
        const br = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci
        const bi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr
        re[i + k] = ar + br
        im[i + k] = ai + bi
        re[i + k + len / 2] = ar - br
        im[i + k + len / 2] = ai - bi
        const ncr = cr * wr - ci * wi
        ci = cr * wi + ci * wr
        cr = ncr
      }
    }
  }
}

export type Stft = {
  frames: Float32Array[]
  frameRate: number
  binHz: number
  hopSeconds: number
}

export function stft(samples: Float32Array, sampleRate: number, nFft = 2048, hop = 512, maxHz = 5000): Stft {
  const frameCount = Math.floor((samples.length - nFft) / hop) + 1
  const maxBin = Math.min(nFft / 2, Math.ceil(maxHz / (sampleRate / nFft)))
  const window = new Float64Array(nFft)
  for (let i = 0; i < nFft; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (nFft - 1))

  const frames: Float32Array[] = new Array(Math.max(frameCount, 0))
  const re = new Float64Array(nFft)
  const im = new Float64Array(nFft)
  for (let f = 0; f < frameCount; f++) {
    const off = f * hop
    for (let i = 0; i < nFft; i++) {
      re[i] = samples[off + i] * window[i]
      im[i] = 0
    }
    fftInPlace(re, im)
    const mag = new Float32Array(maxBin)
    for (let b = 0; b < maxBin; b++) mag[b] = Math.hypot(re[b], im[b])
    frames[f] = mag
  }
  return {
    frames,
    frameRate: sampleRate / hop,
    binHz: sampleRate / nFft,
    hopSeconds: hop / sampleRate,
  }
}

export type Peak = { t: number; f: number; mag: number; frame: number; bin: number }

/** One maximum per log-spaced band per 300 ms window — the Shazam-style constellation. */
export function detectPeaks(s: Stft, windowSeconds = 0.3, bands = 6, fMin = 55, fMax = 5000): Peak[] {
  const winFrames = Math.max(1, Math.round(windowSeconds * s.frameRate))
  const edges: number[] = []
  for (let i = 0; i <= bands; i++) {
    const hz = fMin * Math.pow(fMax / fMin, i / bands)
    edges.push(Math.min(s.frames[0]?.length ?? 0, Math.round(hz / s.binHz)))
  }
  const peaks: Peak[] = []
  for (let w = 0; w < s.frames.length; w += winFrames) {
    const end = Math.min(s.frames.length, w + winFrames)
    for (let band = 0; band < bands; band++) {
      const b0 = edges[band]
      const b1 = edges[band + 1]
      if (b1 <= b0) continue
      let best = -1
      let bestFrame = w
      let bestBin = b0
      for (let f = w; f < end; f++) {
        const mag = s.frames[f]
        for (let b = b0; b < b1; b++) {
          if (mag[b] > best) {
            best = mag[b]
            bestFrame = f
            bestBin = b
          }
        }
      }
      if (best <= 0) continue
      peaks.push({
        t: bestFrame * s.hopSeconds * 1000,
        f: bestBin * s.binHz,
        mag: best,
        frame: bestFrame,
        bin: bestBin,
      })
    }
  }
  return peaks
}

export type HashEntry = { key: number; t: number }

/** Landmark pairs (anchor -> targets within 1 s). Quantised so small drift still matches. */
export function hashPeaks(peaks: Peak[], fanout = 8, maxDtMs = 1000): HashEntry[] {
  const out: HashEntry[] = []
  for (let i = 0; i < peaks.length; i++) {
    const a = peaks[i]
    let used = 0
    for (let j = i + 1; j < peaks.length && used < fanout; j++) {
      const b = peaks[j]
      const dt = b.t - a.t
      if (dt > maxDtMs) break
      if (dt < 0) continue
      const b1 = Math.round(a.bin / 2)
      const b2 = Math.round(b.bin / 2)
      const dtb = Math.round(dt / 50)
      out.push({ key: b1 * 1_000_000 + b2 * 100 + dtb, t: a.t })
      used++
    }
  }
  return out
}

export type CatalogIndex = Map<number, { trackId: string; t: number }[]>

export function buildIndex(tracks: { id: string; hashes: HashEntry[] }[]): CatalogIndex {
  const index: CatalogIndex = new Map()
  for (const track of tracks) {
    for (const h of track.hashes) {
      let list = index.get(h.key)
      if (!list) {
        list = []
        index.set(h.key, list)
      }
      list.push({ trackId: track.id, t: h.t })
    }
  }
  return index
}

export type MatchResult = {
  trackId: string
  inliers: number
  queryHashes: number
  confidence: number
  offsetMs: number
  histogram: { offset: number; count: number }[]
  candidates: { trackId: string; inliers: number }[]
}

export function matchHashes(query: HashEntry[], index: CatalogIndex, bucketMs = 50): MatchResult {
  const counts = new Map<string, number>()
  for (const q of query) {
    const hits = index.get(q.key)
    if (!hits) continue
    for (const h of hits) {
      const offset = Math.round((h.t - q.t) / bucketMs) * bucketMs
      const k = `${h.trackId}|${offset}`
      counts.set(k, (counts.get(k) ?? 0) + 1)
    }
  }

  const bestPerTrack = new Map<string, { inliers: number; offset: number; hist: Map<number, number> }>()
  for (const [k, count] of counts) {
    const sep = k.lastIndexOf('|')
    const trackId = k.slice(0, sep)
    const offset = Number(k.slice(sep + 1))
    let rec = bestPerTrack.get(trackId)
    if (!rec) {
      rec = { inliers: 0, offset: 0, hist: new Map() }
      bestPerTrack.set(trackId, rec)
    }
    rec.hist.set(offset, count)
    if (count > rec.inliers) {
      rec.inliers = count
      rec.offset = offset
    }
  }

  const candidates = [...bestPerTrack.entries()]
    .map(([trackId, rec]) => ({ trackId, inliers: rec.inliers }))
    .sort((a, b) => b.inliers - a.inliers)

  const bestId = candidates[0]?.trackId ?? ''
  const best = bestPerTrack.get(bestId)
  const histogram = best
    ? [...best.hist.entries()]
        .map(([offset, count]) => ({ offset, count }))
        .sort((a, b) => a.offset - b.offset)
    : []

  return {
    trackId: bestId,
    inliers: best?.inliers ?? 0,
    queryHashes: query.length,
    confidence: query.length ? (best?.inliers ?? 0) / query.length : 0,
    offsetMs: best?.offset ?? 0,
    histogram,
    candidates: candidates.slice(0, 4),
  }
}

export type Fingerprint = {
  peaks: Peak[]
  hashes: HashEntry[]
  hopSeconds: number
}

export function fingerprint(samples: Float32Array, sampleRate: number): Fingerprint {
  const s = stft(samples, sampleRate)
  const peaks = detectPeaks(s)
  const hashes = hashPeaks(peaks)
  return { peaks, hashes, hopSeconds: s.hopSeconds }
}
