import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import AmountText from '@/components/AmountText';

describe('AmountText 金额组件', () => {
  it('正确渲染金额格式', () => {
    render(<AmountText value={1234.5} />);
    expect(screen.getByText('¥1,234.50')).toBeInTheDocument();
  });

  it('收入金额显示绿色', () => {
    render(<AmountText value={100} direction="INCOME" />);
    const el = screen.getByText('¥100.00');
    expect(el).toHaveStyle({ color: '#52c41a' });
  });

  it('支出金额显示红色', () => {
    render(<AmountText value={200} direction="EXPENSE" />);
    const el = screen.getByText('¥200.00');
    expect(el).toHaveStyle({ color: '#f5222d' });
  });

  it('中文「收入」方向也能正确着色（绿色）', () => {
    render(<AmountText value={50} direction={'收入' as never} />);
    const el = screen.getByText('¥50.00');
    expect(el).toHaveStyle({ color: '#52c41a' });
  });

  it('colored=false 时不染色', () => {
    render(<AmountText value={10} direction="EXPENSE" colored={false} />);
    const el = screen.getByText('¥10.00');
    expect(el).not.toHaveStyle({ color: '#f5222d' });
  });

  it('空值渲染占位符', () => {
    render(<AmountText value={null} />);
    expect(screen.getByText('-')).toBeInTheDocument();
  });
});
