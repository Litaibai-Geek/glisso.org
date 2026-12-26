import {
  getMeterSpec,
  type Difficulty,
  type Meter,
  type NoteTicks,
  type RhythmEvent,
  type RhythmPattern,
  type SongChord,
  type SongDefinition,
  type SongTheme,
} from "./rhythmTypes"

type PitchKey =
  | "C4" | "D4" | "E4" | "F4" | "F#4" | "G4" | "G#4" | "A4" | "B4"
  | "C5" | "D5" | "D#5" | "E5" | "F5" | "G5" | "A5" | "R"

const PITCH_MAP: Record<Exclude<PitchKey, "R">, { midi: number; step: number; acc?: "#" | "b" }> = {
  C4: { midi: 60, step: -6 },
  D4: { midi: 62, step: -5 },
  E4: { midi: 64, step: -4 },
  F4: { midi: 65, step: -3 },
  "F#4": { midi: 66, step: -3, acc: "#" },
  G4: { midi: 67, step: -2 },
  "G#4": { midi: 68, step: -2, acc: "#" },
  A4: { midi: 69, step: -1 },
  B4: { midi: 71, step: 0 },
  C5: { midi: 72, step: 1 },
  D5: { midi: 74, step: 2 },
  "D#5": { midi: 75, step: 2, acc: "#" },
  E5: { midi: 76, step: 3 },
  F5: { midi: 77, step: 4 },
  G5: { midi: 79, step: 5 },
  A5: { midi: 81, step: 6 },
}

const CHORD: Record<string, SongChord> = {
  C: { bass: 48, notes: [60, 64, 67] },
  F: { bass: 41, notes: [53, 57, 60] },
  G: { bass: 43, notes: [55, 59, 62] },
  G7: { bass: 43, notes: [55, 59, 62, 65] },
  Am: { bass: 45, notes: [57, 60, 64] },
  E7: { bass: 40, notes: [56, 59, 62, 64] },
}

type SNote = [PitchKey, NoteTicks]

function buildSongPhrase(options: {
  songId: string
  phraseIdx: number
  title: string
  meter: Meter
  bpm: number
  difficulty: Difficulty
  bars: [SNote[], SNote[]]
  chords: [SongChord, SongChord]
}): RhythmPattern {
  const spec = getMeterSpec(options.meter)
  const events: RhythmEvent[] = []
  let cursorTick = 0

  for (let bar = 0; bar < 2; bar += 1) {
    const notes = options.bars[bar] ?? []
    let barTick = 0
    for (let i = 0; i < notes.length; i += 1) {
      const pair = notes[i]
      if (!pair) continue
      const [pitchKey, ticks] = pair
      const isRest = pitchKey === "R"
      const isDotted = ticks === 9 || ticks === 18
      const startTick = cursorTick + barTick
      const pitch = isRest ? null : PITCH_MAP[pitchKey]
      const skillTag = isRest
        ? "rests"
        : isDotted
          ? "dotted"
          : ticks <= 3
            ? "sixteenths"
            : ticks <= 6
              ? "eighths"
              : "quarters"
      events.push({
        id: `${options.songId}-p${options.phraseIdx}-b${bar}-t${barTick}-${i}`,
        bar,
        startTick,
        ticks,
        isRest,
        isDotted,
        isTriplet: false,
        tiedToNext: false,
        tiedFromPrev: false,
        sustainTicks: ticks,
        pitchStep: pitch?.step ?? 0,
        accidental: pitch?.acc,
        midiNote: pitch?.midi ?? 71,
        skillTag,
        startBeat: startTick / spec.ticksPerPulse,
      })
      barTick += ticks
    }
    cursorTick += spec.ticksPerBar
  }

  return {
    id: `${options.songId}-p${options.phraseIdx}`,
    title: options.title,
    subtitle: `Line ${options.phraseIdx + 1} / 4`,
    meter: options.meter,
    difficulty: options.difficulty,
    bpm: options.bpm,
    bars: 2,
    ticksPerBar: spec.ticksPerBar,
    totalTicks: spec.ticksPerBar * 2,
    totalBeats: spec.pulsesPerBar * 2,
    events,
    playableCount: events.filter((e) => !e.isRest).length,
    hasTriplets: false,
    hasTies: false,
    customChords: [options.chords[0], options.chords[1]],
  }
}

export const SONG_THEME_META: Record<
  SongTheme,
  { bgFrom: string; bgTo: string; accent: string; badge: string; label: string }
