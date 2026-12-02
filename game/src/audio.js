// Barnwood Acres — a few soft WebAudio blips: plant, water, harvest, coin.
// Silent when the browser has no audio; never blocks the game.
export function sfx(kind) {
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return;
    const ctx = sfx.ctx ?? (sfx.ctx = new AC());
    if (ctx.state === 'suspended') void ctx.resume();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    const table = { plant: [520, 0.07], water: [300, 0.12], harvest: [660, 0.09], coin: [880, 0.1], crow: [180, 0.2] };
    const [freq, dur] = table[kind] ?? [440, 0.08];
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch {
    // Audio is decoration; the game plays on without it.
  }
}
