import { ArrowDownOutlined, ArrowUpOutlined, ShareAltOutlined } from '@ant-design/icons';
import { Card, Col, Progress, Result, Row, Space, Spin, Statistic, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getShareView } from '@/api/share';
import type { ShareView } from '@/types/share';
import { EXPENSE_COLOR, INCOME_COLOR } from '@/utils/constants';
import { formatAmount } from '@/utils/format';

interface CategoryRow {
  categoryId: number;
  name: string;
  amount: number;
  ratio: number;
}

/** 分享只读页：无需登录，展示脱敏的月度报表快照 */
export default function ShareViewPage() {
  const { token } = useParams<{ token: string }>();
  const [view, setView] = useState<ShareView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError('分享链接无效');
      setLoading(false);
      return;
    }
    getShareView(token)
      .then(setView)
      .catch((err: Error) => setError(err.message || '分享链接无效或已失效'))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" tip="加载中…" />
      </div>
    );
  }

  if (error || !view) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Result status="warning" title="无法查看这份分享" subTitle={error || '分享链接无效'} />
      </div>
    );
  }

  const balance = view.balance ?? 0;
  const expenseMax = view.expenseByCategory?.[0]?.amount ?? 1;

  const expenseColumns: ColumnsType<CategoryRow> = [
    { title: '分类', dataIndex: 'name', width: 120 },
    {
      title: '金额',
      dataIndex: 'amount',
      align: 'right',
      width: 140,
      render: (v: number) => `¥${formatAmount(v)}`,
    },
    {
      title: '占比',
      dataIndex: 'ratio',
      render: (v: number) => (
        <Progress
          percent={Math.round((v ?? 0) * 1000) / 10}
          size="small"
          strokeColor={EXPENSE_COLOR}
        />
      ),
    },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f5', padding: '32px 16px' }}>
      <div style={{ maxWidth: 880, margin: '0 auto' }}>
        <Card bordered={false} style={{ marginBottom: 16 }}>
          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Space align="center" size={8}>
              <ShareAltOutlined style={{ color: '#1677ff', fontSize: 20 }} />
              <Typography.Title level={3} style={{ margin: 0 }}>
                {view.title}
              </Typography.Title>
            </Space>
            <Typography.Text type="secondary">
              {view.year} 年 {view.month} 月 · 消费报表（分享快照）
            </Typography.Text>
          </Space>
        </Card>

        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={8}>
            <Card bordered={false}>
              <Statistic
                title="收入合计"
                value={view.incomeTotal ?? 0}
                precision={2}
                prefix="¥"
                valueStyle={{ color: INCOME_COLOR, fontWeight: 600 }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card bordered={false}>
              <Statistic
                title="支出合计"
                value={view.expenseTotal ?? 0}
                precision={2}
                prefix="¥"
                valueStyle={{ color: EXPENSE_COLOR, fontWeight: 600 }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={8}>
            <Card bordered={false}>
              <Statistic
                title="结余"
                value={balance}
                precision={2}
                prefix="¥"
                valueStyle={{
                  color: balance >= 0 ? INCOME_COLOR : EXPENSE_COLOR,
                  fontWeight: 600,
                }}
              />
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <Card bordered={false} title="支出构成" size="small">
              <Table<CategoryRow>
                rowKey={(r) => r.categoryId ?? r.name}
                columns={expenseColumns}
                dataSource={view.expenseByCategory ?? []}
                pagination={false}
                size="small"
              />
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card bordered={false} title="支出占比 TOP" size="small">
              {(view.expenseByCategory ?? []).length === 0 ? (
                <Typography.Text type="secondary">暂无支出数据</Typography.Text>
              ) : (
                <Space direction="vertical" size={10} style={{ width: '100%' }}>
                  {(view.expenseByCategory ?? []).map((c, i) => (
                    <div key={c.categoryId ?? c.name}>
                      <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                        <Typography.Text>
                          {i + 1}. {c.name}
                        </Typography.Text>
                        <Typography.Text strong>¥{formatAmount(c.amount)}</Typography.Text>
                      </Space>
                      <Progress
                        percent={Math.round((c.amount / expenseMax) * 100)}
                        showInfo={false}
                        size="small"
                        strokeColor={EXPENSE_COLOR}
                      />
                    </div>
                  ))}
                </Space>
              )}
            </Card>
          </Col>
        </Row>

        <Typography.Paragraph type="secondary" style={{ textAlign: 'center', marginTop: 24 }}>
          <ArrowUpOutlined /> 收入 · <ArrowDownOutlined /> 支出 · 数据由「智能账单分类系统」生成
        </Typography.Paragraph>
      </div>
    </div>
  );
}
