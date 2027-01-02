"use client"

import { useEffect, useRef, useState } from "react"
import { BlindTempoTest } from "./BlindTempoTest"
import { CalibrationModal } from "./CalibrationModal"
import {
  createDefaultProfile,
  hasStoredProfile,
  loadProfile,
  recordDailyRun,
  recordEndlessRun,
  recordSongRun,
  recordStageStats,
  recordTempoTestRun,
  saveProfile,
} from "./glissoStorage"
import { readIsFirstVisitSession, resolveLandingMode } from "./landingMode"
import { notifyGameAudioStart } from "./GlissoRadioPlayer"
import { RhythmAudioEngine } from "./rhythmAudio"
import {
  buildDailyPatterns,
  buildEndlessPattern,
  buildPracticePattern,
  getUtcDateKey,
} from "./rhythmPatterns"
import {
  DEFAULT_PRACTICE_BPM,
  ENDLESS_MAX_HEARTS,
  ENDLESS_PASS_ACCURACY,
  GROOVE_STYLE_LABELS,
  JUDGMENT_META,
  MAX_BPM,
  MIN_BPM,
  classifyTiming,
  computeAccuracy,
  computeAvgDeltaMs,
  computeMaeMs,
  decodeChallengeHash,
  decodeDuelHash,
  decodeMusicalCardHash,
  encodeChallengeHash,
  encodeDuelHash,
  formatChallengeShareText,
  formatDailyShareCard,
  formatDuelShareText,
  formatEndlessShareCard,
  formatSignedMs,
  getDailyGrooveStyle,
  getDailyIssueNumber,
  getMeterSpec,
  getMultiplierForCombo,
  getMusicianRank,
  getSecondsPerTick,
  getTimingWindows,
  gradeFromAccuracy,
  sanitizePlayerName,
  summarizeStage,
  type ChallengePayload,
  type Difficulty,
  type DuelPayload,
  type EndlessState,
  type GameMode,
  type GhostRivalMark,
  type GlissoProfile,
  type GrooveStyle,
  type JudgmentKind,
  type Meter,
  type MusicalCardPayload,
  type NoteResult,
  type RhythmPattern,
  type SkillFocus,
  type StageSummary,
  type StageTab,
  type TapMark,
} from "./rhythmTypes"
import {
  renderDailyPosterCanvas,
  renderEndlessPosterCanvas,
  renderVerticalDailyPosterCanvas,
  renderVerticalEndlessPosterCanvas,
} from "./shareCardCanvas"
import { ViralShareBar } from "./ViralShareBar"
import {
  buildDailyShareBundle,
  buildDuelShareBundle,
  buildEndlessShareBundle,
  copyTextSafe,
} from "./viralShare"
import { SONG_LIBRARY, buildFullSongPattern, estimateSongDurationSec, getSongById } from "./songLibrary"
import { SongGreetingCardView } from "./SongGreetingCardView"
import type { StageEffectsHandle } from "./StageEffectsCanvas"
import {
  SCROLL_HIT_LINE_X,
  StaffNotation,
  getNoteNormCoords,
  getScrollHitNormX,
  getScrollPixelsPerTick,
  getStaffViewBox,
  tickToStaffX,
  type TransitionBanner,
} from "./StaffNotation"
import { DailyArchivePanel, StatsSkillPanel } from "./StatsArchivePanels"
import { LeaderboardPanel, LeaderboardSubmitBar } from "./LeaderboardPanel"
import type { LeaderboardBoard } from "./leaderboardLogic"
import { StudioSettingsModal } from "./StudioSettingsModal"
import { trackGameEvent } from "./glissoAnalytics"
import { centerStageInViewport } from "./stageScroll"
import { resolveTapElapsedSec } from "./tapTiming"
import { createShortCard, fetchSharedCard } from "./sharedCardClient"
import { decodeShortCardId, encodeShortCardHash } from "./sharedCardLogic"

type Phase = "ready" | "demo" | "playing" | "result" | "summary"
type FlowSubPhase = "fill" | "call" | "play"

type FeedbackToast = {
  id: number
  label: string
  deltaMs: number | null
  badgeClass: string
}

const METERS: Meter[] = ["4/4", "3/4", "6/8"]
const FOCUSES: Array<{ id: SkillFocus; label: string }> = [
  { id: "all", label: "All" },
  { id: "dotted", label: "Dotted" },
  { id: "sixteenths", label: "16ths" },
  { id: "triplets", label: "Triplets" },
  { id: "syncopation", label: "Syncop." },
  { id: "rests", label: "Rests" },
]

const INITIAL_PREVIEW = buildDailyPatterns("2026-01-01")[2]

