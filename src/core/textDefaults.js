// FALLBACK wording only. The writer's data/text.json overrides every key here.
// This is the one place fallback text may live (CLAUDE.md "Text"). When code
// needs a new string, add its key here (and to data/text.json once it exists)
// and tell the director, so the writer can write the real line.

export const TEXT_DEFAULTS = {
  title: {
    name: 'After the Shutter',
    tagline: 'Sixty seconds in 1926. One photograph. A hundred years of consequences.',
    start: 'Start',
    continue: 'Continue',
    endings: 'Endings found: {found} / {total}',
    endingsMenu: 'Endings',
    settings: 'Settings',
    credits: 'Credits',
  },
  pause: {
    title: 'Paused',
    resume: 'Resume',
    quit: 'Quit to title',
  },
  hints: {
    clickToLook: 'Click to look around',
    controls: 'WASD move · Shift sprint · E interact · Esc pause',
    boothWaiting: 'The booth is waiting in the alley.',
  },
  hud: {
    viewfinder: 'Through the lens',
    emptyHands: 'Empty hands',
    drop: 'Q — Drop',
    coin: '{count} coin',
    noCoin: 'No coin',
    pickUp: 'Pick up {item}',
    needs: 'Needs: {item}',
    noMoney: "You've no money",
    read: 'Read',
    gossip: 'Ask for gossip',
  },
  travel: {
    travel: 'Travel',
    again: 'Travel again',
    out: 'Limehouse, 7 May 1926',
    back: 'Limehouse, today',
  },
  firstRunHints: ['Sixty seconds. Change something.', 'E to interact. F to use. Shift to sprint.'],
  baselineIntro: ['Limehouse, today.', 'Take a good look. Remember it.'],
  countdown: {
    photographer: ['Hold still, everyone…', 'Three…', 'Two…', 'One…'],
  },
  endingCard: {
    replay: 'Go back again',
    label: 'ENDING',
    of: 'of',
    new: 'NEW',
    found: 'Found',
  },
  arrest: {
    title: 'ARRESTED',
    subtitle: "Some things are best done when nobody's looking.",
  },
  gallery: {
    title: 'Endings',
    locked: 'Not yet discovered',
    progress: '{found} of {total} discovered',
    close: 'Close',
  },
  photo: {
    masthead: 'THE EVENING LANTERN — 7 MAY 1926',
  },
  plaque: {
    close: 'Close',
  },
  /** Present-day signs, drawn in code until the assets teammate's sign images exist (ASSETS.md §3). */
  signs: {
    marloweWharf: 'MARLOWE WHARF — Riverside Living',
    theAnchor: 'THE ANCHOR',
    museum: 'THE LIMEHOUSE MYSTERY MAN — Exhibition Now Open',
    hartigan: 'HARTIGAN',
    hartiganShops: ["Hartigan's Coffee", "Hartigan's Books", "Hartigan's Bank", "Hartigan's Florist"],
    dockersGin: "DOCKERS' GIN — Est. 1926 — Owned by its Workers",
    horseWharf: 'HORSE WHARF',
    horseWharfPostcode: 'E14',
    pembertonBanner: "THE DOCKERS' PRIME MINISTER — 100 YEARS",
    pembertonArms: 'The Pemberton Arms',
    open247: 'OPEN 24/7',
    noWeekendDays: 'MON  TUE  WED  THU  FRI  MON',
    noWeekendSlogan: 'The week that never ends — Limehouse Business Council',
    speechWords: 'WE ARE THE TIDE, AND THE TIDE COMES BACK',
    policeTea: 'POLICE TEA — FREE — The Hobbs Jig, Daily at 3pm',
    stranger: 'WHO IS THE STRANGER?',
    strangerPoster: 'WHO IS THE STRANGER? — Limehouse, 1926',
    crateBillboard: "THE CRATE OF '26",
    port: 'LIMEHOUSE DOCK',
  },
  settings: {
    title: 'Settings',
    master: 'Master volume',
    music: 'Music volume',
    sfx: 'Effects volume',
    sensitivity: 'Mouse sensitivity',
    invertY: 'Invert camera Y',
    viewCones: 'Show where police can see',
    back: 'Back',
  },
  credits: {
    title: 'Credits',
    madeFor: 'Made for a hackathon on the butterfly effect.',
    teamHeading: 'Team',
    team: [],
    assetsHeading: 'Assets',
    assetsNote: '',
  },
  loading: {
    label: 'Loading',
    tips: ['Every run, 1926 starts again from scratch.'],
  },
  ambient: {
    kearneyImprovised: ['Forget the paper! Look at each other!', 'We are the tide, and the tide comes back!'],
    kearney: [
      "Brothers! They say we're holding the country to ransom.",
      "I say the country's been holding us!",
    ],
    alfie: ['Strike enters its fifth day! Read all about it!'],
    crowd: ['Hear, hear!', 'Not a penny off the pay!'],
    police: ['Move along, now.', 'Steady, lads.'],
    present: ['Lovely day for it.', 'Shall we get a coffee?'],
  },
  cinematic: {
    skip: 'Click or press any key to skip',
  },
};