> = {
  birthday: {
    bgFrom: "#2e1042",
    bgTo: "#130f26",
    accent: "#fbbf24",
    badge: "bg-amber-500/20 text-amber-200 border-amber-400/50",
    label: "Birthday Card",
  },
  christmas: {
    bgFrom: "#0b2e26",
    bgTo: "#1a0e12",
    accent: "#f87171",
    badge: "bg-emerald-500/20 text-emerald-200 border-emerald-400/50",
    label: "Christmas Card",
  },
  newyear: {
    bgFrom: "#101b3d",
    bgTo: "#090d1a",
    accent: "#fde047",
    badge: "bg-yellow-500/20 text-yellow-200 border-yellow-400/50",
    label: "New Year Card",
  },
  classical: {
    bgFrom: "#1e1b18",
    bgTo: "#0f1115",
    accent: "#f59e0b",
    badge: "bg-amber-500/20 text-amber-200 border-amber-400/40",
    label: "Concert Card",
  },
  boss: {
    bgFrom: "#320c1a",
    bgTo: "#0d0f18",
    accent: "#fb7185",
    badge: "bg-rose-500/20 text-rose-200 border-rose-400/50",
    label: "Boss Challenge",
  },
}

/** Curated public-domain songbook ordered easiest-first so new players score A/S right away. */
export const SONG_LIBRARY: SongDefinition[] = [
  {
    id: "ode-to-joy",
    title: "Ode to Joy",
    composer: "Ludwig van Beethoven (1824)",
    occasion: "Starter",
    emoji: "🎼",
    theme: "classical",
    meter: "4/4",
    bpm: 104,
    difficulty: "easy",
    defaultWish: "Enjoy my live Beethoven performance!",
    phrases: [
      buildSongPhrase({
        songId: "ode-to-joy", phraseIdx: 0, title: "Ode to Joy · Theme 1",
        meter: "4/4", bpm: 104, difficulty: "easy",
        bars: [[["E5", 12], ["E5", 12], ["F5", 12], ["G5", 12]], [["G5", 12], ["F5", 12], ["E5", 12], ["D5", 12]]],
        chords: [CHORD.C!, CHORD.G7!],
      }),
      buildSongPhrase({
        songId: "ode-to-joy", phraseIdx: 1, title: "Ode to Joy · Theme 2",
        meter: "4/4", bpm: 104, difficulty: "easy",
        bars: [[["C5", 12], ["C5", 12], ["D5", 12], ["E5", 12]], [["E5", 18], ["D5", 6], ["D5", 24]]],
        chords: [CHORD.C!, CHORD.G7!],
      }),
      buildSongPhrase({
        songId: "ode-to-joy", phraseIdx: 2, title: "Ode to Joy · Theme 3",
        meter: "4/4", bpm: 104, difficulty: "easy",
        bars: [[["E5", 12], ["E5", 12], ["F5", 12], ["G5", 12]], [["G5", 12], ["F5", 12], ["E5", 12], ["D5", 12]]],
        chords: [CHORD.C!, CHORD.G7!],
      }),
      buildSongPhrase({
        songId: "ode-to-joy", phraseIdx: 3, title: "Ode to Joy · Finale",
        meter: "4/4", bpm: 104, difficulty: "easy",
        bars: [[["C5", 12], ["C5", 12], ["D5", 12], ["E5", 12]], [["D5", 18], ["C5", 6], ["C5", 24]]],
        chords: [CHORD.C!, CHORD.C!],
      }),
    ],
  },
  {
    id: "jingle-bells",
    title: "Jingle Bells",
    composer: "James Lord Pierpont (1857)",
    occasion: "Christmas",
    emoji: "🎄",
    theme: "christmas",
    meter: "4/4",
    bpm: 112,
    difficulty: "easy",
    defaultWish: "Merry Christmas & happy holidays!",
    phrases: [
      buildSongPhrase({
        songId: "jingle-bells", phraseIdx: 0, title: "Jingle Bells · Chorus 1",
        meter: "4/4", bpm: 112, difficulty: "easy",
        bars: [[["E5", 12], ["E5", 12], ["E5", 24]], [["E5", 12], ["E5", 12], ["E5", 24]]],
        chords: [CHORD.C!, CHORD.C!],
      }),
      buildSongPhrase({
        songId: "jingle-bells", phraseIdx: 1, title: "Jingle Bells · Chorus 2",
        meter: "4/4", bpm: 112, difficulty: "easy",
        bars: [[["E5", 12], ["G5", 12], ["C5", 18], ["D5", 6]], [["E5", 24], ["R", 12], ["R", 12]]],
        chords: [CHORD.C!, CHORD.C!],
      }),
      buildSongPhrase({
        songId: "jingle-bells", phraseIdx: 2, title: "Jingle Bells · Chorus 3",
        meter: "4/4", bpm: 112, difficulty: "easy",
        bars: [[["F5", 12], ["F5", 12], ["F5", 18], ["F5", 6]], [["F5", 12], ["E5", 12], ["E5", 12], ["E5", 6], ["E5", 6]]],
        chords: [CHORD.F!, CHORD.C!],
      }),
      buildSongPhrase({
        songId: "jingle-bells", phraseIdx: 3, title: "Jingle Bells · Finale",
        meter: "4/4", bpm: 112, difficulty: "easy",
        bars: [[["G5", 12], ["G5", 12], ["F5", 12], ["D5", 12]], [["C5", 24], ["R", 12], ["R", 12]]],
        chords: [CHORD.G7!, CHORD.C!],
      }),
    ],
  },
  {
    id: "happy-birthday",
    title: "Happy Birthday to You",
    composer: "Traditional (Public Domain)",
    occasion: "Birthday",
    emoji: "🎂",
    theme: "birthday",
    meter: "3/4",
    bpm: 96,
    difficulty: "easy",
    defaultWish: "Happy Birthday! Played this live for you!",
    phrases: [
      buildSongPhrase({
        songId: "happy-birthday", phraseIdx: 0, title: "Happy Birthday · Line 1",
        meter: "3/4", bpm: 96, difficulty: "easy",
        bars: [[["G4", 9], ["G4", 3], ["A4", 12], ["G4", 12]], [["C5", 12], ["B4", 24]]],
        chords: [CHORD.C!, CHORD.G7!],
      }),
      buildSongPhrase({
        songId: "happy-birthday", phraseIdx: 1, title: "Happy Birthday · Line 2",
        meter: "3/4", bpm: 96, difficulty: "easy",
        bars: [[["G4", 9], ["G4", 3], ["A4", 12], ["G4", 12]], [["D5", 12], ["C5", 24]]],
        chords: [CHORD.G7!, CHORD.C!],
      }),
      buildSongPhrase({
        songId: "happy-birthday", phraseIdx: 2, title: "Happy Birthday · Line 3",
        meter: "3/4", bpm: 96, difficulty: "easy",
        bars: [[["G4", 9], ["G4", 3], ["G5", 12], ["E5", 12]], [["C5", 12], ["B4", 12], ["A4", 12]]],
        chords: [CHORD.F!, CHORD.C!],
      }),
      buildSongPhrase({
        songId: "happy-birthday", phraseIdx: 3, title: "Happy Birthday · Finale",
        meter: "3/4", bpm: 96, difficulty: "easy",
        bars: [[["F5", 9], ["F5", 3], ["E5", 12], ["C5", 12]], [["D5", 12], ["C5", 24]]],
        chords: [CHORD.F!, CHORD.C!],
      }),
    ],
  },
  {
    id: "we-wish-christmas",
    title: "We Wish You a Merry Christmas",
    composer: "Traditional English Carol",
    occasion: "Christmas",
    emoji: "🎁",
    theme: "christmas",
    meter: "3/4",
    bpm: 108,
    difficulty: "medium",
    defaultWish: "Wishing you warmth & joyful holidays!",
    phrases: [
      buildSongPhrase({
        songId: "we-wish-christmas", phraseIdx: 0, title: "Merry Christmas · 1",
        meter: "3/4", bpm: 108, difficulty: "medium",
        bars: [[["G4", 12], ["C5", 12], ["C5", 6], ["D5", 6]], [["C5", 6], ["B4", 6], ["A4", 12], ["A4", 12]]],
        chords: [CHORD.C!, CHORD.F!],
      }),
      buildSongPhrase({
        songId: "we-wish-christmas", phraseIdx: 1, title: "Merry Christmas · 2",
        meter: "3/4", bpm: 108, difficulty: "medium",
        bars: [[["A4", 12], ["D5", 12], ["D5", 6], ["E5", 6]], [["D5", 6], ["C5", 6], ["B4", 12], ["G4", 12]]],
        chords: [CHORD.G7!, CHORD.C!],
      }),
      buildSongPhrase({
        songId: "we-wish-christmas", phraseIdx: 2, title: "Merry Christmas · 3",
        meter: "3/4", bpm: 108, difficulty: "medium",
        bars: [[["G4", 12], ["E5", 12], ["E5", 6], ["F5", 6]], [["E5", 6], ["D5", 6], ["C5", 12], ["A4", 12]]],
        chords: [CHORD.Am!, CHORD.F!],
      }),
      buildSongPhrase({
        songId: "we-wish-christmas", phraseIdx: 3, title: "Merry Christmas · Finale",
        meter: "3/4", bpm: 108, difficulty: "medium",
        bars: [[["G4", 6], ["G4", 6], ["A4", 12], ["D5", 12]], [["B4", 12], ["C5", 24]]],
        chords: [CHORD.G7!, CHORD.C!],
      }),
    ],
  },
  {
    id: "auld-lang-syne",
    title: "Auld Lang Syne",
    composer: "Robert Burns / Scottish Folk",
    occasion: "New Year",
    emoji: "🎆",
    theme: "newyear",
    meter: "4/4",
    bpm: 92,
    difficulty: "easy",
    defaultWish: "Cheers to unforgettable memories & a bright New Year!",
    phrases: [
      buildSongPhrase({
        songId: "auld-lang-syne", phraseIdx: 0, title: "Auld Lang Syne · 1",
        meter: "4/4", bpm: 92, difficulty: "easy",
        bars: [[["G4", 12], ["C5", 18], ["C5", 6], ["C5", 12]], [["E5", 12], ["D5", 18], ["C5", 6], ["D5", 12]]],
        chords: [CHORD.C!, CHORD.G7!],
      }),
      buildSongPhrase({
        songId: "auld-lang-syne", phraseIdx: 1, title: "Auld Lang Syne · 2",
        meter: "4/4", bpm: 92, difficulty: "easy",
        bars: [[["E5", 6], ["D5", 6], ["C5", 18], ["C5", 6], ["E5", 12]], [["G5", 12], ["A5", 24], ["A5", 12]]],
        chords: [CHORD.C!, CHORD.F!],
      }),
      buildSongPhrase({
        songId: "auld-lang-syne", phraseIdx: 2, title: "Auld Lang Syne · 3",
        meter: "4/4", bpm: 92, difficulty: "easy",
        bars: [[["G5", 18], ["E5", 6], ["E5", 12], ["C5", 12]], [["D5", 18], ["C5", 6], ["D5", 12], ["E5", 6], ["D5", 6]]],
        chords: [CHORD.C!, CHORD.G7!],
      }),
      buildSongPhrase({
        songId: "auld-lang-syne", phraseIdx: 3, title: "Auld Lang Syne · Finale",
        meter: "4/4", bpm: 92, difficulty: "easy",
        bars: [[["C5", 18], ["A4", 6], ["A4", 12], ["G4", 12]], [["C5", 24], ["R", 12], ["R", 12]]],
        chords: [CHORD.Am!, CHORD.C!],
      }),
    ],
  },
  {
    id: "greensleeves",
    title: "Greensleeves",
    composer: "Traditional English (6/8)",
    occasion: "Classical",
    emoji: "🌿",
    theme: "classical",
    meter: "6/8",
    bpm: 64,
    difficulty: "medium",
    defaultWish: "A timeless 6/8 melody performed live on Glisso!",
    phrases: [
      buildSongPhrase({
        songId: "greensleeves", phraseIdx: 0, title: "Greensleeves · 1",
        meter: "6/8", bpm: 64, difficulty: "medium",
        bars: [[["A4", 6], ["C5", 12], ["D5", 6], ["E5", 9], ["F5", 3]], [["E5", 6], ["D5", 12], ["B4", 6], ["G4", 9], ["A4", 3]]],
        chords: [CHORD.Am!, CHORD.G!],
      }),
      buildSongPhrase({
        songId: "greensleeves", phraseIdx: 1, title: "Greensleeves · 2",
        meter: "6/8", bpm: 64, difficulty: "medium",
        bars: [[["B4", 6], ["C5", 12], ["A4", 6], ["A4", 9], ["G#4", 3]], [["A4", 6], ["B4", 12], ["G#4", 6], ["E4", 12]]],
        chords: [CHORD.F!, CHORD.E7!],
      }),
      buildSongPhrase({
        songId: "greensleeves", phraseIdx: 2, title: "Greensleeves · 3",
        meter: "6/8", bpm: 64, difficulty: "medium",
        bars: [[["A4", 6], ["C5", 12], ["D5", 6], ["E5", 9], ["F5", 3]], [["E5", 6], ["D5", 12], ["B4", 6], ["G4", 9], ["A4", 3]]],
        chords: [CHORD.Am!, CHORD.G!],
      }),
      buildSongPhrase({
        songId: "greensleeves", phraseIdx: 3, title: "Greensleeves · Finale",
        meter: "6/8", bpm: 64, difficulty: "medium",
        bars: [[["B4", 6], ["C5", 6], ["B4", 6], ["A4", 6], ["G#4", 6], ["F#4", 6]], [["G#4", 12], ["A4", 24]]],
        chords: [CHORD.E7!, CHORD.Am!],
      }),
    ],
  },
  {
    id: "fur-elise",
    title: "Für Elise",
    composer: "Ludwig van Beethoven (1810)",
    occasion: "Challenge",
    emoji: "⚡",
    theme: "boss",
    meter: "3/4",
    bpm: 102,
    difficulty: "hard",
    defaultWish: "Think you can beat my Für Elise accuracy?",
    phrases: [
      buildSongPhrase({
        songId: "fur-elise", phraseIdx: 0, title: "Für Elise · Theme 1",
        meter: "3/4", bpm: 102, difficulty: "hard",
        bars: [[["E5", 6], ["D#5", 6], ["E5", 6], ["D#5", 6], ["E5", 6], ["B4", 6]], [["D5", 6], ["C5", 6], ["A4", 12], ["R", 6], ["C4", 6]]],
        chords: [CHORD.Am!, CHORD.Am!],
      }),
      buildSongPhrase({
        songId: "fur-elise", phraseIdx: 1, title: "Für Elise · Theme 2",
        meter: "3/4", bpm: 102, difficulty: "hard",
        bars: [[["E4", 6], ["A4", 6], ["B4", 12], ["R", 6], ["E4", 6]], [["G#4", 6], ["B4", 6], ["C5", 12], ["R", 6], ["E4", 6]]],
        chords: [CHORD.E7!, CHORD.Am!],
      }),
      buildSongPhrase({
        songId: "fur-elise", phraseIdx: 2, title: "Für Elise · Theme 3",
        meter: "3/4", bpm: 102, difficulty: "hard",
        bars: [[["E5", 6], ["D#5", 6], ["E5", 6], ["D#5", 6], ["E5", 6], ["B4", 6]], [["D5", 6], ["C5", 6], ["A4", 12], ["R", 6], ["C4", 6]]],
        chords: [CHORD.Am!, CHORD.Am!],
      }),
      buildSongPhrase({
        songId: "fur-elise", phraseIdx: 3, title: "Für Elise · Finale",
        meter: "3/4", bpm: 102, difficulty: "hard",
        bars: [[["E4", 6], ["A4", 6], ["B4", 12], ["R", 6], ["E4", 6]], [["C5", 6], ["B4", 6], ["A4", 24]]],
        chords: [CHORD.E7!, CHORD.Am!],
      }),
    ],
  },
]

