import { BulbOutlined, DownloadOutlined, FallOutlined, ReloadOutlined, RiseOutlined, RobotOutlined, ShareAltOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Col, DatePicker, Input, List, Modal, Progress, Radio, Row, Space, Statistic, Table, Tag, Typography, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { exportReport, getInsights, getReportSummary, streamLlmInsight } from '@/api/reports';
import { listTransactions } from '@/api/transactions';
import { createShare, listShares, revokeShare } from '@/api/share';
import type { ShareLink } from '@/types/share';
import AccountSelect from '@/components/AccountSelect';
import FinanceCharts from '@/components/FinanceCharts';
import type { CategoryAmount, Insight, ReportSummary } from '@/types/report';
import { EXPENSE_COLOR, INCOME_COLOR } from '@/utils/constants';
import { formatAmount } from '@/utils/format';

interface MerchantStat {
  name: string;
  amount: number;
  count: number;
}

/** 环比百分比，prev<=0 时返回 null */
function momRate(current: number, prev: number): number | null {
  if (!prev || prev <= 0) return null;
  return ((current - prev) / prev) * 100;
}

function MomText({ rate, goodWhenUp = true }: { rate: number | null; goodWhenUp?: boolean }) {
  if (rate === null) {
    return <Typography.Text type="secondary">较上月 -</Typography.Text>;
  }
  const up = rate >= 0;
  const good = up === goodWhenUp;
  return (
    <Typography.Text style={{ color: good ? INCOME_COLOR : EXPENSE_COLOR }}>
      {up ? <RiseOutlined /> : <FallOutlined />} 较上月 {up ? '+' : ''}
      {rate.toFixed(1)}%
    </Typography.Text>
  );
}

export default function ReportsPage() {
  const navigate = useNavigate();
  const [month, setMonth] = useState<Dayjs>(dayjs());
  const [accountId, setAccountId] = useState<number | undefined>();
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [prevSummary, setPrevSummary] = useState<ReportSummary | null>(null);
  const [merchants, setMerchants] = useState<MerchantStat[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [llmContent, setLlmContent] = useState('');
  const [llmFromFallback, setLlmFromFallback] = useState(false);
  const [insightLoading, setInsightLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  // 取消标记：切换月份/账户或组件卸载时终止进行中的流式请求
  const streamAbortRef = useRef<AbortController | null>(null);

  // ===== 分享相关状态 =====
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareExpire, setShareExpire] = useState<string>('永久');
  const [shareTitle, setShareTitle] = useState('');
  const [shareCreating, setShareCreating] = useState(false);
  const [shareResult, setShareResult] = useState<{ url: string; expireAt: string } | null>(null);
  const [mineShares, setMineShares] = useState<ShareLink[]>([]);
  const [mineSharesOpen, setMineSharesOpen] = useState(false);
  const [mineSharesLoading, setMineSharesLoading] = useState(false);

  const loadLlmInsight = useCallback(async () => {
    const year = month.year();
    const mon = month.month() + 1;

    setInsightLoading(true);
    setLlmContent('');
    setLlmFromFallback(false);

    // 终止上一个未完成的流
    streamAbortRef.current?.abort();
    const controller = new AbortController();
    streamAbortRef.current = controller;

    try {
      const result = await streamLlmInsight(
        { year, month: mon, accountId },
        (chunk) => setLlmContent((prev) => prev + chunk),
        controller.signal,
      );
      setLlmFromFallback(result.fromFallback);
    } catch (err) {
      // 主动取消（切换月份/账户、组件卸载）导致的 AbortError 是正常流程，静默忽略
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      // 其他真实失败：仅当还没收到任何内容时才提示；否则保留已流式收到的内容
      console.error('[AI消费洞察] 流式请求失败:', err);
      setLlmContent((prev) => (prev ? prev : '洞察生成失败，请点击右上角「重新生成」重试。'));
      setLlmFromFallback(false);
    } finally {
      setInsightLoading(false);
    }
  }, [month, accountId]);

  useEffect(() => {
    let alive = true;
    const prev = month.subtract(1, 'month');
    setLoading(true);
    Promise.all([
      getReportSummary({ year: month.year(), month: month.month() + 1, accountId }),
      getReportSummary({ year: prev.year(), month: prev.month() + 1, accountId }),
      listTransactions({
        begin: month.startOf('month').format('YYYY-MM-DD'),
        end: month.endOf('month').format('YYYY-MM-DD'),
        accountId,
        direction: 'EXPENSE',
        page: 1,
        pageSize: 200,
      }),
      getInsights({ year: month.year(), month: month.month() + 1, accountId }),
    ])
      .then(([cur, pre, txnPage, insightList]) => {
        if (!alive) return;
        setSummary(cur);
        setPrevSummary(pre);
        setInsights(insightList ?? []);
        const map = new Map<string, MerchantStat>();
        txnPage.rows.forEach((t) => {
          const key = t.counterpartyEnc || '未知商户';
          const item = map.get(key) ?? { name: key, amount: 0, count: 0 };
          item.amount += t.amount;
          item.count += 1;
          map.set(key, item);
        });
        setMerchants(
          [...map.values()].sort((a, b) => b.amount - a.amount).slice(0, 8),
        );
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [month, accountId]);

  // 月份/账户变化时自动加载 AI 消费洞察（每次刷新都重新流式请求）
  useEffect(() => {
    loadLlmInsight();
    return () => {
      streamAbortRef.current?.abort();
    };
  }, [loadLlmInsight]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportReport(
        { year: month.year(), month: month.month() + 1, accountId },
        `账单报表-${month.format('YYYY-MM')}.xlsx`,
      );
      message.success('报表导出成功');
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setExporting(false);
    }
  };

  const handleViewCategory = (insight: Insight) => {
    if (!insight.categoryId) return;
    navigate(`/transactions?categoryId=${insight.categoryId}`);
  };

  // ===== 分享相关处理 =====
  const openShareModal = () => {
    setShareTitle(`${month.format('YYYY年MM月')}消费报表`);
    setShareExpire('永久');
    setShareResult(null);
    setShareModalOpen(true);
  };

  const handleCreateShare = async () => {
    setShareCreating(true);
    try {
      const expireDays = shareExpire === '永久' ? undefined : Number(shareExpire);
      const result = await createShare({
        year: month.year(),
        month: month.month() + 1,
        accountId,
        title: shareTitle || undefined,
        expireDays,
      });
      const fullUrl = `${window.location.origin}${result.url}`;
      setShareResult({ url: fullUrl, expireAt: result.expireAt });
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setShareCreating(false);
    }
  };

  const copyShareUrl = () => {
    if (!shareResult?.url) return;
    navigator.clipboard
      .writeText(shareResult.url)
      .then(() => message.success('分享链接已复制'))
      .catch(() => message.warning('复制失败，请手动复制'));
  };

  const loadMineShares = async () => {
    setMineSharesLoading(true);
    try {
      setMineShares(await listShares());
    } catch {
      // 错误提示由请求拦截器统一处理
    } finally {
      setMineSharesLoading(false);
    }
  };

  const openMineShares = () => {
    setMineSharesOpen(true);
    loadMineShares();
  };

  const handleRevoke = async (token: string) => {
    try {
      await revokeShare(token);
      message.success('已撤销分享');
      loadMineShares();
    } catch {
      // 错误提示由请求拦截器统一处理
    }
  };

  const balance = (summary?.incomeTotal ?? 0) - (summary?.expenseTotal ?? 0);
  const incomeMom = momRate(summary?.incomeTotal ?? 0, prevSummary?.incomeTotal ?? 0);
  const expenseMom = momRate(summary?.expenseTotal ?? 0, prevSummary?.expenseTotal ?? 0);
  const prevBalance = (prevSummary?.incomeTotal ?? 0) - (prevSummary?.expenseTotal ?? 0);
  const balanceMom = prevSummary ? momRate(balance, prevBalance) : null;

  const merchantMax = merchants[0]?.amount ?? 1;

  const categoryColumns: ColumnsType<CategoryAmount> = useMemo(
    () => [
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
    ],
    [],
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card bordered={false}>
        <Space wrap size={12}>
          <Typography.Text>统计月份</Typography.Text>
          <DatePicker
            picker="month"
            value={month}
            allowClear={false}
            onChange={(value) => value && setMonth(value)}
          />
          <AccountSelect allowAll value={accountId} onChange={setAccountId} />
          <Button icon={<DownloadOutlined />} loading={exporting} onClick={handleExport}>
            导出报表
          </Button>
          <Button icon={<ShareAltOutlined />} onClick={openShareModal}>
            分享报表
          </Button>
          <Button type="link" onClick={openMineShares}>
            我的分享
          </Button>
        </Space>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card bordered={false} className="stat-card">
            <Statistic
              title="本月收入合计"
              value={summary?.incomeTotal ?? 0}
              precision={2}
              prefix="¥"
              loading={loading}
              valueStyle={{ color: INCOME_COLOR, fontWeight: 600 }}
            />
            <MomText rate={incomeMom} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card bordered={false} className="stat-card">
            <Statistic
              title="本月支出合计"
              value={summary?.expenseTotal ?? 0}
              precision={2}
              prefix="¥"
              loading={loading}
              valueStyle={{ color: EXPENSE_COLOR, fontWeight: 600 }}
            />
            <MomText rate={expenseMom} goodWhenUp={false} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card bordered={false} className="stat-card">
            <Statistic
              title="本月结余"
              value={balance}
              precision={2}
              prefix="¥"
              loading={loading}
              valueStyle={{
                color: balance >= 0 ? INCOME_COLOR : EXPENSE_COLOR,
                fontWeight: 600,
              }}
            />
            <MomText rate={balanceMom} />
          </Card>
        </Col>
      </Row>

      <Card
        bordered={false}
        title={
          <Space>
            <RobotOutlined style={{ color: '#1677ff' }} />
            <span>AI 消费洞察</span>
            {llmFromFallback && llmContent ? (
              <Tag color="orange" style={{ marginLeft: 4 }}>
                规则兜底
              </Tag>
            ) : null}
          </Space>
        }
        extra={
          <Button
            type="link"
            size="small"
            icon={<ReloadOutlined />}
            loading={insightLoading}
            onClick={() => loadLlmInsight()}
          >
            重新生成
          </Button>
        }
      >
        {llmContent ? (
          <Typography.Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
            {llmContent}
            {insightLoading ? <span className="insight-cursor">▍</span> : null}
          </Typography.Paragraph>
        ) : (
          <Typography.Text type="secondary">
            {insightLoading ? '正在生成消费洞察…' : '暂无洞察，点击右上角重新生成'}
          </Typography.Text>
        )}
      </Card>

      <FinanceCharts summary={summary} loading={loading} />

      <Card
        bordered={false}
        title={
          <Space>
            <BulbOutlined style={{ color: '#faad14' }} />
            <span>智能建议</span>
          </Space>
        }
        loading={loading}
      >
        {insights.length ? (
          <Space direction="vertical" size={8} style={{ width: '100%' }}>
            {insights.map((item, index) => (
              <Alert
                key={`${item.type}-${index}`}
                type={item.level === 'danger' ? 'error' : item.level === 'warning' ? 'warning' : 'info'}
                showIcon
                message={item.title}
                description={
                  <Space direction="vertical" size={4} style={{ width: '100%' }}>
                    <span>{item.detail}</span>
                    {item.categoryId ? (
                      <Button type="link" size="small" style={{ padding: 0 }} onClick={() => handleViewCategory(item)}>
                        查看该分类交易 →
                      </Button>
                    ) : null}
                  </Space>
                }
              />
            ))}
          </Space>
        ) : (
          <Typography.Text type="secondary">暂无建议</Typography.Text>
        )}
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card bordered={false} title="支出分类明细" size="small">
            <Table<CategoryAmount>
              rowKey={(r) => r.categoryId ?? r.name}
              columns={categoryColumns}
              dataSource={summary?.expenseByCategory ?? []}
              loading={loading}
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card bordered={false} title="TOP 商户（本月支出）" size="small">
            {merchants.length === 0 && !loading ? (
              <Typography.Text type="secondary">暂无支出记录</Typography.Text>
            ) : (
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                {merchants.map((m, i) => (
                  <div key={m.name}>
                    <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                      <Typography.Text>
                        {i + 1}. {m.name}
                        <Typography.Text type="secondary">（{m.count} 笔）</Typography.Text>
                      </Typography.Text>
                      <Typography.Text strong>¥{formatAmount(m.amount)}</Typography.Text>
                    </Space>
                    <Progress
                      percent={Math.round((m.amount / merchantMax) * 100)}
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

      {/* 创建分享 Modal */}
      <Modal
        title="分享报表"
        open={shareModalOpen}
        onCancel={() => setShareModalOpen(false)}
        onOk={shareResult ? copyShareUrl : handleCreateShare}
        okText={shareResult ? '复制链接' : '生成分享链接'}
        cancelText={shareResult ? '关闭' : '取消'}
        confirmLoading={shareCreating}
        destroyOnClose
      >
        {shareResult ? (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Typography.Text type="secondary">分享链接已生成，复制后发给他人即可查看（无需登录）：</Typography.Text>
            <Input value={shareResult.url} readOnly onClick={(e) => (e.target as HTMLInputElement).select()} />
            {shareResult.expireAt ? (
              <Typography.Text type="secondary">有效期至：{shareResult.expireAt}</Typography.Text>
            ) : (
              <Typography.Text type="secondary">有效期：永久</Typography.Text>
            )}
          </Space>
        ) : (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <div>
              <Typography.Text>分享标题</Typography.Text>
              <Input value={shareTitle} onChange={(e) => setShareTitle(e.target.value)} />
            </div>
            <div>
              <Typography.Text>有效期</Typography.Text>
              <Radio.Group
                value={shareExpire}
                onChange={(e) => setShareExpire(e.target.value)}
                style={{ marginLeft: 12 }}
                options={[
                  { label: '永久', value: '永久' },
                  { label: '7 天', value: '7' },
                  { label: '30 天', value: '30' },
                ]}
              />
            </div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              分享内容为脱敏快照（仅月度汇总与分类构成），不含逐笔明细。
            </Typography.Text>
          </Space>
        )}
      </Modal>

      {/* 我的分享 Modal */}
      <Modal
        title="我的分享"
        open={mineSharesOpen}
        onCancel={() => setMineSharesOpen(false)}
        footer={null}
        destroyOnClose
      >
        <List
          loading={mineSharesLoading}
          dataSource={mineShares}
          locale={{ emptyText: '暂无分享记录' }}
          renderItem={(item) => (
            <List.Item
              actions={[
                item.status === 1 ? (
                  <Button key="revoke" type="link" size="small" danger onClick={() => handleRevoke(item.token)}>
                    撤销
                  </Button>
                ) : (
                  <Tag key="revoked" color="default">已撤销</Tag>
                ),
              ]}
            >
              <List.Item.Meta
                title={item.title}
                description={
                  <Space direction="vertical" size={2}>
                    <span>浏览 {item.viewCount} 次</span>
                    <span>
                      {item.expireAt
                        ? `有效期至 ${item.expireAt}`
                        : '永久有效'}
                    </span>
                  </Space>
                }
              />
            </List.Item>
          )}
        />
      </Modal>
    </Space>
  );
}
