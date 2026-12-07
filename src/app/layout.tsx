import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Header } from "@/components/Header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QR Generator Pro | Batch QR Code & Label Generator",
  description: "Generate multiple high-quality QR codes and B5 product labels instantly. Create, download, copy, and share.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        <Header />
        {children}
        <footer>
          <div className="container">
            <p>© {new Date().getFullYear()} QR Generator Pro. All rights reserved.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
