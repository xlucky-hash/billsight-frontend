import { describe, it, expect } from 'vitest';
import {
  normalizeDirection,
  directionMeta,
  sourceTypeMeta,
  accountTypeMeta,
  classifySourceMeta,
  LOW_CONFIDENCE,
} from '@/utils/constants';

describe('normalizeDirection 收支方向规范化', () => {
  it('标准英文枚举', () => {
    expect(normalizeDirection('INCOME')).toBe('INCOME');
    expect(normalizeDirection('EXPENSE')).toBe('EXPENSE');
  });

  it('英文缩写', () => {
    expect(normalizeDirection('IN')).toBe('INCOME');
    expect(normalizeDirection('OUT')).toBe('EXPENSE');
    expect(normalizeDirection('CREDIT')).toBe('INCOME');
    expect(normalizeDirection('DEBIT')).toBe('EXPENSE');
  });

  it('中文「收入」类关键词', () => {
    expect(normalizeDirection('收入')).toBe('INCOME');
    expect(normalizeDirection('入账')).toBe('INCOME');
    expect(normalizeDirection('收款')).toBe('INCOME');
    expect(normalizeDirection('进账')).toBe('INCOME');
  });

  it('中文「支出」类关键词', () => {
    expect(normalizeDirection('支出')).toBe('EXPENSE');
    expect(normalizeDirection('消费')).toBe('EXPENSE');
    expect(normalizeDirection('付款')).toBe('EXPENSE');
    expect(normalizeDirection('扣款')).toBe('EXPENSE');
  });

  it('大小写不敏感', () => {
    expect(normalizeDirection('income')).toBe('INCOME');
    expect(normalizeDirection('Expense')).toBe('EXPENSE');
  });

  it('空值或无法识别默认按支出处理', () => {
    expect(normalizeDirection(null)).toBe('EXPENSE');
    expect(normalizeDirection('')).toBe('EXPENSE');
    expect(normalizeDirection('未知类型')).toBe('EXPENSE');
  });
});

describe('directionMeta 方向元信息', () => {
  it('返回对应方向元信息', () => {
    expect(directionMeta('收入')).toEqual({
      value: 'INCOME',
      label: '收入',
      color: 'green',
    });
  });
});

describe('sourceTypeMeta 来源元信息', () => {
  it('已知来源返回元信息', () => {
    expect(sourceTypeMeta('ALIPAY')?.label).toBe('支付宝账单');
  });

  it('未知来源返回兜底项，避免白屏', () => {
    const meta = sourceTypeMeta('UNKNOWN');
    expect(meta.label).toBe('UNKNOWN');
    expect(meta.color).toBe('default');
  });

  it('空值返回「未知」', () => {
    expect(sourceTypeMeta(null).label).toBe('未知');
  });
});

describe('accountTypeMeta / classifySourceMeta 兜底', () => {
  it('账户类型未知返回兜底', () => {
    expect(accountTypeMeta('CRYPTO').color).toBe('default');
  });

  it('分类来源未知返回兜底', () => {
    expect(classifySourceMeta('XXX').color).toBe('default');
  });
});

describe('低置信度阈值常量', () => {
  it('LOW_CONFIDENCE = 0.6', () => {
    expect(LOW_CONFIDENCE).toBe(0.6);
  });
});
