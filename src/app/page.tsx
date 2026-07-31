import { MainGenerator } from '@/components/MainGenerator';
import { QrCode } from 'lucide-react';

export default function Home() {
  return (
    <>
      <header>
        <div className="container">
          <QrCode color="#8b5cf6" size={28} />
          <h2>QR Generator Pro</h2>
        </div>
      </header>
      
      <main className="container">
        <h1>Batch QR Code Generator</h1>
        <p className="subtitle">
          Generate multiple high-quality QR codes instantly. Paste multiple links or text lines below.
        </p>
        
        <MainGenerator />
      </main>

      <footer>
        <div className="container">
          <p>© {new Date().getFullYear()} QR Generator Pro. All rights reserved.</p>
        </div>
      </footer>
    </>
  );
}
