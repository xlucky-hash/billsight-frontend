import { describe, it, expect } from 'vitest';
import {
  formatAmount,
  formatCurrency,
  formatDateTime,
  formatPercent,
} from '@/utils/format';

describe('formatAmount 金额格式化', () => {
  it('千分位 + 两位小数', () => {
    expect(formatAmount(1234567.891)).toBe('1,234,567.89');
  });

  it('整数补全两位小数', () => {
    expect(formatAmount(100)).toBe('100.00');
  });

  it('字符串数字也能格式化', () => {
    expect(formatAmount('1234.5')).toBe('1,234.50');
  });

  it('空值返回占位符 -', () => {
    expect(formatAmount(null)).toBe('-');
    expect(formatAmount(undefined)).toBe('-');
    expect(formatAmount('')).toBe('-');
  });

  it('非法数字返回 -', () => {
    expect(formatAmount('abc')).toBe('-');
  });

  it('支持自定义小数位数', () => {
    expect(formatAmount(3.14159, 3)).toBe('3.142');
  });
});

describe('formatCurrency 货币金额', () => {
  it('带人民币符号', () => {
    expect(formatCurrency(1234.5)).toBe('¥1,234.50');
  });

  it('空值返回 -', () => {
    expect(formatCurrency(null)).toBe('-');
  });
});

describe('formatDateTime 时间格式化', () => {
  it('格式化为 YYYY-MM-DD HH:mm', () => {
    expect(formatDateTime('2026-12-16 21:30:00')).toBe('2026-12-16 21:30');
  });

  it('空值返回 -', () => {
    expect(formatDateTime(null)).toBe('-');
    expect(formatDateTime('')).toBe('-');
  });

  it('非法时间返回 -', () => {
    expect(formatDateTime('not-a-date')).toBe('-');
  });
});

describe('formatPercent 百分比', () => {
  it('小数转百分比', () => {
    expect(formatPercent(0.8833)).toBe('88%');
  });

  it('空值返回 -', () => {
    expect(formatPercent(null)).toBe('-');
  });
});
