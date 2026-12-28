import {
  getMeterSpec,
  getSecondsPerTick,
  type BackingStyle,
  type GrooveStyle,
  type JudgmentKind,
  type Meter,
  type RhythmPattern,
  type SoundKit,
} from "./rhythmTypes"

type AudioContextCtor = typeof AudioContext

type ChordDef = {
  bass: number
  notes: number[]
}

const PROGRESSIONS: Record<GrooveStyle, ChordDef[]> = {
  neosoul: [
    { bass: 48, notes: [60, 64, 67, 71] }, // Cmaj7
    { bass: 45, notes: [57, 60, 64, 67] }, // Am7
    { bass: 50, notes: [62, 65, 69, 72] }, // Dm7
    { bass: 43, notes: [59, 62, 65, 67] }, // G7
  ],
  synthwave: [
    { bass: 45, notes: [57, 60, 64] }, // Am
    { bass: 41, notes: [53, 57, 60] }, // F
    { bass: 48, notes: [60, 64, 67] }, // C
    { bass: 43, notes: [55, 59, 62] }, // G
  ],
  lofi: [
    { bass: 50, notes: [62, 65, 69, 72] }, // Dm7
    { bass: 43, notes: [55, 59, 62, 65] }, // G7
    { bass: 48, notes: [60, 64, 67, 71] }, // Cmaj7
    { bass: 45, notes: [57, 60, 64, 67] }, // Am7
  ],
  chiptune: [
    { bass: 40, notes: [52, 55, 59] }, // Em
    { bass: 48, notes: [60, 64, 67] }, // C
    { bass: 43, notes: [55, 59, 62] }, // G
    { bass: 50, notes: [62, 66, 69] }, // D
  ],
}

function resolveAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null
  const win = window as Window & { webkitAudioContext?: AudioContextCtor }
  return window.AudioContext ?? win.webkitAudioContext ?? null
}

/** Sets Safari 17+ audioSession type to playback so Web Audio plays even with the iPhone mute switch on. */
export function activatePlaybackAudioSession(): void {
  if (typeof navigator === "undefined" || !("audioSession" in navigator)) return
  const session = (navigator as Navigator & { audioSession?: unknown }).audioSession
  if (typeof session !== "object" || session === null || !("type" in session)) return
  const typedSession = session as { type?: unknown }
  if (typedSession.type === "playback") return
  try {
    typedSession.type = "playback"
  } catch {
    // Ignore read-only audioSession shims in unsupported browsers.
  }
}

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}

/** Zero-dependency adaptive Web Audio groove engine with chord pads, basslines, drum fills, and multi-kit hits. */
export class RhythmAudioEngine {
  private ctx: AudioContext | null = null
  private activeNodes: AudioScheduledSourceNode[] = []
  private noiseBuffer: AudioBuffer | null = null
  private muted = false
  private primed = false

  setMuted(muted: boolean) {
    this.muted = muted
    if (muted) this.stopScheduled()
  }