/** Continuous, chord-backed arcade rhythm sight-reading game with Daily Jam, Endless, Echo Jam, Tempo Test, and Ghost Duel. */
export function GlissoRhythmGame(props: {
  resetNonce?: number
  initialTab?: StageTab
  initialMode?: GameMode
  initialShowPracticeOptions?: boolean
}) {
  const initialTab: StageTab = props.initialTab ?? "play"
  const initialMode: GameMode = props.initialMode ?? "songs"
  const [todayUtc, setTodayUtc] = useState("UTC")
  const [activeDailyDate, setActiveDailyDate] = useState("UTC")
  const [tab, setTab] = useState<StageTab>(initialTab)
  const [mode, setMode] = useState<GameMode>(initialMode)
  const [showMoreModes, setShowMoreModes] = useState(false)
  const [showPracticeOptions, setShowPracticeOptions] = useState(Boolean(props.initialShowPracticeOptions))
  const [isCompactViewport, setIsCompactViewport] = useState(false)
  const isCompactViewportRef = useRef(false)
  isCompactViewportRef.current = isCompactViewport
  const [tempoResetNonce, setTempoResetNonce] = useState(0)
  const lastResetNonceRef = useRef(props.resetNonce ?? 0)
  const moreMenuRef = useRef<HTMLDivElement | null>(null)
  const [leaderboardFocus, setLeaderboardFocus] = useState<{
    board: LeaderboardBoard
    boardKey: string
  }>({ board: "daily", boardKey: "UTC" })

  useEffect(() => {
    if (!showMoreModes) return
    const onPointerDown = (event: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setShowMoreModes(false)
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowMoreModes(false)
    }
    document.addEventListener("mousedown", onPointerDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onPointerDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [showMoreModes])
  const [phase, setPhase] = useState<Phase>("ready")
  const [hitFlash, setHitFlash] = useState(false)
  const [profile, setProfile] = useState<GlissoProfile>(() => createDefaultProfile())

  const [stageIndex, setStageIndex] = useState(0)
  const [dailyPatterns, setDailyPatterns] = useState<RhythmPattern[]>(() =>
    INITIAL_PREVIEW ? [INITIAL_PREVIEW] : [],
  )
  const [dailySummaries, setDailySummaries] = useState<StageSummary[]>([])

  const [practiceDifficulty, setPracticeDifficulty] = useState<Difficulty>("medium")
  const [practiceMeter, setPracticeMeter] = useState<Meter>("4/4")
  const [practiceFocus, setPracticeFocus] = useState<SkillFocus>("all")
  const [practiceBpm, setPracticeBpm] = useState(DEFAULT_PRACTICE_BPM)
  const [practiceNonce, setPracticeNonce] = useState(1)
  const [practicePattern, setPracticePattern] = useState<RhythmPattern | null>(() =>
    initialMode === "practice"
      ? buildPracticePattern({
          difficulty: "medium",
          meter: "4/4",
          focus: "all",
          bpm: DEFAULT_PRACTICE_BPM,
          nonce: 1,
        })
      : null,
  )
  const [incomingChallenge, setIncomingChallenge] = useState<ChallengePayload | null>(null)
  const [incomingDuel, setIncomingDuel] = useState<DuelPayload | null>(null)

  const [endless, setEndless] = useState<EndlessState>({
    round: 1,
    hearts: ENDLESS_MAX_HEARTS,
    score: 0,
    bpm: 84,
    active: false,
    gameOver: false,
  })
  const [endlessPattern, setEndlessPattern] = useState<RhythmPattern | null>(null)
  const [endlessMaxBpm, setEndlessMaxBpm] = useState(84)

  const [echoRound, setEchoRound] = useState(1)
  const [echoPattern, setEchoPattern] = useState<RhythmPattern | null>(() =>
    initialMode === "echo"
      ? buildPracticePattern({
          difficulty: "easy",
          meter: "4/4",
          focus: "all",
          bpm: 90,
          nonce: 11,
        })
      : null,
  )
  const [selectedSongId, setSelectedSongId] = useState<string>(SONG_LIBRARY[0]?.id ?? "ode-to-joy")
  const [activeSongPattern, setActiveSongPattern] = useState<RhythmPattern | null>(null)
  const [songSummaries, setSongSummaries] = useState<StageSummary[]>([])
  const [incomingCard, setIncomingCard] = useState<MusicalCardPayload | null>(null)
  const [cardTo, setCardTo] = useState("Friend")
  const [cardFrom, setCardFrom] = useState("Me")
  const [cardWish, setCardWish] = useState(SONG_LIBRARY[0]?.defaultWish ?? "")
  const [turnHighlight, setTurnHighlight] = useState<"band" | "player" | null>(null)
  const [transitionBanner, setTransitionBanner] = useState<TransitionBanner | null>(null)

  const [muted, setMuted] = useState(false)
  const [showStudio, setShowStudio] = useState(false)
  const [showCalibration, setShowCalibration] = useState(false)
  const [countInBeat, setCountInBeat] = useState<number | null>(null)
  const [activeBeat, setActiveBeat] = useState<number | null>(null)
  const [resultsById, setResultsById] = useState<Record<string, JudgmentKind>>({})
  const [bullseyeIds, setBullseyeIds] = useState<Set<string>>(() => new Set())
  const [tapMarks, setTapMarks] = useState<TapMark[]>([])
  const [combo, setCombo] = useState(0)
  const [arcadeScore, setArcadeScore] = useState(0)
  const [liveAccuracy, setLiveAccuracy] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<FeedbackToast | null>(null)
  const [padActive, setPadActive] = useState(false)
  const [shakeNonce, setShakeNonce] = useState(0)
  const [comboPopNonce, setComboPopNonce] = useState(0)
  const [lastStageSummary, setLastStageSummary] = useState<StageSummary | null>(null)
  const [copiedState, setCopiedState] = useState<"none" | "link" | "duel">("none")
  const [shortDuel, setShortDuel] = useState<{ key: string; id: string } | null>(null)

  const rootRef = useRef<HTMLDivElement | null>(null)
  const audioRef = useRef<RhythmAudioEngine | null>(null)
  const playheadRef = useRef<SVGGElement | null>(null)
  const scrollTrackRef = useRef<SVGGElement | null>(null)
  const effectsRef = useRef<StageEffectsHandle | null>(null)
  const lastJudgedTapSecRef = useRef(-10)
  const hitFlashTimerRef = useRef<number | null>(null)
  const isScrollingActiveRef = useRef(true)
  const rafRef = useRef<number | null>(null)
  const runIdRef = useRef(0)
  const phaseRef = useRef<Phase>("ready")
  const tabRef = useRef<StageTab>(initialTab)
  const modeRef = useRef<GameMode>(initialMode)
  const profileRef = useRef<GlissoProfile>(profile)

  // Continuous flow master timeline refs
  const activePatternRef = useRef<RhythmPattern | null>(null)
  const subPhaseRef = useRef<FlowSubPhase>("fill")
  const subStartSecRef = useRef(0)
  const activeGrooveRef = useRef<GrooveStyle>("neosoul")
  const transposeRef = useRef(0)
  const phraseIndexRef = useRef(0)
  const dailyPatternsRef = useRef<RhythmPattern[]>([])
  const dailySummariesRef = useRef<StageSummary[]>([])
  const dailyDateRef = useRef("UTC")
  const endlessRef = useRef<EndlessState>(endless)
  const endlessSeedRef = useRef(101)
  const echoRoundRef = useRef(1)
  const echoSeedRef = useRef(202)
  const songSummariesRef = useRef<StageSummary[]>([])
  const songIdRef = useRef(SONG_LIBRARY[0]?.id ?? "ode-to-joy")
  const scoreRef = useRef(0)
  const phraseScoreRef = useRef(0)
  const comboRef = useRef(0)
  const maxComboRef = useRef(0)
  const phraseMaxComboRef = useRef(0)
  const judgedRef = useRef<Map<string, NoteResult>>(new Map())
  const tapMarksRef = useRef<TapMark[]>([])
  const tapMarkIdRef = useRef(0)
  const strayCountRef = useRef(0)
  const countInShownRef = useRef<number | null>(null)
  const activeBeatShownRef = useRef<number | null>(null)
  const toastIdRef = useRef(0)
  const padTimerRef = useRef<number | null>(null)
  const activeHoldRef = useRef<{ eventId: string; pressSec: number; requiredSec: number } | null>(null)

  const selectedSong = getSongById(selectedSongId) ?? SONG_LIBRARY[0]

  const currentPattern =
    mode === "daily"
      ? (dailyPatterns[stageIndex] ?? dailyPatterns[0] ?? INITIAL_PREVIEW)
      : mode === "songs"
        ? (activeSongPattern ?? selectedSong?.phrases[0] ?? INITIAL_PREVIEW)
        : mode === "endless"
          ? (endlessPattern ?? INITIAL_PREVIEW)
          : mode === "echo"
            ? (echoPattern ?? INITIAL_PREVIEW)
            : (practicePattern ?? INITIAL_PREVIEW)

  const useScrollingStaff =
    (phase === "playing" || phase === "demo") &&
    (mode === "songs" || !profile.blindCursor)
  isScrollingActiveRef.current = useScrollingStaff

  const currentBarNum =
    mode === "songs" && currentPattern && activeBeat !== null
      ? Math.min(currentPattern.bars, Math.floor(activeBeat / getMeterSpec(currentPattern.meter).pulsesPerBar) + 1)
      : 1
  const songSectionLabel =
    mode === "songs" && selectedSong
      ? (selectedSong.phrases[Math.min(selectedSong.phrases.length - 1, Math.floor((currentBarNum - 1) / 2))]?.subtitle ?? "")
      : ""
  const songProgressPct =
    mode === "songs" && currentPattern && activeBeat !== null
      ? Math.min(100, Math.round(((activeBeat + 1) / currentPattern.totalBeats) * 100))
      : 0

  phaseRef.current = phase
  tabRef.current = tab
  modeRef.current = mode
  profileRef.current = profile
  activePatternRef.current = currentPattern ?? null
  endlessRef.current = endless

  const updateProfilePref = (patch: Partial<GlissoProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch }
      saveProfile(next)
      return next
    })
  }

  useEffect(() => {
    const todayKey = getUtcDateKey()
    setTodayUtc(todayKey)
    setActiveDailyDate(todayKey)
    dailyDateRef.current = todayKey
    const hadStoredProfileBeforeLoad = hasStoredProfile()
    const isFirstVisitSession = readIsFirstVisitSession(hadStoredProfileBeforeLoad)
    const loaded = loadProfile()
    const landingMode = resolveLandingMode({
      profile: loaded,
      hadStoredProfileBeforeLoad,
      isFirstVisitSession,
    })
    setProfile(loaded)
    if (loaded.playerName) setCardFrom(loaded.playerName)
    const todayDaily = buildDailyPatterns(todayKey)
    setDailyPatterns(todayDaily)
    dailyPatternsRef.current = todayDaily
    audioRef.current = new RhythmAudioEngine()

    const applyCardPayload = (card: MusicalCardPayload): boolean => {
      const targetSong = getSongById(card.s)
      if (!targetSong) return false
      stopPlayback()
      setIncomingDuel(null)
      setIncomingChallenge(null)
      setSelectedSongId(targetSong.id)
      songIdRef.current = targetSong.id
      setIncomingCard(card)
      setMode("songs")
      setTab("play")
      setPhase("summary")
      return true
    }

    const applyDuelPayload = (duel: DuelPayload): boolean => {
      stopPlayback()
      setIncomingCard(null)
      setIncomingChallenge(null)
      setIncomingDuel(duel)
      setPracticeMeter(duel.m)
      setPracticeDifficulty(duel.d)
      setPracticeFocus(duel.f)
      setPracticeBpm(duel.b)
      setPracticeNonce(duel.n)
      setPracticePattern(
        buildPracticePattern({
          meter: duel.m,
          difficulty: duel.d,
          focus: duel.f,
          bpm: duel.b,
          nonce: duel.n,
        }),
      )
      setMode("practice")
      setTab("play")
      setPhase("ready")
      setProfile((prev) => ({ ...prev, melodic: duel.l === 1 }))
      return true
    }

    const applyHash = (rawHash: string): boolean => {
      const shortId = decodeShortCardId(rawHash)
      if (shortId) {
        void fetchSharedCard(shortId).then((record) => {
          if (record?.kind === "card" && applyCardPayload(record.payload)) {
            return
          }
          if (record?.kind === "duel" && applyDuelPayload(record.payload)) {
            return
          }
          setMode("songs")
          setTab("play")
          setPhase("ready")
        })
        return true
      }
      const card = decodeMusicalCardHash(rawHash)
      const duel = card ? null : decodeDuelHash(rawHash)
      const challenge = card || duel ? null : decodeChallengeHash(rawHash)
      if (card) {
        return applyCardPayload(card)
      } else if (duel) {
        return applyDuelPayload(duel)
      } else if (challenge) {
        stopPlayback()
        setIncomingCard(null)
        setIncomingDuel(null)
        setIncomingChallenge(challenge)
        setPracticeMeter(challenge.m)
        setPracticeDifficulty(challenge.d)
        setPracticeFocus(challenge.f)
        setPracticeBpm(challenge.b)
        setPracticeNonce(challenge.n)
        setPracticePattern(
          buildPracticePattern({
            meter: challenge.m,
            difficulty: challenge.d,
            focus: challenge.f,
            bpm: challenge.b,
            nonce: challenge.n,
          }),
        )
        setMode("practice")
        setTab("play")
        setPhase("ready")
        setProfile((prev) => ({ ...prev, melodic: challenge.l === 1 }))
        return true
      }
      return false
    }

    if (!applyHash(window.location.hash)) {
      if (props.initialTab === undefined && props.initialMode === undefined) {
        setMode(landingMode)
        modeRef.current = landingMode
      } else {
        setTab(initialTab)
        tabRef.current = initialTab
        setMode(initialMode)
        modeRef.current = initialMode
      }
      setPracticePattern(
        buildPracticePattern({
          difficulty: "medium",
          meter: "4/4",
          focus: "all",
          bpm: DEFAULT_PRACTICE_BPM,
          nonce: 1,
        }),
      )
      setEchoPattern(
        buildPracticePattern({
          difficulty: "easy",
          meter: "4/4",
          focus: "all",
          bpm: 90,
          nonce: 11,
        }),
      )
    }

    const onHashChange = () => {
      applyHash(window.location.hash)
    }
    window.addEventListener("hashchange", onHashChange)

    const mq = window.matchMedia("(max-width: 639px)")
    const syncCompact = () => {
      setIsCompactViewport(mq.matches)
      isCompactViewportRef.current = mq.matches
    }
    syncCompact()
    mq.addEventListener("change", syncCompact)

    return () => {
      mq.removeEventListener("change", syncCompact)
      window.removeEventListener("hashchange", onHashChange)
      runIdRef.current += 1
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      if (padTimerRef.current !== null) window.clearTimeout(padTimerRef.current)
      if (hitFlashTimerRef.current !== null) window.clearTimeout(hitFlashTimerRef.current)
      audioRef.current?.dispose()
      audioRef.current = null
    }
  }, [])

  const stopPlayback = () => {
    runIdRef.current += 1
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    audioRef.current?.stopScheduled()
    effectsRef.current?.clear()
    countInShownRef.current = null
    activeBeatShownRef.current = null
    activeHoldRef.current = null
    setCountInBeat(null)
    setActiveBeat(null)
    setTransitionBanner(null)
    setTurnHighlight(null)
  }

  const pushFeedback = (toast: Omit<FeedbackToast, "id">) => {
    toastIdRef.current += 1
    setFeedback({ ...toast, id: toastIdRef.current })
  }

  const syncLiveAccuracy = () => {
    const results = [...judgedRef.current.values()]
    setLiveAccuracy(computeAccuracy(results, strayCountRef.current))
  }

  const resetPhraseVisuals = () => {
    judgedRef.current = new Map()
    tapMarksRef.current = []
    strayCountRef.current = 0
    phraseScoreRef.current = 0
    phraseMaxComboRef.current = 0
    activeHoldRef.current = null
    setResultsById({})
    setBullseyeIds(new Set())
    setTapMarks([])
    setLiveAccuracy(null)
    setFeedback(null)
  }

  const comboLevelFromCombo = (c: number): 0 | 1 | 2 => {
    if (c >= 8) return 2
    if (c >= 4) return 1
    return 0
  }

  const recordPhraseSummary = (pattern: RhythmPattern): StageSummary => {
    const playable = pattern.events.filter((ev) => !ev.isRest && !ev.tiedFromPrev)
    const results: NoteResult[] = playable.map(
      (ev) =>
        judgedRef.current.get(ev.id) ?? {
          eventId: ev.id,
          judgment: "miss",
          deltaMs: null,
          skillTag: ev.skillTag,
        },
    )
    const summary = summarizeStage({
      pattern,
      results,
      tapMarks: [...tapMarksRef.current],
      strayTaps: strayCountRef.current,
      maxCombo: phraseMaxComboRef.current,
      score: phraseScoreRef.current,
      blindCursor: profileRef.current.blindCursor,
      holdMode: profileRef.current.holdMode,
    })
    const updatedStats = recordStageStats(profileRef.current, summary)
    setProfile(updatedStats)
    profileRef.current = updatedStats
    return summary
  }

  const runContinuousSession = async (options: {
    startMode: "daily" | "songs" | "endless" | "echo" | "practice"
    initialPattern: RhythmPattern
    grooveStyle: GrooveStyle
  }) => {
    notifyGameAudioStart()
    stopPlayback()
    const myRunId = runIdRef.current
    const engine = audioRef.current ?? new RhythmAudioEngine()
    audioRef.current = engine
    engine.setMuted(muted)

    resetPhraseVisuals()
    comboRef.current = 0
    maxComboRef.current = 0
    scoreRef.current = 0
    phraseIndexRef.current = 0
    transposeRef.current = 0
    activeGrooveRef.current = options.grooveStyle
    setCombo(0)
    setArcadeScore(0)
    setLastStageSummary(null)
    setCopiedState("none")
    tabRef.current = "play"
    modeRef.current = options.startMode
    phaseRef.current = "playing"
    if (
      document.activeElement instanceof HTMLElement &&
      !(document.activeElement instanceof HTMLInputElement) &&
      !(document.activeElement instanceof HTMLTextAreaElement)
    ) {
      document.activeElement.blur()
    }
    setTab("play")
    setMode(options.startMode)
    setPhase("playing")
    trackGameEvent("game_start", {
      mode: options.startMode,
      song_id: options.startMode === "songs" ? songIdRef.current : undefined,
      daily_date: options.startMode === "daily" ? dailyDateRef.current : undefined,
    })
    centerStageInViewport(rootRef.current)

    activePatternRef.current = options.initialPattern
    await engine.ensureUnlocked()
    if (runIdRef.current !== myRunId) return

    const firstStartSec = engine.nowSeconds() + 0.14
    const scheduleTransitionAndPhrase = (opts: {
      pattern: RhythmPattern
      startSec: number
      isCountIn: boolean
      phraseIdx: number
      kicker: string
      title: string
      tone: "amber" | "cyan" | "emerald"
      hasEchoCall: boolean
    }) => {
      const spec = getMeterSpec(opts.pattern.meter)
      const secPerTick = getSecondsPerTick(opts.pattern.bpm, opts.pattern.meter)
      const fillDur = spec.ticksPerBar * secPerTick
      const phraseDur = opts.pattern.totalTicks * secPerTick

      subPhaseRef.current = "fill"
      subStartSecRef.current = opts.startSec
      activePatternRef.current = opts.pattern
      setCountInBeat(null)
      setTransitionBanner({
        kicker: opts.kicker,
        title: opts.title,
        beatCount: 1,
        beatTotal: spec.pulsesPerBar,
        tone: opts.tone,
      })
      setTurnHighlight(opts.hasEchoCall ? "band" : null)

      engine.scheduleDrumFillBar({
        startTimeSec: opts.startSec,
        bpm: opts.pattern.bpm,
        meter: opts.pattern.meter,
        grooveStyle: activeGrooveRef.current,
        backingStyle: profileRef.current.backingStyle,
        isCountIn: opts.isCountIn,
        transposeSemitones: transposeRef.current,
        chordIndex: opts.phraseIdx * 2 + 1,
      })

      if (opts.hasEchoCall) {
        engine.scheduleEchoCallBar({
          startTimeSec: opts.startSec + fillDur,
          pattern: opts.pattern,
          soundKit: profileRef.current.soundKit,
          melodic: true,
          grooveStyle: activeGrooveRef.current,
          backingStyle: profileRef.current.backingStyle,
          transposeSemitones: transposeRef.current,
          phraseIndex: opts.phraseIdx,
        })
        engine.schedulePhraseBacking({
          startTimeSec: opts.startSec + fillDur + phraseDur,
          pattern: opts.pattern,
          grooveStyle: activeGrooveRef.current,
          backingStyle: profileRef.current.backingStyle,
          subdivideEighths: profileRef.current.subdivide,
          comboLevel: comboLevelFromCombo(comboRef.current),
          transposeSemitones: transposeRef.current,
          phraseIndex: opts.phraseIdx + 1,
        })
      } else {
        engine.schedulePhraseBacking({
          startTimeSec: opts.startSec + fillDur,
          pattern: opts.pattern,
          grooveStyle: activeGrooveRef.current,
          backingStyle: profileRef.current.backingStyle,
          subdivideEighths: profileRef.current.subdivide,
          comboLevel: options.startMode === "songs" ? 1 : comboLevelFromCombo(comboRef.current),
          transposeSemitones: transposeRef.current,
          phraseIndex: opts.phraseIdx,
        })
      }
    }

    scheduleTransitionAndPhrase({
      pattern: options.initialPattern,
      startSec: firstStartSec,
      isCountIn: true,
      phraseIdx: 0,
      kicker:
        options.startMode === "daily"
          ? "Phrase 1 / 5"
          : options.startMode === "songs"
            ? "Song Count In"
            : options.startMode === "echo"
              ? "Echo Round 1"
              : options.startMode === "endless"
                ? "Round 1"
                : "Count In",
      title: options.startMode === "echo" ? "Listen First…" : options.initialPattern.title,
      tone: options.startMode === "echo" ? "cyan" : "amber",
      hasEchoCall: options.startMode === "echo",
    })

    const tick = () => {
      if (runIdRef.current !== myRunId) return
      const pattern = activePatternRef.current
      if (!pattern) return
      const spec = getMeterSpec(pattern.meter)
      const secPerTick = getSecondsPerTick(pattern.bpm, pattern.meter)
      const secPerPulse = spec.ticksPerPulse * secPerTick
      const fillDur = spec.ticksPerBar * secPerTick
      const phraseDur = pattern.totalTicks * secPerTick
      const nowSec = engine.nowSeconds()
      const segElapsed = nowSec - subStartSecRef.current
      const curMode = options.startMode

      const pxPerTick = getScrollPixelsPerTick(pattern.meter)

      // 1. FILL / COUNT-IN BAR
      if (subPhaseRef.current === "fill") {
        if (segElapsed >= 0 && segElapsed < fillDur) {
          const pulse = Math.floor(segElapsed / secPerPulse) + 1
          if (countInShownRef.current !== pulse) {
            countInShownRef.current = pulse
            setCountInBeat(pulse)
            setTransitionBanner((prev) => (prev ? { ...prev, beatCount: pulse } : prev))
            effectsRef.current?.pulseBeat(pulse === 1 ? 0.95 : 0.65, curMode === "echo" ? "#38bdf8" : "#f59e0b")
          }
          // Smoothly slide upcoming Beat 1 right into the Golden Hit-Line during count-in / fill!
          if (scrollTrackRef.current) {
            const leadTick = (segElapsed - fillDur) / secPerTick
            const tx = SCROLL_HIT_LINE_X - leadTick * pxPerTick
            scrollTrackRef.current.setAttribute("transform", `translate(${tx.toFixed(1)}, 0)`)
          }
          if (playheadRef.current) playheadRef.current.setAttribute("opacity", "0")
        }
        if (segElapsed >= fillDur) {
          countInShownRef.current = null
          setCountInBeat(null)
          setTransitionBanner(null)
          subStartSecRef.current += fillDur
          subPhaseRef.current = curMode === "echo" ? "call" : "play"
          activeBeatShownRef.current = null
          setTurnHighlight(curMode === "echo" ? "band" : null)
        }
        rafRef.current = window.requestAnimationFrame(tick)
        return
      }

      // 2. ECHO JAM "BAND'S TURN" (2 bars call)
      if (subPhaseRef.current === "call") {
        const patternTick = segElapsed / secPerTick
        if (patternTick >= 0 && patternTick <= pattern.totalTicks) {
          if (scrollTrackRef.current) {
            const tx = SCROLL_HIT_LINE_X - patternTick * pxPerTick
            scrollTrackRef.current.setAttribute("transform", `translate(${tx.toFixed(1)}, 0)`)
          }
          const x = tickToStaffX(patternTick, pattern.totalTicks)
          if (playheadRef.current) {
            playheadRef.current.setAttribute("opacity", "1")
            playheadRef.current.setAttribute("transform", `translate(${x.toFixed(1)}, 0)`)
          }
          const nextPulse = Math.floor(patternTick / spec.ticksPerPulse)
          if (activeBeatShownRef.current !== nextPulse) {
            activeBeatShownRef.current = nextPulse
            setActiveBeat(nextPulse)
            effectsRef.current?.pulseBeat(nextPulse % spec.pulsesPerBar === 0 ? 1 : 0.6, "#38bdf8")
          }
        }
        if (segElapsed >= phraseDur) {
          subStartSecRef.current += phraseDur
          subPhaseRef.current = "play"
          activeBeatShownRef.current = null
          setTurnHighlight("player")
          effectsRef.current?.bannerToast("YOUR TURN! ECHO IT!", "#fbbf24")
        }
        rafRef.current = window.requestAnimationFrame(tick)
        return
      }

      // 3. ACTIVE PLAYER TURN
      const patternTick = segElapsed / secPerTick
      if (patternTick >= 0 && patternTick <= pattern.totalTicks + 2) {
        const clamped = Math.min(pattern.totalTicks + 1, Math.max(0, patternTick))
        if (scrollTrackRef.current) {
          const tx = SCROLL_HIT_LINE_X - clamped * pxPerTick
          scrollTrackRef.current.setAttribute("transform", `translate(${tx.toFixed(1)}, 0)`)
        }
        const x = tickToStaffX(Math.min(pattern.totalTicks, clamped), pattern.totalTicks)
        if (playheadRef.current) {
          playheadRef.current.setAttribute("opacity", profileRef.current.blindCursor ? "0" : "1")
          playheadRef.current.setAttribute("transform", `translate(${x.toFixed(1)}, 0)`)
        }
        const nextPulse =
          patternTick < pattern.totalTicks ? Math.floor(patternTick / spec.ticksPerPulse) : null
        if (activeBeatShownRef.current !== nextPulse) {
          activeBeatShownRef.current = nextPulse
          setActiveBeat(nextPulse)
          if (nextPulse !== null) {
            effectsRef.current?.pulseBeat(
              nextPulse % spec.pulsesPerBar === 0 ? 1 : 0.65,
              comboRef.current >= 8 ? "#10b981" : "#f59e0b",
            )
          }
        }
      }

      const activeWin = getTimingWindows(profileRef.current.strictTiming)
      const effectiveElapsed = segElapsed - profileRef.current.audioOffsetMs / 1000
      const playable = pattern.events.filter((ev) => !ev.isRest && !ev.tiedFromPrev)
      let newlyMissed = false
      for (const ev of playable) {
        if (judgedRef.current.has(ev.id)) continue
        const targetSec = ev.startTick * secPerTick
        if ((effectiveElapsed - targetSec) * 1000 > activeWin.missMs + 16) {
          judgedRef.current.set(ev.id, {
            eventId: ev.id,
            judgment: "miss",
            deltaMs: null,
            skillTag: ev.skillTag,
          })
          comboRef.current = 0
          setCombo(0)
          setResultsById((prev) => ({ ...prev, [ev.id]: "miss" }))
          pushFeedback({ label: "MISS", deltaMs: null, badgeClass: JUDGMENT_META.miss.badgeClass })
          const coords = getNoteNormCoords(
            ev,
            pattern.totalTicks,
            options.startMode === "songs" ? true : profileRef.current.melodic,
            {
              compactViewport: isCompactViewportRef.current,
              scrolling: isScrollingActiveRef.current,
            },
          )
          effectsRef.current?.burstNote({
            normX: coords.normX,
            normY: coords.normY,
            color: "#e11d48",
            label: "MISS",
          })
          newlyMissed = true
        }
      }
      if (newlyMissed) syncLiveAccuracy()

      // Phrase / Full Song completed!
      if (segElapsed >= phraseDur) {
        const summary = recordPhraseSummary(pattern)
        const exactEndSec = subStartSecRef.current + phraseDur
        const bonus = summary.accuracy >= 92 ? 500 : summary.accuracy >= 78 ? 200 : 0
        if (bonus > 0) {
          scoreRef.current += bonus
          setArcadeScore(scoreRef.current)
        }

        if (curMode === "songs") {
          stopPlayback()
          songSummariesRef.current = [summary]
          setSongSummaries([summary])
          const grade = gradeFromAccuracy(summary.accuracy)
          setProfile((prev) =>
            recordSongRun({
              profile: prev,
              songId: songIdRef.current,
              accuracy: summary.accuracy,
              grade,
              score: scoreRef.current,
            }),
          )
          trackGameEvent("song_complete", {
            song_id: songIdRef.current,
            accuracy: summary.accuracy,
            grade,
            score: scoreRef.current,
            strict_timing: profileRef.current.strictTiming,
          })
          engine.playFinishChime()
          setPhase("summary")
          centerStageInViewport(rootRef.current)
          return
        }

        if (curMode === "daily") {
          const nextSummaries = [...dailySummariesRef.current]
          nextSummaries[phraseIndexRef.current] = summary
          dailySummariesRef.current = nextSummaries
          setDailySummaries(nextSummaries)

          if (phraseIndexRef.current + 1 < dailyPatternsRef.current.length) {
            const nextIdx = phraseIndexRef.current + 1
            phraseIndexRef.current = nextIdx
            const nextPattern = dailyPatternsRef.current[nextIdx]
            if (nextPattern) {
              if (summary.accuracy >= 75) engine.playPhraseClearChime(transposeRef.current)
              effectsRef.current?.bannerToast(
                bonus >= 500 ? `CLEAN! +${bonus} · NEXT!` : `${summary.accuracy}% · GROOVE ON!`,
                summary.accuracy >= 80 ? "#10b981" : "#fbbf24",
              )
              resetPhraseVisuals()
              setStageIndex(nextIdx)
              scheduleTransitionAndPhrase({
                pattern: nextPattern,
                startSec: exactEndSec,
                isCountIn: false,
                phraseIdx: nextIdx,
                kicker: `Phrase ${nextIdx + 1} / 5`,
                title: nextPattern.title,
                tone: "emerald",
                hasEchoCall: false,
              })
              rafRef.current = window.requestAnimationFrame(tick)
              return
            }
          }

          // Finale! All 5 daily phrases finished unbroken!
          stopPlayback()
          const savedProfile = recordDailyRun({
            profile: profileRef.current,
            dateKey: dailyDateRef.current,
            todayUtcKey: todayUtc,
            summaries: nextSummaries,
          })
          const dailyAllResults = nextSummaries.flatMap((item) => item.results)
          const dailyAllStray = nextSummaries.reduce((sum, item) => sum + item.strayTaps, 0)
          const dailyAccuracy = computeAccuracy(dailyAllResults, dailyAllStray)
          trackGameEvent("daily_complete", {
            daily_date: dailyDateRef.current,
            accuracy: dailyAccuracy,
            grade: gradeFromAccuracy(dailyAccuracy),
            score: scoreRef.current,
            streak: savedProfile.streak,
            strict_timing: profileRef.current.strictTiming,
          })
          setProfile(savedProfile)
          engine.playFinishChime()
          setPhase("summary")
          centerStageInViewport(rootRef.current)
          return
        }

        if (curMode === "endless") {
          const cur = endlessRef.current
          const passed = summary.accuracy >= ENDLESS_PASS_ACCURACY
          if (passed) {
            const roundPoints = cur.round * 150 + summary.accuracy * 2 + bonus
            scoreRef.current += roundPoints
            const nextRound = cur.round + 1
            const nextPattern = buildEndlessPattern({
              round: nextRound,
              seed: endlessSeedRef.current,
            })
            if (nextRound % 2 === 1) transposeRef.current = (transposeRef.current + 1) % 6
            const nextState: EndlessState = {
              round: nextRound,
              hearts: cur.hearts,
              score: scoreRef.current,
              bpm: nextPattern.bpm,
              active: true,
              gameOver: false,
            }
            endlessRef.current = nextState
            setEndless(nextState)
            setEndlessMaxBpm((prev) => Math.max(prev, nextPattern.bpm))
            setArcadeScore(scoreRef.current)
            setEndlessPattern(nextPattern)
            setProfile((prev) => recordEndlessRun({ profile: prev, round: cur.round, score: scoreRef.current }))
            engine.playPhraseClearChime(transposeRef.current)
            effectsRef.current?.bannerToast(`ROUND ${cur.round} CLEAR! +5 BPM`, "#10b981")
            phraseIndexRef.current += 1
            resetPhraseVisuals()
            scheduleTransitionAndPhrase({
              pattern: nextPattern,
              startSec: exactEndSec,
              isCountIn: false,
              phraseIdx: phraseIndexRef.current,
              kicker: `Round ${nextRound}`,
              title: `${nextPattern.bpm} BPM · ${nextPattern.meter}`,
              tone: "emerald",
              hasEchoCall: false,
            })
            rafRef.current = window.requestAnimationFrame(tick)
            return
          }

          // Lost a heart
          const nextHearts = Math.max(0, cur.hearts - 1)
          const gameOver = nextHearts === 0
          const updatedState: EndlessState = {
            ...cur,
            hearts: nextHearts,
            score: scoreRef.current,
            gameOver,
          }
          endlessRef.current = updatedState
          setEndless(updatedState)
          setProfile((prev) => recordEndlessRun({ profile: prev, round: cur.round, score: scoreRef.current }))

          if (gameOver) {
            stopPlayback()
            trackGameEvent("endless_complete", {
              round: cur.round,
              max_bpm: Math.max(endlessMaxBpm, cur.bpm),
              score: scoreRef.current,
              strict_timing: profileRef.current.strictTiming,
            })
            setLastStageSummary(summary)
            setPhase("summary")
            centerStageInViewport(rootRef.current)
            return
          }

          effectsRef.current?.bannerToast(`♥ LOST! ${nextHearts} LEFT`, "#f43f5e")
          setShakeNonce((n) => n + 1)
          resetPhraseVisuals()
          const retryChart = buildEndlessPattern({
            round: cur.round,
            seed: endlessSeedRef.current + 17 + nextHearts,
          })
          setEndlessPattern(retryChart)
          phraseIndexRef.current += 1
          scheduleTransitionAndPhrase({
            pattern: retryChart,
            startSec: exactEndSec,
            isCountIn: false,
            phraseIdx: phraseIndexRef.current,
            kicker: `Retry Round ${cur.round}`,
            title: `${nextHearts} Heart${nextHearts === 1 ? "" : "s"} Left`,
            tone: "amber",
            hasEchoCall: false,
          })
          rafRef.current = window.requestAnimationFrame(tick)
          return
        }

        if (curMode === "echo") {
          const nextEcho = echoRoundRef.current + 1
          echoRoundRef.current = nextEcho
          setEchoRound(nextEcho)
          if (summary.accuracy >= 70) {
            scoreRef.current += nextEcho * 100 + bonus
            setArcadeScore(scoreRef.current)
            engine.playPhraseClearChime(transposeRef.current)
            effectsRef.current?.bannerToast(`NICE ECHO! ${summary.accuracy}%`, "#38bdf8")
          } else {
            effectsRef.current?.bannerToast("LISTEN CLOSE & TRY AGAIN!", "#fbbf24")
          }
          if (nextEcho % 3 === 0) transposeRef.current = (transposeRef.current + 1) % 5
          const nextDiff: Difficulty = nextEcho >= 6 ? "hard" : nextEcho >= 3 ? "medium" : "easy"
          const nextBpm = Math.min(126, 88 + (nextEcho - 1) * 3)
          const nextRiff = buildPracticePattern({
            difficulty: nextDiff,
            meter: nextEcho % 4 === 0 ? "3/4" : "4/4",
            focus: "all",
            bpm: nextBpm,
            nonce: echoSeedRef.current + nextEcho,
          })
          setEchoPattern(nextRiff)
          phraseIndexRef.current += 1
          resetPhraseVisuals()
          scheduleTransitionAndPhrase({
            pattern: nextRiff,
            startSec: exactEndSec,
            isCountIn: false,
            phraseIdx: phraseIndexRef.current,
            kicker: `Echo Round ${nextEcho}`,
            title: "Listen First…",
            tone: "cyan",
            hasEchoCall: true,
          })
          rafRef.current = window.requestAnimationFrame(tick)
          return
        }

        // Practice single-stage finish
        stopPlayback()
        setLastStageSummary(summary)
        setTapMarks(summary.tapMarks)
        setPhase("result")
        return
      }

      rafRef.current = window.requestAnimationFrame(tick)
    }

    rafRef.current = window.requestAnimationFrame(tick)
  }

  const handleTap = () => {
    if (phaseRef.current !== "playing") return
    const engine = audioRef.current
    const pattern = activePatternRef.current
    if (!engine || !pattern) return

    const spec = getMeterSpec(pattern.meter)
    const secPerTick = getSecondsPerTick(pattern.bpm, pattern.meter)
    const activeWin = getTimingWindows(profileRef.current.strictTiming)
    const fillDur = spec.ticksPerBar * secPerTick
    const phraseDur = pattern.totalTicks * secPerTick
    const nowSec = engine.nowSeconds()

    const resolved = resolveTapElapsedSec({
      subPhase: subPhaseRef.current,
      mode: modeRef.current,
      nowSec,
      subStartSec: subStartSecRef.current,
      fillDurSec: fillDur,
      phraseDurSec: phraseDur,
      audioOffsetMs: profileRef.current.audioOffsetMs,
      earlyWindowMs: activeWin.missMs + 60,
    })
    if (!resolved.allowed) return

    const effectiveElapsed = resolved.effectiveElapsedSec
    const tapTick = effectiveElapsed / secPerTick
    if (!resolved.isPreEntry && tapTick < -spec.ticksPerPulse * 0.5) return

    setPadActive(true)
    setHitFlash(true)
    if (padTimerRef.current !== null) window.clearTimeout(padTimerRef.current)
    if (hitFlashTimerRef.current !== null) window.clearTimeout(hitFlashTimerRef.current)
    padTimerRef.current = window.setTimeout(() => setPadActive(false), 85)
    hitFlashTimerRef.current = window.setTimeout(() => setHitFlash(false), 95)

    let bestEvent: RhythmPattern["events"][number] | null = null
    let bestAbsMs = Number.POSITIVE_INFINITY
    let bestDeltaMs = 0

    for (const ev of pattern.events) {
      if (ev.isRest || ev.tiedFromPrev || judgedRef.current.has(ev.id)) continue
      const targetSec = ev.startTick * secPerTick
      const deltaMs = (effectiveElapsed - targetSec) * 1000
      const absMs = Math.abs(deltaMs)
      if (absMs <= activeWin.missMs && absMs < bestAbsMs) {
        bestAbsMs = absMs
        bestDeltaMs = deltaMs
        bestEvent = ev
      }
    }

    if (bestEvent !== null) {
      lastJudgedTapSecRef.current = nowSec
      const judgment = classifyTiming(bestDeltaMs, profileRef.current.strictTiming)
      const roundedDelta = Math.round(bestDeltaMs)
      judgedRef.current.set(bestEvent.id, {
        eventId: bestEvent.id,
        judgment,
        deltaMs: roundedDelta,
        skillTag: bestEvent.skillTag,
      })

      if (profileRef.current.holdMode && bestEvent.sustainTicks >= 12 && judgment !== "miss") {
        activeHoldRef.current = {
          eventId: bestEvent.id,
          pressSec: effectiveElapsed,
          requiredSec: bestEvent.sustainTicks * secPerTick,
        }
      }

      const isBullseye = Math.abs(roundedDelta) <= activeWin.bullseyeMs && judgment === "perfect"
      if (isBullseye) {
        setBullseyeIds((prev) => {
          const next = new Set(prev)
          next.add(bestEvent.id)
          return next
        })
      }

      const prevMult = getMultiplierForCombo(comboRef.current)
      if (judgment === "miss") {
        comboRef.current = 0
      } else {
        comboRef.current += 1
        maxComboRef.current = Math.max(maxComboRef.current, comboRef.current)
        phraseMaxComboRef.current = Math.max(phraseMaxComboRef.current, comboRef.current)
        if (comboRef.current % 4 === 0) setComboPopNonce((n) => n + 1)
      }
      const mult = getMultiplierForCombo(comboRef.current)
      if (mult > prevMult && mult >= 3) {
        effectsRef.current?.bannerToast(
          mult === 4 ? "⚡ FEVER x4!" : `🔥 COMBO x${mult}!`,
          mult === 4 ? "#fbbf24" : "#10b981",
        )
      }

      const basePts =
        isBullseye ? 200 : judgment === "perfect" ? 150 : judgment === "good" ? 90 : 40
      const earned = basePts * mult
      scoreRef.current += earned
      phraseScoreRef.current += earned
      setArcadeScore(scoreRef.current)
      setCombo(comboRef.current)

      tapMarkIdRef.current += 1
      tapMarksRef.current = [
        ...tapMarksRef.current,
        { id: tapMarkIdRef.current, tick: tapTick, judgment, isStray: false, deltaMs: roundedDelta },
      ]
      setTapMarks(tapMarksRef.current)
      setResultsById((prev) => ({ ...prev, [bestEvent.id]: judgment }))

      const isSongPlay = modeRef.current === "songs"
      const coords = getNoteNormCoords(
        bestEvent,
        pattern.totalTicks,
        isSongPlay ? true : profileRef.current.melodic,
        {
          compactViewport: isCompactViewportRef.current,
          scrolling: isScrollingActiveRef.current,
        },
      )
      effectsRef.current?.burstNote({
        normX: coords.normX,
        normY: coords.normY,
        color: isBullseye ? "#f59e0b" : JUDGMENT_META[judgment].stroke,
        label: isBullseye ? `✦ +${earned}` : `${JUDGMENT_META[judgment].label} +${earned}`,
        intense: isBullseye || mult >= 4,
      })

      engine.playTapNote({
        judgment,
        soundKit: isSongPlay ? (profileRef.current.soundKit === "woodblock" ? "piano" : profileRef.current.soundKit) : profileRef.current.soundKit,
        midiNote: bestEvent.midiNote,
        melodic: isSongPlay ? true : profileRef.current.melodic,
        bullseye: isBullseye,
        transposeSemitones: transposeRef.current,
      })
      pushFeedback({
        label: isBullseye ? "✦ BULLSEYE" : JUDGMENT_META[judgment].label,
        deltaMs: roundedDelta,
        badgeClass: isBullseye
          ? "bg-[#FF6B6B]/25 text-[#FF6B6B] border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.45)]"
          : JUDGMENT_META[judgment].badgeClass,
      })
      syncLiveAccuracy()
      return
    }

    if (resolved.isPreEntry) return

    // 75ms double-bounce guard prevents accidental key chatter from registering as a stray penalty.
    if (nowSec - lastJudgedTapSecRef.current < 0.075) return

    if (tapTick >= -2 && tapTick <= pattern.totalTicks + 4) {
      strayCountRef.current += 1
      comboRef.current = 0
      setCombo(0)
      setShakeNonce((n) => n + 1)
      tapMarkIdRef.current += 1
      tapMarksRef.current = [
        ...tapMarksRef.current,
        { id: tapMarkIdRef.current, tick: tapTick, judgment: "miss", isStray: true, deltaMs: null },
      ]
      setTapMarks(tapMarksRef.current)
      const strayVb = getStaffViewBox({
        compactViewport: isCompactViewportRef.current,
        scrolling: isScrollingActiveRef.current,
      })
      effectsRef.current?.burstNote({
        normX: isScrollingActiveRef.current
          ? getScrollHitNormX(isCompactViewportRef.current)
          : Math.max(
              0.12,
              Math.min(
                0.92,
                (tickToStaffX(Math.max(0, tapTick), pattern.totalTicks) - strayVb.x) / strayVb.w,
              ),
            ),
        normY: (120 - strayVb.y) / strayVb.h,
        color: "#e11d48",
        label: "EXTRA",
      })
      engine.playTapNote({
        judgment: "miss",
        soundKit: profileRef.current.soundKit,
        midiNote: 64,
        melodic: false,
        isStray: true,
      })
      pushFeedback({ label: "REST / EXTRA", deltaMs: null, badgeClass: JUDGMENT_META.miss.badgeClass })
      syncLiveAccuracy()
    }
  }

  const handleRelease = () => {
    const activeHold = activeHoldRef.current
    if (!activeHold || phaseRef.current !== "playing" || !audioRef.current) return
    activeHoldRef.current = null
    const effectiveNow =
      audioRef.current.nowSeconds() - subStartSecRef.current - profileRef.current.audioOffsetMs / 1000
    if (effectiveNow - activeHold.pressSec < activeHold.requiredSec * 0.42) {
      const existing = judgedRef.current.get(activeHold.eventId)
      if (existing && existing.judgment === "perfect") {
        judgedRef.current.set(activeHold.eventId, { ...existing, judgment: "good", releasedShort: true })
        setResultsById((prev) => ({ ...prev, [activeHold.eventId]: "good" }))
        pushFeedback({ label: "SHORT HOLD", deltaMs: existing.deltaMs, badgeClass: JUDGMENT_META.good.badgeClass })
        syncLiveAccuracy()
      }
    }
  }

  const startDemoPlayback = async (pattern: RhythmPattern) => {
    notifyGameAudioStart()
    stopPlayback()
    const myRunId = runIdRef.current
    const engine = audioRef.current ?? new RhythmAudioEngine()
    audioRef.current = engine
    engine.setMuted(muted)
    phaseRef.current = "demo"
    setPhase("demo")
    activePatternRef.current = pattern
    await engine.ensureUnlocked()
    if (runIdRef.current !== myRunId) return

    const spec = getMeterSpec(pattern.meter)
    const secPerTick = getSecondsPerTick(pattern.bpm, pattern.meter)
    const pxPerTick = getScrollPixelsPerTick(pattern.meter)
    const countInTicks = spec.countInPulses * spec.ticksPerPulse
    const startSec = engine.nowSeconds() + 0.14
    subStartSecRef.current = startSec

    engine.scheduleDemoPattern({
      startTimeSec: startSec,
      pattern,
      soundKit: modeRef.current === "songs" ? (profileRef.current.soundKit === "woodblock" ? "piano" : profileRef.current.soundKit) : profileRef.current.soundKit,
      melodic: modeRef.current === "songs" ? true : profileRef.current.melodic,
      subdivideEighths: profileRef.current.subdivide,
      backingStyle: profileRef.current.backingStyle,
      grooveStyle: profileRef.current.grooveStyle,
    })

    const tick = () => {
      if (runIdRef.current !== myRunId) return
      const elapsedSec = engine.nowSeconds() - subStartSecRef.current
      const tickPos = elapsedSec / secPerTick
      if (tickPos < countInTicks) {
        if (tickPos >= 0) {
          const nextCountIn = Math.floor(tickPos / spec.ticksPerPulse) + 1
          if (countInShownRef.current !== nextCountIn) {
            countInShownRef.current = nextCountIn
            setCountInBeat(nextCountIn)
          }
        }
        if (scrollTrackRef.current) {
          const leadTick = tickPos - countInTicks
          const tx = SCROLL_HIT_LINE_X - leadTick * pxPerTick
          scrollTrackRef.current.setAttribute("transform", `translate(${tx.toFixed(1)}, 0)`)
        }
        if (playheadRef.current) playheadRef.current.setAttribute("opacity", "0")
      } else {
        if (countInShownRef.current !== null) {
          countInShownRef.current = null
          setCountInBeat(null)
        }
        const pt = tickPos - countInTicks
        if (pt >= 0 && pt <= pattern.totalTicks + 2) {
          const clamped = Math.min(pattern.totalTicks + 1, Math.max(0, pt))
          if (scrollTrackRef.current) {
            const tx = SCROLL_HIT_LINE_X - clamped * pxPerTick
            scrollTrackRef.current.setAttribute("transform", `translate(${tx.toFixed(1)}, 0)`)
          }
          const x = tickToStaffX(Math.min(pattern.totalTicks, Math.max(0, pt)), pattern.totalTicks)
          if (playheadRef.current) {
            playheadRef.current.setAttribute("opacity", "1")
            playheadRef.current.setAttribute("transform", `translate(${x.toFixed(1)}, 0)`)
          }
          const nextPulse = pt < pattern.totalTicks ? Math.floor(pt / spec.ticksPerPulse) : null
          if (activeBeatShownRef.current !== nextPulse) {
            activeBeatShownRef.current = nextPulse
            setActiveBeat(nextPulse)
            if (nextPulse !== null) effectsRef.current?.pulseBeat(0.7, "#38bdf8")
          }
        }
      }
      if (tickPos >= countInTicks + pattern.totalTicks + 4) {
        stopPlayback()
        setPhase(lastStageSummary ? "result" : "ready")
        return
      }
      rafRef.current = window.requestAnimationFrame(tick)
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }

  const startSongRun = (songId = selectedSongId) => {
    const song = getSongById(songId) ?? SONG_LIBRARY[0]
    if (!song) return
    const fullTrack = buildFullSongPattern(song)
    songIdRef.current = song.id
    songSummariesRef.current = []
    setSelectedSongId(song.id)
    setActiveSongPattern(fullTrack)
    setCardWish(song.defaultWish)
    setIncomingCard(null)
    setSongSummaries([])
    void runContinuousSession({
      startMode: "songs",
      initialPattern: fullTrack,
      grooveStyle: "neosoul",
    })
  }

  const startDailyJam = (dateKey = activeDailyDate) => {
    const targetDate = dateKey !== "UTC" ? dateKey : getUtcDateKey()
    const patterns = buildDailyPatterns(targetDate)
    const dailyGroove = getDailyGrooveStyle(targetDate)
    dailyDateRef.current = targetDate
    dailyPatternsRef.current = patterns
    dailySummariesRef.current = []
    setActiveDailyDate(targetDate)
    setDailyPatterns(patterns)
    setDailySummaries([])
    setStageIndex(0)
    const first = patterns[0]
    if (first) {
      void runContinuousSession({
        startMode: "daily",
        initialPattern: first,
        grooveStyle: profileRef.current.backingStyle === "groove" ? dailyGroove : profileRef.current.grooveStyle,
      })
    }
  }

  const startEndlessArcade = () => {
    const seed = Math.floor(Math.random() * 90000) + 100
    endlessSeedRef.current = seed
    const first = buildEndlessPattern({ round: 1, seed })
    const initial: EndlessState = {
      round: 1,
      hearts: ENDLESS_MAX_HEARTS,
      score: 0,
      bpm: first.bpm,
      active: true,
      gameOver: false,
    }
    endlessRef.current = initial
    setEndless(initial)
    setEndlessMaxBpm(first.bpm)
    setEndlessPattern(first)
    void runContinuousSession({
      startMode: "endless",
      initialPattern: first,
      grooveStyle: profileRef.current.grooveStyle,
    })
  }

  const startEchoJam = () => {
    const seed = Math.floor(Math.random() * 90000) + 200
    echoSeedRef.current = seed
    echoRoundRef.current = 1
    setEchoRound(1)
    const first = buildPracticePattern({
      difficulty: "easy",
      meter: "4/4",
      focus: "all",
      bpm: 90,
      nonce: seed,
    })
    setEchoPattern(first)
    void runContinuousSession({
      startMode: "echo",
      initialPattern: first,
      grooveStyle: profileRef.current.grooveStyle,
    })
  }

  const refreshPracticeChart = (opts?: {
    difficulty?: Difficulty
    meter?: Meter
    focus?: SkillFocus
    bpm?: number
    increment?: boolean
    autoPlay?: boolean
  }) => {
    const diff = opts?.difficulty ?? practiceDifficulty
    const meter = opts?.meter ?? practiceMeter
    const focus = opts?.focus ?? practiceFocus
    const bpm = Math.max(MIN_BPM, Math.min(MAX_BPM, opts?.bpm ?? practiceBpm))
    const nextNonce = opts?.increment ? practiceNonce + 1 : practiceNonce
    const chart = buildPracticePattern({ difficulty: diff, meter, focus, bpm, nonce: nextNonce })
    stopPlayback()
    setMode("practice")
    setTab("play")
    setPracticeDifficulty(diff)
    setPracticeMeter(meter)
    setPracticeFocus(focus)
    setPracticeBpm(bpm)
    setPracticeNonce(nextNonce)
    setPracticePattern(chart)
    setResultsById({})
    setTapMarks([])
    setFeedback(null)
    setLastStageSummary(null)
    if (opts?.autoPlay) {
      void runContinuousSession({
        startMode: "practice",
        initialPattern: chart,
        grooveStyle: profileRef.current.grooveStyle,
      })
    } else {
      setPhase("ready")
    }
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    audioRef.current?.setMuted(next)
  }

  useEffect(() => {
    if (props.resetNonce === undefined || props.resetNonce === lastResetNonceRef.current) return
    lastResetNonceRef.current = props.resetNonce
    stopPlayback()
    setShowStudio(false)
    setShowCalibration(false)
    setShowMoreModes(false)
    if (tabRef.current === "tempo") {
      setTempoResetNonce((n) => n + 1)
    } else if (modeRef.current === "practice") {
      refreshPracticeChart({ increment: false })
    } else if (modeRef.current === "songs") {
      setActiveSongPattern(null)
      setSongSummaries([])
      setIncomingCard(null)
      setPhase("ready")
    } else if (modeRef.current === "daily") {
      setStageIndex(0)
      setDailySummaries([])
      setPhase("ready")
    } else if (modeRef.current === "endless") {
      setEndless({
        round: 1,
        hearts: ENDLESS_MAX_HEARTS,
        score: 0,
        bpm: 84,
        active: false,
        gameOver: false,
      })
      setEndlessPattern(buildEndlessPattern({ round: 1, seed: endlessSeedRef.current }))
      setPhase("ready")
    } else if (modeRef.current === "echo") {
      setEchoRound(1)
      setPhase("ready")
    }
  }, [props.resetNonce])

  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) =>
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    const isSpaceKey = (event: KeyboardEvent) =>
      event.code === "Space" || event.key === " " || event.key === "Spacebar"

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return
      if (showCalibration || showStudio || tabRef.current !== "play") return
      const isSpace = isSpaceKey(event)
      const isEnter = event.key === "Enter" || event.code === "Enter"
      if (!isSpace && !isEnter) return

      if (phaseRef.current === "playing") {
        event.preventDefault()
        if (!event.repeat) handleTap()
        return
      }
      if (phaseRef.current === "demo" && isSpace) {
        event.preventDefault()
        return
      }
      if (phaseRef.current === "summary" && modeRef.current === "endless" && isSpace) {
        event.preventDefault()
        if (!event.repeat) startEndlessArcade()
        return
      }
      if (phaseRef.current === "result" && modeRef.current === "practice" && isEnter) {
        event.preventDefault()
        if (!event.repeat) refreshPracticeChart({ increment: true, autoPlay: true })
      }
    }
    const onKeyPress = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return
      if (showCalibration || showStudio || tabRef.current !== "play") return
      if (!isSpaceKey(event)) return
      if (
        phaseRef.current === "playing" ||
        phaseRef.current === "demo" ||
        (phaseRef.current === "summary" && modeRef.current === "endless")
      ) {
        event.preventDefault()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      const isSpace = isSpaceKey(event)
      if (
        isSpace &&
        !isEditableTarget(event.target) &&
        !showCalibration &&
        !showStudio &&
        tabRef.current === "play" &&
        (phaseRef.current === "playing" || phaseRef.current === "demo")
      ) {
        event.preventDefault()
      }
      if (isSpace || event.key === "Enter" || event.code === "Enter") handleRelease()
    }
    window.addEventListener("keydown", onKeyDown, { capture: true })
    window.addEventListener("keypress", onKeyPress, { capture: true })
    window.addEventListener("keyup", onKeyUp, { capture: true })
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true })
      window.removeEventListener("keypress", onKeyPress, { capture: true })
      window.removeEventListener("keyup", onKeyUp, { capture: true })
    }
  })

  const savedDailyEntry = profile.dailyArchive[activeDailyDate]
  const summaryRows = mode === "daily" ? dailySummaries.filter(Boolean) : []
  const effectiveSummaryRows =
    summaryRows.length === 5 ? summaryRows : (savedDailyEntry?.summaries ?? [])
  const totalSummaryResults = effectiveSummaryRows.flatMap((s) => s.results)
  const totalSummaryStray = effectiveSummaryRows.reduce((sum, s) => sum + s.strayTaps, 0)
  const overallAccuracy = computeAccuracy(totalSummaryResults, totalSummaryStray)
  const overallAvgDelta = computeAvgDeltaMs(totalSummaryResults)
  const overallMaeMs = computeMaeMs(totalSummaryResults)
  const overallScore = effectiveSummaryRows.reduce((sum, s) => sum + (s.score ?? 0), 0)
  const overallGrade = gradeFromAccuracy(overallAccuracy)
  const overallRank = getMusicianRank({
    accuracy: overallAccuracy,
    maeMs: overallMaeMs,
    avgDeltaMs: overallAvgDelta,
  })
  const dailyIssue = getDailyIssueNumber(activeDailyDate)
  const dailyGroove = getDailyGrooveStyle(activeDailyDate)
  const overallMaxCombo = effectiveSummaryRows.reduce((max, s) => Math.max(max, s.maxCombo), 0)
  const mult = getMultiplierForCombo(combo)

  const rivalMarks: GhostRivalMark[] = (() => {
    if (mode !== "practice" || !incomingDuel || !currentPattern || incomingDuel.o.length === 0) {
      return []
    }
    const secPerTick = getSecondsPerTick(currentPattern.bpm, currentPattern.meter)
    const playable = currentPattern.events.filter((ev) => !ev.isRest && !ev.tiedFromPrev)
    return playable.slice(0, incomingDuel.o.length).map((ev, idx) => {
      const deltaMs = incomingDuel.o[idx] ?? null
      return { id: idx + 1, tick: ev.startTick + (deltaMs === null ? 0 : deltaMs / 1000 / secPerTick), deltaMs }
    })
  })()

  const dailyShareCard =
    effectiveSummaryRows.length === 5
      ? formatDailyShareCard({
          dateLabel: activeDailyDate,
          summaries: effectiveSummaryRows,
          streak: profile.streak,
        })
      : ""
  const endlessShareCard = formatEndlessShareCard({
    round: endless.round,
    score: arcadeScore,
    maxBpm: endlessMaxBpm,
    blindCursor: profile.blindCursor,
  })

  const buildDuelPayload = (): DuelPayload => ({
    m: practiceMeter,
    d: practiceDifficulty,
    f: practiceFocus,
    b: practiceBpm,
    n: practiceNonce,
    l: profile.melodic ? 1 : 0,
    u: sanitizePlayerName(profile.playerName || "Player"),
    a: lastStageSummary?.accuracy ?? 0,
    p: lastStageSummary ? (computeMaeMs(lastStageSummary.results) ?? 0) : 0,
    o: lastStageSummary ? lastStageSummary.results.map((r) => r.deltaMs) : [],
  })

  const ensureShortDuelId = async (payload: DuelPayload): Promise<string | null> => {
    const key = JSON.stringify([payload.m, payload.d, payload.f, payload.b, payload.n, payload.u, payload.a, payload.p])
    if (shortDuel?.key === key) {
      return shortDuel.id
    }
    const id = await createShortCard({ kind: "duel", payload })
    if (id) {
      setShortDuel({ key, id })
    }
    return id
  }

  const handleCopy = async (kind: "link" | "duel") => {
    let text = ""
    if (kind === "duel") {
      const duelPayload = buildDuelPayload()
      const shortId = await ensureShortDuelId(duelPayload)
      const hash = shortId ? encodeShortCardHash(shortId) : encodeDuelHash(duelPayload)
      text = formatDuelShareText({
        playerName: duelPayload.u,
        meter: duelPayload.m,
        bpm: duelPayload.b,
        accuracy: duelPayload.a,
        maeMs: duelPayload.p,
        url: `${window.location.origin}${window.location.pathname}${hash}`,
      })
    } else {
      const hash = encodeChallengeHash({
        m: practiceMeter,
        d: practiceDifficulty,
        f: practiceFocus,
        b: practiceBpm,
        n: practiceNonce,
        l: profile.melodic ? 1 : 0,
        t: lastStageSummary?.accuracy,
      })
      text = formatChallengeShareText({
        meter: practiceMeter,
        difficulty: practiceDifficulty,
        bpm: practiceBpm,
        targetAccuracy: lastStageSummary?.accuracy,
        url: `${window.location.origin}${window.location.pathname}${hash}`,
      })
    }
    if (!text) return
    const ok = await copyTextSafe(text)
    if (ok) {
      window.getSelection()?.removeAllRanges()
      setCopiedState(kind)
      window.setTimeout(() => setCopiedState("none"), 2200)
    }
  }

  const activeWin = getTimingWindows(profile.strictTiming)
  const meterPercent =
    feedback && feedback.deltaMs !== null
      ? Math.max(4, Math.min(96, 50 + (feedback.deltaMs / activeWin.missMs) * 46))
      : 50
  const countInTotal = currentPattern ? getMeterSpec(currentPattern.meter).countInPulses : 4
  const isActivePlay = tab === "play" && (phase === "playing" || phase === "demo")
  const comboBorderClass =
    phase === "playing" && mult === 4
      ? "ring-2 ring-[#FF6B6B]/80 shadow-[0_0_40px_rgba(255,107,107,0.22)]"
      : phase === "playing" && mult >= 2
        ? "ring-1 ring-[#FF6B6B]/45"
        : ""

  return (
    <div
      ref={rootRef}
      className={`relative flex h-full w-full flex-1 flex-col justify-between gap-2.5 overflow-y-auto bg-[#12141A] p-2 text-[#F4F5F6] transition sm:gap-3 sm:p-5 [@media(max-height:500px)]:gap-2 [@media(max-height:500px)]:p-2.5 ${comboBorderClass}`}
    >
      {/* Studio Popover & Calibration Modal */}
      {showStudio ? (
        <StudioSettingsModal
          profile={profile}
          onUpdate={updateProfilePref}
          onOpenCalibration={() => setShowCalibration(true)}
          onClose={() => setShowStudio(false)}
        />
      ) : null}

      {showCalibration ? (
        <CalibrationModal
          currentOffsetMs={profile.audioOffsetMs}
          muted={muted}
          onSaveOffset={(offsetMs) => updateProfilePref({ audioOffsetMs: offsetMs })}
          onClose={() => setShowCalibration(false)}
        />
      ) : null}

      {/* Compact Mobile Focus Bar during Active Playing / Demo */}
      {isActivePlay && (
        <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-1.5 sm:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopPlayback()
                setPhase(lastStageSummary ? "result" : "ready")
              }}
              className="min-h-8 shrink-0 rounded-none border border-white/20 bg-[#1B1E26] px-2.5 text-[10px] font-bold tracking-[0.12em] text-[#F4F5F6] uppercase transition hover:border-[#FF6B6B]"
            >
              ← Exit
            </button>
            <span className="truncate text-[10.5px] font-bold tracking-[0.1em] text-[#F4F5F6]/80 uppercase">
              {mode === "songs"
                ? selectedSong?.title ?? "Song"
                : mode === "daily"
                  ? `Daily #${dailyIssue}`
                  : mode === "endless"
                    ? `Endless R${endless.round}`
                    : mode === "echo"
                      ? `Echo R${echoRound}`
                      : "Practice"}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowStudio(true)}
              className="min-h-8 rounded-none border border-white/15 bg-[#1B1E26] px-2.5 text-[10px] font-bold tracking-[0.12em] text-[#F4F5F6]/85 uppercase"
            >
              Studio
            </button>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute sound" : "Mute sound"}
              className="min-h-8 rounded-none border border-white/15 bg-[#1B1E26] px-2 text-xs text-[#F4F5F6]/85"
            >
              {muted ? "🔇" : "🔊"}
            </button>
          </div>
        </div>
      )}

      {/* Clean, Minimal Top Navigation Bar */}
      <div className={`${isActivePlay ? "hidden sm:flex" : "flex"} flex-wrap items-center justify-between gap-1.5 border-b border-white/15 pb-1.5 sm:gap-2 sm:pb-2.5`}>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { label: "Songs", active: tab === "play" && mode === "songs", onClick: () => { stopPlayback(); setShowMoreModes(false); setIncomingCard(null); setTab("play"); setMode("songs"); setPhase("ready") } },
              { label: "Daily", active: tab === "play" && mode === "daily", onClick: () => { stopPlayback(); setShowMoreModes(false); setTab("play"); setMode("daily"); setActiveDailyDate(todayUtc); setDailyPatterns(buildDailyPatterns(todayUtc)); setStageIndex(0); setPhase("ready") } },
              { label: "Practice", active: tab === "play" && mode === "practice", onClick: () => { stopPlayback(); setShowMoreModes(false); setTab("play"); setMode("practice"); setPhase("ready") } },
            ] as const
          ).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`min-h-8 rounded-none px-2.5 py-1 text-[10.5px] font-bold tracking-[0.14em] uppercase transition sm:min-h-0 sm:px-3 ${
                item.active
                  ? "bg-[#F4F5F6] text-[#12141A]"
                  : "border border-white/15 bg-[#1B1E26] text-[#F4F5F6]/75 hover:border-[#FF6B6B] hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}

          {/* Collapsible More Modes Dropdown */}
          <div ref={moreMenuRef} className="relative">
            {(() => {
              const isSecondaryActive =
                (tab === "play" && (mode === "endless" || mode === "echo")) || tab === "tempo"
              const moreLabel =
                tab === "play" && mode === "endless"
                  ? "Endless"
                  : tab === "play" && mode === "echo"
                    ? "Echo"
                    : tab === "tempo"
                      ? "Tempo"
                      : "More"
              return (
                <button
                  type="button"
                  aria-expanded={showMoreModes}
                  aria-haspopup="menu"
                  onClick={() => setShowMoreModes((open) => !open)}
                  className={`inline-flex min-h-8 items-center gap-1 rounded-none px-2 py-1 text-[10.5px] font-bold tracking-[0.14em] uppercase transition sm:min-h-0 sm:px-2.5 ${
                    isSecondaryActive
                      ? "bg-[#F4F5F6] text-[#12141A]"
                      : "border border-white/15 bg-[#1B1E26] text-[#F4F5F6]/75 hover:border-[#FF6B6B] hover:text-white"
                  }`}
                >
                  <span>{moreLabel}</span>
                  <span className="text-[10px]" aria-hidden="true">▾</span>
                </button>
              )
            })()}
            {showMoreModes && (
              <div
                role="menu"
                className="absolute top-full right-0 z-40 mt-1.5 max-h-[calc(100dvh-5rem)] w-60 max-w-[calc(100vw-2.5rem)] overflow-y-auto rounded-none border border-white/20 bg-[#12141A] p-1 shadow-2xl sm:right-auto sm:left-0"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    stopPlayback()
                    setShowMoreModes(false)
                    setTab("play")
                    setMode("endless")
                    if (!endlessPattern) {
                      setEndlessPattern(buildEndlessPattern({ round: 1, seed: endlessSeedRef.current }))
                    }
                    setPhase("ready")
                  }}
                  className={`flex w-full flex-col rounded-none px-3 py-2 text-left transition [@media(max-height:500px)]:py-1.5 ${
                    tab === "play" && mode === "endless"
                      ? "bg-[#FF6B6B]/15 text-[#FF6B6B]"
                      : "text-[#F4F5F6] hover:bg-[#1B1E26]"
                  }`}
                >
                  <span className="text-[11px] font-bold tracking-[0.08em] uppercase">Endless Arcade</span>
                  <span className="text-[10px] text-[#F4F5F6]/55">3-heart survival · +5 BPM each round</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    stopPlayback()
                    setShowMoreModes(false)
                    setTab("play")
                    setMode("echo")
                    setPhase("ready")
                  }}
                  className={`flex w-full flex-col rounded-none px-3 py-2 text-left transition [@media(max-height:500px)]:py-1.5 ${
                    tab === "play" && mode === "echo"
                      ? "bg-[#FF6B6B]/15 text-[#FF6B6B]"
                      : "text-[#F4F5F6] hover:bg-[#1B1E26]"
                  }`}
                >
                  <span className="text-[11px] font-bold tracking-[0.08em] uppercase">Echo Jam</span>
                  <span className="text-[10px] text-[#F4F5F6]/55">Listen first &amp; tap back by ear</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    stopPlayback()
                    setShowMoreModes(false)
                    setTab("tempo")
                  }}
                  className={`flex w-full flex-col rounded-none px-3 py-2 text-left transition [@media(max-height:500px)]:py-1.5 ${
                    tab === "tempo"
                      ? "bg-[#FF6B6B]/15 text-[#FF6B6B]"
                      : "text-[#F4F5F6] hover:bg-[#1B1E26]"
                  }`}
                >
                  <span className="text-[11px] font-bold tracking-[0.08em] uppercase">Blind Tempo Test</span>
                  <span className="text-[10px] text-[#F4F5F6]/55">Rushing or dragging? 16 beats</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.12em] uppercase">
          {profile.streak > 0 && (
            <span className="border border-[#FF6B6B]/50 bg-[#FF6B6B]/15 px-2 py-0.5 text-[#FF6B6B] tabular-nums" title="Daily streak">
              🔥 {profile.streak}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              stopPlayback()
              setShowMoreModes(false)
              setLeaderboardFocus({
                board: mode === "songs" ? "song" : mode === "endless" ? "endless" : "daily",
                boardKey: mode === "songs" ? selectedSongId : mode === "endless" ? "all" : todayUtc,
              })
              setTab("leaderboard")
            }}
            className={`min-h-8 rounded-none border px-2 py-1 transition sm:min-h-0 sm:px-2.5 ${
              tab === "leaderboard" || tab === "stats" || tab === "archive"
                ? "border-[#FF6B6B] bg-[#FF6B6B] text-[#12141A]"
                : "border-white/15 bg-[#1B1E26] text-[#F4F5F6]/80 hover:border-[#FF6B6B] hover:text-white"
            }`}
          >
            Ranks
          </button>
          <button
            type="button"
            onClick={() => setShowStudio(true)}
            className="min-h-8 rounded-none border border-white/15 bg-[#1B1E26] px-2 py-1 text-[#F4F5F6]/80 transition hover:border-[#FF6B6B] hover:text-white sm:min-h-0 sm:px-2.5"
            title="Timing mode, backing groove, instrument kit & latency calibration"
          >
            Studio
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            title={muted ? "Unmute sound" : "Mute sound"}
            className="min-h-8 rounded-none border border-white/15 bg-[#1B1E26] px-2 py-1 text-[#F4F5F6]/80 transition hover:border-[#FF6B6B] hover:text-white sm:min-h-0"
          >
            {muted ? "🔇" : "🔊"}
          </button>
        </div>
      </div>

      {/* Sub-Panels: Tempo Test / Leaderboard / Archive / Stats */}
      {tab === "tempo" && (
        <BlindTempoTest
          key={tempoResetNonce}
          audioOffsetMs={profile.audioOffsetMs}
          muted={muted}
          bestScore={profile.tempoTestBestScore}
          bestMae={profile.tempoTestBestMae}
          playerName={profile.playerName}
          playerToken={profile.playerToken}
          strictTiming={profile.strictTiming}
          onSavePlayerName={(name) => updateProfilePref({ playerName: name })}
          onOpenLeaderboard={(b, key) => {
            stopPlayback()
            setLeaderboardFocus({ board: b, boardKey: key })
            setTab("leaderboard")
          }}
          onComplete={(res) =>
            setProfile((prev) => recordTempoTestRun({ profile: prev, score: res.score, maeMs: res.maeMs }))
          }
          onRequestCenterStage={() => centerStageInViewport(rootRef.current)}
        />
      )}

      {(tab === "leaderboard" || tab === "stats" || tab === "archive") && (
        <div className="my-auto flex flex-col gap-3">
          <div className="flex justify-center gap-1.5">
            {(
              [
                { id: "leaderboard", label: "Top 50 Ranks" },
                { id: "stats", label: "My Stats" },
                { id: "archive", label: "7-Day Archive" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-none px-3 py-1 text-xs font-bold transition ${
                  tab === item.id
                    ? "bg-[#FF6B6B] text-slate-950"
                    : "border border-white/15 text-slate-300 hover:border-[#FF6B6B]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === "leaderboard" && (
            <LeaderboardPanel
              todayUtc={todayUtc}
              playerToken={profile.playerToken}
              initialBoard={leaderboardFocus.board}
              initialKey={leaderboardFocus.boardKey}
              onPlayBoard={(b, key) => {
                stopPlayback()
                if (b === "song") {
                  setSelectedSongId(key)
                  setMode("songs")
                  setTab("play")
                  setPhase("ready")
                } else if (b === "daily") {
                  setActiveDailyDate(key)
                  setDailyPatterns(buildDailyPatterns(key))
                  setStageIndex(0)
                  setMode("daily")
                  setTab("play")
                  setPhase("ready")
                } else if (b === "endless") {
                  setMode("endless")
                  if (!endlessPattern) {
                    setEndlessPattern(buildEndlessPattern({ round: 1, seed: endlessSeedRef.current }))
                  }
                  setTab("play")
                  setPhase("ready")
                } else {
                  setTab("tempo")
                }
              }}
            />
          )}

          {tab === "archive" && (
            <DailyArchivePanel
              todayUtc={todayUtc}
              activeDate={activeDailyDate}
              profile={profile}
              onSelectDate={(dateKey) => startDailyJam(dateKey)}
            />
          )}

          {tab === "stats" && (
            <StatsSkillPanel
              profile={profile}
              onDrillFocus={(focus) => refreshPracticeChart({ focus, increment: true })}
            />
          )}
        </div>
      )}

      {/* Minimal Practice Controls (advanced filters collapsed by default) */}
      {tab === "play" && mode === "practice" && phase !== "summary" && (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-2 rounded-none border border-white/15 bg-[#1B1E26] px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(["easy", "medium", "hard"] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => refreshPracticeChart({ difficulty: tier, increment: true })}
                  className={`rounded px-2.5 py-1 font-semibold capitalize transition ${
                    practiceDifficulty === tier
                      ? "bg-[#FF6B6B] text-slate-950"
                      : "border border-white/15 text-slate-300 hover:border-[#FF6B6B]"
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="glisso-bpm" className="font-semibold text-slate-400">
                BPM
              </label>
              <input
                id="glisso-bpm"
                type="range"
                min={MIN_BPM}
                max={MAX_BPM}
                step={1}
                value={practiceBpm}
                onChange={(event) => {
                  const nextBpm = Number(event.target.value)
                  setPracticeBpm(nextBpm)
                  setPracticePattern((prev) => (prev ? { ...prev, bpm: nextBpm } : prev))
                }}
                className="w-24 accent-[#FF6B6B]"
              />
              <span className="w-7 text-right font-mono font-bold text-[#FF6B6B]">
                {practiceBpm}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowPracticeOptions((open) => !open)}
              className={`rounded border px-2.5 py-1 font-semibold transition ${
                showPracticeOptions || practiceMeter !== "4/4" || practiceFocus !== "all"
                  ? "border-sky-400/60 bg-sky-500/15 text-sky-200"
                  : "border-white/15 text-slate-300 hover:border-slate-500"
              }`}
            >
              Filters {practiceMeter !== "4/4" || practiceFocus !== "all" ? "• " : ""}
              {showPracticeOptions ? "▴" : "▾"}
            </button>
          </div>

          {showPracticeOptions && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2">
              <div className="flex items-center gap-1">
                <span className="mr-1 text-[11px] text-slate-500">Meter:</span>
                {METERS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => refreshPracticeChart({ meter: m, increment: true })}
                    className={`rounded px-2 py-0.5 font-mono font-bold transition ${
                      practiceMeter === m
                        ? "bg-[#FF6B6B] text-slate-950"
                        : "border border-white/15 text-slate-300 hover:border-[#FF6B6B]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 text-[11px] text-slate-500">Focus:</span>
                {FOCUSES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      refreshPracticeChart({
                        focus: practiceFocus === item.id && item.id !== "all" ? "all" : item.id,
                        increment: true,
                      })
                    }
                    className={`rounded px-2 py-0.5 font-semibold transition ${
                      practiceFocus === item.id
                        ? "bg-sky-400 text-slate-950"
                        : "border border-white/15 text-slate-300 hover:border-sky-400"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Ghost Duel Banner */}
      {tab === "play" && mode === "practice" && incomingDuel && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-purple-500/50 bg-purple-500/15 px-3 py-1.5 text-xs text-purple-100">
          <span>
            👻 <strong>Ghost Duel vs {incomingDuel.u}</strong> · Beat <strong>{incomingDuel.a}% (±{incomingDuel.p}ms)</strong> on {incomingDuel.m} {incomingDuel.b} BPM · Purple ◆ marks rival hits
          </span>
          <button type="button" onClick={() => setIncomingDuel(null)} className="text-purple-200 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {/* Challenge Banner */}
      {tab === "play" && mode === "practice" && incomingChallenge && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs text-sky-200">
          <span>
            Friend Challenge: <strong>{incomingChallenge.m}</strong> · {incomingChallenge.d} · {incomingChallenge.b} BPM
            {typeof incomingChallenge.t === "number" ? ` · Target: ${incomingChallenge.t}%` : ""}
          </span>
          <button type="button" onClick={() => setIncomingChallenge(null)} className="text-sky-300 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      {/* READY Screen — Clean, Focused Songs Picker */}
      {tab === "play" && phase === "ready" && mode === "songs" && selectedSong && (
        <div className="my-auto flex flex-col gap-2.5 py-1 sm:gap-4 sm:py-2">
          <div className="text-center">
            <h2 className="nw-display text-xl font-bold text-[#F4F5F6] sm:text-3xl">
              {selectedSong.emoji} {selectedSong.title}
            </h2>
            <p className="mt-0.5 truncate text-[10px] tracking-[0.12em] text-[#F4F5F6]/55 uppercase tabular-nums sm:mt-1 sm:text-[11px]">
              {selectedSong.meter} · {selectedSong.bpm} BPM · {selectedSong.phrases.length * 2} Bars (~{estimateSongDurationSec(selectedSong)}s) · {selectedSong.composer}
            </p>
          </div>

          {/* Sharp Industrial Song Picker Strip (single horizontal row on mobile) */}
          <div className="mx-auto flex w-full max-w-4xl flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible sm:pb-0">
            {SONG_LIBRARY.map((song) => {
              const active = song.id === selectedSong.id
              const best = profile.songBests[song.id]
              return (
                <button
                  key={song.id}
                  type="button"
                  onClick={() => {
                    setSelectedSongId(song.id)
                    setCardWish(song.defaultWish)
                    setActiveSongPattern(null)
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-none border px-3 py-1.5 text-[11px] font-medium transition sm:py-1 ${
                    active
                      ? "border-[#FF6B6B] bg-[#FF6B6B]/15 text-[#F4F5F6]"
                      : "border-white/15 bg-[#1B1E26] text-[#F4F5F6]/70 hover:border-white/40 hover:text-white"
                  }`}
                >
                  <span>{song.emoji}</span>
                  <span>{song.title}</span>
                  {best && (
                    <span className="bg-[#FF6B6B] px-1 py-0.5 text-[9px] font-bold text-[#12141A]">
                      {best.grade}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => startSongRun(selectedSong.id)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                startSongRun(selectedSong.id)
              }
            }}
            aria-label={`Play ${selectedSong.title}`}
            className="-mx-2 block w-[calc(100%+1rem)] max-w-4xl cursor-pointer text-left transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B6B] sm:mx-auto sm:w-full"
          >
            <StaffNotation
              pattern={selectedSong.phrases[0] ?? currentPattern!}
              resultsById={{}}
              tapMarks={[]}
              countInBeat={null}
              activeBeat={null}
              melodic={true}
              compact
              compactViewport={isCompactViewport}
            />
          </div>

          <div className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-2.5">
            <button
              type="button"
              onClick={() => startSongRun(selectedSong.id)}
              className="nw-chamfer min-h-11 w-full bg-[#FF6B6B] px-8 py-2.5 text-xs font-bold tracking-[0.14em] text-[#12141A] uppercase transition hover:-translate-y-0.5 hover:bg-[#F4F5F6] sm:w-auto"
            >
              ▶ Play {selectedSong.title}
            </button>
            <button
              type="button"
              onClick={() => {
                if (selectedSong.phrases[0]) void startDemoPlayback(selectedSong.phrases[0])
              }}
              className="min-h-9 w-full rounded-none border border-white/20 bg-transparent px-4 py-2 text-xs font-medium tracking-[0.12em] text-[#F4F5F6]/85 uppercase transition hover:border-[#FF6B6B] hover:text-white sm:w-auto sm:py-2.5"
            >
              Hear Preview
            </button>
          </div>
        </div>
      )}

      {tab === "play" && phase === "ready" && mode !== "songs" && currentPattern && (
        <div className="my-auto flex flex-col gap-2.5 py-1 sm:gap-4 sm:py-2">
          <div className="space-y-0.5 text-center sm:space-y-1">
            <h2 className="nw-display text-xl font-bold text-[#F4F5F6] sm:text-3xl">
              {mode === "daily"
                ? `Daily Jam #${dailyIssue}`
                : mode === "endless"
                  ? "Endless Arcade"
                  : mode === "echo"
                    ? "Echo Jam"
                    : currentPattern.title}
            </h2>
            <p className="mx-auto max-w-xl text-[10px] tracking-[0.08em] text-[#F4F5F6]/60 uppercase sm:text-[11px]">
              {mode === "daily"
                ? `5 phrases · ${GROOVE_STYLE_LABELS[dailyGroove]} · ${activeDailyDate} (UTC)`
                : mode === "endless"
                  ? "Pass 70%+ to climb +5 BPM · 3 hearts"
                  : mode === "echo"
                    ? "Listen to 2 bars, then tap it back by ear"
                    : `${currentPattern.bpm} BPM · ${currentPattern.meter} · ${currentPattern.subtitle}`}
            </p>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => {
              if (mode === "daily") {
                startDailyJam(activeDailyDate)
              } else if (mode === "endless") {
                startEndlessArcade()
              } else if (mode === "echo") {
                startEchoJam()
              } else {
                void runContinuousSession({
                  startMode: "practice",
                  initialPattern: currentPattern,
                  grooveStyle: profile.grooveStyle,
                })
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault()
                if (mode === "daily") {
                  startDailyJam(activeDailyDate)
                } else if (mode === "endless") {
                  startEndlessArcade()
                } else if (mode === "echo") {
                  startEchoJam()
                } else {
                  void runContinuousSession({
                    startMode: "practice",
                    initialPattern: currentPattern,
                    grooveStyle: profile.grooveStyle,
                  })
                }
              }
            }}
            aria-label={mode === "daily" ? "Play Daily Jam" : `Start ${mode}`}
            className="-mx-2 block w-[calc(100%+1rem)] max-w-4xl cursor-pointer text-left transition hover:brightness-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B6B] sm:mx-auto sm:w-full"
          >
            <StaffNotation
              pattern={currentPattern}
              resultsById={{}}
              tapMarks={[]}
              rivalMarks={rivalMarks}
              countInBeat={null}
              activeBeat={null}
              melodic={profile.melodic}
              holdMode={profile.holdMode}
              compact
              compactViewport={isCompactViewport}
            />
          </div>

          <div className="flex flex-col items-center justify-center gap-2 sm:flex-row sm:flex-wrap sm:gap-2.5">
            {mode === "daily" && (
              <>
                <button
                  type="button"
                  onClick={() => startDailyJam(activeDailyDate)}
                  className="nw-chamfer min-h-11 w-full bg-[#FF6B6B] px-8 py-2.5 text-xs font-bold tracking-[0.14em] text-[#12141A] uppercase transition hover:-translate-y-0.5 hover:bg-[#F4F5F6] sm:w-auto"
                >
                  {savedDailyEntry ? "▶ Replay Daily Jam" : "▶ Play Daily Jam"}
                </button>
                {savedDailyEntry && (
                  <button
                    type="button"
                    onClick={() => {
                      setDailySummaries(savedDailyEntry.summaries)
                      setPhase("summary")
                    }}
                    className="min-h-9 w-full rounded-none border border-emerald-400/50 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 hover:border-emerald-300 sm:w-auto sm:py-2.5"
                  >
                    Saved {savedDailyEntry.accuracy}% ({savedDailyEntry.grade})
                  </button>
                )}
              </>
            )}

            {mode === "endless" && (
              <button
                type="button"
                onClick={startEndlessArcade}
                className="nw-chamfer min-h-11 w-full bg-[#FF6B6B] px-7 py-2.5 text-xs font-bold tracking-[0.14em] text-[#12141A] uppercase transition hover:-translate-y-0.5 hover:bg-[#F4F5F6] sm:w-auto"
              >
                Start Endless Arcade
              </button>
            )}

            {mode === "echo" && (
              <button
                type="button"
                onClick={startEchoJam}
                className="min-h-11 w-full rounded-none bg-sky-400 px-7 py-2.5 text-xs font-bold tracking-[0.14em] text-slate-950 uppercase transition hover:bg-sky-300 sm:w-auto"
              >
                Start Echo Jam
              </button>
            )}

            {mode === "practice" && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    void runContinuousSession({
                      startMode: "practice",
                      initialPattern: currentPattern,
                      grooveStyle: profile.grooveStyle,
                    })
                  }
                  className="nw-chamfer min-h-11 w-full bg-[#FF6B6B] px-6 py-2.5 text-xs font-bold tracking-[0.14em] text-[#12141A] uppercase transition hover:bg-[#F4F5F6] sm:w-auto"
                >
                  Play ({currentPattern.bpm} BPM)
                </button>
                <button
                  type="button"
                  onClick={() => refreshPracticeChart({ increment: true })}
                  className="min-h-9 w-full rounded-none border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:border-brand sm:w-auto sm:py-2.5"
                >
                  New Pattern
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopy("link")}
                  className="min-h-9 w-full rounded-none border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-sky-400 sm:w-auto sm:py-2.5"
                >
                  {copiedState === "link" ? "Copied!" : "Share Link"}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => void startDemoPlayback(currentPattern)}
              className="min-h-9 w-full rounded-none border border-sky-400/50 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:border-sky-300 sm:w-auto sm:py-2.5"
            >
              Hear Pattern
            </button>
          </div>

          {mode === "daily" && (
            <button
              type="button"
              onClick={() => {
                setMode("songs")
                setPhase("ready")
              }}
              className="self-center text-[11px] font-semibold tracking-[0.1em] text-[#F4F5F6]/65 uppercase underline-offset-4 transition hover:text-white hover:underline"
            >
              7 Classic Songs →
            </button>
          )}
        </div>
      )}

      {/* LIVE PLAYING / DEMO / PRACTICE RESULT */}
      {tab === "play" && (phase === "demo" || phase === "playing" || phase === "result") && currentPattern && (
        <div className="my-auto flex flex-col gap-2.5">
          {/* Compact Arcade HUD Bar */}
          <div className="relative mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-1.5 overflow-hidden rounded-none border border-white/15 bg-[#1B1E26] px-2.5 py-1.5 text-xs sm:gap-2 sm:px-3 sm:py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-white">
                {mode === "daily"
                  ? `Phrase ${stageIndex + 1}/5`
                  : mode === "songs"
                    ? `${selectedSong?.emoji ?? "🎵"} ${selectedSong?.title ?? "Song"}`
                    : mode === "endless"
                      ? `Round ${endless.round}`
                      : mode === "echo"
                        ? `Echo R${echoRound}`
                        : currentPattern.title}
              </span>
              <span className="font-mono text-[#FF6B6B]">
                {currentPattern.bpm} BPM · {currentPattern.meter}
              </span>
              {mode === "songs" && selectedSong && (
                <span className="border border-white/15 bg-[#12141A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-[0.12em] text-[#F4F5F6]/85 uppercase tabular-nums">
                  BAR {currentBarNum}/{currentPattern.bars}{songSectionLabel ? ` · ${songSectionLabel}` : ""}
                </span>
              )}
              {mode === "endless" && (
                <span className="text-sm" aria-label={`${endless.hearts} hearts remaining`}>
                  {Array.from({ length: ENDLESS_MAX_HEARTS }, (_, i) => (
                    <span key={i} className={i < endless.hearts ? "text-rose-400" : "text-slate-700"}>♥</span>
                  ))}
                </span>
              )}
              {turnHighlight === "band" && (
                <span className="rounded bg-sky-500/25 px-2 py-0.5 text-[10px] font-black text-sky-200">
                  BAND&apos;S TURN
                </span>
              )}
              {turnHighlight === "player" && (
                <span className="rounded bg-amber-500/25 px-2 py-0.5 text-[10px] font-black text-[#FF6B6B]">
                  YOUR TURN
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 font-mono">
              <span className="text-white">
                <strong className="text-[#FF6B6B]">{arcadeScore.toLocaleString()}</strong> pts
              </span>
              <span
                key={comboPopNonce > 0 ? `mult-${comboPopNonce}` : undefined}
                className={`rounded px-1.5 py-0.5 text-[11px] font-black ${
                  mult === 4
                    ? "glisso-pop bg-[#FF6B6B] text-slate-950"
                    : mult >= 2
                      ? "bg-emerald-500/25 text-emerald-300"
                      : "bg-slate-800 text-slate-400"
                }`}
              >
                {mult === 4 ? "⚡ x4 FEVER" : `x${mult}`}
              </span>
              <span className="text-slate-300">
                Combo <strong className="text-[#FF6B6B]">{combo}</strong>
              </span>
              <span className="text-emerald-300 font-bold">
                {liveAccuracy !== null ? `${liveAccuracy}%` : "—"}
              </span>
            </div>
            {mode === "songs" && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10" aria-hidden="true">
                <div
                  className="h-full bg-[#FF6B6B] transition-[width] duration-150"
                  style={{ width: `${songProgressPct}%` }}
                />
              </div>
            )}
          </div>

          <div className="-mx-2 w-[calc(100%+1rem)] max-w-4xl sm:mx-auto sm:w-full">
            <StaffNotation
              pattern={currentPattern}
              resultsById={resultsById}
              tapMarks={tapMarks}
              rivalMarks={rivalMarks}
              bullseyeIds={bullseyeIds}
              shakeNonce={shakeNonce}
              playheadRef={playheadRef}
              scrollTrackRef={scrollTrackRef}
              effectsRef={effectsRef}
              scrolling={useScrollingStaff}
              hitFlash={hitFlash}
              countInBeat={countInBeat}
              countInTotal={countInTotal}
              transitionBanner={transitionBanner}
              turnHighlight={turnHighlight}
              activeBeat={activeBeat}
              melodic={mode === "songs" ? true : profile.melodic}
              holdMode={mode === "songs" ? false : profile.holdMode}
              blindCursor={mode === "songs" ? false : profile.blindCursor}
              isDemo={phase === "demo" || turnHighlight === "band"}
              compactViewport={isCompactViewport}
              onPadDown={phase === "playing" ? handleTap : undefined}
              onPadUp={phase === "playing" ? handleRelease : undefined}
            />
          </div>

          {phase === "demo" ? (
            <div className="flex justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  stopPlayback()
                  setPhase(lastStageSummary ? "result" : "ready")
                }}
                className="rounded-none border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:border-brand"
              >
                Stop Demo
              </button>
              <button
                type="button"
                onClick={() =>
                  void runContinuousSession({
                    startMode: mode,
                    initialPattern: currentPattern,
                    grooveStyle: profile.grooveStyle,
                  })
                }
                className="rounded-none bg-brand px-5 py-2 text-xs font-black text-slate-950 hover:bg-brand-hover"
              >
                My Turn →
              </button>
            </div>
          ) : phase === "playing" ? (
            <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-2 sm:flex-row sm:justify-between">
              <div className="flex w-full items-center gap-3 rounded-none border border-white/15 bg-[#1B1E26] px-2.5 py-1.5 sm:max-w-xs sm:px-3 sm:py-2">
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex justify-between text-[10px] font-semibold text-slate-400">
                    <span>EARLY</span>
                    <span>0ms</span>
                    <span>LATE</span>
                  </div>
                  <div className="relative h-2 overflow-hidden rounded-full bg-slate-800">
                    <div className="absolute inset-y-0 left-[24%] right-[24%] bg-amber-500/25" />
                    <div className="absolute inset-y-0 left-[37%] right-[37%] bg-emerald-500/35" />
                    <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/80" />
                    {feedback && feedback.deltaMs !== null ? (
                      <div
                        className="absolute top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-white shadow"
                        style={{ left: `${meterPercent}%` }}
                      />
                    ) : null}
                  </div>
                </div>
                <div className="min-w-[100px] text-right">
                  {feedback ? (
                    <span className={`inline-block rounded border px-2 py-0.5 font-mono text-[11px] font-bold ${feedback.badgeClass}`}>
                      {feedback.label}
                      {feedback.deltaMs !== null ? ` ${formatSignedMs(feedback.deltaMs)}` : ""}
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-slate-500">
                      {transitionBanner ? "FILL..." : turnHighlight === "band" ? "LISTEN" : "READY"}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onPointerDown={(event) => {
                  event.preventDefault()
                  handleTap()
                }}
                onPointerUp={(event) => {
                  event.preventDefault()
                  handleRelease()
                }}
                onPointerCancel={handleRelease}
                className={`flex h-16 w-full touch-none items-center justify-center gap-2 rounded-none border-2 text-sm font-black tracking-wider uppercase transition sm:h-12 sm:max-w-sm ${
                  padActive
                    ? "scale-[0.98] border-amber-300 bg-[#FF6B6B] text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.6)]"
                    : turnHighlight === "band"
                      ? "border-sky-400/50 bg-sky-950/30 text-sky-200"
                      : "border-[#FF6B6B]/60 bg-[#1B1E26] text-[#FF6B6B] hover:border-amber-300 hover:bg-slate-800"
                }`}
              >
                <span>
                  {turnHighlight === "band"
                    ? "Listening to Band…"
                    : transitionBanner
                      ? transitionBanner.beatCount >= transitionBanner.beatTotal
                        ? "TAP ON 1! · Staff or Pad"
                        : `Get Ready (${transitionBanner.beatCount}/${transitionBanner.beatTotal}) · Tap Staff or Pad`
                      : profile.holdMode
                        ? "HOLD · Space / Tap"
                        : "TAP · Space / Enter"}
                </span>
              </button>
            </div>
          ) : (
            lastStageSummary && (
              <div className="mx-auto flex w-full max-w-4xl flex-col gap-2 rounded-none border border-white/15 bg-[#1B1E26] px-4 py-3">
                {mode === "practice" && incomingDuel && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-purple-500/40 bg-purple-500/15 px-3 py-1.5 text-xs">
                    <span className="font-bold text-purple-100">
                      {lastStageSummary.accuracy > incomingDuel.a ||
                      (lastStageSummary.accuracy === incomingDuel.a &&
                        (computeMaeMs(lastStageSummary.results) ?? 999) < incomingDuel.p)
                        ? `🏆 YOU BEAT ${incomingDuel.u.toUpperCase()}!`
                        : lastStageSummary.accuracy === incomingDuel.a
                          ? `🤝 DEAD HEAT vs ${incomingDuel.u.toUpperCase()}!`
                          : `👻 ${incomingDuel.u.toUpperCase()} HELD THE CROWN`}
                    </span>
                    <span className="font-mono text-purple-200">
                      You {lastStageSummary.accuracy}% (±{computeMaeMs(lastStageSummary.results) ?? "—"}ms) vs {incomingDuel.u} {incomingDuel.a}% (±{incomingDuel.p}ms)
                    </span>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xl font-black text-white">{lastStageSummary.accuracy}%</span>
                      <span className="rounded bg-[#FF6B6B]/15 px-2 py-0.5 text-xs font-bold text-[#FF6B6B]">
                        {gradeFromAccuracy(lastStageSummary.accuracy)}
                      </span>
                      <span className="font-mono text-xs text-slate-300">
                        {arcadeScore.toLocaleString()} pts · Combo {lastStageSummary.maxCombo}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                      <span className="text-emerald-300">🟩 {lastStageSummary.counts.perfect}</span>
                      <span className="text-[#FF6B6B]">🟨 {lastStageSummary.counts.good}</span>
                      <span className="text-sky-300">🟦 {lastStageSummary.counts.early}</span>
                      <span className="text-orange-300">🟧 {lastStageSummary.counts.late}</span>
                      <span className="text-rose-300">
                        🟥 {lastStageSummary.counts.miss}
                        {lastStageSummary.strayTaps > 0 ? ` (+${lastStageSummary.strayTaps} extra)` : ""}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void startDemoPlayback(currentPattern)}
                      className="rounded-none border border-sky-400/60 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 hover:border-sky-300"
                    >
                      Hear Correct
                    </button>
                    <input
                      type="text"
                      maxLength={12}
                      value={profile.playerName}
                      onChange={(event) => updateProfilePref({ playerName: event.target.value })}
                      placeholder="Your name"
                      aria-label="Your handle for Ghost Duel links"
                      className="w-24 rounded-none border border-white/15 bg-[#12141A] px-2 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCopy("duel")}
                      className="rounded-none border border-purple-400/60 bg-purple-500/20 px-3 py-2 text-xs font-bold text-purple-100 hover:border-purple-300"
                    >
                      {copiedState === "duel" ? "Duel Copied!" : incomingDuel ? "Rematch Link" : "Ghost Duel"}
                    </button>
                    <button
                      type="button"
                      onClick={() => refreshPracticeChart({ increment: true, autoPlay: true })}
                      className="rounded-none bg-brand px-4 py-2 text-xs font-black text-slate-950 hover:bg-brand-hover"
                    >
                      Next (Enter)
                    </button>
                  </div>
                </div>
                {mode === "practice" && (() => {
                  const duelPayload = buildDuelPayload()
                  const duelKey = JSON.stringify([
                    duelPayload.m,
                    duelPayload.d,
                    duelPayload.f,
                    duelPayload.b,
                    duelPayload.n,
                    duelPayload.u,
                    duelPayload.a,
                    duelPayload.p,
                  ])
                  const activeShortDuelId = shortDuel?.key === duelKey ? shortDuel.id : null
                  const shortDuelHash = activeShortDuelId
                    ? encodeShortCardHash(activeShortDuelId)
                    : undefined
                  const origin = typeof window !== "undefined" ? window.location.origin : "https://glisso.org"
                  const pathname = typeof window !== "undefined" ? window.location.pathname : "/"
                  return (
                    <div className="border-t border-white/10 pt-2">
                      <ViralShareBar
                        compact
                        shareLabel="Share Duel"
                        onShareOpen={() => void ensureShortDuelId(duelPayload)}
                        shareStatusHint={
                          activeShortDuelId
                            ? `Short duel link ready: glisso.org/#c=${activeShortDuelId}`
                            : undefined
                        }
                        hash={shortDuelHash}
                        bundle={buildDuelShareBundle({
                          playerName: duelPayload.u,
                          meter: duelPayload.m,
                          difficulty: duelPayload.d,
                          bpm: duelPayload.b,
                          accuracy: duelPayload.a,
                          maeMs: duelPayload.p,
                          duelUrl: `${origin}${pathname}${shortDuelHash ?? ""}`,
                        })}
                      />
                    </div>
                  )
                })()}
              </div>
            )
          )}
        </div>
      )}

      {/* SUMMARY Screen (Songs Card, Daily Jam Finale & Endless Game Over) */}
      {tab === "play" && phase === "summary" && (
        <div className="my-auto flex flex-col items-center gap-3 py-2 text-center">
          {mode === "songs" && selectedSong ? (
            (() => {
              if (incomingCard) {
                const incomingJudgments: JudgmentKind[] = incomingCard.o.map((d) =>
                  d === null ? "miss" : classifyTiming(d),
                )
                return (
                  <SongGreetingCardView
                    song={selectedSong}
                    variant="incoming"
                    toName={incomingCard.to}
                    fromName={incomingCard.fr}
                    wishText={incomingCard.w}
                    soundKit={incomingCard.k}
                    grooveStyle="neosoul"
                    accuracy={incomingCard.a}
                    maeMs={incomingCard.p}
                    score={0}
                    offsets={incomingCard.o}
                    judgments={incomingJudgments}
                    muted={muted}
                    onCloseIncoming={() => setIncomingCard(null)}
                    onPlaySong={() => startSongRun(selectedSong.id)}
                    onPickAnotherSong={() => {
                      setIncomingCard(null)
                      setPhase("ready")
                      centerStageInViewport(rootRef.current)
                    }}
                  />
                )
              }

              const rows = songSummaries.filter(Boolean)
              const allRes = rows.flatMap((s) => s.results)
              const stray = rows.reduce((sum, s) => sum + s.strayTaps, 0)
              const acc = computeAccuracy(allRes, stray)
              const mae = computeMaeMs(allRes) ?? 0
              const offsets = allRes.map((r) => r.deltaMs)
              const judgments = allRes.map((r) => r.judgment)
              const currentSongIdx = SONG_LIBRARY.findIndex((s) => s.id === selectedSong.id)
              const nextSong =
                currentSongIdx >= 0 && currentSongIdx + 1 < SONG_LIBRARY.length
                  ? SONG_LIBRARY[currentSongIdx + 1]
                  : null
              return (
                <div className="flex w-full flex-col items-center gap-3">
                  <SongGreetingCardView
                    song={selectedSong}
                    variant="share"
                    toName={cardTo}
                    fromName={cardFrom || profile.playerName || "Me"}
                    wishText={cardWish}
                    soundKit={profile.soundKit === "woodblock" ? "piano" : profile.soundKit}
                    grooveStyle="neosoul"
                    accuracy={acc}
                    maeMs={mae}
                    score={arcadeScore}
                    offsets={offsets}
                    judgments={judgments}
                    muted={muted}
                    nextSongTitle={nextSong ? nextSong.title : "Daily Jam"}
                    onPlayNextSong={() => {
                      if (nextSong) {
                        setSelectedSongId(nextSong.id)
                        setCardWish(nextSong.defaultWish)
                        startSongRun(nextSong.id)
                      } else {
                        startDailyJam(activeDailyDate)
                      }
                    }}
                    leaderboardSlot={
                      <LeaderboardSubmitBar
                        board="song"
                        boardKey={selectedSong.id}
                        playerToken={profile.playerToken}
                        playerName={profile.playerName}
                        score={arcadeScore}
                        accuracy={acc}
                        grade={gradeFromAccuracy(acc)}
                        maeMs={mae}
                        strictTiming={profile.strictTiming}
                        deltas={offsets}
                        strayTaps={stray}
                        meta={{ song: selectedSong.title }}
                        onSavePlayerName={(name) => updateProfilePref({ playerName: name })}
                        onOpenLeaderboard={(b, key) => {
                          stopPlayback()
                          setLeaderboardFocus({ board: b, boardKey: key })
                          setTab("leaderboard")
                        }}
                      />
                    }
                    onUpdateMeta={(patch) => {
                      if (patch.to !== undefined) setCardTo(patch.to)
                      if (patch.from !== undefined) {
                        setCardFrom(patch.from)
                        updateProfilePref({ playerName: patch.from })
                      }
                      if (patch.wish !== undefined) setCardWish(patch.wish)
                    }}
                    onPlaySong={() => startSongRun(selectedSong.id)}
                    onPickAnotherSong={() => {
                      setPhase("ready")
                      centerStageInViewport(rootRef.current)
                    }}
                  />
                </div>
              )
            })()
          ) : mode === "daily" ? (
            <div
              className="my-auto mx-auto flex w-full max-w-3xl flex-col gap-3 rounded-none border border-white/20 bg-[#12141A] p-3.5 text-left text-[#F4F5F6] shadow-2xl sm:gap-3.5 sm:p-5"
              style={{ borderTopWidth: 3, borderTopColor: "#FF6B6B" }}
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5 sm:pb-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold tracking-[0.18em] text-[#FF6B6B] uppercase sm:text-[10.5px]">
                    Daily Jam #{dailyIssue} · {activeDailyDate} (UTC)
                  </p>
                  <h2
                    className="nw-display mt-0.5 truncate text-xl font-bold sm:mt-1 sm:text-2xl"
                    style={{ color: overallRank.accentHex }}
                  >
                    {overallRank.title}
                  </h2>
                  <p className="mt-0.5 truncate text-[10px] tracking-[0.08em] text-[#F4F5F6]/55 uppercase tabular-nums sm:text-[11px]">
                    {overallScore > 0 ? `${overallScore.toLocaleString()} PTS · ` : ""}
                    COMBO {overallMaxCombo}
                    {profile.streak > 0 ? ` · 🔥 ${profile.streak}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
                  <div className="text-right tabular-nums">
                    <p className="text-2xl font-bold leading-none text-[#F4F5F6] sm:text-3xl">
                      {overallAccuracy}%
                    </p>
                    {overallMaeMs !== null && (
                      <p className="mt-0.5 text-[10px] tracking-[0.12em] text-[#F4F5F6]/55">
                        ±{overallMaeMs}MS
                      </p>
                    )}
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-none bg-[#FF6B6B] text-xl font-black text-[#12141A] sm:h-12 sm:w-12 sm:text-2xl">
                    {overallGrade}
                  </span>
                </div>
              </div>

              {/* Compact 5-Phrase Result Grid */}
              {effectiveSummaryRows.length > 0 && (
                <div className="grid grid-cols-5 gap-1.5">
                  {effectiveSummaryRows.map((row, idx) => {
                    const phraseGrade = gradeFromAccuracy(row.accuracy)
                    const gradeColorClass =
                      phraseGrade === "S" || phraseGrade === "A"
                        ? "text-emerald-300"
                        : phraseGrade === "B"
                          ? "text-amber-300"
                          : "text-rose-300"
                    return (
                      <div
                        key={row.patternId || idx}
                        className="border border-white/15 bg-[#0C0E12] px-1 py-1.5 text-center sm:px-2 sm:py-2"
                      >
                        <p className="text-[9px] font-bold tracking-[0.04em] text-[#F4F5F6]/50 uppercase tabular-nums">
                          P{idx + 1} · {row.meter}
                        </p>
                        <p className="mt-0.5 text-xs font-black text-[#F4F5F6] tabular-nums sm:text-sm">
                          {row.accuracy}%
                        </p>
                        <p className={`text-[10px] font-bold ${gradeColorClass}`}>
                          {phraseGrade}
                        </p>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Primary 2-Column Action Row */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => startDailyJam(activeDailyDate)}
                  className="nw-chamfer min-h-11 bg-[#FF6B6B] px-3 py-2.5 text-[11px] font-black tracking-[0.1em] text-[#12141A] uppercase transition hover:bg-[#F4F5F6] sm:text-xs"
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={startEndlessArcade}
                  className="min-h-11 rounded-none border border-white/25 bg-[#1B1E26] px-3 py-2.5 text-[11px] font-bold tracking-[0.1em] text-[#F4F5F6] uppercase transition hover:border-emerald-400 hover:text-emerald-200 sm:text-xs"
                >
                  Play Endless →
                </button>
              </div>

              {/* Above-the-Fold One-Tap Leaderboard Submit */}
              <LeaderboardSubmitBar
                board="daily"
                boardKey={activeDailyDate}
                playerToken={profile.playerToken}
                playerName={profile.playerName}
                score={overallScore}
                accuracy={overallAccuracy}
                grade={overallGrade}
                maeMs={overallMaeMs ?? 0}
                strictTiming={profile.strictTiming}
                deltas={totalSummaryResults.map((r) => r.deltaMs)}
                strayTaps={totalSummaryStray}
                meta={{ issue: dailyIssue }}
                onSavePlayerName={(name) => updateProfilePref({ playerName: name })}
                onOpenLeaderboard={(b, key) => {
                  stopPlayback()
                  setLeaderboardFocus({ board: b, boardKey: key })
                  setTab("leaderboard")
                }}
              />

              {/* Compact Share Controls */}
              <ViralShareBar
                compact
                quickCopyLabel="📋 Copy Emoji"
                shareLabel="More Share"
                copyLabel="Copy Emoji"
                secondaryAction={
                  <button
                    type="button"
                    onClick={() => {
                      setMode("songs")
                      setPhase("ready")
                      centerStageInViewport(rootRef.current)
                    }}
                    className="text-[11px] font-semibold tracking-[0.1em] text-[#F4F5F6]/65 uppercase underline-offset-4 transition hover:text-white hover:underline"
                  >
                    7 Classic Songs →
                  </button>
                }
                extraShareContent={
                  dailyShareCard ? (
                    <pre className="w-full overflow-x-auto rounded-none border border-white/10 bg-[#0C0E12] p-2.5 text-left font-mono text-[11px] leading-5 text-slate-200">
                      {dailyShareCard}
                    </pre>
                  ) : null
                }
                bundle={buildDailyShareBundle({
                  dateLabel: activeDailyDate,
                  summaries: effectiveSummaryRows,
                  streak: profile.streak,
                  origin: typeof window !== "undefined" ? window.location.origin : "https://glisso.org",
                  pathname: typeof window !== "undefined" ? window.location.pathname : "/",
                })}
                renderVerticalPoster={() =>
                  renderVerticalDailyPosterCanvas({
                    dateLabel: activeDailyDate,
                    summaries: effectiveSummaryRows,
                    streak: profile.streak,
                  })
                }
                renderLandscapePoster={() =>
                  renderDailyPosterCanvas({
                    dateLabel: activeDailyDate,
                    summaries: effectiveSummaryRows,
                    streak: profile.streak,
                  })
                }
              />
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <p className="text-xs font-bold tracking-[0.22em] text-emerald-300 uppercase">
                  Endless Arcade · Run Complete
                </p>
                <p className="text-4xl font-black text-white sm:text-5xl">Round {endless.round}</p>
                <p className="font-mono text-sm text-[#FF6B6B]">
                  Max {endlessMaxBpm} BPM · {arcadeScore.toLocaleString()} pts
                </p>
              </div>
              <pre className="w-full max-w-md rounded-none border border-white/15 bg-[#1B1E26] p-2.5 text-left font-mono text-[11px] leading-5 text-slate-100 sm:p-3.5 sm:text-xs sm:leading-6">
                {endlessShareCard}
              </pre>
              <ViralShareBar
                primaryAction={
                  <button
                    type="button"
                    onClick={startEndlessArcade}
                    className="nw-chamfer min-h-11 bg-brand px-6 py-2.5 text-xs font-black tracking-[0.12em] text-slate-950 uppercase transition hover:bg-brand-hover"
                  >
                    Play Again
                  </button>
                }
                quickCopyLabel="📋 Copy Score"
                shareLabel="More Share"
                bundle={buildEndlessShareBundle({
                  round: endless.round,
                  score: arcadeScore,
                  maxBpm: endlessMaxBpm,
                  blindCursor: profile.blindCursor,
                  origin: typeof window !== "undefined" ? window.location.origin : "https://glisso.org",
                  pathname: typeof window !== "undefined" ? window.location.pathname : "/",
                })}
                renderVerticalPoster={() =>
                  renderVerticalEndlessPosterCanvas({
                    round: endless.round,
                    score: arcadeScore,
                    maxBpm: endlessMaxBpm,
                    blindCursor: profile.blindCursor,
                  })
                }
                renderLandscapePoster={() =>
                  renderEndlessPosterCanvas({
                    round: endless.round,
                    score: arcadeScore,
                    maxBpm: endlessMaxBpm,
                    blindCursor: profile.blindCursor,
                  })
                }
                copyLabel="Copy Result"
              />
              <LeaderboardSubmitBar
                board="endless"
                boardKey="all"
                playerToken={profile.playerToken}
                playerName={profile.playerName}
                score={arcadeScore}
                accuracy={lastStageSummary?.accuracy ?? 0}
                grade={gradeFromAccuracy(lastStageSummary?.accuracy ?? 0)}
                maeMs={computeMaeMs(lastStageSummary?.results ?? []) ?? 0}
                strictTiming={profile.strictTiming}
                deltas={[]}
                meta={{ round: endless.round, maxBpm: endlessMaxBpm }}
                onSavePlayerName={(name) => updateProfilePref({ playerName: name })}
                onOpenLeaderboard={(b, key) => {
                  stopPlayback()
                  setLeaderboardFocus({ board: b, boardKey: key })
                  setTab("leaderboard")
                }}
              />
            </>
          )}
        </div>
      )}

      {/* Minimal Footer Legend */}
      <div className={`${isActivePlay ? "hidden sm:flex" : "flex"} flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2 text-[10px] tracking-[0.1em] text-[#F4F5F6]/50 uppercase tabular-nums`}>
        <span>
          <span className="text-[#FF6B6B]">✦</span> ±{activeWin.bullseyeMs}ms Bullseye · 🟩 ±{activeWin.perfectMs}ms · 🟨 ±{activeWin.goodMs}ms · {profile.strictTiming ? "Pro Strict" : "Standard"}
        </span>
        <span className="text-[#F4F5F6]/45">
          {profile.backingStyle === "groove" ? GROOVE_STYLE_LABELS[profile.grooveStyle] : "Click"} · Web Audio
        </span>
      </div>
    </div>
  )
}
