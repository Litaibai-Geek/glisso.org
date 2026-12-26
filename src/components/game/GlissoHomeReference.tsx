import { Link } from "@/libs/I18nNavigation"
import { GlissoRadioPlayer } from "@/components/game/glisso/GlissoRadioPlayer"

const PLAY_MODES = [
  {
    idx: "01",
    name: "Songs",
    badge: "Default · 7 Classics",
    description:
      "Play continuous 16-bar public-domain melodies on a 60fps scrolling staff. Finish any song to send a playable Musical Greeting Card (#card=) with your recorded timing.",
    skill: "Melodic phrasing, sight reading, shareable cards",
  },
  {
    idx: "02",
    name: "Daily Jam",
    badge: "UTC-Seeded · 5 Stages",
    description:
      "Every player worldwide reads the exact same five progressive rhythm patterns each UTC day. Compare your PNG poster, browse the 7-day archive, or send a Ghost Duel (#duel=).",
    skill: "Global competition, daily streaks, mixed subdivisions",
  },
  {
    idx: "03",
    name: "Endless",
    badge: "Survival Run",
    description:
      "Keep your combo alive across escalating tempi and tougher syncopations without stopping. Great for building stamina and reading under pressure.",
    skill: "Endurance, fast pattern recognition",
  },
  {
    idx: "04",
    name: "Echo Jam",
    badge: "Ear Training",
    description:
      "Listen first, internalize the groove, and tap back what you heard without relying solely on visual cues. Strengthens the link between ear and hand.",
    skill: "Auditory memory, call-and-response rhythm",
  },
  {
    idx: "05",
    name: "Blind Tempo Test",
    badge: "16 Beats",
    description:
      "Play 8 guided clicks followed by 8 silent beats to find out whether you rush or drag when the metronome drops out. Share your BPM drift score.",
    skill: "Internal pulse stability, tempo drift diagnosis",
  },
  {
    idx: "06",
    name: "Unlimited Practice",
    badge: "70–140 BPM",
    description:
      "Pick Easy, Medium, or Hard difficulty, choose 4/4, 3/4, or 6/8 time, isolate weak skills, or turn on Pure Read mode with no moving cursor.",
    skill: "Targeted drills, tempo ladder mastery",
  },
]

const NOTATION_ROWS = [
  {
    symbol: "Half note / rest",
    fourFour: "2 beats",
    threeFour: "2 beats",
    sixEight: "— (dotted half fills bar)",
    count: "1 - (2)",
  },
  {
    symbol: "Dotted quarter note",
    fourFour: "1.5 beats",
    threeFour: "1.5 beats",
    sixEight: "1 main pulse (3 eighths)",
    count: "1 - (& - 2)",
  },
  {
    symbol: "Quarter note / rest",
    fourFour: "1 beat",
    threeFour: "1 beat",
    sixEight: "2 eighth subdivisions",
    count: "1",
  },
  {
    symbol: "Dotted eighth + sixteenth",
    fourFour: "0.75 + 0.25 beat",
    threeFour: "0.75 + 0.25 beat",
    sixEight: "Rare (compound equivalent)",
    count: "1 - (e - &) - a",
  },
  {
    symbol: "Eighth-note pair",
    fourFour: "0.5 + 0.5 beat",
    threeFour: "0.5 + 0.5 beat",
    sixEight: "0.67 of a dotted-quarter pulse",
    count: "1 - &",
  },
  {
    symbol: "Eighth-note triplet",
    fourFour: "3 notes per 1 beat",
    threeFour: "3 notes per 1 beat",
    sixEight: "Natural 3-eighth grouping",
    count: "1 - trip - let",
  },
  {
    symbol: "Sixteenth-note group",
    fourFour: "4 notes per 1 beat",
    threeFour: "4 notes per 1 beat",
    sixEight: "2 notes per eighth pulse",
    count: "1 - e - & - a",
  },
]

const TIMING_ROWS = [
  {
    tier: "Bullseye",
    standard: "±18 ms",
    strict: "±12 ms",
    weight: "100% + bonus cue",
  },
  {
    tier: "Perfect",
    standard: "±70 ms",
    strict: "±42 ms",
    weight: "100%",
  },
  {
    tier: "Good",
    standard: "±135 ms",
    strict: "±88 ms",
    weight: "75%",
  },
  {
    tier: "Early / Late",
    standard: "±136 to ±210 ms",
    strict: "±89 to ±165 ms",
    weight: "40%",
  },
  {
    tier: "Miss / Extra tap",
    standard: "> ±210 ms or missed",
    strict: "> ±165 ms or missed",
    weight: "0% (0.5× stray penalty)",
  },
]

