import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '双轨制 AI 口语私教',
  description: '本地运行的 AI 英语口语训练工具',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
