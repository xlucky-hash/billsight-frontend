/** 账单数据源（API 对接） */

/** 数据源类型：FILE 文件导入 / ALIPAY 支付宝 / WECHAT 微信 */
export type BillSourceType = 'ALIPAY' | 'WECHAT';

/** 数据源信息（列表项） */
export interface BillSourceInfo {
  type: string;
  name: string;
  desc: string;
}

/** 拉取账单的返回结果（复用文件上传的 batchId 结构，走同一轮询逻辑） */
export interface FetchSourceResult {
  batchId: string;
}
