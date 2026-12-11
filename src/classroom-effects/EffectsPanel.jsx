import React, { useState } from 'react';
import { backgrounds, stickers } from './effectAssets.js';

export function EffectsPanel({ preferences, effects, faceAllowed = true }) {
  const { selection, customImage, update, chooseCustom } = preferences;
  const [fileStatus, setFileStatus] = useState('');
  const [loading, setLoading] = useState(false);
  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setLoading(true);
    try {
      setFileStatus(await chooseCustom(file));
    } catch (error) {
      setFileStatus(error.message);
    } finally {
      setLoading(false);
    }
  }
  return <section className="live-effects-panel" aria-label="Hiệu ứng camera">
    <fieldset disabled={!effects.supported || loading}>
      <label>
        Hình nền
        <select value={selection.background} onChange={(event) => update({ background: event.target.value })}>
          <option value="none">Không dùng nền</option>
          <option value="blur-light">Làm mờ nhẹ</option>
          <option value="blur-strong">Làm mờ mạnh</option>
          {Object.entries(backgrounds).map(([id, { title }]) => <option key={id} value={id}>{title}</option>)}
          {(customImage || selection.background === 'custom') && <option value="custom">Ảnh của bạn</option>}
        </select>
      </label>
      <label>Chọn ảnh nền từ thiết bị<input type="file" accept="image/png,image/jpeg,image/webp" onChange={upload} /></label>
      {faceAllowed && <>
        <label>
          Nhãn dán
          <select value={selection.sticker} onChange={(event) => update({ sticker: event.target.value })}>
            <option value="">Không dùng nhãn dán</option>
            {Object.entries(stickers).map(([id, { title }]) => <option key={id} value={id}>{title}</option>)}
          </select>
        </label>
        <label>
          Mức trang điểm ({selection.makeup}%)
          <input type="range" min="0" max="100" value={selection.makeup} onChange={(event) => update({ makeup: Number(event.target.value) })} />
        </label>
      </>}
    </fieldset>
    {loading && <p role="status">Đang đọc ảnh nền…</p>}
    {fileStatus && <p role="status">{fileStatus}</p>}
    {effects.status && <p role="status">{effects.status}</p>}
  </section>;
}
