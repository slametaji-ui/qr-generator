"use client";

import React, { useState, useMemo } from 'react';
import { QRCodeCard } from './QRCodeCard';
import { QrCode, Trash2, Download, Copy, Share2, CheckSquare, Square } from 'lucide-react';
import { generateCompositeCanvas } from '@/utils/qr-utils';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export function MainGenerator() {
  const [input, setInput] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isCopying, setIsCopying] = useState(false);

  const qrCodes = useMemo(() => {
    return input
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .map((text, index) => ({
        id: `${index}-${Date.now()}`,
        text
      }));
  }, [input]);

  const handleClear = () => {
    setInput('');
    setSelectedIds(new Set());
  };

  const handleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedIds.size === qrCodes.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(qrCodes.map(q => q.id)));
    }
  };

  const getSelectedItems = () => qrCodes.filter(q => selectedIds.has(q.id));

  // --- Bulk Actions ---

  const handleBulkDownload = async () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    if (items.length === 1) {
      // Just download one normally
      const canvas = generateCompositeCanvas(`qr-hidden-${items[0].id}`, items[0].text);
      if (canvas) {
        const url = canvas.toDataURL('image/png');
        saveAs(url, `qrcode-${items[0].id}.png`);
      }
      return;
    }

    // Download multiple as ZIP
    const zip = new JSZip();
    
    // We need to wait for all blobs
    const promises = items.map(item => {
      return new Promise<void>((resolve) => {
        const canvas = generateCompositeCanvas(`qr-hidden-${item.id}`, item.text);
        if (canvas) {
          canvas.toBlob((blob) => {
            if (blob) {
              // Create a safe filename
              const safeText = item.text.replace(/[^a-z0-9]/gi, '_').substring(0, 20);
              zip.file(`qrcode-${safeText}-${item.id}.png`, blob);
            }
            resolve();
          });
        } else {
          resolve();
        }
      });
    });

    await Promise.all(promises);
    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, 'qrcodes.zip');
  };

  const handleBulkCopy = async () => {
    const items = getSelectedItems();
    if (items.length === 0) return;
    setIsCopying(true);

    try {
      // Create a large canvas combining all selected QR codes
      const canvases = items.map(item => generateCompositeCanvas(`qr-hidden-${item.id}`, item.text)).filter(Boolean) as HTMLCanvasElement[];
      
      if (canvases.length > 0) {
        const columns = Math.min(canvases.length, 3); // max 3 columns
        const rows = Math.ceil(canvases.length / columns);
        
        const singleWidth = canvases[0].width;
        const singleHeight = canvases[0].height;
        const gap = 40;

        const combinedCanvas = document.createElement('canvas');
        combinedCanvas.width = columns * singleWidth + (columns - 1) * gap;
        combinedCanvas.height = rows * singleHeight + (rows - 1) * gap;

        const ctx = combinedCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, combinedCanvas.width, combinedCanvas.height);

          canvases.forEach((c, index) => {
            const col = index % columns;
            const row = Math.floor(index / columns);
            const x = col * (singleWidth + gap);
            const y = row * (singleHeight + gap);
            ctx.drawImage(c, x, y);
          });

          combinedCanvas.toBlob((blob) => {
            if (blob) {
              const clipboardItem = new ClipboardItem({ 'image/png': blob });
              navigator.clipboard.write([clipboardItem]).then(() => {
                setTimeout(() => setIsCopying(false), 2000);
              });
            }
          });
        }
      }
    } catch (err) {
      console.error("Bulk copy failed:", err);
      setIsCopying(false);
    }
  };

  const handleBulkShare = async () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    if (navigator.share && navigator.canShare) {
      const promises = items.map(item => {
        return new Promise<File | null>((resolve) => {
          const canvas = generateCompositeCanvas(`qr-hidden-${item.id}`, item.text);
          if (canvas) {
            canvas.toBlob((blob) => {
              if (blob) {
                const safeText = item.text.replace(/[^a-z0-9]/gi, '_').substring(0, 20);
                resolve(new File([blob], `qrcode-${safeText}.png`, { type: 'image/png' }));
              } else {
                resolve(null);
              }
            });
          } else {
            resolve(null);
          }
        });
      });

      const files = (await Promise.all(promises)).filter(Boolean) as File[];

      if (files.length > 0 && navigator.canShare({ files })) {
        try {
          await navigator.share({
            title: 'QR Codes',
            text: `Here are ${files.length} QR Codes`,
            files
          });
          return;
        } catch (err) {
          console.log('Share canceled or failed', err);
        }
      }
    }

    // Fallback if multiple share fails
    const textData = items.map(i => i.text).join('\n');
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent('Here are the QR Code Links:\n' + textData)}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <>
      <div className="input-group">
        <label className="input-label" htmlFor="qr-input">
          Enter Data (One per line for multiple QR Codes)
        </label>
        <textarea
          id="qr-input"
          className="textarea"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="https://example.com&#10;Text message&#10;Another link..."
        />
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
          {input.length > 0 && (
            <button className="btn btn-secondary" onClick={handleClear}>
              <Trash2 size={18} /> Clear
            </button>
          )}
          <button className="btn" onClick={() => {
            document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
          }}>
            <QrCode size={18} /> Generate ({qrCodes.length})
          </button>
        </div>
      </div>

      {qrCodes.length > 0 && (
        <div id="results">
          <div className="bulk-actions-bar">
            <div className="bulk-selection-info">
              <button className="btn-icon-text" onClick={handleSelectAll}>
                {selectedIds.size === qrCodes.length ? <CheckSquare size={18} /> : <Square size={18} />}
                Select All
              </button>
              <span className="selected-count">{selectedIds.size} selected</span>
            </div>
            
            <div className="bulk-actions">
              <button className="btn btn-secondary" onClick={handleBulkDownload} disabled={selectedIds.size === 0}>
                <Download size={16} /> Zip
              </button>
              <button className={`btn btn-secondary ${isCopying ? 'success' : ''}`} onClick={handleBulkCopy} disabled={selectedIds.size === 0}>
                {isCopying ? <CheckSquare size={16} /> : <Copy size={16} />} Merge & Copy
              </button>
              <button className="btn btn-secondary" onClick={handleBulkShare} disabled={selectedIds.size === 0}>
                <Share2 size={16} /> Share All
              </button>
            </div>
          </div>

          <div className="qr-grid">
            {qrCodes.map((item) => (
              <QRCodeCard 
                key={item.id} 
                id={item.id} 
                text={item.text} 
                selected={selectedIds.has(item.id)}
                onSelect={handleSelect}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
