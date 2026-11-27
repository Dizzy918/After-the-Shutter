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
    emptyHands: 'Empty hands',
    drop: 'Q — Drop',
    coin: '{count} coin',
    noCoin: 'No coin',
    pickUp: 'Pick up {item}',
    needs: 'Needs: {item}',
    noMoney: "You've no money",
  },
  travel: {
    travel: 'Travel',
    again: 'Travel again',
  },
  ambient: {
    kearney: [
      "Brothers! They say we're holding the country to ransom.",
      "I say the country's been holding us!",
    ],
    alfie: ['Strike enters its fifth day! Read all about it!'],
    crowd: ['Hear, hear!', 'Not a penny off the pay!'],
    police: ['Move along, now.', 'Steady, lads.'],
    present: ['Lovely day for it.', 'Shall we get a coffee?'],
  },
};
