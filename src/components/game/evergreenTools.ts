export type EvergreenToolKey = "tempo-test" | "rhythm-trainer" | "rhythm-ear-training"

export type EvergreenToolSpec = {
  key: EvergreenToolKey
  path: `/${string}/`
  navLabel: string
  seoTitle: string
  seoDescription: string
  h1: string
  kicker: string
  eyebrow: string
  subtitle: string
  componentKey: "glisso-tempo" | "glisso-trainer" | "glisso-ear-training"
  controls: Array<{ key: string; action: string }>
  tips: string[]
  disclaimer: string
  schemaName: string
  schemaGenre: string
  schemaKeywords: string
  schemaFeatures: string[]
  tableKicker: string
  tableHeading: string
  tableIntro: string
  tableColumns: string[]
  tableRows: string[][]
  faqItems: Array<{ question: string; answer: string; href?: string; linkLabel?: string }>
  relatedLinks: Array<{ label: string; href: string; badge: string; description: string }>
}

const DEFAULT_DISCLAIMER =
  "Glisso is an independent rhythm sight reading practice tool and browser mini-game built entirely with original code and synthesized Web Audio. No third-party website code, recordings, or assets are copied or used."

export const EVERGREEN_TOOL_SPECS: Record<EvergreenToolKey, EvergreenToolSpec> = {
  "tempo-test": {
    key: "tempo-test",
    path: "/tempo-test/",
    navLabel: "Tempo Test",
    seoTitle: "Blind Tempo Test Online: Are You Rushing or Dragging? | Glisso",
    seoDescription:
      "Take a free 16-beat Blind Tempo Test in your browser. Tap 8 guided clicks and 8 silent beats at 80, 100, or 120 BPM to measure rushing or dragging in ms.",
    h1: "Blind Tempo Test — Are You Rushing or Dragging?",
    kicker: "// 00 — Internal Pulse Diagnostic",
    eyebrow: "8 Guided Clicks · 8 Silent Beats · 80 / 100 / 120 BPM · Millisecond Drift",
    subtitle:
      "Tap 8 metronome clicks followed by 8 completely silent beats to measure your internal clock drift, ending BPM, and rushing or dragging bias in milliseconds — no login or microphone required.",
    componentKey: "glisso-tempo",
    controls: [
      { key: "Space / Enter", action: "Tap on every beat through all 16 clicks (8 guided + 8 silent)" },
      { key: "Click / Tap", action: "Use the rhythm pad on phones, tablets, or touchscreens" },
      { key: "BPM Presets", action: "Test your internal pulse at 80, 100, or 120 BPM" },
      { key: "Studio", action: "Run Bluetooth audio offset calibration before testing on wireless earbuds" },
    ],
    tips: [
      "Subdivide quiet eighth notes (1-&-2-&) in your head during the 8 silent beats instead of guessing empty space.",
      "Start with 100 BPM to establish a neutral baseline, then test 80 BPM (exposes rushing) and 120 BPM (exposes tension).",
      "Using Bluetooth headphones? Calibrate your audio offset first so wireless delay never pushes your guided beats late.",
      "Export a 9:16 vertical or 16:9 landscape score poster to compare your BPM drift with bandmates.",
    ],
    disclaimer: DEFAULT_DISCLAIMER,
    schemaName: "Glisso Blind Tempo Test",
    schemaGenre: "Music Education / Timing Trainer",
    schemaKeywords:
      "rushing or dragging test, blind tempo test online, internal tempo test, keep the beat test, metronome drift test",
    schemaFeatures: [
      "16-beat blind tempo test with 8 guided Web Audio clicks and 8 silent beats",
      "Selectable 80, 100, and 120 BPM tempo presets",
      "Instant millisecond mean drift, MAE, ending BPM, and 6-tier verdict",
      "Zero login, zero microphone permissions, and shareable PNG score posters",
    ],
    tableKicker: "01 // Drift Verdicts",
    tableHeading: "How Your 8 Silent Beats Are Diagnosed",
    tableIntro:
      "After the metronome cuts out on beat 9, Glisso evaluates your mean signed offset (rushing vs. dragging) and mean absolute error (MAE) across the silent beats.",
    tableColumns: ["Verdict", "Trigger Threshold", "What It Means", "Recommended Drill"],
    tableRows: [
      ["HUMAN METRONOME", "MAE ≤ 14 ms (≥ 7 taps)", "Rock-solid internal clock with minimal jitter", "Try 80 BPM blind or Pro Strict (±42ms)"],
      ["SESSION PRO", "MAE ≤ 26 ms (≥ 7 taps)", "Studio-grade consistency across silent bars", "Step into 6/8 & syncopation drills"],
      ["RUSHING!", "Mean drift ≤ -22 ms", "Beats land noticeably early once the click drops", "Exhale, relax, and count 1-e-&-a aloud"],
      ["DRAGGING!", "Mean drift ≥ +22 ms", "Beats slip late without an external metronome", "Tap a toe subtly on every beat to anticipate"],
      ["BAND TIGHT", "Steady default pocket", "Consistent groove with mild natural push or pull", "Track your 3-run average at 100 BPM"],
      ["JAZZ VISIONARY", "MAE ≥ 55 ms", "Wide spacing between silent taps or lost pulse", "Slow down to 80 BPM and repeat guided clicks"],
    ],
    faqItems: [
      {
        question: "How does the 16-beat Blind Tempo Test work?",
        answer:
          "Beats 1 through 8 play an audible Web Audio metronome click so you can lock into 80, 100, or 120 BPM. On beat 9, the click and visual cue disappear completely while you keep tapping 8 more beats purely from your internal sense of tempo. You immediately receive your ending BPM, millisecond bias, and MAE.",
        href: "/tips/fix-rushing-and-dragging-tempo-drills/",
        linkLabel: "Read rushing & dragging drills →",
      },
      {
        question: "Do negative milliseconds mean rushing or dragging?",
        answer:
          "Negative milliseconds (-ms) mean you tapped early — you are rushing ahead of the grid and speeding up. Positive milliseconds (+ms) mean you tapped late — you are dragging behind the pulse and slowing down.",
      },
      {
        question: "Why do I look late when testing on Bluetooth headphones?",
        answer:
          "Wireless earbuds like AirPods add roughly 120–250ms of playback delay between the browser scheduling a click and the sound reaching your ear. Run the 5-second Studio audio offset calibration first so your guided beats align accurately.",
        href: "/how-to-play/bluetooth-audio-latency-calibration-guide/",
        linkLabel: "Open Bluetooth calibration guide →",
      },
      {
        question: "Which BPM preset should drummers and musicians test first?",
        answer:
          "Start at 100 BPM for a neutral mid-tempo reading. Once you finish, test 80 BPM (slow tempos make rushing immediately obvious) and 120 BPM (highlights hand tension or uneven rebound).",
      },
    ],
    relatedLinks: [
      {
        label: "Daily Jam & 7 Classic Songs",
        href: "/",
        badge: "Main Game",
        description: "Play the UTC-seeded 5-stage Daily Jam or 16-bar classics on a 60fps scrolling staff.",
      },
      {
        label: "Online Rhythm Trainer",
        href: "/rhythm-trainer/",
        badge: "Drill Studio",
        description: "Practice 4/4, 3/4, and 6/8 sight reading from 60 to 150 BPM with targeted skill filters.",
      },
      {
        label: "Rhythm Ear Training",
        href: "/rhythm-ear-training/",
        badge: "Echo Jam",
        description: "Listen to 2-bar phrases and tap them back by ear with millisecond feedback.",
      },
      {
        label: "Fix Rushing & Dragging Guide",
        href: "/tips/fix-rushing-and-dragging-tempo-drills/",
        badge: "Guide",
        description: "Step-by-step metronome gap routines to lock in your internal pulse.",
      },
      {
        label: "Bluetooth Latency Calibration",
        href: "/how-to-play/bluetooth-audio-latency-calibration-guide/",
        badge: "Calibration",
        description: "Fix wireless earbud delay with -180ms to +180ms Studio offset.",
      },
    ],
  },
  "rhythm-trainer": {
    key: "rhythm-trainer",
    path: "/rhythm-trainer/",
    navLabel: "Rhythm Trainer",
    seoTitle: "Online Rhythm Sight-Reading Trainer (4/4, 3/4, 6/8) | Glisso",
    seoDescription:
      "Practice rhythm sight reading free in your browser from 60 to 150 BPM. Drill 4/4, 3/4, and 6/8 meters, dotted notes, triplets, syncopation, and Pure Read.",
    h1: "Online Rhythm Sight-Reading Trainer",
    kicker: "// 00 — Custom Rhythm Drill Studio",
    eyebrow: "4/4 · 3/4 · 6/8 Meters · 60–150 BPM · Dotted, Triplets & Syncopation",
    subtitle:
      "Generate unlimited sight-reading rhythm exercises in your browser across 4/4, 3/4, and 6/8 time signatures with custom BPM, targeted skill filters, Pure Read mode, and millisecond grading.",
    componentKey: "glisso-trainer",
    controls: [
      { key: "Space / Enter", action: "Tap each note as it crosses the fixed golden hit-line" },
      { key: "Filters", action: "Select Easy / Medium / Hard, meter (4/4, 3/4, 6/8), and skill focus" },
      { key: "BPM Slider", action: "Dial practice speed anywhere from 60 to 150 BPM" },
      { key: "Studio", action: "Toggle Pure Read (hidden cursor), Hold Mode, or Pro Strict (±42ms)" },
    ],
    tips: [
      "Keep your eyes roughly one beat ahead of the golden hit-line so ties, rests, and beams never catch you late.",
      "Isolate one weak figure at a time (dotted, 16ths, triplets, syncopation, or rests) before mixing everything together.",
      "Toggle Pure Read inside Studio to hide the scrolling playhead and train authentic rhythm reading.",
      "Send a #duel= Ghost Duel link so students or bandmates can race your exact millisecond timing marks.",
    ],
    disclaimer: DEFAULT_DISCLAIMER,
    schemaName: "Glisso Online Rhythm Sight-Reading Trainer",
    schemaGenre: "Music Education / Rhythm Trainer",
    schemaKeywords:
      "rhythm sight reading practice, free online rhythm trainer, rhythm reading exercises, sight reading rhythm generator",
    schemaFeatures: [
      "Procedural rhythm chart generator on a 12-tick integer grid",
      "Full support for 4/4, 3/4, and compound 6/8 time signatures",
      "Skill focus filters for dotted notes, 16ths, triplets, syncopation, and rests",
      "60 to 150 BPM control, Pure Read mode, and shareable Ghost Duel links",
    ],
    tableKicker: "01 // Practice Ladder",
    tableHeading: "Structured Sight-Reading Drill Matrix",
    tableIntro:
      "Pick a difficulty tier, meter, and focus filter above to match your current level. Aim for 90%+ accuracy before nudging the BPM up by 5–8 points.",
    tableColumns: ["Drill Tier", "Meter & Tempo", "Skill Focus Filter", "Target Goal"],
    tableRows: [
      ["Level 1 — Steady Pulse", "4/4 · 72–96 BPM", "All (Easy) or Rests", "90%+ accuracy (Grade A/S)"],
      ["Level 2 — Dotted & Ties", "3/4 or 4/4 · 84–108 BPM", "Dotted or Syncopation", "Keep MAE under ±45 ms"],
      ["Level 3 — Compound & Triplets", "6/8 or 4/4 · 64–112 BPM", "Triplets or 16ths", "Clean 1-trip-let / 1-e-&-a feel"],
      ["Level 4 — Studio Pure Read", "Any · 96–150 BPM", "Pro Strict (±42ms) + Pure Read", "85%+ without moving cursor"],
    ],
    faqItems: [
      {
        question: "How do I target specific weak rhythms like triplets or syncopation?",
        answer:
          "Use the filter panel directly above the staff to choose Easy, Medium, or Hard, pick 4/4, 3/4, or 6/8 time, and click a skill focus pill (Dotted, 16ths, Triplets, Syncop., or Rests). Every new chart guarantees patterns from your chosen focus.",
        href: "/tips/dotted-rhythms-triplets-syncopation-guide/",
        linkLabel: "Read the dotted & triplet counting guide →",
      },
      {
        question: "What is the difference between 4/4, 3/4, and 6/8 meters here?",
        answer:
          "4/4 and 3/4 are simple meters counted in quarter-note beats, while 6/8 is compound duple time grouped into two dotted-quarter pulses (1-2-3, 4-5-6). Glisso's 12-tick engine keeps both simple and compound subdivisions mathematically exact.",
        href: "/tips/time-signatures-4-4-3-4-6-8-guide/",
        linkLabel: "Read the 4/4, 3/4 & 6/8 guide →",
      },
      {
        question: "What does Pure Read mode do?",
        answer:
          "Pure Read hides the moving playhead guide in Studio so you read notation purely against the audible metronome and groove — ideal for musicians preparing for ensemble or exam sight reading.",
      },
      {
        question: "Can teachers share a specific rhythm drill with students?",
        answer:
          "Yes. Click Share Link to copy a deterministic #challenge= URL containing the exact meter, difficulty, focus, BPM, and chart seed, or finish a run and send a Ghost Duel (#duel=) link showing your timing offsets.",
      },
    ],
    relatedLinks: [
      {
        label: "Daily Jam & 7 Classic Songs",
        href: "/",
        badge: "Main Game",
        description: "Test your reading on today's UTC 5-stage challenge and 16-bar classics.",
      },
      {
        label: "Blind Tempo Test",
        href: "/tempo-test/",
        badge: "Diagnostic",
        description: "Check whether you rush or drag when the metronome drops out.",
      },
      {
        label: "Rhythm Ear Training",
        href: "/rhythm-ear-training/",
        badge: "Echo Jam",
        description: "Hear 2-bar phrases and tap them back by ear without peeking ahead.",
      },
      {
        label: "Rhythm Sight Reading Tips",
        href: "/tips/rhythm-sight-reading-tips/",
        badge: "Guide",
        description: "Learn subdivision counting, eye-ahead tracking, and a 4-week BPM plan.",
      },
      {
        label: "Dotted, Triplets & Syncopation",
        href: "/tips/dotted-rhythms-triplets-syncopation-guide/",
        badge: "Theory",
        description: "Exact 12-tick ratios and millisecond differences at 100 BPM.",
      },
      {
        label: "4/4, 3/4 & 6/8 Time Signatures",
        href: "/tips/time-signatures-4-4-3-4-6-8-guide/",
        badge: "Theory",
        description: "Simple vs. compound counting tables with playable examples.",
      },
    ],
  },
  "rhythm-ear-training": {
    key: "rhythm-ear-training",
    path: "/rhythm-ear-training/",
    navLabel: "Ear Training",
    seoTitle: "Rhythm Ear Training & Clap-Back Practice Online | Glisso",
    seoDescription:
      "Train your musical ear free online with Echo Jam: listen to 2-bar rhythmic phrases and tap them back by ear with instant millisecond feedback. No login.",
    h1: "Rhythm Ear Training & Clap-Back Game",
    kicker: "// 00 — Call-and-Response Ear Studio",
    eyebrow: "Listen 2 Bars · Tap Back by Ear · Escalating Rounds · Web Audio",
    subtitle:
      "Listen to a synthesized 2-bar rhythmic phrase, lock in the count-in, and tap it back by ear with instant millisecond timing feedback — built for musicians, students, and ABRSM/RCM clap-back prep.",
    componentKey: "glisso-ear-training",
    controls: [
      { key: "Listen", action: "Hear the 2-bar call phrase over a steady Web Audio groove" },
      { key: "Space / Enter", action: "Tap the response phrase back right after the band cues you in" },
      { key: "Click / Tap", action: "Use the thumb pad on phones and tablets for silent practice" },
      { key: "Studio", action: "Switch sound kits (Woodblock, Piano, Rimshot, Marimba) or calibrate audio" },
    ],
    tips: [
      "Hum or whisper the rhythm softly during the band's call phrase before tapping your response.",
      "Group notes into 1-beat shapes (pair of eighths, dotted figure, rest-and) rather than memorizing individual taps.",
      "Keep your foot or finger quietly marking the quarter-note pulse so rests never collapse early.",
      "Pair 3 minutes of Echo Jam with the Blind Tempo Test to sharpen both memory and steady internal time.",
    ],
    disclaimer: DEFAULT_DISCLAIMER,
    schemaName: "Glisso Rhythm Ear Training (Echo Jam)",
    schemaGenre: "Music Education / Ear Training",
    schemaKeywords:
      "rhythm ear training game, clap back rhythm practice, rhythm dictation online, call and response rhythm trainer",
    schemaFeatures: [
      "Call-and-response 2-bar rhythm playback synthesized locally with Web Audio",
      "Instant millisecond grading for every tapped response note",
      "Escalating round progression with combo and accuracy tracking",
      "Silent keyboard and touch input — zero microphone access required",
    ],
    tableKicker: "01 // Ear-to-Hand Method",
    tableHeading: "4-Step Call-and-Response Clap-Back Routine",
    tableIntro:
      "Whether preparing for ABRSM/RCM aural tests, AP Music Theory dictation, or band auditions, repeating short phrases by ear builds strong rhythmic memory.",
    tableColumns: ["Step", "What Happens", "Listening Cue", "Common Mistake to Avoid"],
    tableRows: [
      ["1. Lock the Count-In", "Metronome establishes tempo before bar 1", "Feel beat 1 clearly in your body", "Starting tense before the call begins"],
      ["2. Chunk 2-Bar Motifs", "The band plays a 2-bar rhythm phrase", "Hear beat-sized words instead of single hits", "Trying to count raw total taps"],
      ["3. Mark the Rests", "Silent spaces sit between rhythmic attacks", "Keep nodding or subdividing through silence", "Skipping rests and coming in early"],
      ["4. Tap & Review Bias", "Your response is scored note-by-note in ms", "Spot whether you consistently rush (-ms) or drag (+ms)", "Stopping early after one missed note"],
    ],
    faqItems: [
      {
        question: "How does Glisso Echo Jam rhythm ear training work?",
        answer:
          "Press Start Echo Jam to hear a continuous groove and a 2-bar call phrase. When the console cues your turn, tap the exact rhythm back using Space, Enter, or the touch pad. Every note is graded in milliseconds against the Web Audio clock before the next round rolls in.",
      },
      {
        question: "Is this useful for ABRSM, RCM, or band clap-back auditions?",
        answer:
          "Yes. Call-and-response clap-back exercises test short-term rhythmic memory, pulse continuity, and accurate subdivision — the exact skills assessed in graded music exams and ensemble auditions.",
      },
      {
        question: "Does rhythm ear training require a microphone?",
        answer:
          "No. Glisso never requests microphone permissions or records your audio. Tapping directly via keyboard or touchscreen delivers clean millisecond timing even on noisy commutes or in silent study rooms.",
      },
      {
        question: "How should I combine ear training with sight reading?",
        answer:
          "Warm up with 3 rounds of Echo Jam here to activate your ear, run a 16-beat Blind Tempo Test to check your internal pulse, then finish with targeted meter drills in the Online Rhythm Trainer.",
        href: "/rhythm-trainer/",
        linkLabel: "Open Online Rhythm Trainer →",
      },
    ],
    relatedLinks: [
      {
        label: "Online Rhythm Trainer",
        href: "/rhythm-trainer/",
        badge: "Drill Studio",
        description: "Connect what you hear to 60fps scrolling 5-line notation from 60 to 150 BPM.",
      },
      {
        label: "Blind Tempo Test",
        href: "/tempo-test/",
        badge: "Diagnostic",
        description: "Measure rushing or dragging across 8 completely silent beats.",
      },
      {
        label: "Daily Jam & 7 Classic Songs",
        href: "/",
        badge: "Main Game",
        description: "Play today's global UTC rhythm challenge or 7 public-domain classics.",
      },
      {
        label: "Rhythm Sight Reading Tips",
        href: "/tips/rhythm-sight-reading-tips/",
        badge: "Guide",
        description: "Subdivision syllables and structured weekly rhythm practice plans.",
      },
      {
        label: "Dotted, Triplets & Syncopation",
        href: "/tips/dotted-rhythms-triplets-syncopation-guide/",
        badge: "Theory",
        description: "Hear and count the exact gap between dotted figures and swung triplets.",
      },
    ],
  },
}

export const EVERGREEN_TOOL_LIST: EvergreenToolSpec[] = [
  EVERGREEN_TOOL_SPECS["tempo-test"],
  EVERGREEN_TOOL_SPECS["rhythm-trainer"],
  EVERGREEN_TOOL_SPECS["rhythm-ear-training"],
]
