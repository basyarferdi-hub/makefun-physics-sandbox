// campaign.js — the Rubble City campaign. The five scenes are five jobs
// on one city contract, and this file keeps the contract's paperwork:
// the best star rating earned on each job, held in one state object,
// mirrored to localStorage so a returning player keeps their stars, and
// painted onto the toolbar's scene buttons and the campaign board.
// Free Play is on the board for completeness but carries no stars —
// there is no job to finish there.

export const JOB_LIST = [
  { kind: 'tower', name: 'Demolition Job', scene: 'Tower Demolition', objective: 'Topple 90% of the tower' },
  { kind: 'bridge', name: 'Bridge Run', scene: 'Bridge Test', objective: 'Get the car across the chasm' },
  { kind: 'ramp', name: 'Ramp Jump', scene: 'Ramp Jump', objective: 'Land the car past the marker' },
  { kind: 'goldberg', name: 'Chain Reaction', scene: 'Goldberg Works', objective: 'One push — topple the whole chain into the target' },
  { kind: 'playground', name: 'Free Play', scene: 'Playground', objective: 'No job tonight — break something beautiful' },
];

export const STAR_JOBS = JOB_LIST.filter((job) => job.kind !== 'playground');
export const MAX_STARS = STAR_JOBS.length * 3;

const STORE_KEY = 'rubble-city-campaign-v1';

function blankStars() {
  const stars = {};
  for (const job of JOB_LIST) stars[job.kind] = 0;
  return stars;
}

function loadStars() {
  const stars = blankStars();
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return stars;
    const saved = JSON.parse(raw);
    for (const job of JOB_LIST) {
      const n = Number(saved && saved[job.kind]);
      if (Number.isFinite(n)) stars[job.kind] = Math.max(0, Math.min(3, Math.floor(n)));
    }
  } catch {
    // Storage can be unavailable (private windows, the hosted build's
    // content policy): the campaign then lives in memory for the visit.
  }
  return stars;
}

function saveStars(stars) {
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(stars));
  } catch {
    // Same story as loadStars: losing persistence must never break play.
  }
}

export function createCampaign() {
  return { stars: loadStars() };
}

// Record a finished job's rating. Only a better run overwrites the old
// one. Returns true when the board changed, so the HUD can repaint.
export function recordStars(campaign, kind, stars) {
  if (!campaign || !(kind in campaign.stars)) return false;
  if (stars <= campaign.stars[kind]) return false;
  campaign.stars[kind] = stars;
  saveStars(campaign.stars);
  return true;
}

export function totalStars(campaign) {
  if (!campaign) return 0;
  return STAR_JOBS.reduce((sum, job) => sum + (campaign.stars[job.kind] || 0), 0);
}

export function starText(n) {
  return '★'.repeat(n) + '☆'.repeat(3 - n);
}
