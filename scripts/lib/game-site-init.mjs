export const profileSections = {
  "action-rpg": [
    ["getting-started","Getting Started","Beginner guides and game mechanics"],
    ["bosses","Bosses","Boss strategies, movesets and weaknesses"],
    ["weapons","Weapons","Weapons, upgrades and locations"],
    ["builds","Builds","Skills, loadouts and builds"],
    ["quests","Quests","Quest guides and prerequisites"],
    ["locations","Locations","Locations and discoveries"],
    ["updates","Updates","Official game updates and patch notes"],
  ],
  simulation: [
    ["getting-started","Getting Started","Beginner guides and game mechanics"],
    ["crops","Crops","Seasons, seeds and farming guides"],
    ["villagers","Villagers","Characters, gifts and relationships"],
    ["crafting","Crafting","Materials, recipes and crafting"],
    ["quests","Quests","Quests and rewards"],
    ["locations","Locations","Locations and item discovery"],
    ["updates","Updates","Official game updates and patch notes"],
  ],
  "live-service": [
    ["getting-started","Getting Started","Beginner guides and game mechanics"],
    ["codes","Codes","Current and expired redemption codes"],
    ["characters","Characters","Characters and unlocks"],
    ["tier-list","Tier List","Current version rankings and criteria"],
    ["builds","Builds","Loadouts and character builds"],
    ["updates","Updates","Official patches and events"],
  ],
  "mini-game": [
    ["how-to-play","How to Play","Rules, controls, and beginner walkthroughs"],
    ["tips","Tips & Strategy","High-score tactics and mode breakdowns"],
    ["updates","Updates","Patch notes and new challenges"],
  ],
}

const string = (value, field) => {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(field + " is required")
  }
  return value.trim()
}

export function validateInput(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Input must be an object")
  }
  const site = raw.site ?? {}
  const game = raw.game ?? {}
  const name = string(site.name,"site.name")
  const description = string(site.description,"site.description")
  const domain = string(site.domain,"site.domain").toLowerCase()
  if (!/^[a-z0-9.-]+$/u.test(domain) || !domain.includes(".") ||
      domain.startsWith(".") || domain.endsWith(".")) {
    throw new Error("site.domain must be a domain without protocol or path")
  }
  const gameName = string(game.name,"game.name")
  const genre = string(game.genre,"game.genre")
  if (!Object.hasOwn(profileSections,genre)) {
    throw new Error("game.genre must be action-rpg, simulation, live-service or mini-game")
  }
  const locales = raw.locales ?? ["en"]
  if (!Array.isArray(locales) || locales.length !== 1 || locales[0] !== "en") {
    throw new Error("T02 initializes English-only drafts; add reviewed locales later")
  }
  if (site.contactEmail !== undefined &&
      (typeof site.contactEmail !== "string" ||
       !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(site.contactEmail))) {
    throw new Error("site.contactEmail must be a valid email")
  }
  const status = game.status ?? "unknown"
  if (!["unknown","upcoming","early-access","released"].includes(status)) {
    throw new Error("game.status must be unknown/upcoming/early-access/released")
  }
  const platforms = game.platforms ?? []
  if (!Array.isArray(platforms) ||
      !platforms.every(p=>typeof p==="string" && p.trim())) {
    throw new Error("game.platforms must be an array of names")
  }
  if (game.officialUrl !== undefined) {
    let official
    try { official = new URL(game.officialUrl) } catch { throw new Error("Invalid game.officialUrl") }
    if (!["https:","http:"].includes(official.protocol)) {
      throw new Error("game.officialUrl must use HTTPS or HTTP")
    }
  }
  let play
  if (raw.play !== undefined) {
    if (!raw.play || typeof raw.play !== "object" || Array.isArray(raw.play)) {
      throw new Error("play must be an object")
    }
    const mode = raw.play.mode ?? "component"
    if (!["component", "iframe"].includes(mode)) {
      throw new Error("play.mode must be component or iframe")
    }
    if (mode === "iframe") {
      const iframeUrl = string(raw.play.iframeUrl, "play.iframeUrl")
      let parsedIframe
      try { parsedIframe = new URL(iframeUrl) } catch { throw new Error("Invalid play.iframeUrl") }
      if (!["https:", "http:"].includes(parsedIframe.protocol)) {
        throw new Error("play.iframeUrl must use HTTPS or HTTP")
      }
      play = {
        mode,
        iframeUrl,
        aspectRatio: raw.play.aspectRatio,
        controls: raw.play.controls,
        tips: raw.play.tips,
        disclaimer: raw.play.disclaimer,
      }
    } else {
      play = {
        mode,
        componentKey: typeof raw.play.componentKey === "string" && raw.play.componentKey.trim()
          ? raw.play.componentKey.trim()
          : "qb-read-demo",
        aspectRatio: raw.play.aspectRatio,
        controls: raw.play.controls,
        tips: raw.play.tips,
        disclaimer: raw.play.disclaimer,
      }
    }
    if (play.aspectRatio !== undefined && !["16/9", "4/3", "16/10"].includes(play.aspectRatio)) {
      throw new Error("play.aspectRatio must be 16/9, 4/3 or 16/10")
    }
    if (play.controls !== undefined) {
      if (!Array.isArray(play.controls) || !play.controls.every(c => c && typeof c.key === "string" && c.key.trim() && typeof c.action === "string" && c.action.trim())) {
        throw new Error("play.controls must be an array of { key, action }")
      }
    }
    if (play.tips !== undefined) {
      if (!Array.isArray(play.tips) || !play.tips.every(tip => typeof tip === "string" && tip.trim())) {
        throw new Error("play.tips must be an array of non-empty strings")
      }
    }
    if (play.disclaimer !== undefined && (typeof play.disclaimer !== "string" || !play.disclaimer.trim())) {
      throw new Error("play.disclaimer must be a non-empty string")
    }
  }
  return {
    site:{name,description,domain,contactEmail:site.contactEmail},
    game:{name:gameName,genre,status,platforms,officialUrl:game.officialUrl},
    ...(play ? { play } : {}),
  }
}

