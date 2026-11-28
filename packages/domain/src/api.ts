import type { Platform, SearchResult } from './types';

/** 本地 API 返回的搜索元信息 */
export interface SearchApiMeta {
  /** real = 已调用真实联盟 API；mock = 无凭据/失败回退演示数据 */
  mode: 'real' | 'mock';
  /** 各平台返回的报价条数 */
  platforms: Partial<Record<Platform, number>>;
  /** 数据源告警（某平台失败、字段缺失等） */
  warnings: string[];
  /** 是否使用 LLM 做输入解析 */
  llm: boolean;
  /** 搜索耗时（毫秒） */
  durationMs: number;
  /** 给 UI 展示的 Agent 过程说明 */
  thoughts: string[];
}

export interface SearchApiResponse {
  meta: SearchApiMeta;
  result: SearchResult;
}

export interface ApiConfigResponse {
  mode: 'real' | 'mock';
  platforms: Record<Platform, boolean>;
  llm: boolean;
  /** 已配置的平台名，便于 UI 展示 */
  configuredPlatforms: Platform[];
}
