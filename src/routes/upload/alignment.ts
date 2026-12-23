import type {AlignmentPoint, MapTransform} from './useUpload.tsx'

export function updateTransformFromPoints(
  alignmentPoints: AlignmentPoint[],
  fallback: MapTransform
): MapTransform {
  const pairs = alignmentPoints.filter(
    (p): p is AlignmentPoint & {overlay: {x: number; y: number}} => !!p.overlay
  )
  if (pairs.length < 2) return fallback

  // Least-squares affine fit: overlay = A * base + t
  const n = pairs.length
  let sx = 0,
    sy = 0,
    sx2 = 0,
    sy2 = 0,
    sxy = 0,
    sox = 0,
    soy = 0,
    soxx = 0,
    soxy = 0,
    soyx = 0,
    soyy = 0
  for (const p of pairs) {
    const bx = p.base.x
    const by = p.base.y
    const ox = p.overlay.x
    const oy = p.overlay.y
    sx += bx
    sy += by
    sx2 += bx * bx
    sy2 += by * by
    sxy += bx * by
    sox += ox
    soy += oy
    soxx += ox * bx
    soxy += ox * by
    soyx += oy * bx
    soyy += oy * by
  }
  const det =
    n * (sx2 * sy2 - sxy * sxy) -
    sx * (sx * sy2 - sxy * sy) +
    sy * (sx * sxy - sx2 * sy)
  if (Math.abs(det) < 1e-8) return fallback
  const solve = (r1: number, r2: number, r3: number) => {
    const detT =
      r1 * (sx2 * sy2 - sxy * sxy) -
      sx * (r2 * sy2 - sxy * r3) +
      sy * (r2 * sxy - sx2 * r3)
    const detA =
      n * (r2 * sy2 - sxy * r3) -
      r1 * (sx * sy2 - sxy * sy) +
      sy * (sx * r3 - r2 * sy)
    const detB =
      n * (sx2 * r3 - r2 * sxy) -
      sx * (sx * r3 - r2 * sy) +
      r1 * (sx * sxy - sx2 * sy)
    return {t: detT / det, a: detA / det, b: detB / det}
  }
  const x = solve(sox, soxx, soxy)
  const y = solve(soy, soyx, soyy)

  const scaleX = Math.sqrt(x.a * x.a + y.a * y.a)
  const scaleY = Math.sqrt(x.b * x.b + y.b * y.b)
  const rotation = (Math.atan2(y.a, x.a) * 180) / Math.PI

  return {
    xOffset: Number(x.t.toFixed(3)),
    yOffset: Number(y.t.toFixed(3)),
    scaleX: Number(scaleX.toFixed(6)),
    scaleY: Number(scaleY.toFixed(6)),
    rotation: Number(rotation.toFixed(4)),
  }
}
