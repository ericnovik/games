// Birds have hidden intelligence and obedience, both in [0,1].
// Spells stack but with diminishing returns (asymptotic to 1).

const NAMES = ['Pip', 'Quill', 'Mira', 'Tarn', 'Vex', 'Sable', 'Wren', 'Onyx'];
const COLORS = [0xf7d36e, 0x9bd1ff, 0xff9a8b, 0xc4a7ff, 0x8be0c8, 0xffb86c, 0xe0e0e0, 0xff7aa2];

export function makeFlock(count, rng = Math.random) {
  const flock = [];
  const namePool = [...NAMES];
  for (let i = 0; i < count; i++) {
    const ni = Math.floor(rng() * namePool.length);
    const name = namePool.splice(ni, 1)[0] ?? `Bird${i + 1}`;
    const intelligence = rng();
    const obedience = rng();
    flock.push({
      id: i,
      name,
      color: COLORS[i % COLORS.length],
      intelligence,
      obedience,
      vibe: vibeFor(intelligence, obedience, rng),
      smartBoosts: 0,
      obeyBoosts: 0,
    });
  }
  return flock;
}

// One-line hint shown to the player. Slightly noisy so it leaks info
// about both stats but never the exact number.
function vibeFor(intel, obey, rng) {
  const intelHint = intel > 0.66 ? 'sharp-eyed'
    : intel > 0.33 ? 'curious'
    : 'dazed';
  const obeyHint = obey > 0.66 ? 'attentive'
    : obey > 0.33 ? 'restless'
    : 'wild-hearted';
  // Add a bit of flavor noise — pick one descriptor most of the time,
  // both descriptors sometimes, so the player can't read it perfectly.
  const r = rng();
  if (r < 0.5) return `${intelHint} and ${obeyHint}`;
  if (r < 0.75) return intelHint;
  return obeyHint;
}

// Effective stat after stacking. Each boost closes ~40% of the remaining gap to 1.
export function effectiveIntelligence(bird) {
  let v = bird.intelligence;
  for (let i = 0; i < bird.smartBoosts; i++) v = v + (1 - v) * 0.4;
  return v;
}

export function effectiveObedience(bird) {
  let v = bird.obedience;
  for (let i = 0; i < bird.obeyBoosts; i++) v = v + (1 - v) * 0.4;
  return v;
}

// Cast smart spell — always succeeds (deepens the bird's wits).
export function castSmart(bird) {
  bird.smartBoosts += 1;
}

// Cast obey spell — disobedient birds resist. Returns true if it landed.
export function castObey(bird, rng = Math.random) {
  const eff = effectiveObedience(bird);
  // Resist chance is high when obedience is low.
  const resistChance = (1 - eff) * 0.7;
  if (rng() < resistChance) return false;
  bird.obeyBoosts += 1;
  return true;
}