const GRADE_TIERS = [
  { grade: "S", range: "93% – 100%", note: "Locked-in pocket" },
  { grade: "A", range: "82% – 92%", note: "Stage-ready groove" },
  { grade: "B", range: "70% – 81%", note: "Solid sight reading" },
  { grade: "C", range: "55% – 69%", note: "Building accuracy" },
  { grade: "D", range: "0% – 54%", note: "Try slower BPM or calibrate" },
]

const SONGBOOK_ROWS = [
  {
    title: "Ode to Joy",
    composer: "Ludwig van Beethoven (1824)",
    meter: "4/4",
    bpm: "104",
    difficulty: "Easy",
    focus: "Steady quarter-note phrasing",
  },
  {
    title: "Jingle Bells",
    composer: "James Lord Pierpont (1857)",
    meter: "4/4",
    bpm: "112",
    difficulty: "Easy",
    focus: "Quarter & half-note holiday motif",
  },
  {
    title: "Happy Birthday to You",
    composer: "Traditional (Public Domain)",
    meter: "3/4",
    bpm: "100",
    difficulty: "Easy",
    focus: "Waltz feel with dotted pickup",
  },
  {
    title: "We Wish You a Merry Christmas",
    composer: "Traditional English Carol",
    meter: "3/4",
    bpm: "108",
    difficulty: "Medium",
    focus: "Flowing eighth-note 3/4 carol",
  },
  {
    title: "Auld Lang Syne",
    composer: "Robert Burns / Scottish Folk",
    meter: "4/4",
    bpm: "100",
    difficulty: "Easy",
    focus: "Dotted quarter-to-eighth lilt",
  },
  {
    title: "Greensleeves",
    composer: "Traditional English",
    meter: "6/8",
    bpm: "64",
    difficulty: "Medium",
    focus: "Compound 6/8 sway & long-short pulse",
  },
  {
    title: "Für Elise",
    composer: "Ludwig van Beethoven (1810)",
    meter: "3/4",
    bpm: "102",
    difficulty: "Hard",
    focus: "Fast 16th-note turns & ledger lines",
  },
]

