import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import ChatWidget from "@/components/ChatWidget";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MIRAISえほん プロジェクト管理",
  description: "Discord情報整理・要約・工程管理ツール",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className={inter.className}>
        <div className="min-h-screen flex flex-col bg-slate-50">
          <header className="bg-white border-b sticky top-0 z-10">
            <div className="container mx-auto px-4 h-16 flex items-center justify-between">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                MIRAISえほん プロジェクト管理
              </h1>
              <nav className="flex items-center space-x-6 text-sm font-medium text-slate-600">
                <Link href="/" className="hover:text-slate-900">ダッシュボード</Link>
                <Link href="/messages" className="hover:text-slate-900">投稿一覧</Link>
                <Link href="/tasks" className="hover:text-slate-900">タスク管理</Link>
                <Link href="/milestones" className="hover:text-slate-900">工程表</Link>
                <Link href="/crowdfunding" className="hover:text-slate-900">クラファン準備</Link>
              </nav>
            </div>
          </header>
          <main className="flex-1 container mx-auto px-4 py-8">
            {children}
          </main>
          <ChatWidget />
        </div>
      </body>
    </html>
  );
}
