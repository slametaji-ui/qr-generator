"use client";

import React, { useState } from 'react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import {
  Plus,
  Trash2,
  Upload,
  X,
  Download,
  Copy,
  Share2,
  CheckSquare,
  Square,
  FileSpreadsheet,
  CopyPlus,
} from 'lucide-react';
import {
  createEmptyLabelItem,
  DEFAULT_GLOBAL_CONFIG,
  generateLabelCanvas,
  LabelGlobalConfig,
  LabelItem,
  parseCommaSeparatedLabels,
} from '@/utils/label-utils';
import { LabelCard } from './LabelCard';

const INITIAL_LABELS: LabelItem[] = [
  {
    id: 'label-initial-1',
    headerTitle: 'TUDUNG HISAP (HOOD)',
    model: 'ES0151QCWH',
    serialNo: 'H063C1 0165 008 B6',
    power: '150W',
    lampPower: '220V~50Hz',
    voltage: '220V',
    frequency: '50Hz',
  },
];

export function LabelGenerator() {
  const [config, setConfig] = useState<LabelGlobalConfig>(DEFAULT_GLOBAL_CONFIG);
  const [commaInput, setCommaInput] = useState('');
  const [labels, setLabels] = useState<LabelItem[]>(INITIAL_LABELS);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(INITIAL_LABELS.map((l) => l.id))
  );
  const [isCopying, setIsCopying] = useState(false);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setConfig((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveLogo = () => {
    setConfig((prev) => ({ ...prev, logoDataUrl: null }));
  };

  const handleImportCommaText = () => {
    const parsed = parseCommaSeparatedLabels(commaInput);
    if (parsed.length === 0) return;

    setLabels((prev) => [...prev, ...parsed]);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      parsed.forEach((p) => next.add(p.id));
      return next;
    });
    setCommaInput('');
  };

  const handleAddLabel = () => {
    const newItem = createEmptyLabelItem();
    setLabels((prev) => [...prev, newItem]);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.add(newItem.id);
      return next;
    });
  };

  const handleDuplicateLabel = (item: LabelItem) => {
    const cloned: LabelItem = {
      ...item,
      id: createEmptyLabelItem().id,
    };
    setLabels((prev) => [...prev, cloned]);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.add(cloned.id);
      return next;
    });
  };

  const handleUpdateLabel = (
    id: string,
    field: keyof Omit<LabelItem, 'id'>,
    value: string
  ) => {
    setLabels((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveLabel = (id: string) => {
    setLabels((prev) => prev.filter((item) => item.id !== id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleClearAllLabels = () => {
    setLabels([]);
    setSelectedIds(new Set());
  };

  const handleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === labels.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(labels.map((l) => l.id)));
    }
  };

  const getSelectedItems = () => labels.filter((l) => selectedIds.has(l.id));

  const buildCanvasForItem = async (item: LabelItem) => {
    const qrCanvas = document.getElementById(
      `label-qr-hidden-${item.id}`
    ) as HTMLCanvasElement | null;
    return generateLabelCanvas(config, item, qrCanvas);
  };

  const handleBulkDownload = async () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    if (items.length === 1) {
      const canvas = await buildCanvasForItem(items[0]);
      if (canvas) {
        const modelPart = (items[0].model || 'label').replace(/[^a-z0-9-_]/gi, '_');
        saveAs(canvas.toDataURL('image/png'), `label-${modelPart}.png`);
      }
      return;
    }

    const zip = new JSZip();
    const promises = items.map(async (item, idx) => {
      const canvas = await buildCanvasForItem(item);
      if (!canvas) return;
      await new Promise<void>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) {
            const safeModel = (item.model || `label-${idx + 1}`)
              .replace(/[^a-z0-9-_]/gi, '_')
              .slice(0, 24);
            const safeSerial = (item.serialNo || `${idx + 1}`)
              .replace(/[^a-z0-9-_]/gi, '_')
              .slice(0, 24);
            zip.file(`label-${idx + 1}-${safeModel}-${safeSerial}.png`, blob);
          }
          resolve();
        });
      });
    });

    await Promise.all(promises);
    const content = await zip.generateAsync({ type: 'blob' });
    saveAs(content, 'labels-b5.zip');
  };

  const handleBulkCopy = async () => {
    const items = getSelectedItems();
    if (items.length === 0) return;
    setIsCopying(true);

    try {
      const canvases = (
        await Promise.all(items.map((item) => buildCanvasForItem(item)))
      ).filter(Boolean) as HTMLCanvasElement[];

      if (canvases.length > 0) {
        const columns = Math.min(canvases.length, 2);
        const rows = Math.ceil(canvases.length / columns);
        const singleWidth = canvases[0].width;
        const singleHeight = canvases[0].height;
        const gap = 48;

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
            ctx.drawImage(
              c,
              col * (singleWidth + gap),
              row * (singleHeight + gap)
            );
          });

          combinedCanvas.toBlob((blob) => {
            if (blob) {
              const clipboardItem = new ClipboardItem({ 'image/png': blob });
              navigator.clipboard.write([clipboardItem]).then(() => {
                setTimeout(() => setIsCopying(false), 2000);
              });
            } else {
              setIsCopying(false);
            }
          });
          return;
        }
      }
      setIsCopying(false);
    } catch (err) {
      console.error('Bulk copy failed:', err);
      setIsCopying(false);
    }
  };

  const handleBulkShare = async () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    if (navigator.share && navigator.canShare) {
      const files = (
        await Promise.all(
          items.map(async (item, idx) => {
            const canvas = await buildCanvasForItem(item);
            if (!canvas) return null;
            return new Promise<File | null>((resolve) => {
              canvas.toBlob((blob) => {
                if (!blob) return resolve(null);
                const safeModel = (item.model || `label-${idx + 1}`).replace(
                  /[^a-z0-9-_]/gi,
                  '_'
                );
                resolve(
                  new File([blob], `label-${safeModel}-${idx + 1}.png`, {
                    type: 'image/png',
                  })
                );
              });
            });
          })
        )
      ).filter(Boolean) as File[];

      if (files.length > 0 && navigator.canShare({ files })) {
        try {
          await navigator.share({
            title: 'Product Labels (B5)',
            text: `Here are ${files.length} Product Labels`,
            files,
          });
          return;
        } catch (err) {
          console.log('Share canceled or failed', err);
        }
      }
    }

    const textData = items
      .map((i, idx) => `${idx + 1}. ${i.model} - SN: ${i.serialNo}`)
      .join('\n');
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
      'Daftar Label Produk:\n' + textData
    )}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="label-generator-root">
      {/* 1. Global Template Settings */}
      <section className="input-group">
        <div className="section-header-row">
          <h3 className="section-title">Pengaturan Umum Label (B5 Landscape)</h3>
        </div>

        <div className="label-global-grid">
          {/* Logo Upload */}
          <div className="field-block">
            <label className="field-label">Logo Perusahaan</label>
            <div className="logo-upload-box">
              {config.logoDataUrl ? (
                <div className="logo-preview-row">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={config.logoDataUrl}
                    alt="Uploaded Logo"
                    className="logo-preview-thumb"
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleRemoveLogo}
                  >
                    <X size={15} /> Hapus Logo
                  </button>
                </div>
              ) : (
                <label className="upload-dropzone">
                  <Upload size={18} />
                  <span>Upload Logo (PNG / JPG / SVG)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    style={{ display: 'none' }}
                  />
                </label>
              )}
            </div>
          </div>

          {/* Barcode Value */}
          <div className="field-block">
            <label className="field-label" htmlFor="label-barcode-value">
              Nilai Barcode (EAN-13 / Code128, kosongkan untuk sembunyikan)
            </label>
            <input
              id="label-barcode-value"
              type="text"
              className="text-input"
              value={config.barcodeValue}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, barcodeValue: e.target.value }))
              }
              placeholder="8991456789019"
            />
          </div>

          {/* Footer Text */}
          <div className="field-block">
            <label className="field-label" htmlFor="label-footer-text">
              Teks Footer (Kiri Bawah)
            </label>
            <textarea
              id="label-footer-text"
              className="textarea textarea-compact"
              value={config.footerText}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, footerText: e.target.value }))
              }
              placeholder="DIBUAT DI INDONESIA..."
            />
          </div>
        </div>
      </section>

      {/* 2. Quick Comma-Separated Input */}
      <section className="input-group">
        <div className="section-header-row">
          <div>
            <h3 className="section-title">Input Cepat Pemisah Koma (Batch)</h3>
            <p className="field-hint">
              Format per baris:{' '}
              <code>
                JUDUL BANNER, MODEL, SERIAL NO., DAYA / POWER, DAYA LAMPU / LAMP POWER, TEGANGAN / VOLTAGE, FREKUENSI / FREQUENCY
              </code>{' '}
              (atau 6 kolom mulai dari MODEL)
            </p>
          </div>
        </div>

        <textarea
          className="textarea textarea-compact"
          value={commaInput}
          onChange={(e) => setCommaInput(e.target.value)}
          placeholder={
            'TUDUNG HISAP (HOOD), ES0151QCWH, H063C1 0165 008 B6, 150W, 220V~50Hz, 220V, 50Hz\nTUDUNG HISAP (HOOD), ES0152QCWH, H063C1 0165 009 B7, 180W, 2x1.5W, 220V, 50Hz'
          }
        />

        <div className="row-actions-end">
          <button
            type="button"
            className="btn"
            onClick={handleImportCommaText}
            disabled={commaInput.trim().length === 0}
          >
            <FileSpreadsheet size={18} /> Tambahkan dari Teks Koma
          </button>
        </div>
      </section>

      {/* 3. Individual Label Editor + Add Label */}
      <section className="input-group">
        <div className="section-header-row">
          <h3 className="section-title">
            Daftar Data Label ({labels.length})
          </h3>
          <div className="row-actions-end">
            {labels.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleClearAllLabels}
              >
                <Trash2 size={15} /> Hapus Semua
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={handleAddLabel}>
              <Plus size={16} /> Add Label
            </button>
          </div>
        </div>

        {labels.length === 0 ? (
          <div className="empty-state">
            Belum ada label. Klik <strong>Add Label</strong> atau tempel data pemisah koma di atas.
          </div>
        ) : (
          <div className="label-rows-list">
            {labels.map((item, idx) => (
              <div key={item.id} className="label-editor-row">
                <div className="label-editor-row-header">
                  <span className="label-row-badge">Label #{idx + 1}</span>
                  <div className="label-row-tools">
                    <button
                      type="button"
                      className="btn-icon-text"
                      onClick={() => handleDuplicateLabel(item)}
                      title="Duplikat Label"
                    >
                      <CopyPlus size={15} /> Duplikat
                    </button>
                    <button
                      type="button"
                      className="btn-icon-text btn-danger-text"
                      onClick={() => handleRemoveLabel(item.id)}
                      title="Hapus Label"
                    >
                      <Trash2 size={15} /> Hapus
                    </button>
                  </div>
                </div>

                <div className="label-fields-grid">
                  <div className="field-block">
                    <label className="field-label-sm">JUDUL BANNER</label>
                    <input
                      type="text"
                      className="text-input"
                      value={item.headerTitle}
                      onChange={(e) =>
                        handleUpdateLabel(item.id, 'headerTitle', e.target.value)
                      }
                      placeholder="TUDUNG HISAP (HOOD)"
                    />
                  </div>
                  <div className="field-block">
                    <label className="field-label-sm">MODEL</label>
                    <input
                      type="text"
                      className="text-input"
                      value={item.model}
                      onChange={(e) =>
                        handleUpdateLabel(item.id, 'model', e.target.value)
                      }
                      placeholder="ES0151QCWH"
                    />
                  </div>
                  <div className="field-block">
                    <label className="field-label-sm">SERIAL NO. (QR Code)</label>
                    <input
                      type="text"
                      className="text-input"
                      value={item.serialNo}
                      onChange={(e) =>
                        handleUpdateLabel(item.id, 'serialNo', e.target.value)
                      }
                      placeholder="H063C1 0165 008 B6"
                    />
                  </div>
                  <div className="field-block">
                    <label className="field-label-sm">DAYA / POWER</label>
                    <input
                      type="text"
                      className="text-input"
                      value={item.power}
                      onChange={(e) =>
                        handleUpdateLabel(item.id, 'power', e.target.value)
                      }
                      placeholder="150W"
                    />
                  </div>
                  <div className="field-block">
                    <label className="field-label-sm">DAYA LAMPU / LAMP POWER</label>
                    <input
                      type="text"
                      className="text-input"
                      value={item.lampPower}
                      onChange={(e) =>
                        handleUpdateLabel(item.id, 'lampPower', e.target.value)
                      }
                      placeholder="220V~50Hz"
                    />
                  </div>
                  <div className="field-block">
                    <label className="field-label-sm">TEGANGAN / VOLTAGE</label>
                    <input
                      type="text"
                      className="text-input"
                      value={item.voltage}
                      onChange={(e) =>
                        handleUpdateLabel(item.id, 'voltage', e.target.value)
                      }
                      placeholder="220V"
                    />
                  </div>
                  <div className="field-block">
                    <label className="field-label-sm">FREKUENSI / FREQUENCY</label>
                    <input
                      type="text"
                      className="text-input"
                      value={item.frequency}
                      onChange={(e) =>
                        handleUpdateLabel(item.id, 'frequency', e.target.value)
                      }
                      placeholder="50Hz"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 4. Preview & Bulk Export */}
      {labels.length > 0 && (
        <section id="label-results">
          <div className="bulk-actions-bar">
            <div className="bulk-selection-info">
              <button className="btn-icon-text" onClick={handleSelectAll}>
                {selectedIds.size === labels.length ? (
                  <CheckSquare size={18} />
                ) : (
                  <Square size={18} />
                )}
                Select All
              </button>
              <span className="selected-count">{selectedIds.size} selected</span>
            </div>

            <div className="bulk-actions">
              <button
                className="btn btn-secondary"
                onClick={handleBulkDownload}
                disabled={selectedIds.size === 0}
              >
                <Download size={16} />{' '}
                {selectedIds.size === 1 ? 'Download Image' : 'Bulk Images (ZIP)'}
              </button>
              <button
                className={`btn btn-secondary ${isCopying ? 'success' : ''}`}
                onClick={handleBulkCopy}
                disabled={selectedIds.size === 0}
              >
                {isCopying ? <CheckSquare size={16} /> : <Copy size={16} />} Merge &amp; Copy
              </button>
              <button
                className="btn btn-secondary"
                onClick={handleBulkShare}
                disabled={selectedIds.size === 0}
              >
                <Share2 size={16} /> Share All
              </button>
            </div>
          </div>

          <div className="label-preview-grid">
            {labels.map((item, index) => (
              <LabelCard
                key={item.id}
                item={item}
                index={index}
                config={config}
                selected={selectedIds.has(item.id)}
                onSelect={handleSelect}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
