export const generateCompositeCanvas = (hiddenCanvasId: string, text: string): HTMLCanvasElement | null => {
  const qrCanvas = document.getElementById(hiddenCanvasId) as HTMLCanvasElement;
  if (!qrCanvas) return null;

  const qrSize = 1024;
  const padding = 64;
  const textSpace = 120;

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = qrSize + padding * 2;
  finalCanvas.height = qrSize + padding * 2 + textSpace;
  
  const ctx = finalCanvas.getContext('2d');
  if (!ctx) return null;

  // Background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height);

  // Draw QR Code
  ctx.drawImage(qrCanvas, padding, padding, qrSize, qrSize);

  // Draw Text
  ctx.fillStyle = '#000000';
  ctx.font = '500 40px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  let displayText = text;
  const maxTextWidth = finalCanvas.width - padding * 2;
  if (ctx.measureText(displayText).width > maxTextWidth) {
    while (displayText.length > 0 && ctx.measureText(displayText + '...').width > maxTextWidth) {
      displayText = displayText.slice(0, -1);
    }
    displayText += '...';
  }

  const textX = finalCanvas.width / 2;
  const textY = padding + qrSize + (padding + textSpace) / 2 - 20;
  ctx.fillText(displayText, textX, textY);

  return finalCanvas;
};
