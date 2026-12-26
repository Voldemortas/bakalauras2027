const MAX_HEIGHT_VH_AT_FULL_SIZE = 70

export function zoomedSize(
  zoom: number,
  fullHeightVh = MAX_HEIGHT_VH_AT_FULL_SIZE
) {
  return {
    width: `${zoom * 100}%`,
    maxHeight: `${zoom * fullHeightVh}vh`,
  }
}
