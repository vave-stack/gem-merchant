import type { Metadata } from 'next';
import './globals.css';
import './table-art.css';
import './compact-board.css';
import './gem-board.css';
export const metadata: Metadata={title:'宝石商人 · 翡翠港商会',description:'策略卡牌、三种规则、好友联机。建立你的宝石帝国。'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body>{children}</body></html>}