  /** Lazily initializes and unlocks the AudioContext from a user gesture. */
  async ensureUnlocked(): Promise<boolean> {
    activatePlaybackAudioSession()
    if (this.ctx === null) {
      const Ctor = resolveAudioContextCtor()
      if (!Ctor) return false
      try {
        this.ctx = new Ctor()
      } catch {
        return false
      }
    }
    if ((this.ctx.state as string) !== "running") {
      try {
        await this.ctx.resume()
      } catch {
        return false
      }
    }
    if (this.ctx.state === "running" && !this.primed) {
      try {
        const silentBuffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate)
        const source = this.ctx.createBufferSource()
        source.buffer = silentBuffer
        source.connect(this.ctx.destination)
        source.start(0)
        this.primed = true
      } catch {
        // Ignore silent-buffer prime errors on restricted contexts.
      }
    }
    return this.ctx.state === "running"
  }

  /** Returns the current monotonic audio clock in seconds, or falls back to performance.now(). */
  nowSeconds(): number {
    if (this.ctx && this.ctx.state === "running") {
      return this.ctx.currentTime
    }
    return performance.now() / 1000
  }

  stopScheduled() {
    for (const node of this.activeNodes) {
      try {
        node.stop()
        node.disconnect()
      } catch {
        // Ignore already-stopped nodes.
      }
    }
    this.activeNodes = []
  }

  /** Schedules a 1-bar count-in or seamless drum-fill turnaround leading directly into beat 1 of the next phrase. */
  scheduleDrumFillBar(options: {
    startTimeSec: number
    bpm: number
    meter: Meter
    grooveStyle: GrooveStyle
    backingStyle: BackingStyle
    isCountIn: boolean
    transposeSemitones?: number
    chordIndex?: number
  }) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return
    const spec = getMeterSpec(options.meter)
    const secPerTick = getSecondsPerTick(options.bpm, options.meter)
    const secPerPulse = spec.ticksPerPulse * secPerTick
    const transpose = options.transposeSemitones ?? 0
    const prog = PROGRESSIONS[options.grooveStyle]
    const chord = prog[(options.chordIndex ?? 3) % prog.length] ?? prog[0]

    // Always place subtle clear pulse cues during count-in / fill so downbeat lock is unmistakable.
    for (let i = 0; i < spec.pulsesPerBar; i += 1) {
      const t = options.startTimeSec + i * secPerPulse
      const isDown = i === 0
      const isMed = spec.mediumAccentPulses.includes(i)
      this.scheduleWoodClick({
        time: t,
        frequency: isDown ? 1180 : isMed ? 920 : 810,
        gainPeak: options.isCountIn ? (isDown ? 0.28 : 0.16) : isDown ? 0.16 : 0.08,
        duration: 0.036,
      })
    }

    if (options.backingStyle === "click") return

    // Groove count-in or exciting snare/tom turnaround drum fill!
    if (options.isCountIn) {
      this.scheduleKick(options.startTimeSec, 0.16)
      if (spec.pulsesPerBar >= 4) {
        this.scheduleHiHat(options.startTimeSec + secPerPulse * 2, 0.04)
        this.scheduleHiHat(options.startTimeSec + secPerPulse * 3, 0.05)
      }
      return
    }

    if (chord) {
      this.scheduleChordPad({
        time: options.startTimeSec,
        notes: chord.notes.map((n) => n + transpose),
        duration: secPerPulse * spec.pulsesPerBar * 0.92,
        style: options.grooveStyle,
        gainPeak: 0.042,
      })
      this.scheduleBassNote({
        time: options.startTimeSec,
        midi: chord.bass + transpose,
        duration: secPerPulse * 1.4,
        style: options.grooveStyle,
        gainPeak: 0.085,
      })
    }

    // Lively snare & tom roll on the second half of the transition bar
    this.scheduleKick(options.startTimeSec, 0.22)
    const fillStartPulse = Math.max(1, spec.pulsesPerBar - 2)
    const fillStartTime = options.startTimeSec + fillStartPulse * secPerPulse
    const fillSteps = options.meter === "6/8" ? 4 : 6
    const fillSpan = (spec.pulsesPerBar - fillStartPulse) * secPerPulse
    const stepDur = fillSpan / fillSteps
    const tomFreqs = [230, 200, 175, 155, 138, 120]
    for (let s = 0; s < fillSteps; s += 1) {
      const ft = fillStartTime + s * stepDur
      const vol = 0.055 + (s / fillSteps) * 0.085
      this.scheduleSnare(ft, vol)
      this.scheduleTom(ft, tomFreqs[s % tomFreqs.length] ?? 160, vol * 0.9)
    }
  }

  /** Schedules a 2-bar chord-backed adaptive groove phrase without cancelling earlier scheduled audio. */
  schedulePhraseBacking(options: {
    startTimeSec: number
    pattern: RhythmPattern
    grooveStyle: GrooveStyle
    backingStyle: BackingStyle
    subdivideEighths: boolean
    /** 0 = basic groove + pad, 1 = + bass & punchy snare, 2 = + FEVER arp & double-time hats */
    comboLevel: 0 | 1 | 2
    transposeSemitones?: number
    phraseIndex?: number
  }) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return
    const spec = getMeterSpec(options.pattern.meter)
    const secPerTick = getSecondsPerTick(options.pattern.bpm, options.pattern.meter)
    const secPerPulse = spec.ticksPerPulse * secPerTick
    const barDur = spec.ticksPerBar * secPerTick
    const transpose = options.transposeSemitones ?? 0
    const prog = PROGRESSIONS[options.grooveStyle]

    // Crash shimmer on beat 1 of each new phrase for huge arcade feel
    if (options.backingStyle === "groove") {
      this.scheduleCrash(options.startTimeSec, options.comboLevel >= 2 ? 0.07 : 0.04)
    }

    for (let bar = 0; bar < options.pattern.bars; bar += 1) {
      const barTime = options.startTimeSec + bar * barDur
      const chord =
        options.pattern.customChords?.[bar] ??
        prog[((options.phraseIndex ?? 0) * 2 + bar) % prog.length] ??
        prog[0]

      if (options.backingStyle === "click") {
        for (let p = 0; p < spec.pulsesPerBar; p += 1) {
          const pt = barTime + p * secPerPulse
          const isDown = p === 0
          const isMed = spec.mediumAccentPulses.includes(p)
          this.scheduleWoodClick({
            time: pt,
            frequency: isDown ? 1050 : isMed ? 890 : 730,
            gainPeak: isDown ? 0.24 : isMed ? 0.17 : 0.11,
            duration: 0.038,
          })
          if (options.subdivideEighths && spec.ticksPerPulse >= 12) {
            this.scheduleWoodClick({
              time: pt + secPerPulse / 2,
              frequency: 520,
              gainPeak: 0.045,
              duration: 0.02,
            })
          }
        }
        continue
      }

      // Rich adaptive chord pad
      if (chord) {
        this.scheduleChordPad({
          time: barTime,
          notes: chord.notes.map((n) => n + transpose),
          duration: barDur * 0.94,
          style: options.grooveStyle,
          gainPeak: options.comboLevel >= 2 ? 0.056 : 0.042,
        })

        // Bassline locks in smoothly at comboLevel >= 1 (or light root note at 0)
        if (options.comboLevel >= 1) {
          this.scheduleBassNote({
            time: barTime,
            midi: chord.bass + transpose,
            duration: secPerPulse * 1.1,
            style: options.grooveStyle,
            gainPeak: 0.095,
          })
          if (spec.pulsesPerBar >= 4) {
            this.scheduleBassNote({
              time: barTime + secPerPulse * 2.5,
              midi: chord.bass + transpose + 7,
              duration: secPerPulse * 0.5,
              style: options.grooveStyle,
              gainPeak: 0.07,
            })
            this.scheduleBassNote({
              time: barTime + secPerPulse * 3,
              midi: chord.bass + transpose,
              duration: secPerPulse * 0.85,
              style: options.grooveStyle,
              gainPeak: 0.08,
            })
          } else if (spec.pulsesPerBar === 3) {
            this.scheduleBassNote({
              time: barTime + secPerPulse * 2,
              midi: chord.bass + transpose + 7,
              duration: secPerPulse * 0.75,
              style: options.grooveStyle,
              gainPeak: 0.075,
            })
          } else {
            this.scheduleBassNote({
              time: barTime + secPerPulse * 3,
              midi: chord.bass + transpose + 7,
              duration: secPerPulse * 1.6,
              style: options.grooveStyle,
              gainPeak: 0.08,
            })
          }
        } else {
          this.scheduleBassNote({
            time: barTime,
            midi: chord.bass + transpose,
            duration: secPerPulse * 1.6,
            style: options.grooveStyle,
            gainPeak: 0.065,
          })
        }

        // FEVER x3/x4 shimmering arpeggio!
        if (options.comboLevel >= 2) {
          const arpSteps = options.pattern.meter === "6/8" ? 6 : 8
          const arpStepDur = barDur / arpSteps
          for (let a = 0; a < arpSteps; a += 1) {
            const noteMidi = (chord.notes[a % chord.notes.length] ?? 60) + 12 + transpose
            this.scheduleTone({
              time: barTime + a * arpStepDur,
              frequency: midiToHz(noteMidi),
              endFrequency: midiToHz(noteMidi),
              gainPeak: options.grooveStyle === "chiptune" ? 0.036 : 0.028,
              duration: arpStepDur * 0.65,
              type: options.grooveStyle === "chiptune" ? "square" : "sine",
            })
          }
        }
      }

      // Drum kit pattern tailored per meter
      for (let p = 0; p < spec.pulsesPerBar; p += 1) {
        const pt = barTime + p * secPerPulse
        if (options.pattern.meter === "4/4") {
          if (p === 0 || p === 2) this.scheduleKick(pt, p === 0 ? 0.25 : 0.19)
          if (p === 1 || p === 3) {
            this.scheduleSnare(pt, options.comboLevel >= 1 ? 0.11 : 0.07)
          }
          this.scheduleHiHat(pt, 0.042)
          this.scheduleHiHat(pt + secPerPulse / 2, options.comboLevel >= 2 || options.subdivideEighths ? 0.05 : 0.028)
        } else if (options.pattern.meter === "3/4") {
          if (p === 0) this.scheduleKick(pt, 0.24)
          else this.scheduleSnare(pt, options.comboLevel >= 1 ? 0.065 : 0.035)
          this.scheduleHiHat(pt, 0.04)
          if (options.comboLevel >= 2 || options.subdivideEighths) {
            this.scheduleHiHat(pt + secPerPulse / 2, 0.032)
          }
        } else {
          if (p === 0) this.scheduleKick(pt, 0.24)
          if (p === 3) this.scheduleSnare(pt, options.comboLevel >= 1 ? 0.095 : 0.065)
          this.scheduleHiHat(pt, p === 0 || p === 3 ? 0.048 : 0.028)
        }
      }
    }
  }

  /** Schedules the Echo Jam "Band's Turn" call: target melody clearly voiced over the chord groove. */
  scheduleEchoCallBar(options: {
    startTimeSec: number
    pattern: RhythmPattern
    soundKit: SoundKit
    melodic: boolean
    grooveStyle: GrooveStyle
    backingStyle: BackingStyle
    transposeSemitones?: number
    phraseIndex?: number
  }) {
    this.schedulePhraseBacking({
      startTimeSec: options.startTimeSec,
      pattern: options.pattern,
      grooveStyle: options.grooveStyle,
      backingStyle: options.backingStyle,
      subdivideEighths: false,
      comboLevel: 1,
      transposeSemitones: options.transposeSemitones,
      phraseIndex: options.phraseIndex,
    })
    if (this.muted || !this.ctx || this.ctx.state !== "running") return
    const secPerTick = getSecondsPerTick(options.pattern.bpm, options.pattern.meter)
    const transpose = options.transposeSemitones ?? 0

    for (const ev of options.pattern.events) {
      if (ev.isRest || ev.tiedFromPrev) continue
      const time = options.startTimeSec + ev.startTick * secPerTick
      const dur = Math.max(0.09, Math.min(1.1, ev.sustainTicks * secPerTick * 0.9))
      this.scheduleKitSound({
        time,
        soundKit: options.soundKit,
        midiNote: (options.melodic ? ev.midiNote : 71) + transpose,
        duration: dur,
        gainScale: 1.05,
      })
    }
  }

  /** Legacy helper for single-stage Practice / Demo playback. */
  scheduleMetronome(options: {
    startTimeSec: number
    bpm: number
    meter: Meter
    bars: number
    subdivideEighths: boolean
    backingStyle?: BackingStyle
  }) {
    this.stopScheduled()
    if (this.muted || !this.ctx || this.ctx.state !== "running") return
    const spec = getMeterSpec(options.meter)
    const secPerTick = getSecondsPerTick(options.bpm, options.meter)
    const countInSec = spec.countInPulses * spec.ticksPerPulse * secPerTick
    this.scheduleDrumFillBar({
      startTimeSec: options.startTimeSec,
      bpm: options.bpm,
      meter: options.meter,
      grooveStyle: "neosoul",
      backingStyle: options.backingStyle ?? "groove",
      isCountIn: true,
    })
    const dummyPattern: RhythmPattern = {
      id: "meta",
      title: "meta",
      subtitle: "",
      meter: options.meter,
      difficulty: "easy",
      bpm: options.bpm,
      bars: options.bars,
      ticksPerBar: spec.ticksPerBar,
      totalTicks: options.bars * spec.ticksPerBar,
      totalBeats: options.bars * spec.pulsesPerBar,
      events: [],
      playableCount: 0,
      hasTriplets: false,
      hasTies: false,
    }
    this.schedulePhraseBacking({
      startTimeSec: options.startTimeSec + countInSec,
      pattern: dummyPattern,
      grooveStyle: "neosoul",
      backingStyle: options.backingStyle ?? "groove",
      subdivideEighths: options.subdivideEighths,
      comboLevel: 1,
    })
  }

  /** Pre-schedules both count-in and target melody demonstration over chord backing. */
  scheduleDemoPattern(options: {
    startTimeSec: number
    pattern: RhythmPattern
    soundKit: SoundKit
    melodic: boolean
    subdivideEighths: boolean
    backingStyle?: BackingStyle
    grooveStyle?: GrooveStyle
  }) {
    this.stopScheduled()
    if (this.muted || !this.ctx || this.ctx.state !== "running") return
    const spec = getMeterSpec(options.pattern.meter)
    const secPerTick = getSecondsPerTick(options.pattern.bpm, options.pattern.meter)
    const countInSec = spec.countInPulses * spec.ticksPerPulse * secPerTick
    const grooveStyle = options.grooveStyle ?? "neosoul"
    const backingStyle = options.backingStyle ?? "groove"

    this.scheduleDrumFillBar({
      startTimeSec: options.startTimeSec,
      bpm: options.pattern.bpm,
      meter: options.pattern.meter,
      grooveStyle,
      backingStyle,
      isCountIn: true,
    })
    this.scheduleEchoCallBar({
      startTimeSec: options.startTimeSec + countInSec,
      pattern: options.pattern,
      soundKit: options.soundKit,
      melodic: options.melodic,
      grooveStyle,
      backingStyle,
    })
  }

  /** Schedules a steady calibration click sequence and returns the start time in audio seconds. */
  scheduleCalibrationClicks(options: { bpm: number; totalBeats: number }): number {
    this.stopScheduled()
    const secPerBeat = 60 / options.bpm
    const startSec = this.nowSeconds() + 0.16
    if (!this.muted && this.ctx && this.ctx.state === "running") {
      for (let i = 0; i < options.totalBeats; i += 1) {
        const beatTime = startSec + i * secPerBeat
        const isAccent = i % 4 === 0
        this.scheduleWoodClick({
          time: beatTime,
          frequency: isAccent ? 1100 : 780,
          gainPeak: isAccent ? 0.28 : 0.18,
          duration: 0.04,
        })
      }
    }
    return startSec
  }

  /** Schedules guided click beats followed by silence for the "Rushing or Dragging?" blind tempo test. */
  scheduleTempoBlindTest(options: { bpm: number; guidedBeats: number }): number {
    this.stopScheduled()
    const secPerBeat = 60 / options.bpm
    const startSec = this.nowSeconds() + 0.16
    if (!this.muted && this.ctx && this.ctx.state === "running") {
      for (let i = 0; i < options.guidedBeats; i += 1) {
        const beatTime = startSec + i * secPerBeat
        const isDownbeat = i % 4 === 0
        this.scheduleWoodClick({
          time: beatTime,
          frequency: isDownbeat ? 1140 : 800,
          gainPeak: isDownbeat ? 0.3 : 0.19,
          duration: 0.042,
        })
      }
    }
    return startSec
  }

  /** Plays immediate low-latency instrument feedback matched to the player's tap judgment. */
  playTapNote(options: {
    judgment: JudgmentKind
    soundKit: SoundKit
    midiNote: number
    melodic: boolean
    isStray?: boolean
    bullseye?: boolean
    transposeSemitones?: number
  }) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return
    const now = this.ctx.currentTime
    const transpose = options.transposeSemitones ?? 0
    if (options.isStray || options.judgment === "miss") {
      this.scheduleTone({
        time: now,
        frequency: 175,
        endFrequency: 108,
        gainPeak: 0.17,
        duration: 0.095,
        type: "triangle",
      })
      return
    }
    const gainScale =
      options.judgment === "perfect" ? 1.05 : options.judgment === "good" ? 0.82 : 0.64
    this.scheduleKitSound({
      time: now,
      soundKit: options.soundKit,
      midiNote: (options.melodic ? options.midiNote : 71) + transpose,
      duration: options.judgment === "perfect" ? 0.2 : 0.12,
      gainScale,
    })
    if (options.bullseye) {
      const shimmerMidi = (options.melodic ? options.midiNote + 12 : 83) + transpose
      this.scheduleTone({
        time: now,
        frequency: midiToHz(shimmerMidi),
        endFrequency: midiToHz(shimmerMidi),
        gainPeak: 0.075,
        duration: 0.18,
        type: "sine",
      })
    }
  }

  /** Replays a full recorded song performance (with exact sender timing offsets) over its authentic chord progression. */
  scheduleRecordedSongPlayback(options: {
    startTimeSec: number
    phrases: RhythmPattern[]
    offsets: Array<number | null>
    soundKit: SoundKit
    backingStyle: BackingStyle
    grooveStyle: GrooveStyle
  }): number {
    this.stopScheduled()
    if (this.muted || !this.ctx || this.ctx.state !== "running") return 0
    let cursorSec = options.startTimeSec
    let noteCursor = 0

    for (let pIdx = 0; pIdx < options.phrases.length; pIdx += 1) {
      const phrase = options.phrases[pIdx]
      if (!phrase) continue
      const secPerTick = getSecondsPerTick(phrase.bpm, phrase.meter)
      this.schedulePhraseBacking({
        startTimeSec: cursorSec,
        pattern: phrase,
        grooveStyle: options.grooveStyle,
        backingStyle: options.backingStyle,
        subdivideEighths: false,
        comboLevel: 1,
        phraseIndex: pIdx,
      })

      for (const ev of phrase.events) {
        if (ev.isRest || ev.tiedFromPrev) continue
        const recordedOffset = options.offsets[noteCursor]
        noteCursor += 1
        // Skip missed notes (`null`) when playing back an actual recorded performance; if offsets array ended early, play cleanly at 0ms.
        if (recordedOffset === null) continue
        const deltaSec = (recordedOffset ?? 0) / 1000
        const noteTime = Math.max(options.startTimeSec, cursorSec + ev.startTick * secPerTick + deltaSec)
        const dur = Math.max(0.12, Math.min(1.15, ev.sustainTicks * secPerTick * 0.92))
        this.scheduleKitSound({
          time: noteTime,
          soundKit: options.soundKit,
          midiNote: ev.midiNote,
          duration: dur,
          gainScale: 1.12,
        })
      }

      cursorSec += phrase.totalTicks * secPerTick
    }

    return cursorSec - options.startTimeSec
  }

  /** Plays an uplifting chord sparkle when clearing a continuous phrase cleanly. */
  playPhraseClearChime(transposeSemitones = 0) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return
    const now = this.ctx.currentTime
    const chord = [60, 64, 67, 72]
    chord.forEach((m, idx) => {
      this.scheduleTone({
        time: now + idx * 0.045,
        frequency: midiToHz(m + transposeSemitones),
        endFrequency: midiToHz(m + transposeSemitones),
        gainPeak: 0.075,
        duration: 0.22,
        type: "sine",
      })
    })
  }

  /** Plays a short celebratory cadence when finishing a Daily Jam run. */
  playFinishChime() {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return
    const now = this.ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, idx) => {
      this.scheduleTone({
        time: now + idx * 0.085,
        frequency: freq,
        endFrequency: freq,
        gainPeak: 0.11,
        duration: 0.3,
        type: "sine",
      })
    })
  }

  dispose() {
    this.stopScheduled()
    if (this.ctx) {
      this.ctx.close().catch(() => {
        // Ignore close errors during unmount.
      })
      this.ctx = null
    }
    this.noiseBuffer = null
    this.primed = false
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null
    if (this.noiseBuffer) return this.noiseBuffer
    const length = Math.floor(this.ctx.sampleRate * 0.12)
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1
    }
    this.noiseBuffer = buffer
    return buffer
  }

  private scheduleChordPad(options: {
    time: number
    notes: number[]
    duration: number
    style: GrooveStyle
    gainPeak: number
  }) {
    if (!this.ctx) return
    const type: OscillatorType =
      options.style === "synthwave"
        ? "sawtooth"
        : options.style === "chiptune"
          ? "square"
          : "triangle"
    const filter = this.ctx.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.setValueAtTime(
      options.style === "lofi" ? 680 : options.style === "synthwave" ? 1150 : 980,
      options.time,
    )
    const masterGain = this.ctx.createGain()
    masterGain.gain.setValueAtTime(0.0001, options.time)
    masterGain.gain.linearRampToValueAtTime(options.gainPeak, options.time + 0.03)
    masterGain.gain.exponentialRampToValueAtTime(0.0001, options.time + options.duration)
    filter.connect(masterGain)
    masterGain.connect(this.ctx.destination)

    for (const midi of options.notes) {
      const osc = this.ctx.createOscillator()
      osc.type = type
      osc.frequency.setValueAtTime(midiToHz(midi), options.time)
      osc.connect(filter)
      osc.start(options.time)
      osc.stop(options.time + options.duration + 0.02)
      this.activeNodes.push(osc)
      osc.onended = () => {
        this.activeNodes = this.activeNodes.filter((n) => n !== osc)
      }
    }
  }

  private scheduleBassNote(options: {
    time: number
    midi: number
    duration: number
    style: GrooveStyle
    gainPeak: number
  }) {
    if (!this.ctx) return
    const osc = this.ctx.createOscillator()
    const filter = this.ctx.createBiquadFilter()
    const gain = this.ctx.createGain()
    osc.type = options.style === "synthwave" || options.style === "chiptune" ? "sawtooth" : "triangle"
    osc.frequency.setValueAtTime(midiToHz(options.midi), options.time)
    filter.type = "lowpass"
    filter.frequency.setValueAtTime(options.style === "lofi" ? 320 : 480, options.time)
    gain.gain.setValueAtTime(0.0001, options.time)
    gain.gain.linearRampToValueAtTime(options.gainPeak, options.time + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, options.time + options.duration)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(this.ctx.destination)
    osc.start(options.time)
    osc.stop(options.time + options.duration + 0.02)
    this.activeNodes.push(osc)
    osc.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== osc)
    }
  }

  private scheduleCrash(time: number, gainPeak: number) {
    if (!this.ctx) return
    const buffer = this.getNoiseBuffer()
    if (!buffer) return
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    const filter = this.ctx.createBiquadFilter()
    filter.type = "highpass"
    filter.frequency.setValueAtTime(4800, time)
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(gainPeak, time + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.11)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.ctx.destination)
    src.start(time)
    src.stop(time + 0.12)
    this.activeNodes.push(src)
    src.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== src)
    }
  }

  private scheduleTom(time: number, freq: number, gainPeak: number) {
    if (!this.ctx) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(freq, time)
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, time + 0.08)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(gainPeak, time + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085)
    osc.connect(gain)
    gain.connect(this.ctx.destination)
    osc.start(time)
    osc.stop(time + 0.09)
    this.activeNodes.push(osc)
    osc.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== osc)
    }
  }

  private scheduleKitSound(options: {
    time: number
    soundKit: SoundKit
    midiNote: number
    duration: number
    gainScale: number
  }) {
    if (!this.ctx) return
    const freq = midiToHz(options.midiNote)

    if (options.soundKit === "piano") {
      this.scheduleTone({
        time: options.time,
        frequency: freq,
        endFrequency: freq,
        gainPeak: 0.2 * options.gainScale,
        duration: Math.max(0.18, options.duration),
        type: "triangle",
      })
      this.scheduleTone({
        time: options.time,
        frequency: freq * 2,
        endFrequency: freq * 2,
        gainPeak: 0.07 * options.gainScale,
        duration: Math.max(0.12, options.duration * 0.55),
        type: "sine",
      })
      return
    }

    if (options.soundKit === "marimba") {
      this.scheduleTone({
        time: options.time,
        frequency: freq,
        endFrequency: freq,
        gainPeak: 0.24 * options.gainScale,
        duration: Math.max(0.14, options.duration * 0.8),
        type: "sine",
      })
      this.scheduleTone({
        time: options.time,
        frequency: freq * 4,
        endFrequency: freq * 3.9,
        gainPeak: 0.07 * options.gainScale,
        duration: 0.045,
        type: "sine",
      })
      return
    }

    if (options.soundKit === "rimshot") {
      this.scheduleTone({
        time: options.time,
        frequency: 440,
        endFrequency: 185,
        gainPeak: 0.22 * options.gainScale,
        duration: 0.048,
        type: "triangle",
      })
      const buffer = this.getNoiseBuffer()
      if (buffer) {
        const src = this.ctx.createBufferSource()
        src.buffer = buffer
        const filter = this.ctx.createBiquadFilter()
        filter.type = "highpass"
        filter.frequency.setValueAtTime(1900, options.time)
        const gain = this.ctx.createGain()
        gain.gain.setValueAtTime(0.0001, options.time)
        gain.gain.linearRampToValueAtTime(0.2 * options.gainScale, options.time + 0.002)
        gain.gain.exponentialRampToValueAtTime(0.0001, options.time + 0.045)
        src.connect(filter)
        filter.connect(gain)
        gain.connect(this.ctx.destination)
        src.start(options.time)
        src.stop(options.time + 0.05)
        this.activeNodes.push(src)
        src.onended = () => {
          this.activeNodes = this.activeNodes.filter((n) => n !== src)
        }
      }
      return
    }

    this.scheduleTone({
      time: options.time,
      frequency: freq * 1.15,
      endFrequency: freq * 0.72,
      gainPeak: 0.23 * options.gainScale,
      duration: 0.07,
      type: "sine",
    })
    this.scheduleWoodClick({
      time: options.time,
      frequency: freq * 2.2,
      gainPeak: 0.12 * options.gainScale,
      duration: 0.024,
    })
  }

  private scheduleKick(time: number, gainPeak: number) {
    if (!this.ctx) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(148, time)
    osc.frequency.exponentialRampToValueAtTime(46, time + 0.11)
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(gainPeak, time + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16)
    osc.connect(gain)
    gain.connect(this.ctx.destination)
    osc.start(time)
    osc.stop(time + 0.17)
    this.activeNodes.push(osc)
    osc.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== osc)
    }
  }

  private scheduleSnare(time: number, gainPeak: number) {
    if (!this.ctx) return
    const buffer = this.getNoiseBuffer()
    if (!buffer) return
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    const filter = this.ctx.createBiquadFilter()
    filter.type = "bandpass"
    filter.frequency.setValueAtTime(1450, time)
    filter.Q.setValueAtTime(0.9, time)
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(gainPeak, time + 0.003)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.062)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.ctx.destination)
    src.start(time)
    src.stop(time + 0.068)
    this.activeNodes.push(src)
    src.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== src)
    }
  }

  private scheduleHiHat(time: number, gainPeak: number) {
    if (!this.ctx) return
    const buffer = this.getNoiseBuffer()
    if (!buffer) return
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    const filter = this.ctx.createBiquadFilter()
    filter.type = "highpass"
    filter.frequency.setValueAtTime(6400, time)
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.linearRampToValueAtTime(gainPeak, time + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.028)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.ctx.destination)
    src.start(time)
    src.stop(time + 0.032)
    this.activeNodes.push(src)
    src.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== src)
    }
  }

  private scheduleWoodClick(options: {
    time: number
    frequency: number
    gainPeak: number
    duration: number
  }) {
    if (!this.ctx) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = "triangle"
    osc.frequency.setValueAtTime(options.frequency, options.time)
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(120, options.frequency * 0.55),
      options.time + options.duration,
    )
    gain.gain.setValueAtTime(0.0001, options.time)
    gain.gain.linearRampToValueAtTime(options.gainPeak, options.time + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, options.time + options.duration)
    osc.connect(gain)
    gain.connect(this.ctx.destination)
    osc.start(options.time)
    osc.stop(options.time + options.duration + 0.01)
    this.activeNodes.push(osc)
    osc.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== osc)
    }
  }

  private scheduleTone(options: {
    time: number
    frequency: number
    endFrequency: number
    gainPeak: number
    duration: number
    type: OscillatorType
  }) {
    if (!this.ctx) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = options.type
    osc.frequency.setValueAtTime(options.frequency, options.time)
    if (options.endFrequency !== options.frequency) {
      osc.frequency.exponentialRampToValueAtTime(options.endFrequency, options.time + options.duration)
    }
    gain.gain.setValueAtTime(0.0001, options.time)
    gain.gain.linearRampToValueAtTime(options.gainPeak, options.time + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, options.time + options.duration)
    osc.connect(gain)
    gain.connect(this.ctx.destination)
    osc.start(options.time)
    osc.stop(options.time + options.duration + 0.01)
    this.activeNodes.push(osc)
    osc.onended = () => {
      this.activeNodes = this.activeNodes.filter((n) => n !== osc)
    }
  }
}
