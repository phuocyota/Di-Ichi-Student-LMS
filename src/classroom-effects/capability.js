export const effectsEnabled = import.meta.env.VITE_CLASSROOM_EFFECTS_ENABLED !== 'false';

export function cameraEffectsSupported() {
  if (!effectsEnabled || typeof WebAssembly === 'undefined' ||
      typeof HTMLCanvasElement === 'undefined' || !HTMLCanvasElement.prototype.captureStream ||
      typeof CanvasRenderingContext2D === 'undefined' || !('filter' in CanvasRenderingContext2D.prototype)) return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}
