import { MainGenerator } from '@/components/MainGenerator';

export default function Home() {
  return (
    <main className="container">
      <h1>Batch QR Code Generator</h1>
      <p className="subtitle">
        Generate multiple high-quality QR codes instantly. Paste multiple links or text lines below.
      </p>

      <MainGenerator />
    </main>
  );
}
