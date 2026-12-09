import type { Metadata } from 'next';
import './globals.css';
import './table-art.css';
import './compact-board.css';
import './gem-board.css';
import './duel.css';
import './harbor.css';
import './harbor-table.css';
export const metadata: Metadata = {
  title: '宝石商人 · 翡翠港商会',
  description:
    '在翡翠港追查失踪的信标，或开启一场标准宝石对决。支持剧情战役、电脑、同屏和好友房间。',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
