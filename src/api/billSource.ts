import type { BillSourceInfo, BillSourceType, FetchSourceResult } from '@/types/billSource';
import { http } from '@/utils/request';

/**
 * 列出可用的账单数据源
 */
export function listSources(): Promise<BillSourceInfo[]> {
  return http.get<BillSourceInfo[]>('/bill-source/list');
}

/**
 * 从指定数据源拉取账单（走完整闭环，返回 batchId 供轮询）
 */
export function fetchSource(
  sourceType: BillSourceType,
  accountId: number,
): Promise<FetchSourceResult> {
  return http.post<FetchSourceResult>(`/bill-source/${sourceType}/fetch`, null, {
    params: { accountId },
  });
}
