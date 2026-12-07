import JsBarcode from 'jsbarcode';

export interface LabelItem {
  id: string;
  headerTitle: string;
  model: string;
  serialNo: string;
  power: string;
  lampPower: string;
  voltage: string;
  frequency: string;
}

export interface LabelGlobalConfig {
  logoDataUrl: string | null;
  barcodeValue: string;
  footerText: string;
}

export const B5_WIDTH = 2000;
export const B5_HEIGHT = 1408;

export const DEFAULT_HEADER_TITLE = 'TUDUNG HISAP (HOOD)';

export const DEFAULT_GLOBAL_CONFIG: LabelGlobalConfig = {
  logoDataUrl: null,
  barcodeValue: '8991456789019',
  footerText:
    'DIBUAT DI INDONESIA\nPRODUSEN : PT. MODENA FORMA INDONESIA\nJl. Raya Jakarta-Bogor KM. 47, Cibinong, Bogor, Jawa Barat',
};

export const createEmptyLabelItem = (idSuffix?: string): LabelItem => ({
  id: `label-${Date.now()}-${idSuffix ?? Math.random().toString(36).slice(2, 7)}`,
  headerTitle: DEFAULT_HEADER_TITLE,
  model: '',
  serialNo: '',
  power: '',
  lampPower: '',
  voltage: '',
  frequency: '',
});

/**
 * Parses comma-separated lines into label items.
 * Supports 7 columns:
 * JUDUL BANNER, MODEL, SERIAL NO., DAYA / POWER, DAYA LAMPU / LAMP POWER, TEGANGAN / VOLTAGE, FREKUENSI / FREQUENCY
 * Or 6 columns (uses default headerTitle):
 * MODEL, SERIAL NO., DAYA / POWER, DAYA LAMPU / LAMP POWER, TEGANGAN / VOLTAGE, FREKUENSI / FREQUENCY
 */
