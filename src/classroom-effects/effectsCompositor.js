export const frameWidth = 640;
export const frameHeight = 360;

export function canvasContext(width = frameWidth, height = frameHeight) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D');
  return context;
}

export function drawCover(context, source) {
  const width = source.videoWidth ?? source.naturalWidth ?? source.width;
  const height = source.videoHeight ?? source.naturalHeight ?? source.height;
  const scale = Math.max(frameWidth / width, frameHeight / height);
  const scaledWidth = width * scale;
  const scaledHeight = height * scale;
  context.drawImage(source, (frameWidth - scaledWidth) / 2, (frameHeight - scaledHeight) / 2, scaledWidth, scaledHeight);
}

export function compositeBackground(output, input, foreground, maskContext, mask, mode, image) {
  if (image) drawCover(output, image);
  else {
    output.save();
    output.filter = mode === 'blur-light' ? 'blur(7px)' : 'blur(16px)';
    output.drawImage(input, -24, -24, frameWidth + 48, frameHeight + 48);
    output.restore();
  }

  if (!mask) return;
  if (maskContext.canvas.width !== mask.width || maskContext.canvas.height !== mask.height) {
    maskContext.canvas.width = mask.width;
    maskContext.canvas.height = mask.height;
  }
  const pixels = mask.getAsUint8Array();
  const alpha = maskContext.createImageData(mask.width, mask.height);
  for (let index = 0; index < pixels.length; index++) alpha.data[index * 4 + 3] = pixels[index] === 1 ? 255 : 0;
  maskContext.putImageData(alpha, 0, 0);
  foreground.clearRect(0, 0, frameWidth, frameHeight);
  foreground.save();
  foreground.filter = 'blur(1px)';
  foreground.drawImage(maskContext.canvas, 0, 0, frameWidth, frameHeight);
  foreground.filter = 'none';
  foreground.globalCompositeOperation = 'source-in';
  foreground.drawImage(input, 0, 0);
  foreground.restore();
  output.drawImage(foreground.canvas, 0, 0);
}

const lipOutline = [61, 40, 37, 0, 267, 270, 291, 321, 314, 17, 84, 91];
const lipInner = [78, 82, 13, 312, 308, 317, 14, 87];
const point = (face, index) => [face[index].x * frameWidth, face[index].y * frameHeight];

function trace(context, face, indexes) {
  context.moveTo(...point(face, indexes[0]));
  for (const index of indexes.slice(1)) context.lineTo(...point(face, index));
  context.closePath();
}

export function drawFace(output, input, face, makeup, sticker, stickerImage) {
  const [leftX, leftY] = point(face, 234);
  const [rightX, rightY] = point(face, 454);
  const width = Math.hypot(rightX - leftX, rightY - leftY);
  const angle = Math.atan2(rightY - leftY, rightX - leftX);
  if (width < 8) return;

  if (makeup) {
    for (const index of [205, 425]) {
      const [x, y] = point(face, index);
      const radius = width * 0.15;
      output.save();
      output.beginPath();
      output.ellipse(x, y, radius, radius * 0.64, angle, 0, Math.PI * 2);
      output.clip();
      output.globalAlpha = 0.45 * makeup;
      output.filter = 'blur(2px)';
      output.drawImage(input, 0, 0);
      output.filter = 'none';
      const blush = output.createRadialGradient(x, y, 0, x, y, radius);
      blush.addColorStop(0, '#ec6387');
      blush.addColorStop(1, '#ec638700');
      output.fillStyle = blush;
      output.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
      output.restore();
    }
    output.save();
    output.globalAlpha = 0.35 * makeup;
    output.fillStyle = '#be4369';
    output.beginPath();
    trace(output, face, lipOutline);
    trace(output, face, lipInner);
    output.fill('evenodd');
    output.restore();
  }

  if (sticker && stickerImage) {
    const stickerWidth = sticker.width * width;
    const stickerHeight = stickerWidth * stickerImage.naturalHeight / stickerImage.naturalWidth;
    output.save();
    output.translate(...point(face, sticker.anchor));
    output.rotate(angle);
    output.drawImage(stickerImage, -stickerWidth / 2, sticker.offset * width - stickerHeight / 2, stickerWidth, stickerHeight);
    output.restore();
  }
}
