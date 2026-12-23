// The numbers the lesson rests on (brief, section 10). SIMULATED: 1 kit LED = 2 W of the real lamp,
// night ends at 6:30 am, the battery gets 56 Wh on a winter day.
export const LIMIT = 56; export const W = 2; export const END = 30.5;            // hours are counted from midnight before: 18 = 6 pm, 30.5 = 6:30 am
export const LAYER = [null, { t: '4:45 pm', on: 16.75 }, { t: '5:30 pm', on: 17.5 }, { t: '6:00 pm', on: 18 }, { t: '6:30 pm', on: 18.5 }, { t: '7:00 pm', on: 19 }];
export const HOOD = ['none', 'card', 'foil'];
export const HOODNAME = ['no hood', 'card hood', 'foil hood'];
export const SENSOR = ['2 shades on', '1 shade on', 'Clear', 'Screw +1', 'Screw +2'];   // layers = index + 1
export const hours = (l) => END - LAYER[l].on;
export const energy = (s) => s.leds * W * hours(s.layers);
export const glow = (s) => s.leds * [1, 0.83, 1.25][s.hood];   // light reaching the path, in bare-LED units
export const pathLine = (s) => { const g = glow(s) * 3; return g >= 12 ? 1 : g >= 8 ? 2 : g >= 5.5 ? 3 : g >= 3.5 ? 4 : 5; };
export const windowOk = (s) => s.hood > 0;
export const diesAt = (s) => LAYER[s.layers].on + LIMIT / (s.leds * W);
export const lasts = (s) => energy(s) <= LIMIT;
export const clock = (h) => { h = ((h % 24) + 24) % 24; let m = Math.round(h * 60), H = Math.floor(m / 60) % 24; m %= 60; return `${H % 12 || 12}:${String(m).padStart(2, '0')} ${H < 12 ? 'am' : 'pm'}`; };
export const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''));
export const label = (s) => `${s.leds} LED${s.leds > 1 ? 's' : ''}, on at ${LAYER[s.layers].t}, ${HOODNAME[s.hood]}`;

// `card`: the same three facts as need, red and give, cut to one line each for the sealed letter, which is also read out (l1 to l4 in vo/lines.js).
export const PEOPLE = {
  sushila: { name: 'Sushila-ji', who: 'I am 68. I walk this lane at five.', need: 'Three LEDs, bright enough to read line 2 of the path card.', red: 'It must last to 6:30 am, and the path must read at line 3.', give: 'When it switches on in the evening.', card: ['Three LEDs, enough to read path line 2', 'Dark before 6:30 am, or a path worse than line 3', 'The evening switch-on time'] },
  verma: { name: 'The Vermas', who: 'Our baby sleeps facing the pole.', need: 'One LED, switched on as late as possible.', red: 'No LED may be visible from the bedroom window.', give: 'Brightness on the path, if the light is shielded.', card: ['One LED, on as late as possible', 'Any LED seen from the bedroom', 'Brightness, if the light is shielded'] },
  farida: { name: 'Farida', who: 'My children come home from tuition at 6:15.', need: 'On by 5:30 pm.', red: 'It must be on by 6:00 pm. That is 3 sheets or fewer.', give: 'Brightness.', card: ['The light on by 5:30 pm', 'A light that comes on later than 6:00 pm', 'Brightness'] },
  kamal: { name: 'Kamal', who: 'I collect the maintenance money.', need: 'On at 6:30 pm, with as few LEDs as possible.', red: 'No more than 50 Wh a night. Batteries wear out.', give: 'The hood. He will pay for the card and foil.', card: ['It on at 6:30 pm, with few LEDs', 'More than 50 Wh a night', 'The hood. I will pay for it'] },
};
// Each neighbour's verdict on a setting: 'agree' (need met), 'live' (red line safe), 'no' (red line broken) + why.
export function verdicts(s) {
  const p = pathLine(s), e = energy(s), on = LAYER[s.layers];
  return {
    sushila: !lasts(s) ? ['no', `Dark at ${clock(diesAt(s))}. I walk at five.`] : p > 3 ? ['no', `I can only read line ${p}. I need line 3.`] : p <= 2 ? ['agree', 'I can see every stone.'] : ['live', 'Line 3 will do. I know this lane.'],
    verma: !windowOk(s) ? ['no', 'The LEDs shine straight into the cot.'] : s.leds === 1 ? ['agree', 'The baby will sleep.'] : ['live', 'The hood hides the LEDs. We can sleep.'],
    farida: s.layers > 3 ? ['no', `On at ${on.t}. My children walk home in the dark.`] : s.layers <= 2 ? ['agree', 'Lit before they leave tuition.'] : ['live', 'On by six. They are home at quarter past.'],
    kamal: e > 50 ? ['no', `${fmt(e)} Wh a night. My line is 50.`] : s.leds === 1 || s.layers >= 4 ? ['agree', 'The fund can carry that.'] : ['live', `${fmt(e)} Wh. Exactly what I can carry.`],
  };
}

// What the ledger says about each red line, for the student to judge: the line itself, and the reading beside it.
export const evidence = (id, s) => ({
  sushila: ['Lasts to 6:30 am, and the path reads at line 3 or better', `${lasts(s) ? 'Lasts to 6:30 am' : `Dark at ${clock(diesAt(s))}`}. Path line ${pathLine(s)}.`],
  verma: ['No LED seen from the bedroom', windowOk(s) ? 'LEDs hidden.' : 'Glare: bare LEDs.'],
  farida: ['On by 6:00 pm', `On at ${LAYER[s.layers].t}.`],
  kamal: ['No more than 50 Wh a night', `${fmt(energy(s))} Wh.`],
}[id]);
// Who is hardest to convince when you speak for this neighbour. Nobody argues with themselves.
export const OBJECTOR = { sushila: 'kamal', verma: 'sushila', farida: 'kamal', kamal: 'sushila' };
