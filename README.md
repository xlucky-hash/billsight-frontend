# Billsight · 多源账单管理与个人财务分析系统（前端）

面向个人用户的账单聚合与财务分析前端。支持官方 CSV / Excel 账单、支付截图 OCR、支付宝 / 微信账单源等多通道导入，两级共识智能分类（规则 + 朴素贝叶斯 → 大模型兜底）与人工校对反哺，提供财务概览、账单校对、财务报表与分享、智能引擎、账户与规则管理。

> 智能应用开发比赛 · 赛题 B · 队伍：黎德锦、陈梦琪 · 报名序号：2

---

## 功能一览

| 模块 | 路由 | 说明 |
| --- | --- | --- |
| 登录 | `/login` | 账号登录，Token 持久化，路由守卫拦截未登录访问 |
| 财务概览 | `/dashboard` | 本月收支、结余、分类占比、收支趋势、最近交易（主行展示商品说明） |
| 账单导入 | `/import` | 新建导入：官方 CSV / 支付截图 OCR / 支付宝扫码等通道；解析进度轮询、待校对表格、黄标提示低置信度、下拉修正分类、确认入库（展示入库 / 修正 / 反哺条数）、重复导入判重提示、导入历史（创建时间、状态、进度） |
| 账单校对 | `/transactions` | 分页、关键词搜索（对方 / 商品说明）、分类筛选、逐条修改分类并标记纠错 |
| 报表分析 | `/reports` | 月度收支汇总、收入构成与支出趋势、分类排行、消费洞察（支持流式生成）、报表导出、生成分享链接 |
| 分享页 | `/share/r/:token` | 免登录只读消费报表，展示分享方设置的月度数据 |
| 账户管理 | `/accounts` | 多账户增删改查与余额汇总 |
| 规则管理 | `/rules` | 用户级关键词规则维护与命中统计 |
| 智能引擎 | `/engine` | 分类引擎指标、规则 / 贝叶斯 / 大模型调用占比、量化评测结果（accuracy、Macro-F1 等） |

## 技术栈

- **构建**：Vite 5 + TypeScript 5.6（`strict` 模式）
- **框架**：React 18 + React Router 6
- **UI**：Ant Design 5 + @ant-design/icons
- **状态**：Zustand 4（用户态、登录持久化）
- **请求**：Axios 统一封装，请求 / 响应拦截器（`token` 请求头）
- **图表**：ECharts 5 + echarts-for-react
- **Mock**：MSW 2（可选，前端可脱离后端独立演示）
- **测试**：Vitest 2 + Testing Library + jsdom（5 个测试文件 41 条用例）
- **规范**：ESLint 8 + Prettier 3

## 快速开始

环境要求：**Node.js ≥ 18**（推荐 20 LTS）

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器（默认走真实后端，/api 代理到 http://localhost:8080）
npm run dev
# 打开 http://localhost:5173

# 3. 运行单元测试
npm test

# 4. 代码检查 / 格式化
npm run lint
npm run format

# 5. 生产构建（产物输出到 dist/）
npm run build

# 6. 本地预览构建产物
npm run preview
```

## 运行模式

前端通过环境变量切换数据来源（见 `.env.development`，可按需复制 `.env.example` 为 `.env.local` 覆盖）：

| 变量 | 含义 |
| --- | --- |
| `VITE_API_BASE_URL` | 接口基地址，默认 `/api` |
| `VITE_USE_MOCK` | `true` 启用 MSW 本地 Mock；`false` 走真实后端 |

**联调真实后端（默认）**

```env
VITE_API_BASE_URL=/api
VITE_USE_MOCK=false
```

开发模式下 `vite.config.ts` 已将 `/api` 代理到 `http://localhost:8080`；生产部署由 Nginx 反向代理 `/api` 到后端集群。

**纯前端演示（无后端）**

```env
VITE_API_BASE_URL=/api
VITE_USE_MOCK=true
```

启动时动态加载 MSW Worker，由 `src/mocks/handlers.ts` + `data.ts` 提供全链路演示数据。

后端仓库：[billsight-backend](https://github.com/xlucky-hash/billsight-backend)（构建、数据库初始化与 Docker 一键部署方式见其 README）

## 目录结构

```
src/
├── api/          # 接口封装，按业务域拆分（auth/files/importBatches/transactions/reports/rules/accounts/engine/share/billSource/categories）
├── components/   # 通用组件（AmountText、AccountSelect、StatusTag 等）
├── layouts/      # BasicLayout 主框架（侧边导航 + 页头）
├── mocks/        # MSW 手写 Mock：handlers.ts 路由 + data.ts 演示数据
├── pages/        # 页面：dashboard/import/transactions/reports/share/accounts/rules/engine/login
├── router/       # 路由表与登录守卫（RequireAuth / GuestOnly）
├── store/        # Zustand 状态：用户态与登录持久化
├── styles/       # 全局样式与主题变量
├── test/         # 测试初始化（jsdom + jest-dom）
├── types/        # TypeScript 类型定义
└── utils/        # 请求实例、鉴权、格式化、常量
```

## 测试覆盖

`npm test` 运行 Vitest，共 5 个测试文件 41 条用例：

| 测试文件 | 覆盖内容 |
| --- | --- |
| `src/components/AmountText/__tests__/AmountText.test.tsx` | 金额格式化、收支方向着色与符号展示 |
| `src/store/__tests__/userStore.test.ts` | 登录态持久化、登出清理 |
| `src/utils/__tests__/auth.test.ts` | Token 读取 / 写入 / 清理 |
| `src/utils/__tests__/format.test.ts` | 日期、金额等格式化函数 |
| `src/utils/__tests__/constants.test.ts` | 分类、来源、状态等常量映射 |

## 已知限制

1. 产物未分包（路由懒加载 / `manualChunks` 未启用），首屏体积偏大。
2. 导入进度采用固定间隔轮询，缺少超时上限与指数退避。
3. Token 存于 `localStorage`，后续可迁移至 HttpOnly Cookie。
4. 缺少全局 ErrorBoundary，单个组件异常可能导致白屏。
5. 报表分类排行在前端截取排序，数据量增大后应下沉到服务端聚合。
6. 生产环境依赖 Nginx 反向代理 `/api`，前端构建产物本身不包含后端地址。

## 相关文档

需求分析、原型设计、数据库设计、接口设计、初步验证等技术文档随比赛材料提交。
