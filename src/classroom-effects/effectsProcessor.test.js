import { afterEach, expect, it, vi } from 'vitest';
import { backgrounds } from './effectAssets.js';
import { canvasContext, compositeBackground } from './effectsCompositor.js';
import { EffectsProcessor } from './effectsProcessor.js';

vi.mock('./effectsCompositor.js', () => ({
  canvasContext: vi.fn(() => ({
    canvas: { captureStream: () => ({ getVideoTracks: () => [{ stop: vi.fn() }] }) },
    drawImage: vi.fn(),
  })),
  compositeBackground: vi.fn(),
  drawCover: vi.fn(),
}));

const categoryMask = {};
const segmentForVideo = vi.fn((_canvas, _started, callback) => callback({ categoryMask }));
vi.mock('@mediapipe/tasks-vision', () => ({
  FilesetResolver: { forVisionTasks: async () => ({}) },
  ImageSegmenter: { createFromOptions: async () => ({
    segmentForVideo,
    close: vi.fn(),
  }) },
}));

afterEach(() => {
  segmentForVideo.mockReset();
  vi.clearAllMocks();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function startProcessor(background) {
  const onStatus = vi.fn();
  const processor = new EffectsProcessor({ background }, onStatus);
  let callback;
  const video = {
    readyState: 2,
    currentTime: 0,
    requestVideoFrameCallback: (next) => { callback = next; },
    cancelVideoFrameCallback: vi.fn(),
  };
  processor.init({ element: video });
  return {
    processor,
    onStatus,
    frame: () => {
      video.currentTime++;
      callback();
    },
  };
}

it('preloads presets once and holds the composited frame while the next background loads', async () => {
  const images = new Map();
  vi.stubGlobal('Image', class {
    complete = false;
    naturalWidth = 0;
    set src(url) { images.set(url, this); }
  });
  const preview = startProcessor('garden');
  const preloaded = new Map(images);
  const published = startProcessor('none');
  try {
    expect([...images.keys()]).toEqual(Object.values(backgrounds).map(({ url }) => url));
    for (const [url, image] of preloaded) expect(images.get(url)).toBe(image);
    const output = canvasContext.mock.results[0].value;
    const publishedOutput = canvasContext.mock.results[4].value;
    const garden = images.get(backgrounds.garden.url);
    Object.assign(garden, { complete: true, naturalWidth: 640 });

    preview.frame();
    expect(compositeBackground).toHaveBeenLastCalledWith(output, expect.anything(), expect.anything(), expect.anything(),
      null, 'blur-strong', null);
    preview.frame();
    expect(compositeBackground).toHaveBeenCalledTimes(2);
    expect(compositeBackground).toHaveBeenLastCalledWith(output, expect.anything(), expect.anything(), expect.anything(),
      null, 'blur-strong', null);
    await vi.waitFor(() => {
      preview.frame();
      expect(preview.onStatus).not.toHaveBeenCalled();
      expect(compositeBackground).toHaveBeenLastCalledWith(output, expect.anything(), expect.anything(), expect.anything(),
        categoryMask, 'garden', garden);
    });
    preview.processor.update({ background: 'hills' });
    compositeBackground.mockClear();
    preview.frame();
    expect(compositeBackground).not.toHaveBeenCalled();
    expect(output.drawImage).not.toHaveBeenCalled();

    const hills = images.get(backgrounds.hills.url);
    Object.assign(hills, { complete: true, naturalWidth: 640 });
    preview.frame();
    expect(compositeBackground).toHaveBeenLastCalledWith(output, expect.anything(), expect.anything(), expect.anything(),
      categoryMask, 'hills', hills);

    published.frame();
    expect(publishedOutput.drawImage).toHaveBeenCalledOnce();
    published.processor.update({ background: 'garden' });
    published.frame();
    expect(compositeBackground).toHaveBeenLastCalledWith(publishedOutput, expect.anything(), expect.anything(), expect.anything(),
      null, 'blur-strong', null);
  } finally {
    preview.processor.destroy();
    published.processor.destroy();
  }
});

async function timedCamera(duration) {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  segmentForVideo.mockImplementation((_canvas, _started, callback) => {
    now += duration;
    callback({ categoryMask });
  });
  const camera = startProcessor('custom');
  const customImage = {};
  camera.processor.update({ background: 'custom', customImage });
  camera.frame();
  await vi.dynamicImportSettled();
  compositeBackground.mockClear();
  return {
    ...camera,
    customImage,
    output: canvasContext.mock.results[0].value,
    deliver(count, interval, cost = duration) {
      duration = cost;
      const start = now;
      for (let index = 1; index <= count; index++) {
        now = start + index * interval;
        camera.frame();
      }
    },
  };
}

it('composites every frame for over 10 seconds at 15 fps with fast processing', async () => {
  const camera = await timedCamera(5);
  try {
    camera.deliver(160, 67);
    expect(compositeBackground).toHaveBeenCalledTimes(160);
    for (const args of compositeBackground.mock.calls)
      expect(args.slice(4)).toEqual([categoryMask, 'custom', camera.customImage]);
    expect(camera.output.drawImage).not.toHaveBeenCalled();
    expect(camera.onStatus).not.toHaveBeenCalled();
  } finally {
    camera.processor.destroy();
  }
});

it('processes every frame at 30 fps after a slow first segmentation', async () => {
  const camera = await timedCamera(400);
  try {
    camera.deliver(1, 1000 / 30);
    expect(segmentForVideo).toHaveBeenCalledOnce();
    compositeBackground.mockClear();
    camera.deliver(30, 1000 / 30, 5);
    expect(segmentForVideo).toHaveBeenCalledTimes(31);
    expect(compositeBackground).toHaveBeenCalledTimes(30);
  } finally {
    camera.processor.destroy();
  }
});

it('skips frames during sustained slow processing, keeps the image and recovers full rate', async () => {
  const camera = await timedCamera(60);
  try {
    camera.deliver(1, 67);
    segmentForVideo.mockClear();
    compositeBackground.mockClear();
    camera.deliver(160, 67);
    expect(segmentForVideo).toHaveBeenCalledTimes(80);
    expect(compositeBackground).toHaveBeenCalledTimes(80);
    for (const args of compositeBackground.mock.calls)
      expect(args.slice(4)).toEqual([categoryMask, 'custom', camera.customImage]);

    const nextImage = { width: 640 };
    camera.processor.update({ background: 'custom', customImage: nextImage });
    camera.deliver(1, 67);
    expect(compositeBackground).toHaveBeenCalledTimes(81);
    expect(compositeBackground.mock.lastCall[6]).toBe(nextImage);

    camera.deliver(10, 67, 5);
    compositeBackground.mockClear();
    camera.deliver(30, 33, 5);
    expect(compositeBackground).toHaveBeenCalledTimes(30);
    for (const args of compositeBackground.mock.calls)
      expect(args.slice(4)).toEqual([categoryMask, 'custom', nextImage]);
    expect(camera.output.drawImage).not.toHaveBeenCalled();
    expect(camera.onStatus).not.toHaveBeenCalled();
  } finally {
    camera.processor.destroy();
  }
});

it('caps the interval between processed frame starts at 500 ms', async () => {
  const camera = await timedCamera(300);
  try {
    camera.deliver(1, 100);
    camera.deliver(6, 100);
    expect(segmentForVideo.mock.calls.map(([, started]) => started)).toEqual([100, 500, 1000]);
    expect(camera.output.drawImage).not.toHaveBeenCalled();
    expect(camera.onStatus).not.toHaveBeenCalled();
  } finally {
    camera.processor.destroy();
  }
});
