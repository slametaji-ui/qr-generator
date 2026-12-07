"use client";

import React, { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, Copy, Share2, Check } from 'lucide-react';
import {
  B5_HEIGHT,
  B5_WIDTH,
  generateLabelCanvas,
  LabelGlobalConfig,
  LabelItem,
} from '@/utils/label-utils';

interface LabelCardProps {
  item: LabelItem;
  index: number;
  config: LabelGlobalConfig;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function LabelCard({
  item,
  index,
  config,
  selected,
  onSelect,
}: LabelCardProps) {
  const [copied, setCopied] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hiddenQrId = `label-qr-hidden-${item.id}`;

  useEffect(() => {
    let cancelled = false;

    const renderPreview = async () => {
      const qrCanvas = document.getElementById(hiddenQrId) as HTMLCanvasElement | null;
      const generated = await generateLabelCanvas(config, item, qrCanvas);
      if (cancelled || !generated || !previewCanvasRef.current) return;

      const preview = previewCanvasRef.current;
      preview.width = B5_WIDTH;
      preview.height = B5_HEIGHT;
      const ctx = preview.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, B5_WIDTH, B5_HEIGHT);
        ctx.drawImage(generated, 0, 0);
      }
    };

    const timer = setTimeout(renderPreview, 30);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [config, item, hiddenQrId]);

  const getSafeFilename = () => {
    const modelPart = (item.model || `label-${index + 1}`)
      .replace(/[^a-z0-9-_]/gi, '_')
      .slice(0, 24);
    const serialPart = (item.serialNo || '')
      .replace(/[^a-z0-9-_]/gi, '_')
      .slice(0, 24);
    return serialPart ? `label-${modelPart}-${serialPart}.png` : `label-${modelPart}.png`;
  };

  const buildFreshCanvas = async () => {
    const qrCanvas = document.getElementById(hiddenQrId) as HTMLCanvasElement | null;
    return generateLabelCanvas(config, item, qrCanvas);
  };

  const handleDownload = async () => {
    const canvas = await buildFreshCanvas();
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.download = getSafeFilename();
    a.href = url;
    a.click();
  };

  const handleCopy = async () => {
    const canvas = await buildFreshCanvas();
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      try {
        const clipboardItem = new ClipboardItem({ 'image/png': blob });
        navigator.clipboard.write([clipboardItem]).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        });
      } catch (err) {
        console.error('Clipboard copy failed:', err);
      }
    });
  };

  const shareFallback = () => {
    const summary = `Model: ${item.model || '-'}\nSerial No.: ${item.serialNo || '-'}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(summary)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleShare = async () => {
    const canvas = await buildFreshCanvas();
    if (canvas && navigator.share && navigator.canShare) {
      canvas.toBlob(async (blob) => {
        if (blob) {
          const file = new File([blob], getSafeFilename(), { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({
                title: `Label ${item.model || index + 1}`,
                text: `Label ${item.model} - ${item.serialNo}`,
                files: [file],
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

  return (
    <div
      className={`label-card ${selected ? 'selected' : ''}`}
      onClick={() => onSelect(item.id)}
    >
      <div className="qr-select-checkbox">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => {}}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(item.id);
          }}
        />
      </div>

      {/* Hidden high-res QR canvas for Serial No. */}
      <div style={{ display: 'none' }}>
        <QRCodeCanvas
          id={hiddenQrId}
          value={item.serialNo.trim() || ' '}
          size={512}
          bgColor="#ffffff"
          fgColor="#000000"
          level="M"
          includeMargin={false}
        />
      </div>

      <div className="label-preview-wrapper">
        <canvas ref={previewCanvasRef} className="label-preview-canvas" />
      </div>

      <div className="label-card-meta">
        <span className="label-card-title">
          #{index + 1} · {item.model || 'Tanpa Model'}
        </span>
        <span className="label-card-serial">
          SN: {item.serialNo || '-'}
        </span>
      </div>

      <div className="qr-actions" onClick={(e) => e.stopPropagation()}>
        <button className="qr-action-btn" onClick={handleDownload} title="Download Image (PNG)">
          <Download size={16} />
          <span>Download</span>
        </button>
        <button
          className={`qr-action-btn ${copied ? 'success' : ''}`}
          onClick={handleCopy}
          title="Copy Image"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
        <button className="qr-action-btn" onClick={handleShare} title="Share">
          <Share2 size={16} />
          <span>Share</span>
        </button>
      </div>
    </div>
  );
}
