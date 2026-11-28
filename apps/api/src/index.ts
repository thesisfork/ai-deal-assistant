import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { configuredPlatforms } from '@deal/adapters';
import type { ApiConfigResponse, Platform, UserProfile } from '@deal/domain';
import { readConfig } from './env';
import { DEFAULT_PROFILE, runSearch } from './search';

const config = readConfig();

function writeJson(response: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'content-type',
  });
  response.end(payload);
}

async function readJsonBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 1_000_000) throw new Error('请求体过大');
    chunks.push(buffer);
  }
  if (chunks.length === 0) return {};
  const text = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error('请求体不是合法 JSON');
  }
}

function platformFlags(): Record<Platform, boolean> {
  const configured = new Set(configuredPlatforms(config.credentials));
  return {
    taobao: configured.has('taobao'),
    jd: configured.has('jd'),
    pdd: configured.has('pdd'),
  };
}

function mode(): 'real' | 'mock' {
  return !config.forceMock && configuredPlatforms(config.credentials).length > 0 ? 'real' : 'mock';
}

const server = createServer(async (request, response) => {
  const method = request.method ?? 'GET';
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);

  if (method === 'OPTIONS') {
    response.writeHead(204, {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'content-type',
    });
    response.end();
    return;
  }

  try {
    if (method === 'GET' && url.pathname === '/health') {
      writeJson(response, 200, {
        ok: true,
        mode: mode(),
        platforms: configuredPlatforms(config.credentials),
        llm: Boolean(config.llm),
      });
      return;
    }

    if (method === 'GET' && url.pathname === '/api/config') {
      const body: ApiConfigResponse = {
        mode: mode(),
        platforms: platformFlags(),
        llm: Boolean(config.llm),
        configuredPlatforms: configuredPlatforms(config.credentials),
      };
      writeJson(response, 200, body);
      return;
    }

    if (method === 'POST' && url.pathname === '/api/search') {
      const body = await readJsonBody(request);
      const query = typeof body.query === 'string' ? body.query.trim() : '';
      if (!query) {
        writeJson(response, 400, { error: '缺少 query' });
        return;
      }
      const profile = (body.profile ?? DEFAULT_PROFILE) as UserProfile;
      const result = await runSearch(query, profile, config);
      writeJson(response, 200, result);
      return;
    }

    writeJson(response, 404, { error: 'Not Found' });
  } catch (error) {
    const warnings = (error as { warnings?: string[] }).warnings ?? [];
    writeJson(response, 502, {
      error: (error as Error).message,
      warnings,
    });
  }
});

server.listen(config.port, () => {
  const platforms = configuredPlatforms(config.credentials);
  console.log(`好价助手 API: http://127.0.0.1:${config.port}`);
  console.log(`模式: ${mode()}${mode() === 'mock' ? '（配置 apps/api/.env 后自动使用真实平台数据）' : ''}`);
  console.log(`已配置平台: ${platforms.length > 0 ? platforms.join(', ') : '无'}`);
  console.log(`LLM 解析: ${config.llm ? '已配置' : '未配置（使用规则解析）'}`);
});
