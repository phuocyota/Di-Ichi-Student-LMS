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
