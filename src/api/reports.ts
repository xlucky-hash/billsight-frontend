import type { Insight, ReportQuery, ReportSummary } from '@/types/report';
import { http } from '@/utils/request';
import { downloadFile } from '@/utils/download';
import { getToken } from '@/utils/auth';

/** 8.1 月度报表 */
export function getReportSummary(params: ReportQuery): Promise<ReportSummary> {
  return http.get<ReportSummary>('/reports/monthly', params as unknown as Record<string, unknown>);
}

/** 8.3 智能建议 */
export function getInsights(params: ReportQuery): Promise<Insight[]> {
  return http.get<Insight[]>('/reports/insights', params as unknown as Record<string, unknown>);
}

/** 流式洞察返回的结构 */
export interface StreamInsightResult {
  content: string;
  fromFallback: boolean;
}

/**
 * AI 消费洞察（流式 SSE）
 * 通过 fetch + ReadableStream 逐块接收大模型增量文本。
 *
 * @param params  查询参数
 * @param onChunk 每块增量文本回调
 * @param signal  可选中止信号（切换月份/账户时用于取消进行中的流）
 * @returns 完整内容与是否规则兜底
 */
export async function streamLlmInsight(
  params: ReportQuery,
  onChunk: (chunk: string) => void,
  signal?: AbortSignal,
): Promise<StreamInsightResult> {
  const query = new URLSearchParams();
  query.set('year', String(params.year));
  query.set('month', String(params.month));
  if (params.accountId != null) query.set('accountId', String(params.accountId));

  const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';
  const token = getToken();
  const res = await fetch(`${baseURL}/reports/llm-insight/stream?${query.toString()}`, {
    headers: token ? { token } : {},
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`流式洞察请求失败：HTTP ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let content = '';
  let fromFallback = false;

  const resolveResult = (): StreamInsightResult => ({ content, fromFallback });

  // 逐行解析 SSE。用 buffer 累积跨 chunk 的半行，按「空行」作为事件块分隔，
  // 在每个完整事件块内，event: 与 data: 行一一对应，避免跨 chunk 丢失事件名。
  const read = async (): Promise<StreamInsightResult> => {
    const { done, value } = await reader.read();
    if (done) return resolveResult();
    buffer += decoder.decode(value, { stream: true });

    // 按事件块（以空行分隔）切分，块内按行解析
    let blockIdx: number;
    while ((blockIdx = buffer.indexOf('\n\n')) >= 0) {
      const block = buffer.slice(0, blockIdx);
      buffer = buffer.slice(blockIdx + 2);

      let eventName = '';
      let dataText = '';
      for (const rawLine of block.split('\n')) {
        const line = rawLine.replace(/\r$/, '');
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          // data: 后可能带一个空格，去掉后剩余即内容（多行 data 拼接）
          dataText += (dataText ? '\n' : '') + line.slice(5).trimStart();
        }
      }

      if (eventName === 'source') {
        try {
          const parsed = JSON.parse(dataText) as { fromFallback?: boolean };
          fromFallback = !!parsed.fromFallback;
        } catch {
          // 忽略解析失败
        }
      } else if (eventName === 'done') {
        // 结束标记，忽略
      } else if (dataText) {
        // 默认 message 事件：增量文本
        content += dataText;
        onChunk(dataText);
      }
    }
    return read();
  };

  return read();
}

/** 8.2 导出月度报表 */
export function exportReport(
  params: ReportQuery,
  fallbackName = '账单报表.xlsx',
): Promise<void> {
  return downloadFile(
    '/reports/monthly/export',
    params as unknown as Record<string, unknown>,
    fallbackName,
  );
}
