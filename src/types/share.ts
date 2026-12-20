/** 分享相关类型 */

/** 分享链接实体（我的分享列表项） */
export interface ShareLink {
  id: number;
  userId: number;
  token: string;
  shareType: string;
  year: number;
  month: number;
  accountId?: number | null;
  title: string;
  expireAt?: string | null;
  viewCount: number;
  status: number;
  createdAt: string;
}

/** 创建分享接口返回 */
export interface CreateShareResult {
  token: string;
  url: string;
  expireAt: string;
}

/** 分享页只读视图（脱敏快照） */
export interface ShareView {
  title: string;
  year: number;
  month: number;
  incomeTotal: number;
  expenseTotal: number;
  balance: number;
  expenseByCategory: CategoryAmount[];
  incomeByCategory: CategoryAmount[];
}

interface CategoryAmount {
  categoryId: number;
  name: string;
  amount: number;
  ratio: number;
}
