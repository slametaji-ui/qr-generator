"use client";

import React, { useState, useMemo } from 'react';
import { QRCodeCard } from './QRCodeCard';
import { QrCode, Trash2 } from 'lucide-react';

export function MainGenerator() {
  const [input, setInput] = useState('');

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
            // Scroll down to results on mobile if needed
            document.getElementById('results')?.scrollIntoView({ behavior: 'smooth' });
          }}>
            <QrCode size={18} /> Generate ({qrCodes.length})
          </button>
        </div>
      </div>

      {qrCodes.length > 0 && (
        <div id="results">
          <p className="subtitle" style={{ textAlign: 'left', marginBottom: '1rem' }}>
            Generated {qrCodes.length} QR Code{qrCodes.length > 1 ? 's' : ''}
          </p>
          <div className="qr-grid">
            {qrCodes.map((item) => (
              <QRCodeCard key={item.id} id={item.id} text={item.text} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
