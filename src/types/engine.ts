/** 智能引擎看板 */

export interface RuleHitTrend {
  date: string;
  hitCount: number;
}

export interface WordFreqItem {
  categoryName: string;
  word: string;
  freqCount: number;
}

export interface EngineCorrection {
  id: number;
  txnId: number;
  feature: string;
  fromCategoryName: string;
  toCategoryName: string;
  source: string;
  createdAt: string;
}

export interface EngineOverview {
  correctionRate: number;
  accuracyRate: number;
  ruleCount: number;
  totalHitCount: number;
  bayesCategoryCount: number;
  bayesWordCount: number;
  ruleHitTrend: RuleHitTrend[];
  wordFreqTop: WordFreqItem[];
  recentCorrections: EngineCorrection[];
}
