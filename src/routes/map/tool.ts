export const Tool = {
  Pan: 'pan',
  Brush: 'brush',
  Eraser: 'eraser',
  Wand: 'wand',
  Lasso: 'lasso',
  Polygon: 'polygon',
} as const

export type Tool = (typeof Tool)[keyof typeof Tool]

export type PaintTool = typeof Tool.Brush | typeof Tool.Eraser
