import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Credentials } from '@deal/adapters';

export interface LlmConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
  timeoutMs: number;
}

export interface AppConfig {
  port: number;
  credentials: Credentials;
  llm?: LlmConfig;
  forceMock: boolean;
}

function parseEnvFile(path: string): Record<string, string> {
  const values: Record<string, string> = {};
  const content = readFileSync(path, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const index = line.indexOf('=');
    if (index <= 0) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

/** 读取 apps/api/.env 与仓库根 .env（已存在的进程环境变量优先） */
export function loadEnvFiles(): void {
  const candidates = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../../.env')];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    const values = parseEnvFile(file);
    for (const [key, value] of Object.entries(values)) {
      if (process.env[key] === undefined || process.env[key] === '') {
        process.env[key] = value;
      }
    }
  }
}

const env = (key: string, fallback = ''): string => (process.env[key] ?? fallback).trim();

export function readConfig(): AppConfig {
  loadEnvFiles();

  const credentials: Credentials = {};

  if (env('TAOBAO_APP_KEY') && env('TAOBAO_APP_SECRET')) {
    credentials.taobao = {
      appKey: env('TAOBAO_APP_KEY'),
      appSecret: env('TAOBAO_APP_SECRET'),
      adzoneId: env('TAOBAO_ADZONE_ID'),
      endpoint: env('TAOBAO_ENDPOINT') || undefined,
    };
  }
  if (env('JD_APP_KEY') && env('JD_APP_SECRET')) {
    credentials.jd = {
      appKey: env('JD_APP_KEY'),
      appSecret: env('JD_APP_SECRET'),
      accessToken: env('JD_ACCESS_TOKEN') || undefined,
      endpoint: env('JD_ENDPOINT') || undefined,
    };
  }
  if (env('PDD_CLIENT_ID') && env('PDD_CLIENT_SECRET')) {
    credentials.pdd = {
      clientId: env('PDD_CLIENT_ID'),
      clientSecret: env('PDD_CLIENT_SECRET'),
      pid: env('PDD_PID'),
      endpoint: env('PDD_ENDPOINT') || undefined,
    };
  }

  const llmApiKey = env('LLM_API_KEY');
  const llm: LlmConfig | undefined = llmApiKey
    ? {
        baseUrl: env('LLM_BASE_URL', 'https://api.openai.com/v1'),
        apiKey: llmApiKey,
        model: env('LLM_MODEL', 'gpt-4o-mini'),
        timeoutMs: Number(env('LLM_TIMEOUT_MS', '8000')) || 8000,
      }
    : undefined;

  return {
    port: Number(env('PORT', '8787')) || 8787,
    credentials,
    llm,
    forceMock: env('API_FORCE_MOCK') === '1',
  };
}
