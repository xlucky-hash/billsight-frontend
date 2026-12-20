import type { AccountType } from '@/types/account';
import type { BatchStatus, SourceType } from '@/types/importBatch';
import type { CategoryDirection } from '@/types/category';
import type { ClassifySource, Direction } from '@/types/transaction';

export const TOKEN_KEY = 'bill.token';
export const USER_KEY = 'bill.user';

export const INCOME_COLOR = '#52c41a';
export const EXPENSE_COLOR = '#f5222d';

export const CHART_COLORS = [
  '#1677ff',
  '#52c41a',
  '#faad14',
  '#eb2f96',
  '#722ed1',
  '#13c2c2',
  '#fa541c',
  '#2f54eb',
  '#a0d911',
  '#f5222d',
];

export interface OptionMeta<T extends string> {
  value: T;
  label: string;
  color: string;
}

/** 数据来源（后端按文件后缀自动判定，API 数据源为 ALIPAY/WECHAT） */
export const SOURCE_TYPE_OPTIONS: OptionMeta<SourceType>[] = [
  { value: 'OCR', label: '图片 OCR', color: 'blue' },
  { value: 'CSV', label: 'CSV 文件', color: 'cyan' },
  { value: 'EXCEL', label: 'Excel 文件', color: 'green' },
  { value: 'ALIPAY', label: '支付宝账单', color: 'blue' },
  { value: 'WECHAT', label: '微信账单', color: 'green' },
];

export const SOURCE_TYPE_META = SOURCE_TYPE_OPTIONS.reduce(
  (acc, item) => ({ ...acc, [item.value]: item }),
  {} as Record<SourceType, OptionMeta<SourceType>>,
);

/** 安全获取来源类型元信息，未知值返回兜底项，避免白屏 */
export function sourceTypeMeta(value: string | null | undefined) {
  return (
    SOURCE_TYPE_META[value as SourceType] ?? {
      value: (value as SourceType) ?? 'CSV',
      label: value || '未知',
      color: 'default',
    }
  );
}

/** 账户类型 */
export const ACCOUNT_TYPE_OPTIONS: OptionMeta<AccountType>[] = [
  { value: 'BANK', label: '银行卡', color: 'blue' },
  { value: 'ALIPAY', label: '支付宝', color: 'cyan' },
  { value: 'WECHAT', label: '微信', color: 'green' },
  { value: 'CASH', label: '现金', color: 'gold' },
];

export const ACCOUNT_TYPE_META = ACCOUNT_TYPE_OPTIONS.reduce(
  (acc, item) => ({ ...acc, [item.value]: item }),
  {} as Record<AccountType, OptionMeta<AccountType>>,
);

/** 安全获取账户类型元信息，未知值返回兜底项，避免白屏 */
export function accountTypeMeta(value: string | null | undefined) {
  return (
    ACCOUNT_TYPE_META[value as AccountType] ?? {
      value: (value as AccountType) ?? 'BANK',
      label: value || '未知',
      color: 'default',
    }
  );
}

/** 收支方向 */
export const DIRECTION_OPTIONS: OptionMeta<Direction>[] = [
  { value: 'INCOME', label: '收入', color: 'green' },
  { value: 'EXPENSE', label: '支出', color: 'red' },
];

export const DIRECTION_META = DIRECTION_OPTIONS.reduce(
  (acc, item) => ({ ...acc, [item.value]: item }),
  {} as Record<Direction, OptionMeta<Direction>>,
);

/** 安全获取收支方向元信息，未知值规范化后返回对应项，避免白屏 */
export function directionMeta(value: string | null | undefined) {
  const normalized = normalizeDirection(value);
  return DIRECTION_META[normalized];
}

/**
 * 将后端可能返回的非标准收支方向值规范化为标准枚举 INCOME / EXPENSE。
 * 兼容中文（支出/收入/支/收）、英文（EXPENSE/INCOME）等写法；空值或无法识别默认按支出处理。
 * 用于后端历史数据可能存了中文「支出/收入」而非标准枚举的情况。
 */
export function normalizeDirection(value: string | null | undefined): Direction {
  if (!value) return 'EXPENSE';
  const v = value.trim().toUpperCase();
  if (v === 'INCOME' || v === 'IN' || v === 'CREDIT') return 'INCOME';
  if (v === 'EXPENSE' || v === 'OUT' || v === 'DEBIT') return 'EXPENSE';
  // 中文关键词
  if (v.includes('收入') || v.includes('入账') || v.includes('收款') || v === '收' || v.includes('进账')) {
    return 'INCOME';
  }
  if (v.includes('支出') || v.includes('消费') || v.includes('付款') || v.includes('扣款') || v === '支' || v.includes('出账')) {
    return 'EXPENSE';
  }
  // 兜底：默认支出
  return 'EXPENSE';
}

/** 分类方向（含通用） */
export const CATEGORY_DIRECTION_OPTIONS: OptionMeta<CategoryDirection>[] = [
  ...DIRECTION_OPTIONS,
  { value: 'BOTH', label: '通用', color: 'default' },
];

/** 分类来源 */
export const CLASSIFY_SOURCE_OPTIONS: OptionMeta<ClassifySource>[] = [
  { value: 'RULE', label: '规则匹配', color: 'blue' },
  { value: 'NB', label: '朴素贝叶斯', color: 'purple' },
  { value: 'LLM', label: '大模型', color: 'geekblue' },
  { value: 'MANUAL', label: '手动修正', color: 'orange' },
  { value: 'DEFAULT', label: '兜底', color: 'default' },
];

export const CLASSIFY_SOURCE_META = CLASSIFY_SOURCE_OPTIONS.reduce(
  (acc, item) => ({ ...acc, [item.value]: item }),
  {} as Record<ClassifySource, OptionMeta<ClassifySource>>,
);

/** 安全获取分类来源元信息，未知值返回兜底项，避免白屏 */
export function classifySourceMeta(value: string | null | undefined) {
  return (
    CLASSIFY_SOURCE_META[value as ClassifySource] ?? {
      value: (value as ClassifySource) ?? 'DEFAULT',
      label: value || '未知',
      color: 'default',
    }
  );
}

/** 批次状态 */
export const BATCH_STATUS_OPTIONS: OptionMeta<BatchStatus>[] = [
  { value: 'PARSING', label: '解析中', color: 'processing' },
  { value: 'PENDING_REVIEW', label: '待校对', color: 'warning' },
  { value: 'CONFIRMED', label: '已入库', color: 'success' },
  { value: 'FAILED', label: '处理失败', color: 'error' },
];

export const BATCH_STATUS_META = BATCH_STATUS_OPTIONS.reduce(
  (acc, item) => ({ ...acc, [item.value]: item }),
  {} as Record<BatchStatus, OptionMeta<BatchStatus>>,
);

/** 低置信度阈值 */
export const LOW_CONFIDENCE = 0.6;
