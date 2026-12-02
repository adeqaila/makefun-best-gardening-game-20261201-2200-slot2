// Barnwood Acres — keyboard and mouse: tools 1-4, B sell, F feed, N sleep,
// R restart, Space start. Clicks pick a bed or a tool button.
export function newControls() {
  return { keys: new Set(), clicks: [], action: null };
}

export function attachControls(controls, canvas) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    controls.keys.add(e.key.toLowerCase());
    if (e.key === ' ') e.preventDefault();
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    controls.clicks.push({ x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) });
  });
}

export function takeKeys(controls) {
  const keys = controls.keys;
  controls.keys = new Set();
  return keys;
}

export function takeClicks(controls) {
  const clicks = controls.clicks;
  controls.clicks = [];
  return clicks;
}
