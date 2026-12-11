import { backgrounds, stickers } from './effectAssets.js';
import { canvasContext, compositeBackground, drawCover, drawFace } from './effectsCompositor.js';

const assetRoot = `${import.meta.env.BASE_URL}mediapipe`;
const levels = [
  '',
  'Thiết bị xử lý chậm. Đã tắt trang điểm.',
  'Thiết bị xử lý chậm. Chỉ giữ nền mờ.',
  'Thiết bị xử lý chậm. Đã tắt hiệu ứng camera.',
];
export const effectsLoadError = 'Không tải được hiệu ứng. Camera đang dùng hình ảnh gốc.';
let vision;

async function createTask(kind) {
  const sdk = await import('@mediapipe/tasks-vision');
  vision ??= sdk.FilesetResolver.forVisionTasks(`${assetRoot}/wasm`).catch((error) => {
    vision = null;
    throw error;
  });
  const files = await vision;
  const options = (name) => ({
    baseOptions: { modelAssetPath: `${assetRoot}/models/${name}` },
    runningMode: 'VIDEO',
  });
  if (kind === 'segmenter') return sdk.ImageSegmenter.createFromOptions(files, {
    ...options('selfie_segmenter_landscape.tflite'),
    outputCategoryMask: true,
    outputConfidenceMasks: false,
  });
  return sdk.FaceLandmarker.createFromOptions(files, { ...options('face_landmarker.task'), numFaces: 1 });
}

export function effectiveEffects(selection, level) {
  if (level === 3) return { background: 'none', makeup: 0, sticker: '' };
  if (level === 2) return { background: 'blur-light', makeup: 0, sticker: '' };
  return { ...selection, makeup: level === 1 ? 0 : selection.makeup };
}

export function createPerformanceMonitor(onDegrade) {
  let slowSince = null;
  return (started, duration, level, { background, makeup, sticker }) => {
    if (duration <= 50 || level === 3 || (!makeup && !sticker && background === 'none')) {
      slowSince = null;
      return;
    }
    slowSince ??= started;
    if (started + duration - slowSince < 3000) return;
    slowSince = null;
    onDegrade(makeup && sticker ? 1 : makeup || sticker || (level < 2 && !background.startsWith('blur-')) ? 2 : 3);
  };
}

export class EffectsProcessor {
  name = 'diichi-camera-effects';

  constructor(selection, onStatus) {
    this.selection = selection;
    this.onStatus = onStatus;
  }

  update(selection) {
    this.selection = selection;
    this.resetPerformance?.();
  }

  init({ element }) {
    try {
      this.renderStream(element);
    } catch {
      this.destroy();
      this.onStatus(effectsLoadError, true);
    }
  }

  restart(options) {
    this.destroy();
    this.init(options);
  }

  destroy() {
    this.release?.();
    this.release = null;
    this.resetPerformance = null;
    this.processedTrack?.stop();
    this.processedTrack = undefined;
  }

  renderStream(video) {
    const output = canvasContext();
    const input = canvasContext();
    const foreground = canvasContext();
    const mask = canvasContext(1, 1);
    this.processedTrack = output.canvas.captureStream(30).getVideoTracks()[0];
    if (!this.processedTrack) throw new Error('Canvas capture');

    const tasks = new Map();
    const images = new Map();
    let frameId;
    let active = true;
    let failed = false;
    let lastTime;
    let previousFrame;
    let level = 0;
    const degrade = (next) => {
      level = next;
      this.onStatus(levels[level], level === 3);
    };
    let monitor = createPerformanceMonitor(degrade);
    this.resetPerformance = () => {
      monitor = createPerformanceMonitor(degrade);
      if (level && !failed) degrade(0);
    };

    const fail = () => {
      if (!active || failed) return;
      failed = true;
      for (const item of tasks.values()) item.value?.close();
      tasks.clear();
      this.onStatus(effectsLoadError, true);
    };

    function task(kind) {
      if (!tasks.has(kind)) {
        const entry = {};
        tasks.set(kind, entry);
        void createTask(kind).then((value) => {
          if (active && !failed) entry.value = value;
          else value.close();
        }).catch(fail);
      }
      return tasks.get(kind)?.value;
    }

    function image(url) {
      if (!url) return null;
      if (!images.has(url)) {
        const asset = new Image();
        asset.src = url;
        asset.onerror = fail;
        images.set(url, asset);
      }
      const asset = images.get(url);
      return asset.complete && asset.naturalWidth > 0 ? asset : null;
    }

    const schedule = (callback) => video.requestVideoFrameCallback
      ? video.requestVideoFrameCallback(callback) : requestAnimationFrame(callback);
    const frame = () => {
      if (!active) return;
      frameId = schedule(frame);
      if (video.readyState < 2 || lastTime === video.currentTime) return;
      lastTime = video.currentTime;
      const started = performance.now();
      const interval = started - previousFrame;
      previousFrame = started;
      const config = effectiveEffects(this.selection, failed ? 3 : level);
      try {
        drawCover(input, video);
        const { background, customImage, makeup, sticker } = config;
        if (background === 'none') output.drawImage(input.canvas, 0, 0);
        else {
          const replacement = background === 'custom' ? customImage : image(backgrounds[background]?.url);
          const segmenter = task('segmenter');
          if (!segmenter || (!replacement && !background.startsWith('blur-'))) {
            // Che nền hoàn toàn trong lúc chờ model hoặc ảnh.
            compositeBackground(output, input.canvas, foreground, mask, null, 'blur-strong', null);
          } else {
            segmenter.segmentForVideo(input.canvas, started, (result) =>
              compositeBackground(output, input.canvas, foreground, mask, result.categoryMask, background, replacement));
          }
        }
        if (makeup || sticker) {
          const face = task('landmarker')?.detectForVideo(input.canvas, started).faceLandmarks[0];
          if (face) drawFace(output, input.canvas, face, makeup, stickers[sticker], image(stickers[sticker]?.url));
        }
        const elapsed = performance.now() - started;
        monitor(started, Math.max(elapsed, interval < 350 ? interval : 0), level, config);
      } catch {
        fail();
        output.drawImage(input.canvas, 0, 0);
      }
    };
    this.release = () => {
      active = false;
      if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameId);
      else cancelAnimationFrame(frameId);
      for (const item of tasks.values()) item.value?.close();
      for (const asset of images.values()) asset.onerror = null;
    };
    frameId = schedule(frame);
  }
}
