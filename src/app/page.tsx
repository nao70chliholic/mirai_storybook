'use client';

import { useState, useEffect } from 'react';
import { fetchAndSaveMessages } from '@/app/actions/discord';
import { generateAllChannelSummaries, getLatestSummaries, postSummariesToDiscord } from '@/app/actions/summary';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Dashboard() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateResult, setGenerateResult] = useState<any>(null);

  const [summaries, setSummaries] = useState<any[]>([]);

  const loadSummaries = async () => {
    const data = await getLatestSummaries();
    setSummaries(data);
  };

  useEffect(() => {
    loadSummaries();
  }, []);

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncResult(null);
    try {
      const result = await fetchAndSaveMessages();
      setSyncResult(result);
    } catch (e: any) {
      setSyncResult({ success: false, error: e.message });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleGenerateSummary = async () => {
    setIsGenerating(true);
    setGenerateResult(null);
    try {
      const result = await generateAllChannelSummaries();
      setGenerateResult(result);
      // 生成成功後に一覧を再読み込み
      if (result.success) {
        await loadSummaries();
      }
    } catch (e: any) {
      setGenerateResult({ success: false, error: e.message });
    } finally {
      setIsGenerating(false);
    }
  };

  // 要約を生成バッチ（1分以内の生成は同じバッチとみなす）ごとにグループ化する処理
  const groupedSummaries = summaries.reduce((acc: any[], summary) => {
    if (acc.length === 0) {
      acc.push({ timestamp: new Date(summary.created_at), items: [summary] });
      return acc;
    }
    const lastBatch = acc[acc.length - 1];
    const diffMs = Math.abs(new Date(summary.created_at).getTime() - lastBatch.timestamp.getTime());
    
    // 生成時間の差が2分(120000ms)以内なら同じバッチとして扱う
    if (diffMs < 120000) {
      lastBatch.items.push(summary);
    } else {
      acc.push({ timestamp: new Date(summary.created_at), items: [summary] });
    }
    return acc;
  }, []);

  const [isPosting, setIsPosting] = useState<{ [key: number]: boolean }>({});

  const handlePostToDiscord = async (batchItems: any[], batchIdx: number) => {
    setIsPosting((prev) => ({ ...prev, [batchIdx]: true }));
    try {
      const result = await postSummariesToDiscord(batchItems);
      if (result.success) {
        alert(`Discordへ投稿しました！ (${result.count}件成功)`);
      } else {
        alert(`エラーが発生しました: ${result.error}`);
      }
    } catch (e: any) {
      alert(`エラーが発生しました: ${e.message}`);
    } finally {
      setIsPosting((prev) => ({ ...prev, [batchIdx]: false }));
    }
  };

  const copyToClipboard = (batchItems: any[]) => {
    let textToCopy = "";
    batchItems.forEach((summary) => {
      textToCopy += `## ${summary.title}\n\n`;
      textToCopy += `${summary.body}\n\n`;
      
      const decisions = JSON.parse(summary.decisions || '[]');
      if (decisions.length > 0) {
        textToCopy += `**【決定事項】**\n`;
        decisions.forEach((d: string) => textToCopy += `- ${d}\n`);
        textToCopy += `\n`;
      }
      
      const todos = JSON.parse(summary.todos || '[]');
      if (todos.length > 0) {
        textToCopy += `**【ToDo】**\n`;
        todos.forEach((t: string) => textToCopy += `- ${t}\n`);
        textToCopy += `\n`;
      }

      const openQs = JSON.parse(summary.open_questions || '[]');
      if (openQs.length > 0) {
        textToCopy += `**【未決・確認事項】**\n`;
        openQs.forEach((q: string) => textToCopy += `- ${q}\n`);
        textToCopy += `\n`;
      }

      const risks = JSON.parse(summary.risks || '[]');
      if (risks.length > 0) {
        textToCopy += `**【懸念・リスク】**\n`;
        risks.forEach((r: string) => textToCopy += `- ${r}\n`);
        textToCopy += `\n`;
      }
      textToCopy += `---\n\n`;
    });

    navigator.clipboard.writeText(textToCopy);
    alert('クリップボードにコピーしました！');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">ダッシュボード</h2>
        <p className="text-muted-foreground mt-2">
          MIRAISえほんプロジェクトの進行状況とサマリーを確認します。
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">未確認のToDo候補</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0件</div>
            <p className="text-xs text-muted-foreground">近日実装予定</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">未決事項</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0件</div>
            <p className="text-xs text-muted-foreground">近日実装予定</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Discord連携</CardTitle>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleSync} 
              disabled={isSyncing}
              className="w-full"
            >
              {isSyncing ? '取得中...' : 'Discordから最新を取得'}
            </Button>
            {syncResult && (
              <div className="mt-2 text-xs">
                {syncResult.success ? (
                  <span className="text-green-600">
                    成功: {syncResult.savedCount}件保存, {syncResult.updatedCount}件更新
                  </span>
                ) : (
                  <span className="text-red-600">
                    エラー: {syncResult.error}
                  </span>
                )}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">AI自動要約</CardTitle>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleGenerateSummary} 
              disabled={isGenerating}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {isGenerating ? '生成中...' : 'AIでチャンネル毎の要約を生成'}
            </Button>
            {generateResult && (
              <div className="mt-2 text-xs">
                {generateResult.success ? (
                  <span className="text-green-600">
                    成功: {generateResult.count}チャンネルの要約を作成
                  </span>
                ) : (
                  <span className="text-red-600">
                    エラー: {generateResult.error}
                  </span>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 space-y-8">
        <h3 className="text-xl font-bold tracking-tight border-b pb-2">最新の要約結果（履歴）</h3>
        {groupedSummaries.length === 0 ? (
          <p className="text-muted-foreground">要約はまだ生成されていません。</p>
        ) : (
          groupedSummaries.map((batch, batchIdx) => (
            <div key={batchIdx} className="space-y-4 bg-muted/30 p-6 rounded-lg border border-border/50">
              <div className="flex justify-between items-center border-b pb-3">
                <h4 className="font-semibold text-lg flex items-center gap-2">
                  <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded-md">
                    更新バッチ
                  </span>
                  {batch.timestamp.toLocaleString('ja-JP')}
                </h4>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => copyToClipboard(batch.items)}
                    className="bg-white"
                  >
                    コピー
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm" 
                    onClick={() => handlePostToDiscord(batch.items, batchIdx)}
                    disabled={isPosting[batchIdx]}
                    className="bg-[#5865F2] hover:bg-[#4752C4] text-white"
                  >
                    {isPosting[batchIdx] ? '送信中...' : 'Discordに投稿'}
                  </Button>
                </div>
              </div>
              
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {batch.items.map((summary: any) => (
                  <Card key={summary.id} className="overflow-hidden bg-background">
                    <CardHeader className="bg-muted/50 pb-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-md leading-tight">{summary.title}</CardTitle>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-4">
                      <div>
                        <h4 className="font-semibold text-sm mb-1 text-indigo-700">全体要約</h4>
                        <p className="text-sm whitespace-pre-wrap">{summary.body}</p>
                      </div>
                      
                      {summary.decisions && summary.decisions !== '[]' && (
                        <div>
                          <h4 className="font-semibold text-sm mb-1 text-green-700">決定事項</h4>
                          <ul className="list-disc pl-5 text-sm space-y-1">
                            {JSON.parse(summary.decisions).map((d: string, i: number) => (
                              <li key={i}>{d}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {summary.todos && summary.todos !== '[]' && (
                        <div>
                          <h4 className="font-semibold text-sm mb-1 text-blue-700">ToDo</h4>
                          <ul className="list-disc pl-5 text-sm space-y-1">
                            {JSON.parse(summary.todos).map((t: string, i: number) => (
                              <li key={i}>{t}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {summary.open_questions && summary.open_questions !== '[]' && (
                        <div>
                          <h4 className="font-semibold text-sm mb-1 text-orange-700">未決・確認事項</h4>
                          <ul className="list-disc pl-5 text-sm space-y-1">
                            {JSON.parse(summary.open_questions).map((q: string, i: number) => (
                              <li key={i}>{q}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      
                      {summary.risks && summary.risks !== '[]' && (
                        <div>
                          <h4 className="font-semibold text-sm mb-1 text-red-700">懸念・リスク</h4>
                          <ul className="list-disc pl-5 text-sm space-y-1">
                            {JSON.parse(summary.risks).map((r: string, i: number) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
