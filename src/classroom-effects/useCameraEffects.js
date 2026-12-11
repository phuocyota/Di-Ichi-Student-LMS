import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { cameraEffectsSupported, effectsEnabled } from './capability.js';
import { customBackground, decodeBackground, defaultEffects, getEffectsUserId, loadEffects, saveEffects } from './effectsPreferences.js';
import { EffectsProcessor, effectsLoadError } from './effectsProcessor.js';

export function useEffectsPreferences() {
  const [userId] = useState(getEffectsUserId);
  const [selection, setSelection] = useState(() => loadEffects(userId));
  const [customImage, setCustomImage] = useState(null);
  const changedImage = useRef(false);
  useEffect(() => {
    saveEffects(userId, selection);
  }, [selection, userId]);
  useEffect(() => {
    if (!effectsEnabled) return;
    let active = true;
    void customBackground(userId).then((blob) => blob && decodeBackground(blob)).then((image) => {
      if (active && image && !changedImage.current) setCustomImage(image);
    }).catch(() => {});
    return () => { active = false; };
  }, [userId]);

  const update = useCallback((patch) => setSelection((previous) => ({ ...previous, ...patch })), []);
  const chooseCustom = async (file) => {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024)
      throw new Error('Chọn ảnh PNG, JPG hoặc WebP tối đa 10 MB.');
    const image = await decodeBackground(file).catch(() => {
      throw new Error('Không đọc được ảnh đã chọn.');
    });
    changedImage.current = true;
    setCustomImage(image);
    update({ background: 'custom' });
    try {
      if (await customBackground(userId, file) === null)
        return 'Ảnh nền được dùng trong phiên này. Trình duyệt không lưu được ảnh.';
    } catch {
      return 'Ảnh nền được dùng trong phiên này. Trình duyệt không lưu được ảnh.';
    }
    return '';
  };

  return { selection, customImage, update, chooseCustom };
}

export function useCameraEffects({ preferences, track, preview = false, faceAllowed = true, faceDenied = false }) {
  const [supported] = useState(cameraEffectsSupported);
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);
  const { selection, customImage, update } = preferences ?? {};
  const { background, makeup, sticker } = selection ?? defaultEffects;
  const config = useMemo(() => ({
    background,
    customImage,
    makeup: faceAllowed ? makeup / 100 : 0,
    sticker: faceAllowed ? sticker : '',
  }), [background, customImage, faceAllowed, makeup, sticker]);
  const active = Boolean(preferences && supported && !failed && (config.background !== 'none' || config.makeup || config.sticker));
  const latest = useRef(config);
  const processor = useRef(null);
  const trackWork = useRef(new WeakMap());
  const report = useCallback((message, unavailable = false) => {
    setStatus(message);
    if (unavailable) setFailed(true);
  }, []);
  const previewProcessor = useMemo(() => preview && supported
    ? new EffectsProcessor(latest.current, report) : undefined, [preview, report, supported]);

  useLayoutEffect(() => {
    latest.current = config;
    previewProcessor?.update(config);
    processor.current?.update(config);
  }, [config, previewProcessor]);

  useEffect(() => {
    if (faceDenied && (makeup || sticker)) update({ makeup: 0, sticker: '' });
  }, [faceDenied, makeup, sticker, update]);

  useEffect(() => {
    if (!track || !active) return;
    let mounted = true;
    const effect = new EffectsProcessor(latest.current, (...args) => {
      if (mounted) report(...args);
    });
    processor.current = effect;
    const queue = (operation) => {
      const previous = trackWork.current.get(track) ?? Promise.resolve();
      trackWork.current.set(track, previous.then(operation).catch(() => {
        effect.destroy();
        if (mounted) report(effectsLoadError, true);
      }));
    };
    queue(() => {
      if (mounted) return track.setProcessor(effect);
    });
    return () => {
      mounted = false;
      processor.current = null;
      queue(() => {
        if (track.getProcessor() === effect) return track.stopProcessor();
        effect.destroy();
      });
    };
  }, [active, report, track]);

  return {
    supported: supported && !failed,
    status: status || (!supported ? 'Trình duyệt hoặc thiết bị này không hỗ trợ hiệu ứng camera.' : ''),
    previewProcessor: failed ? undefined : previewProcessor,
  };
}
