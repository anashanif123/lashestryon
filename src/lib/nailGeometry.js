// Works out where each fingernail sits, from MediaPipe Hand Landmarker's 21 hand points.
//
// There is no nail model here: the nail is placed on the last bone of each finger
// (DIP joint -> fingertip, thumb: IP joint -> tip), and its size comes from that bone's length.
// Each finger also gets a "facing" value from the 3D points, so nails that point away from the
// camera (for example on a palm photo) are not painted.
//
// Points: wrist 0; thumb 1-4; index 5-8; middle 9-12; ring 13-16; pinky 17-20.

export const FINGERS = [
  { id: "thumb", base: 3, tip: 4, width: 0.72, start: 0.48, end: 1.1 },
  { id: "index", base: 7, tip: 8, width: 0.66, start: 0.62, end: 1.24 },
  { id: "middle", base: 11, tip: 12, width: 0.66, start: 0.62, end: 1.24 },
  { id: "ring", base: 15, tip: 16, width: 0.64, start: 0.62, end: 1.24 },
  { id: "pinky", base: 19, tip: 20, width: 0.61, start: 0.62, end: 1.24 },
];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => Math.hypot(a[0], a[1], a[2]) || 1;

/**
 * landmarks: one hand's 21 normalized points ({ x, y, z }); handedness: "Left" | "Right"
 * (MediaPipe's label); w, h: image size in pixels.
 * hand: index of the hand in the photo, used in each nail's key ("0-index").
 * Returns one nail per finger: { key, id, base: {x, y}, dir: {x, y}, length, width, facing }.
 * base = middle of the cuticle line; dir = unit vector toward the fingertip; length = cuticle to
 * the natural free edge; facing: 1 = nail faces the camera, 0 = nail is turned away.
 */
export function getNails(landmarks, handedness, w, h, hand = 0) {
  // z is on roughly the same scale as x (image width).
  const P = landmarks.map((p) => [p.x * w, p.y * h, p.z * w]);
  const s = handedness === "Left" ? 1 : -1;
  const across = sub(P[17], P[5]); // from the index knuckle to the pinky knuckle
  // Average space between neighbouring knuckles: a size for this hand.
  const knuckle = (norm(sub(P[9], P[5])) + norm(sub(P[13], P[9])) + norm(sub(P[17], P[13]))) / 3 || 1;

  return FINGERS.map((f) => {
    const B = P[f.base];
    const T = P[f.tip];
    const bone3d = norm(sub(T, B));
    const u3 = sub(T, B).map((v) => v / bone3d);

    // Normal of the nail (back of the last finger bone). z < 0 means toward the camera.
    let n;
    if (f.id === "thumb") n = cross(u3, sub(P[9], P[2]));
    else n = cross(u3, across);
    n = n.map((v) => (s * v) / norm(n));
    const dx = T[0] - B[0];
    const dy = T[1] - B[1];
    const bone2d = Math.hypot(dx, dy) || 1;
    // A fingertip pointing straight at the camera or tucked into a fist shows almost no nail.
    // (Its last bone then looks short, or the points bunch up.)
    const flat =
      Math.max(0, Math.min(1, (bone2d / bone3d - 0.45) / 0.2)) *
      Math.max(0, Math.min(1, (bone3d / knuckle - 0.55) / 0.25));
    // Fully painted when clearly facing the camera, faded out when turned to the side.
    const facingNormal = Math.max(0, Math.min(1, (-n[2] - 0.2) / 0.35));
    const facing = facingNormal * flat;
    const dir = { x: dx / bone2d, y: dy / bone2d };
    const base = { x: B[0] + dx * f.start, y: B[1] + dy * f.start };
    // MediaPipe's "tip" point sits near the middle of the nail, so the nail runs from about
    // 60% of the way from the last joint to well past that point (checked on test photos).
    const length = bone2d * (f.end - f.start);
    // Width from the 3D bone length, so a finger tilted toward the camera keeps a normal width.
    const width = bone3d * f.width;
    return { key: `${hand}-${f.id}`, hand, id: f.id, base, dir, length, width, facing, facingNormal, bone: bone2d };
  });
}
