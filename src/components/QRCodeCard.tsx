"use client";

import React, { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Copy, Share2, Check } from 'lucide-react';

interface QRCodeCardProps {
  text: string;
  id: string;
}

export function QRCodeCard({ text, id }: QRCodeCardProps) {
  const [copied, setCopied] = useState(false);
  const canvasId = `qr-${id}`;
  const hiddenCanvasId = `qr-hidden-${id}`;

  const generateCompositeCanvas = (): HTMLCanvasElement | null => {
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
    const textY = padding + qrSize + (padding + textSpace) / 2 - 20; // Vertically center in the bottom area
    ctx.fillText(displayText, textX, textY);

    return finalCanvas;
  };

  const handleDownload = () => {
    const canvas = generateCompositeCanvas();
    if (canvas) {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.download = `qrcode-${id}.png`;
      a.href = url;
      a.click();
    }
  };

  const handleCopy = () => {
    const canvas = generateCompositeCanvas();
    if (canvas) {
      canvas.toBlob((blob) => {
        if (blob) {
          try {
            const item = new ClipboardItem({ 'image/png': blob });
            navigator.clipboard.write([item]).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            });
          } catch (err) {
            console.error("Clipboard copy failed:", err);
          }
        }
      });
    }
  };

  const handleShare = async () => {
    const canvas = generateCompositeCanvas();
    
    if (canvas && navigator.share && navigator.canShare) {
      canvas.toBlob(async (blob) => {
        if (blob) {
          const file = new File([blob], 'qrcode.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({
                title: 'QR Code',
                text: `QR Code for: ${text}`,
                files: [file]
              });
              return;
            } catch (err) {
              console.log('Share canceled or failed', err);
            }
          }
        }
        shareFallback();
      });
    } else {
      shareFallback();
    }
  };

  const shareFallback = () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="qr-card">
      <div className="qr-canvas-container">
        {/* Visible Canvas */}
        <QRCodeCanvas 
          id={canvasId}
          value={text} 
          size={200}
          bgColor={"#ffffff"}
          fgColor={"#000000"}
          level={"L"}
          includeMargin={false}
        />
        {/* Hidden High-Res Canvas */}
        <div style={{ display: 'none' }}>
          <QRCodeCanvas 
            id={hiddenCanvasId}
            value={text} 
            size={1024}
            bgColor={"#ffffff"}
            fgColor={"#000000"}
            level={"L"}
            includeMargin={false}
          />
        </div>
      </div>
      <div className="qr-text" title={text}>
        {text}
      </div>
      <div className="qr-actions">
        <button className="qr-action-btn" onClick={handleDownload} title="Download Image">
          <Download size={16} />
        </button>
        <button className={`qr-action-btn ${copied ? 'success' : ''}`} onClick={handleCopy} title="Copy Image">
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
        <button className="qr-action-btn" onClick={handleShare} title="Share to WhatsApp">
          <Share2 size={16} />
        </button>
      </div>
    </div>
  );
}
