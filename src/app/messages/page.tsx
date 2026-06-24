import prisma from '@/lib/prisma';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';

export default async function MessagesPage() {
  const messages = await prisma.message.findMany({
    orderBy: { posted_at: 'desc' },
    take: 50,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Discord投稿一覧</h2>
        <p className="text-muted-foreground mt-2">
          取得した直近50件の投稿を表示しています。
        </p>
      </div>

      <div className="space-y-4">
        {messages.length === 0 ? (
          <p className="text-sm text-slate-500">まだ投稿が取得されていません。「ダッシュボード」から取得を実行してください。</p>
        ) : (
          messages.map((msg: any) => (
            <Card key={msg.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{msg.author_name}</CardTitle>
                  <span className="text-xs text-slate-500">
                    {format(new Date(msg.posted_at), 'yyyy/MM/dd HH:mm', { locale: ja })}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                {msg.has_attachment && (
                  <div className="mt-2 text-xs text-blue-600">
                    📎 添付ファイルあり {msg.attachment_names && `(${msg.attachment_names})`}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
