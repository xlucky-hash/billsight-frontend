import type { CreateShareResult, ShareLink, ShareView } from '@/types/share';
import { http } from '@/utils/request';

/** 创建分享链接 */
export function createShare(params: {
  year: number;
  month: number;
  accountId?: number;
  title?: string;
  expireDays?: number;
}): Promise<CreateShareResult> {
  return http.post<CreateShareResult>('/share/create', params);
}

/** 访问分享链接（无需登录，只读） */
export function getShareView(token: string): Promise<ShareView> {
  return http.get<ShareView>(`/share/r/${token}`);
}

/** 我的分享列表 */
export function listShares(): Promise<ShareLink[]> {
  return http.get<ShareLink[]>('/share/mine');
}

/** 撤销分享 */
export function revokeShare(token: string): Promise<void> {
  return http.post<void>(`/share/revoke/${token}`);
}
