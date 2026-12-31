import { plate } from "../land/plate.mjs";
// The set is a 1:100 model. A world metre is 10 mm on a 24 mm high sensor rig.
export const near = 1,
  far = 520;
// Estimate clearance from the surface below the eye or the cut edge of the
// table. Leave half that space in front of the lens for protrusions.
// Preserve the full precision of 24-bit depth on high and distant views.
export function nearPlane({ x, y, z }, floor, p = plate()) {
  const edge = Math.max(0, -p.margin(x, z));
  const clearance = Math.max(edge, y - floor);
  return Math.min(near, Math.max(0.125, 0.5 * clearance));
}

// Reconstruct the same axial distances in water, reflected water and lens.
// Keep products and differences together, rounded once to shader precision.
export function setLensRange(vec, { near, far }) {
  return vec.set(near, far, far - near, near * far);
}

// How much blur a place is shown with. Photographs of real models are taken at
// f/16 or stacked: the whole model is sharp and only what stands behind it is
// soft. A tenth of the real blur is left, and it shows a hand away from a stone.
export const crisp = { tilt: 5, miniature: 0 };

export const stand = Math.hypot(64, 100.3, 144);
// At the closest stop the target is still beyond the focal length of
// the 58 mm equivalent lens. Camera bookmarks use the same limit.
export const closest = stand / 22;
export const macroStart = stand / 10;
const mm = 10,
  sensor = 24;
// How soft the reference plane may go a fifth of the frame away from the focus,
// as a share of the height. A model on a table photographed from close by has a
// narrow slice in focus: that is what tells the eye it is small.
const slack = 0.0021;
const degrees = Math.PI / 180;
const ramp = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// How much the lens plays the scale down: only when the whole table is looked
// at from above. Down in a street, or a hand away from a stone, a real lens
// already blurs what it should.
export function miniature(settings, distance, up) {
  const { width = 64, length = 64 } = settings;
  const share = distance / (stand * Math.max(width, length) * (1 / 64));
  return (
    ((settings.miniature ?? 0) / 50) *
    ramp(0.14, 0.4, share) *
    ramp(0.1, 0.26, up)
  );
}
// In macro, the distance between lens and image plane is v=f*u/(u-f).
// Blend the extra extension below the previous stop so the old framing
// remains exact up to 10x. The ring sets the strength of the close-up rig.
export function angleAt(aspect, distance, macro = 100) {
  const base = Math.max(38.8, 50 / aspect) / stand;
  if (!macro || distance >= macroStart) return base;
  const z = Math.max(closest, distance);
  const t = (macroStart - z) / (macroStart - closest);
  return base - (sensor / (2 * mm * z)) * t * t * (3 - 2 * t) * macro * 0.01;
}
// Invert the field height. Keep a wheel detent the same apparent step
// across the blend instead of accelerating into the subject.
export function zoomDistance(aspect, from, factor, macro, max) {
  if (!macro || (from >= macroStart && from * factor >= macroStart))
    return Math.max(closest, Math.min(max, from * factor));
  const height = from * angleAt(aspect, from, macro) * factor;
  const wide = height / angleAt(aspect, macroStart, macro);
  if (wide >= macroStart) return Math.min(max, wide);
  if (height <= closest * angleAt(aspect, closest, macro)) return closest;
  let lo = closest,
    hi = macroStart;
  for (let i = 0; i < 26; i++) {
    const z = (lo + hi) * 0.5;
    if (z * angleAt(aspect, z, macro) < height) lo = z;
    else hi = z;
  }
  return (lo + hi) * 0.5;
}
export function lateralStep(z, step, angle, next) {
  return z * angle - (z + step) * next;
}
export function optics(
  aspect,
  distance,
  settings,
  elevationSin = 100.3 / stand,
  aboveWater = distance * elevationSin,
) {
  const tanHalf = angleAt(aspect, distance, settings.macro);
  const focal = sensor / (2 * angleAt(aspect, stand));
  // Along the water plane, 1/z = (sin(e) - rayY*cos(e)) / camera height.
  // Tilt towards the water partway. Lenses have limited mechanical travel.
  const up = Math.min(1, Math.max(0, elevationSin));
  // An orbit, zoom at the cursor or the boat rig may place the target
  // above/below the water. Use the actual height of the camera in that case.
  const waterSlope = Math.sqrt(1 - up * up) / Math.max(0.55, aboveWater);
  const automatic = settings.autoSwing ?? (settings.swing ?? 1.2) === 1.2;
  const opening = settings.tilt ?? 56;
  const small = automatic && opening ? miniature(settings, distance, up) : 0;
  const part = Math.min(1, small),
    beyond = Math.max(0, small - 1);
  const level = automatic
    ? Math.asin(
        Math.min(Math.sin(8.5 * degrees), (0.6 * waterSlope * focal) / mm),
      ) / degrees
    : settings.swing;
  // Tilted the other way, the lens leaves one band of the table in focus.
  const swing = level + (-5 - 3 * beyond - level) * part;
  const wide =
    opening + (Math.max(opening, 100) + 80 * beyond - opening) * part;
  // Positive tilt points DOWN. Upper rays cross a horizontal surface farther away.
  const gradient = (-mm * Math.sin(swing * degrees)) / focal;
  // Pick a physical stop for a usable slice through the centre. Allow a radius
  // of 0.05 mm at 22 percent of the frame height away on the reference plane.
  const unit = (focal * focal) / (2 * sensor * mm);
  const minimum = 3.2 * Math.max(1, stand / distance) ** 1.04;
  const need =
    (unit * Math.abs(waterSlope + gradient) * 2 * tanHalf * 0.22) /
    (slack * (1 - focal / (distance * mm)));
  const iris = settings.iris || Math.min(22, Math.max(minimum, need));
  return {
    tanHalf,
    focal,
    iris,
    swing,
    gradient,
    scale: (unit / iris) * (wide / 56),
    offset: (settings.focus ?? 0) * 0.005 * distance * 2 * tanHalf,
  };
}