/** Looks up a classic public-domain song definition by ID. */
export function getSongById(id: string): SongDefinition | undefined {
  return SONG_LIBRARY.find((song) => song.id === id)
}

/** Flattens a 4-phrase song into one continuous 8-bar scrolling RhythmPattern with zero page-flip gaps. */
export function buildFullSongPattern(song: SongDefinition): RhythmPattern {
  const spec = getMeterSpec(song.meter)
  const events: RhythmEvent[] = []
  const customChords: SongChord[] = []
  let barOffset = 0
  let tickOffset = 0

  for (const phrase of song.phrases) {
    for (const chord of phrase.customChords ?? []) {
      customChords.push(chord)
    }
    for (const ev of phrase.events) {
      const startTick = tickOffset + ev.startTick
      events.push({
        ...ev,
        bar: barOffset + ev.bar,
        startTick,
        startBeat: startTick / spec.ticksPerPulse,
      })
    }
    barOffset += phrase.bars
    tickOffset += phrase.totalTicks
  }

  return {
    id: `${song.id}-full`,
    title: song.title,
    subtitle: `${song.composer} · 8 Bars`,
    meter: song.meter,
    difficulty: song.difficulty,
    bpm: song.bpm,
    bars: barOffset,
    ticksPerBar: spec.ticksPerBar,
    totalTicks: tickOffset,
    totalBeats: barOffset * spec.pulsesPerBar,
    events,
    playableCount: events.filter((e) => !e.isRest && !e.tiedFromPrev).length,
    hasTriplets: events.some((e) => e.isTriplet),
    hasTies: events.some((e) => e.tiedToNext || e.tiedFromPrev),
    customChords,
  }
}