const starterSlugs=[
  "template-content-checklist",
  "article-metadata-preview",
  "related-content-preview",
]

export function assertUntouchedTemplate(config,plan,manifest) {
  if (config?.site?.name!=="Game Guide" ||
      config?.publishing?.enabled!==false ||
      plan?.site?.topic!=="your topic" ||
      !Array.isArray(manifest) ||
      manifest.length!==starterSlugs.length ||
      !starterSlugs.every(slug=>manifest.some(row=>row.slug===slug))) {
    throw new Error(
      "Refused to overwrite existing site. Start with a fresh game_mode template.",
    )
  }
}

const needsReview = (title,description)=>({
  title,description,
  paragraphs:["[REVIEW REQUIRED] Replace this text with real, site-specific details."],
})

export function createSite(spec,base,generatedAt=new Date().toISOString()) {
  const config=JSON.parse(JSON.stringify(base))
  const url="https://"+spec.site.domain
  config.site.name=spec.site.name
  config.site.description=spec.site.description
  config.site.url=url
  config.site.cookieKey=spec.site.domain.replace(/[^a-z0-9]/gu,"_")
  if (spec.site.contactEmail) config.site.contactEmail=spec.site.contactEmail
  else delete config.site.contactEmail
  config.publishing.enabled=false
  config.ads.enabled=false
  config.ads.provider="adsense"
  config.ads.slots={}
  config.ads.adsterra={}
  config.i18n.locales=["en"]
  config.i18n.indexedLocales=["en"]
  const colors={
    "action-rpg":["#c084fc","#d8b4fe","#d8b4fe"],
    simulation:["#4ade80","#86efac","#86efac"],
    "live-service":["#38bdf8","#7dd3fc","#7dd3fc"],
    "mini-game":["#f59e0b","#fbbf24","#fde68a"],
  }[spec.game.genre]
  config.brand.primaryColor=colors[0]
  config.brand.primaryHoverColor=colors[1]
  config.brand.primaryTextColor=colors[2]
  const isMiniGame = spec.game.genre === "mini-game"
  const title = isMiniGame
    ? spec.game.name + " - Play Free Online | " + spec.site.name
    : spec.game.name + " Wiki & Guides | " + spec.site.name
  config.seo.home={title,description:spec.site.description}
  config.navigation={label:"Guides",items:[]}
  config.localized={
    en:{
      seo:{
        home:{title,description:spec.site.description},
        about:{},contact:{},privacy:{},editorialPolicy:{},
      },
      navigation:{label:"Guides",items:[]},
      legal:JSON.parse(JSON.stringify(config.legal)),
      pages:{
        about:needsReview("About","About "+spec.site.name),
        contact:needsReview("Contact","Contact and corrections"),
        privacy:needsReview("Privacy","Privacy information"),
        editorialPolicy:needsReview("Editorial policy","Sources and corrections"),
      },
    },
  }
  const sections=profileSections[spec.game.genre].map(([slug,label,purpose])=>({
    slug,translationKey:slug,label,purpose,status:"draft",
    seoTitle:label+" | "+spec.site.name,
    seoDescription:purpose,
  }))
  const homepageModules = isMiniGame
    ? [
        {
          type: "game-stage",
          title: spec.game.name,
          description: spec.site.description,
          stageMode: spec.play?.mode ?? "component",
          ...(spec.play?.mode === "iframe"
            ? { iframeUrl: spec.play.iframeUrl }
            : { componentKey: spec.play?.componentKey ?? "qb-read-demo" }),
          ...(spec.play?.aspectRatio ? { aspectRatio: spec.play.aspectRatio } : { aspectRatio: "16/9" }),
          controls: spec.play?.controls ?? [
            { key: "Click / Tap", action: "Select an action or target" },
            { key: "1 / 2 / 3", action: "Quick throw / pick option" },
            { key: "Enter", action: "Advance to next play" },
          ],
          tips: spec.play?.tips ?? [
            "Play the Daily 5 challenge for a shared global seed, then switch to Unlimited Practice.",
            "Watch the defensive shell cue before the pocket clock runs down.",
            "Use Fullscreen for a distraction-free browser or Chromebook session.",
          ],
          disclaimer:
            spec.play?.disclaimer ??
            "Independent browser mini-game created for fun and practice. Not affiliated with any official league or third-party game.",
        },
        {
          type: "faq",
          title: "Frequently Asked Questions",
          faqItems: [
            {
              question: `Can I play ${spec.game.name} free in my browser?`,
              answer: `Yes. ${spec.game.name} runs directly in modern web browsers with no download or account required.`,
            },
            {
              question: "Does it work on mobile phones and Chromebooks?",
              answer: "Yes. The responsive stage adapts to desktop, mobile touchscreens, and school/work Chromebooks.",
            },
            {
              question: "What is the difference between Daily mode and Unlimited Practice?",
              answer: "Daily mode uses a shared daily seed so everyone plays the same scenarios, while Unlimited Practice lets you replay random rounds anytime.",
            },
          ],
        },
        { type: "game-hubs", title: "Guides & Tips" },
      ]
    : [
        {
          type:"hero",
          kicker:spec.game.name+" Wiki",
          title:spec.game.name+" Guides & Walkthroughs",
          description:spec.site.description,
        },
        {type:"search",title:"Search guides"},
        {type:"game-overview",title:"Game overview"},
        {type:"game-hubs",title:"Browse guides"},
      ]
  const plan={
    site:{
      name:spec.site.name,locale:"en",topic:spec.game.name,
      description:spec.site.description,siteUrl:url,generatedAt,
      ...(spec.site.contactEmail?{contactEmail:spec.site.contactEmail}:{}),
      seoTitle:title,seoDescription:spec.site.description,
    },
    navigation:[],
    sections,
    homepage:{modules:homepageModules},
  }
  const game={
    name:spec.game.name,
    genre:spec.game.genre,
    status:spec.game.status,
    platforms:spec.game.platforms,
    ...(spec.game.officialUrl?{officialUrl:spec.game.officialUrl}:{}),
    verified:false,reviewStatus:"draft",
  }
  return {
    "src/config/site.config.json":config,
    "content/generated/site-plan.json":plan,
    "content/generated/content-manifest.json":[],
    "data/game.json":game,
  }
}
