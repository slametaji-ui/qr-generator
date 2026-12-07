import { LabelGenerator } from '@/components/LabelGenerator';

export default function LabelPage() {
  return (
    <main className="container">
      <h1>B5 Label Generator</h1>
      <p className="subtitle">
        Buat label produk ukuran B5 Landscape (250 × 176 mm) dengan logo, QR Code dari Serial No., dan barcode.
      </p>

      <LabelGenerator />
    </main>
  );
}
