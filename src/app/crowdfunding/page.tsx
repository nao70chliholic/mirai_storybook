import React from 'react';
import { CheckCircle2, Circle, Clock, CalendarDays, Rocket } from 'lucide-react';

const schedule = [
  {
    id: 1,
    date: '現在 〜 7月5日',
    title: '企画・骨組みの決定',
    description: '目標金額の決定、リターン（返礼品）の設計、プロジェクトページの構成案作成など、プロジェクトの根幹を固める期間です。',
    status: 'in-progress',
    icon: Clock,
  },
  {
    id: 2,
    date: '7月6日 〜 7月14日',
    title: 'コンテンツ制作',
    description: 'プロジェクトページの文章作成、トップ画像・紹介用動画の作成、リターン用画像の準備を行います。',
    status: 'pending',
    icon: CalendarDays,
  },
  {
    id: 3,
    date: '7月15日',
    title: 'READYFORへ審査提出 (一次目標)',
    description: '完成したページを審査に提出します。修正依頼が来ることを想定して、早めに提出することが推奨されます。',
    status: 'pending',
    icon: CheckCircle2,
  },
  {
    id: 4,
    date: '7月16日 〜 7月25日',
    title: '審査対応 ＆ 事前告知準備',
    description: 'フィードバックに基づきページを修正しつつ、SNS等で「8/1からスタートします！」というティザー告知を開始します。',
    status: 'pending',
    icon: CalendarDays,
  },
  {
    id: 5,
    date: '7月26日 〜 7月31日',
    title: '公開直前プロモーション',
    description: 'カウントダウンの発信、関係者への個別連絡、応援メッセージの依頼など、初速を最大化するための動きを強めます。',
    status: 'pending',
    icon: Clock,
  },
  {
    id: 6,
    date: '8月1日',
    title: 'プロジェクト公開・スタート！🚀',
    description: 'いよいよクラウドファンディングの開始です。初日の支援額が全体の成功を大きく左右します。',
    status: 'pending',
    icon: Rocket,
  }
];

export default function CrowdfundingSchedule() {
  return (
    <div className="max-w-4xl mx-auto py-8">
      <div className="mb-8 border-b pb-4">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          クラファン公開に向けた逆算スケジュール
        </h1>
        <p className="text-slate-600">
          8月1日のREADYFORプロジェクト公開に向けたロードマップです。
        </p>
      </div>

      <div className="relative border-l-2 border-slate-200 ml-4 md:ml-6 space-y-12 pb-12">
        {schedule.map((item, index) => {
          const Icon = item.icon;
          const isFirst = index === 0;
          return (
            <div key={item.id} className="relative pl-8 md:pl-10">
              {/* Icon/Dot */}
              <div className={`absolute -left-[25px] flex h-12 w-12 items-center justify-center rounded-full border-4 border-white ${isFirst ? 'bg-blue-600' : 'bg-slate-200'}`}>
                <Icon className={`h-5 w-5 ${isFirst ? 'text-white' : 'text-slate-500'}`} />
              </div>

              {/* Content */}
              <div className={`bg-white rounded-xl shadow-sm border p-6 transition-all ${isFirst ? 'border-blue-200 shadow-md ring-1 ring-blue-50' : 'border-slate-100 opacity-80 hover:opacity-100 hover:shadow-md'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
                  <h3 className={`text-xl font-bold ${isFirst ? 'text-blue-900' : 'text-slate-800'}`}>
                    {item.title}
                  </h3>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium mt-2 sm:mt-0 ${isFirst ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'}`}>
                    {item.date}
                  </span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
