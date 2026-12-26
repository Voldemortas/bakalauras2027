const MAX_HEIGHT_VH_AT_FULL_SIZE = 70

export function zoomedSize(zoom: number) {
  return {
    width: `${zoom * 100}%`,
    maxHeight: `${zoom * MAX_HEIGHT_VH_AT_FULL_SIZE}vh`,
  }
}
