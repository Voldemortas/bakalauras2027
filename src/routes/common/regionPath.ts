export const regionPath = (path: string, region?: string | null) =>
  region ? `${path}/${encodeURIComponent(region)}` : path