export function GlissoHomeReference(_props: Record<string, never>) {
  return (
    <>
      {/* Full-Width Pure White Editorial Gallery Band: 01 // Focus Radio Studio */}
      <section
        aria-labelledby="glisso-radio-heading"
        className="overflow-hidden border-b border-[#12141A]/15 bg-white text-[#12141A]"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-12 pb-0 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:px-8">
          <div className="pb-12">
            <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
              01 // Focus Radio Studio
            </p>
            <h2
              id="glisso-radio-heading"
              className="nw-display mt-2 text-3xl font-bold leading-[0.96] text-[#12141A] sm:text-5xl"
            >
              Rhythm Radio For Study &amp; Practice
            </h2>
            <p className="mt-3 text-[10.5px] font-medium tracking-[0.16em] text-[#12141A]/50 uppercase">
              Neo-Soul · Lo-Fi Rain · Synthwave · 6/8 Sway
            </p>
            <p className="mt-4 max-w-xl text-xs leading-6 text-[#12141A]/70 sm:text-[13px]">
              Four continuous backing loops synthesized live inside your browser
              via the Web Audio API — zero external audio files, and automatic
              fade-out the instant you start playing above.
            </p>
            <GlissoRadioPlayer variant="feature" className="mt-6 max-w-xl" />
          </div>

          <div className="relative flex items-end justify-center lg:justify-end">
            <img
              src="/hero-listener.jpg"
              alt="Glisso rhythm studio listener wearing matte-white monitor headphones"
              width={460}
              height={460}
              className="h-[340px] w-auto object-contain object-bottom sm:h-[420px] lg:h-[460px]"
            />
            <span
              aria-hidden="true"
              className="absolute top-6 right-0 hidden text-[11px] font-bold tracking-[0.28em] text-[#12141A]/35 uppercase [writing-mode:vertical-rl] sm:block"
            >
              Rhythm · 音律
            </span>
          </div>
        </div>
      </section>

      {/* Alternating Dark Ink Band: 02 // Six Ways to Play (1px Hairline Grid) */}
      <section
        aria-labelledby="glisso-modes-heading"
        className="border-b border-white/15 bg-[#12141A] text-[#F4F5F6]"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#FF6B6B] uppercase">
              02 // Game Modes &amp; Sharing
            </p>
            <h2
              id="glisso-modes-heading"
              className="nw-display mt-2 text-3xl font-bold leading-tight text-[#F4F5F6] sm:text-4xl"
            >
              Six Ways to Train Rhythm Sight Reading
            </h2>
            <p className="mt-3 text-xs leading-6 text-[#F4F5F6]/65 sm:text-[13px]">
              Start with familiar public-domain melodies on the scrolling staff,
              then move into the UTC-seeded Daily Jam, Blind Tempo Test, or
              custom BPM drills. Everything runs locally in your browser with
              zero sign-up.
            </p>
          </div>

          <div className="mt-10 grid gap-px border border-white/15 bg-white/15 sm:grid-cols-2 lg:grid-cols-3">
            {PLAY_MODES.map((mode) => (
              <div
                key={mode.name}
                className="group bg-[#12141A] p-6 transition hover:bg-[#1B1E26]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-[0.18em] text-[#FF6B6B] tabular-nums">
                    {mode.idx}
                  </span>
                  <span className="border border-white/20 px-2 py-0.5 text-[9.5px] font-medium tracking-[0.12em] text-[#F4F5F6]/70 uppercase">
                    {mode.badge}
                  </span>
                </div>
                <h3 className="nw-display mt-4 text-lg font-bold tracking-[0.04em] text-[#F4F5F6]">
                  {mode.name}
                </h3>
                <p className="mt-2.5 text-xs leading-6 text-[#F4F5F6]/65">
                  {mode.description}
                </p>
                <p className="mt-4 border-t border-white/10 pt-3 text-[10px] tracking-[0.1em] text-[#F4F5F6]/50 uppercase">
                  Focus: {mode.skill}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Light Alabaster Paper Band: 02 // Notation, Timing & Songbook */}
      <div className="border-b border-[#12141A]/15 bg-[#F4F5F6] text-[#12141A]">
        <div className="mx-auto max-w-7xl space-y-16 px-4 py-16 sm:px-6 lg:px-8">
          {/* Notation & Counting Reference Chart */}
          <section aria-labelledby="glisso-notation-heading">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-3xl">
                <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
                  03 // Notation &amp; Subdivisions
                </p>
                <h2
                  id="glisso-notation-heading"
                  className="nw-display mt-2 text-2xl font-bold text-[#12141A] sm:text-3xl"
                >
                  Rhythm Notation &amp; Counting Quick Reference
                </h2>
                <p className="mt-2 text-xs leading-6 text-[#12141A]/65">
                  Use these spoken syllables during the 4-beat count-in so rests,
                  dots, and triplets land cleanly on the golden hit-line.
                </p>
              </div>
              <Link
                href="/tips/time-signatures-4-4-3-4-6-8-guide/"
                className="text-[11px] font-bold tracking-[0.14em] text-[#E5484D] uppercase underline underline-offset-4 transition hover:text-[#12141A]"
              >
                Read the 4/4, 3/4 &amp; 6/8 Guide →
              </Link>
            </div>
            <div className="mt-6 overflow-x-auto border border-[#12141A]/20 bg-white">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs tabular-nums">
                <thead>
                  <tr className="bg-[#12141A] text-[#F4F5F6]">
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Note / Rest Value</th>
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">In 4/4</th>
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">In 3/4</th>
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">In 6/8</th>
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Count Aloud</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12141A]/12 text-[#12141A]/80">
                  {NOTATION_ROWS.map((row) => (
                    <tr key={row.symbol} className="transition hover:bg-[#FF6B6B]/8">
                      <td className="px-4 py-3 font-bold text-[#12141A]">
                        {row.symbol}
                      </td>
                      <td className="px-4 py-3">{row.fourFour}</td>
                      <td className="px-4 py-3">{row.threeFour}</td>
                      <td className="px-4 py-3">{row.sixEight}</td>
                      <td className="px-4 py-3 font-bold text-[#E5484D]">
                        {row.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Timing Windows & Grades */}
          <section aria-labelledby="glisso-timing-heading">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-3xl">
                <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
                  04 // Timing Calibration
                </p>
                <h2
                  id="glisso-timing-heading"
                  className="nw-display mt-2 text-2xl font-bold text-[#12141A] sm:text-3xl"
                >
                  Millisecond Timing Windows &amp; Letter Grades
                </h2>
                <p className="mt-2 text-xs leading-6 text-[#12141A]/65">
                  Glisso measures every tap against the Web Audio hardware clock
                  with a 75ms double-bounce guard. Toggle between{" "}
                  <strong className="text-[#12141A]">Standard</strong> (default) and{" "}
                  <strong className="text-[#12141A]">Pro Strict</strong> anytime in{" "}
                  <strong className="text-[#12141A]">Studio</strong>.
                </p>
              </div>
              <Link
                href="/how-to-play/bluetooth-audio-latency-calibration-guide/"
                className="text-[11px] font-bold tracking-[0.14em] text-[#E5484D] uppercase underline underline-offset-4 transition hover:text-[#12141A]"
              >
                Bluetooth Offset Calibration →
              </Link>
            </div>
            <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
              <div className="overflow-x-auto border border-[#12141A]/20 bg-white">
                <table className="w-full min-w-[480px] border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="bg-[#12141A] text-[#F4F5F6]">
                      <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Judgment</th>
                      <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Standard (Default)</th>
                      <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Pro Strict</th>
                      <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Accuracy Weight</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#12141A]/12 text-[#12141A]/80">
                    {TIMING_ROWS.map((row) => (
                      <tr key={row.tier} className="transition hover:bg-[#FF6B6B]/8">
                        <td className="px-4 py-3 font-bold text-[#12141A]">
                          {row.tier}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#12141A]">
                          {row.standard}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#E5484D]">
                          {row.strict}
                        </td>
                        <td className="px-4 py-3">{row.weight}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border border-[#12141A]/20 bg-[#12141A] p-5 text-[#F4F5F6]">
                <h3 className="nw-display text-sm font-bold tracking-[0.14em] text-[#F4F5F6]">
                  Performance Grades
                </h3>
                <ul className="mt-4 space-y-2.5 text-xs tabular-nums">
                  {GRADE_TIERS.map((tier) => (
                    <li
                      key={tier.grade}
                      className="flex items-center justify-between gap-3 border-b border-white/10 pb-2 last:border-b-0 last:pb-0"
                    >
                      <span className="flex items-center gap-3">
                        <span className="inline-flex h-7 w-7 items-center justify-center bg-[#FF6B6B] text-xs font-bold text-[#12141A]">
                          {tier.grade}
                        </span>
                        <span className="font-medium text-[#F4F5F6]">{tier.range}</span>
                      </span>
                      <span className="text-[10.5px] text-[#F4F5F6]/55">{tier.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Public-Domain Songbook */}
          <section aria-labelledby="glisso-songs-heading">
            <div className="max-w-3xl">
              <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
                05 // Public-Domain Repertoire
              </p>
              <h2
                id="glisso-songs-heading"
                className="nw-display mt-2 text-2xl font-bold text-[#12141A] sm:text-3xl"
              >
                Playable Public-Domain Songbook (7 Classics)
              </h2>
              <p className="mt-2 text-xs leading-6 text-[#12141A]/65">
                Every song plays as one unbroken 16-bar scrolling track ordered
                from beginner-friendly quarter-note themes up to Beethoven&apos;s{" "}
                <em>Für Elise</em>.
              </p>
            </div>
            <div className="mt-6 overflow-x-auto border border-[#12141A]/20 bg-white">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs tabular-nums">
                <thead>
                  <tr className="bg-[#12141A] text-[#F4F5F6]">
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Song</th>
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Composer / Origin</th>
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Meter</th>
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">BPM</th>
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Tier</th>
                    <th className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase">Rhythm Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12141A]/12 text-[#12141A]/80">
                  {SONGBOOK_ROWS.map((song) => (
                    <tr key={song.title} className="transition hover:bg-[#FF6B6B]/8">
                      <td className="px-4 py-3 font-bold text-[#12141A]">
                        {song.title}
                      </td>
                      <td className="px-4 py-3">{song.composer}</td>
                      <td className="px-4 py-3 font-bold">{song.meter}</td>
                      <td className="px-4 py-3 font-bold text-[#E5484D]">{song.bpm}</td>
                      <td className="px-4 py-3 uppercase text-[10.5px] font-bold tracking-wider">{song.difficulty}</td>
                      <td className="px-4 py-3">{song.focus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
