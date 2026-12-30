import { backgrounds } from './effectAssets.js';
import { canvasContext, compositeBackground, drawCover } from './effectsCompositor.js';

const assetRoot = `${import.meta.env.BASE_URL}mediapipe`;
export const effectsLoadError = 'Không tải được hiệu ứng. Camera đang dùng hình ảnh gốc.';
let vision;
const presetImages = new Map();

function preloadBackgrounds() {
  if (presetImages.size) return;
  for (const { url } of Object.values(backgrounds)) {
    const asset = new Image();
    asset.src = url;
    presetImages.set(url, asset);
  }
}

async function createSegmenter() {
  const sdk = await import('@mediapipe/tasks-vision');
  vision ??= sdk.FilesetResolver.forVisionTasks(`${assetRoot}/wasm`).catch((error) => {
    vision = null;
    throw error;
  });
  const files = await vision;
  return sdk.ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: `${assetRoot}/models/selfie_segmenter_landscape.tflite` },
    runningMode: 'VIDEO',
    outputCategoryMask: true,
    outputConfidenceMasks: false,
  });
}

export class EffectsProcessor {
  name = 'diichi-camera-effects';

  constructor(selection, onStatus) {
    this.selection = selection;
    this.onStatus = onStatus;
  }

  update(selection) {
    this.selection = selection;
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
    preloadBackgrounds();

    let segmenter;
    let segmenterRequested = false;
    let frameId;
    let active = true;
    let failed = false;
    let lastTime;
    let lastStart;
    let averageMs;
    let firstSegmentation = true;
    let hasBackgroundFrame = false;

    const fail = () => {
      if (!active || failed) return;
      failed = true;
      segmenter?.close();
      segmenter = null;
      this.onStatus(effectsLoadError, true);
    };

    const schedule = (callback) => video.requestVideoFrameCallback
      ? video.requestVideoFrameCallback(callback) : requestAnimationFrame(callback);
    const frame = () => {
      if (!active) return;
      frameId = schedule(frame);
      if (video.readyState < 2 || lastTime === video.currentTime) return;
      lastTime = video.currentTime;
      const started = performance.now();
      if (averageMs > 50 && started - lastStart < Math.min(2 * averageMs, 500)) return;
      lastStart = started;
      try {
        drawCover(input, video);
        const { background, customImage } = this.selection;
        if (failed || background === 'none') {
          output.drawImage(input.canvas, 0, 0);
          hasBackgroundFrame = false;
        } else {
          const preset = presetImages.get(backgrounds[background]?.url);
          if (preset?.complete && !preset.naturalWidth) throw new Error('Background image');
          const replacement = background === 'custom' ? customImage : preset?.complete ? preset : null;
          if (!segmenterRequested) {
            segmenterRequested = true;
            void createSegmenter().then((value) => {
              if (active && !failed) segmenter = value;
              else value.close();
            }).catch(fail);
          }
          if (!segmenter || (!replacement && !background.startsWith('blur-'))) {
            if (!hasBackgroundFrame) {
              // Che nền hoàn toàn trong lúc chờ model hoặc ảnh.
              compositeBackground(output, input.canvas, foreground, mask, null, 'blur-strong', null);
            }
            return;
          }
          segmenter.segmentForVideo(input.canvas, started, (result) =>
            compositeBackground(output, input.canvas, foreground, mask, result.categoryMask, background, replacement));
          hasBackgroundFrame = true;
          if (firstSegmentation) {
            firstSegmentation = false;
            return;
          }
        }
        const elapsed = performance.now() - started;
        averageMs = averageMs == null ? elapsed : 0.8 * averageMs + 0.2 * elapsed;
      } catch {
        fail();
        output.drawImage(input.canvas, 0, 0);
      }
    };
    this.release = () => {
      active = false;
      if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameId);
      else cancelAnimationFrame(frameId);
      segmenter?.close();
    };
    frameId = schedule(frame);
  }
}
