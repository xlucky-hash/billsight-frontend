import ReactECharts from 'echarts-for-react';
import {
  AimOutlined,
  BulbOutlined,
  CheckCircleOutlined,
  FireOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import { Card, Col, Empty, Row, Statistic, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useState } from 'react';
import { getEngineOverview } from '@/api/engine';
import type { EngineCorrection, EngineOverview } from '@/types/engine';
import { CHART_COLORS } from '@/utils/constants';
import { formatDateTime } from '@/utils/format';

const EMPTY_STYLE = {
  height: 260,
  display: 'flex',
  flexDirection: 'column' as const,
  justifyContent: 'center',
};

const correctionColumns: ColumnsType<EngineCorrection> = [
  { title: '交易 ID', dataIndex: 'txnId', width: 100 },
  { title: '特征词', dataIndex: 'feature' },
  {
    title: '修正',
    key: 'correction',
    width: 200,
    render: (_v, record) => (
      <span>
        <Tag>{record.fromCategoryName || '未分类'}</Tag>
        <span style={{ margin: '0 4px' }}>→</span>
        <Tag color="green">{record.toCategoryName}</Tag>
      </span>
    ),
  },
  {
    title: '时间',
    dataIndex: 'createdAt',
    width: 160,
    render: (value: string) => formatDateTime(value),
  },
];

export default function EnginePage() {
  const [data, setData] = useState<EngineOverview | null>(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setData(await getEngineOverview());
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const trendOption = () => {
    const trend = data?.ruleHitTrend ?? [];
    return {
      color: [CHART_COLORS[0]],
      tooltip: { trigger: 'axis' },
      grid: { top: 24, left: 12, right: 24, bottom: 32, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: trend.map((item) => item.date),
        axisLabel: { color: '#8c8c8c' },
        axisLine: { lineStyle: { color: '#e5e5e5' } },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: '#f0f0f0' } },
        axisLabel: { color: '#8c8c8c' },
      },
      series: [
        {
          name: '命中次数',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 7,
          data: trend.map((item) => item.hitCount),
          lineStyle: { width: 2 },
          areaStyle: { opacity: 0.1 },
        },
      ],
    };
  };

  const wordFreqOption = () => {
    const words = (data?.wordFreqTop ?? []).slice().reverse();
    return {
      color: [CHART_COLORS[1]],
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { top: 16, left: 12, right: 24, bottom: 32, containLabel: true },
      xAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: '#f0f0f0' } },
        axisLabel: { color: '#8c8c8c' },
      },
      yAxis: {
        type: 'category',
        data: words.map((item) => item.word),
        axisLabel: { color: '#595959' },
        axisLine: { lineStyle: { color: '#e5e5e5' } },
      },
      series: [
        {
          name: '词频',
          type: 'bar',
          barWidth: 14,
          data: words.map((item) => item.freqCount),
          itemStyle: { borderRadius: [0, 6, 6, 0] },
          label: { show: true, position: 'right', color: '#8c8c8c' },
        },
      ],
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Card bordered={false} className="chart-card" title="智能引擎概览" loading={loading}>
        <Row gutter={[16, 16]}>
          <Col xs={12} lg={4}>
            <Statistic
              title="分类准确率"
              value={data?.accuracyRate ?? 0}
              precision={1}
              suffix="%"
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Col>
          <Col xs={12} lg={4}>
            <Statistic
              title="分类修正率"
              value={data?.correctionRate ?? 0}
              precision={1}
              suffix="%"
              prefix={<AimOutlined />}
              valueStyle={{ color: '#1677ff' }}
            />
          </Col>
          <Col xs={12} lg={4}>
            <Statistic
              title="用户规则数"
              value={data?.ruleCount ?? 0}
              prefix={<TagsOutlined />}
            />
          </Col>
          <Col xs={12} lg={4}>
            <Statistic
              title="规则累计命中"
              value={data?.totalHitCount ?? 0}
              prefix={<FireOutlined />}
              valueStyle={{ color: '#faad14' }}
            />
          </Col>
          <Col xs={12} lg={4}>
            <Statistic
              title="贝叶斯词频词条"
              value={data?.bayesWordCount ?? 0}
              prefix={<BulbOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Col>
        </Row>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card bordered={false} className="chart-card" title="规则命中趋势（按天累计）" loading={loading}>
            {(data?.ruleHitTrend ?? []).length ? (
              <ReactECharts option={trendOption()} style={{ height: 280 }} notMerge lazyUpdate />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无规则命中数据" style={EMPTY_STYLE} />
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card bordered={false} className="chart-card" title="贝叶斯词频 Top 10" loading={loading}>
            {(data?.wordFreqTop ?? []).length ? (
              <ReactECharts option={wordFreqOption()} style={{ height: 280 }} notMerge lazyUpdate />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无词频数据" style={EMPTY_STYLE} />
            )}
          </Card>
        </Col>
      </Row>

      <Card bordered={false} className="chart-card" title="最近修正事件" loading={loading}>
        {(data?.recentCorrections ?? []).length ? (
          <Table<EngineCorrection>
            rowKey="id"
            columns={correctionColumns}
            dataSource={data?.recentCorrections ?? []}
            pagination={false}
            size="middle"
          />
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无修正记录" style={{ height: 120 }} />
        )}
      </Card>
    </div>
  );
}
