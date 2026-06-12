import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '和訳 — 日语沉浸式翻译器',
  description: '划选即译，假名注音，中日双向翻译',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
