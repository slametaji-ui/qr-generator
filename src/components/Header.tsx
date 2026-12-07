"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { QrCode, Tag } from 'lucide-react';

export function Header() {
  const pathname = usePathname();

  return (
    <header>
      <div className="container header-inner">
        <Link href="/" className="brand-link">
          <QrCode color="#8b5cf6" size={28} />
          <h2>QR Generator Pro</h2>
        </Link>

        <nav className="header-nav" aria-label="Main Navigation">
          <Link
            href="/"
            className={`nav-link ${pathname === '/' ? 'active' : ''}`}
          >
            <QrCode size={16} />
            <span>QR Generator</span>
          </Link>
          <Link
            href="/label"
            className={`nav-link ${pathname === '/label' ? 'active' : ''}`}
          >
            <Tag size={16} />
            <span>Label Generator</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
