export const WIDTH = 10000

export function containRect(width, height, videoWidth, videoHeight) {
  if (!(width && height && videoWidth && videoHeight)) return null
  const scale = Math.min(width / videoWidth, height / videoHeight)
  const w = videoWidth * scale
  const h = videoHeight * scale
  return { left: (width - w) / 2, top: (height - h) / 2, width: w, height: h }
}

export function normalizePoint(rect, clientX, clientY) {
  const scale = WIDTH / rect.width
  const clamp = (value, max) => Math.round(Math.max(0, Math.min(value, max)) * scale + 1e-9)
  return [clamp(clientX - rect.left, rect.width), clamp(clientY - rect.top, rect.height)]
}

export const isEditable = (node) =>
  node instanceof HTMLElement && (node.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(node.tagName))
