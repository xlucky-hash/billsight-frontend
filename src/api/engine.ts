import type { EngineOverview } from '@/types/engine';
import { http } from '@/utils/request';

/** 智能引擎看板汇总 */
export function getEngineOverview(): Promise<EngineOverview> {
  return http.get<EngineOverview>('/engine/overview');
}