export const parseCommaSeparatedLabels = (input: string): LabelItem[] => {
  return input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line, index) => {
      const parts = line.split(',').map((part) => part.trim());
      const hasHeaderColumn = parts.length >= 7;
      const offset = hasHeaderColumn ? 1 : 0;
      return {
        id: `label-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
        headerTitle: hasHeaderColumn ? (parts[0] || DEFAULT_HEADER_TITLE) : DEFAULT_HEADER_TITLE,
        model: parts[0 + offset] ?? '',
        serialNo: parts[1 + offset] ?? '',
        power: parts[2 + offset] ?? '',
        lampPower: parts[3 + offset] ?? '',
        voltage: parts[4 + offset] ?? '',
        frequency: parts[5 + offset] ?? '',
      };
    });
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
};

const loadImage = (src: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
};

const drawFittedText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) => {
  let display = text;
  if (ctx.measureText(display).width > maxWidth) {
    while (display.length > 0 && ctx.measureText(`${display}...`).width > maxWidth) {
      display = display.slice(0, -1);
    }
    display = `${display}...`;
  }
  ctx.fillText(display, x, y);
};

const renderBarcodeCanvas = (value: string): HTMLCanvasElement | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const barcodeCanvas = document.createElement('canvas');
  const isEanCandidate = /^\d{12,13}$/.test(trimmed);

  const options = {
    background: '#ffffff',
    lineColor: '#000000',
    width: 4,
    height: 120,
    fontSize: 32,
    fontOptions: 'bold',
    margin: 10,
    displayValue: true,
  };

  if (isEanCandidate) {
    try {
      JsBarcode(barcodeCanvas, trimmed, { ...options, format: 'EAN13' });
      return barcodeCanvas;
    } catch {
      // Fallback to CODE128 if check digit is invalid for EAN-13
    }
  }

  try {
    JsBarcode(barcodeCanvas, trimmed, { ...options, format: 'CODE128' });
    return barcodeCanvas;
  } catch {
    return null;
  }
};

/**
 * Generates a high-resolution B5 Landscape (2000 x 1408 px) label canvas.
 */
export const generateLabelCanvas = async (
  config: LabelGlobalConfig,
  item: LabelItem,
  qrCanvas: HTMLCanvasElement | null
): Promise<HTMLCanvasElement | null> => {
  const canvas = document.createElement('canvas');
  canvas.width = B5_WIDTH;
  canvas.height = B5_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // White background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, B5_WIDTH, B5_HEIGHT);

  // 1. Top Logo (centered)
  if (config.logoDataUrl) {
    try {
      const logoImg = await loadImage(config.logoDataUrl);
      const maxLogoW = 680;
      const maxLogoH = 124;
      const scale = Math.min(maxLogoW / logoImg.width, maxLogoH / logoImg.height, 1);
      const drawW = logoImg.width * scale;
      const drawH = logoImg.height * scale;
      const logoX = (B5_WIDTH - drawW) / 2;
      const logoY = 48 + (maxLogoH - drawH) / 2;
      ctx.drawImage(logoImg, logoX, logoY, drawW, drawH);
    } catch {
      // Ignore broken logo image
    }
  }

  // 2. Category Banner Bar
  const bannerX = 140;
  const bannerY = 194;
  const bannerW = B5_WIDTH - bannerX * 2;
  const bannerH = 74;

  ctx.fillStyle = '#000000';
  drawRoundedRect(ctx, bannerX, bannerY, bannerW, bannerH, 12);
  ctx.fill();

  const bannerText = (item.headerTitle || '').trim().toUpperCase();
  if (bannerText) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 38px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawFittedText(ctx, bannerText, B5_WIDTH / 2, bannerY + bannerH / 2 + 2, bannerW - 60);
  }

  // 3. Specifications Table (Left Column)
  const specRows: Array<[string, string]> = [
    ['MODEL', item.model],
    ['SERIAL NO.', item.serialNo],
    ['DAYA / POWER', item.power],
    ['DAYA LAMPU / LAMP POWER', item.lampPower],
    ['TEGANGAN / VOLTAGE', item.voltage],
    ['FREKUENSI / FREQUENCY', item.frequency],
  ];

  const labelX = 160;
  const colonX = 815;
  const valueX = 852;
  const valueMaxW = 470;
  const startY = 365;
  const rowStep = 76;

  ctx.fillStyle = '#111111';
  ctx.font = '700 30px Inter, Arial, sans-serif';
  ctx.textBaseline = 'middle';

  specRows.forEach(([label, val], index) => {
    const y = startY + index * rowStep;
    ctx.textAlign = 'left';
    ctx.fillText(label, labelX, y);
    ctx.fillText(':', colonX, y);
    drawFittedText(ctx, val || '-', valueX, y, valueMaxW);
  });

  // 4. QR Code (Right Column, generated from SERIAL NO.)
  const qrSize = 445;
  const qrX = 1365;
  const qrY = 345;

  if (qrCanvas && item.serialNo.trim().length > 0) {
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
  } else {
    ctx.save();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(qrX, qrY, qrSize, qrSize);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 24px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('QR SERIAL NO.', qrX + qrSize / 2, qrY + qrSize / 2);
    ctx.restore();
  }

  // 5. 1D Barcode (Centered below specs)
  if (config.barcodeValue.trim().length > 0) {
    const barcodeCanvas = renderBarcodeCanvas(config.barcodeValue);
    if (barcodeCanvas) {
      const targetMaxW = 580;
      const targetMaxH = 195;
      const scale = Math.min(targetMaxW / barcodeCanvas.width, targetMaxH / barcodeCanvas.height);
      const drawW = barcodeCanvas.width * scale;
      const drawH = barcodeCanvas.height * scale;
      const bx = (B5_WIDTH - drawW) / 2;
      const by = 895;
      ctx.drawImage(barcodeCanvas, bx, by, drawW, drawH);
    }
  }

  // 6. Footer Text (Bottom-left)
  const footerLines = config.footerText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (footerLines.length > 0) {
    ctx.fillStyle = '#111111';
    ctx.font = '700 22px Inter, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const footerStartY = 1205;
    const footerLineHeight = 36;
    footerLines.slice(0, 4).forEach((line, idx) => {
      drawFittedText(ctx, line, 160, footerStartY + idx * footerLineHeight, B5_WIDTH - 320);
    });
  }

  return canvas;
};
