import type { Metadata } from 'next';
import './globals.css';
import './table-art.css';
import './compact-board.css';
import './gem-board.css';
import './duel.css';
export const metadata: Metadata = {
  title: '宝石商人 · 翡翠港商会',
  description: '标准双人对决：67 张珠宝卡、珍珠与特权、三种胜利方式。支持电脑、同屏和好友房间。',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
