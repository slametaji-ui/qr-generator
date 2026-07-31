"use client";

import React, { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Copy, Share2, Check } from 'lucide-react';
import { generateCompositeCanvas } from '@/utils/qr-utils';

interface QRCodeCardProps {
  text: string;
  id: string;
  selected?: boolean;
  onSelect?: (id: string) => void;
}

export function QRCodeCard({ text, id, selected = false, onSelect }: QRCodeCardProps) {
  const [copied, setCopied] = useState(false);
  const canvasId = `qr-${id}`;
  const hiddenCanvasId = `qr-hidden-${id}`;

  const handleDownload = () => {
    const canvas = generateCompositeCanvas(hiddenCanvasId, text);
    if (canvas) {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.download = `qrcode-${id}.png`;
      a.href = url;
      a.click();
    }
  };

  const handleCopy = () => {
    const canvas = generateCompositeCanvas(hiddenCanvasId, text);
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
    const canvas = generateCompositeCanvas(hiddenCanvasId, text);
    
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
    <div className={`qr-card ${selected ? 'selected' : ''}`} onClick={() => onSelect && onSelect(id)}>
      {onSelect && (
        <div className="qr-select-checkbox">
          <input 
            type="checkbox" 
            checked={selected} 
            onChange={() => {}} // handled by parent onClick
            onClick={(e) => e.stopPropagation()} // Let the card click handle it or just keep simple
          />
        </div>
      )}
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
      <div className="qr-actions" onClick={(e) => e.stopPropagation()}>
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
