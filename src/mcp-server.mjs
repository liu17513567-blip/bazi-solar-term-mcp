/**
 * Standards-compliant MCP (Model Context Protocol) JSON-RPC 2.0 stdio server (MIT).
 * Zero external protocol dependencies — works out-of-the-box with Claude Desktop,
 * Claude Code, Cursor, Codex, Antigravity, Windsurf, and any MCP client.
 */
import readline from 'node:readline';
import {
  analyzeBaziCompatibilitySummary,
  auditLlmBaziAnswer,
  calculateBaziChart,
  check2027LoveTiming,
  checkSolarTermBoundary,
} from './engine.mjs';

const SERVER_INFO = {
  name: 'bazi-solar-term-mcp',
  version: '1.2.0',
};

const PROTOCOL_VERSION = '2024-11-05';

const PERSON_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    birthDateTime: {
      type: 'string',
      description:
        'Local civil birth date and time in "YYYY-MM-DD HH:mm" (or "YYYY-MM-DD" if birth hour is unknown). Range: 1895-2100.',
    },
    gender: {
      type: 'string',
      enum: ['male', 'female'],
      description: 'Optional biological/traditional BaZi gender ("male" or "female") for Spouse Star lookup.',
    },
    city: {
      type: 'string',
      description:
        'Optional birthplace city name in English, Japanese, or Chinese (e.g., "Tokyo", "Taipei", "New York").',
    },
    timeZone: {
      type: 'string',
      description: 'Optional explicit IANA time zone (e.g., "Asia/Tokyo", "Asia/Taipei"). Overrides city lookup.',
    },
    longitude: {
      type: 'number',
      description: 'Optional birthplace longitude in decimal degrees (East positive).',
    },
    useTrueSolarTime: {
      type: 'boolean',
      description: 'Apply True Solar Time correction (longitude + NOAA equation of time). Default: true.',
      default: true,
    },
  },
  required: ['birthDateTime'],
  additionalProperties: false,
};

export const MCP_TOOLS = [
  {
    name: 'calculate_bazi_chart',
    description:
      'Deterministically compute exact BaZi (Four Pillars of Destiny / 四柱推命 / 八字) stems, branches, Day Master, and Five Elements using astronomical 24 solar-term transitions, IANA historical DST rollback, and optional birthplace True Solar Time calibration. Always use this instead of guessing pillars.',
    inputSchema: {
      type: 'object',
      properties: {
        birthDateTime: {
          type: 'string',
          description: 'Local civil birth date and time in "YYYY-MM-DD HH:mm" (or "YYYY-MM-DD" if hour is unknown). Range: 1895-2100.',
        },
        city: {
          type: 'string',
          description: 'Optional birthplace city name in English, Japanese, or Chinese (e.g., "Tokyo", "東京", "Taipei", "台北市", "Osaka", "New York").',
        },
        timeZone: {
          type: 'string',
          description: 'Optional explicit IANA time zone (e.g., "Asia/Tokyo", "Asia/Taipei"). Overrides city lookup.',
        },
        longitude: {
          type: 'number',
          description: 'Optional birthplace longitude in decimal degrees (East positive, e.g., 139.6917 for Tokyo, 121.5654 for Taipei).',
        },
        useTrueSolarTime: {
          type: 'boolean',
          description: 'Apply True Solar Time correction (longitude + NOAA equation of time). Default: true.',
          default: true,
        },
      },
      required: ['birthDateTime'],
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'check_solar_term_boundary',
    description:
      'Return exact astronomical 24 Solar Term (二十四節気 / 二十四節氣) transition timestamps for a birth year and flag whether the birthday sits near a high-hallucination month or year pillar boundary (such as LiChun / 立春).',
    inputSchema: {
      type: 'object',
      properties: {
        birthDateTime: {
          type: 'string',
          description: 'Birth date/time in "YYYY-MM-DD HH:mm" or "YYYY-MM-DD".',
        },
        city: {
          type: 'string',
          description: 'Optional birthplace city name for UTC solar-term time-zone alignment (e.g., "Tokyo", "Taipei", "New York").',
        },
        timeZone: {
          type: 'string',
          description: 'Optional explicit IANA time zone (defaults to Asia/Shanghai UTC+8 when omitted).',
        },
        windowHours: {
          type: 'number',
          description: 'Proximity threshold in hours to flag as high-risk boundary (default: 24).',
          default: 24,
        },
      },
      required: ['birthDateTime'],
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'audit_llm_bazi_answer',
    description:
      'Verify an LLM or human-computed BaZi Four Pillars chart against exact astronomical ground truth and report which pillars or Day Master were miscalculated.',
    inputSchema: {
      type: 'object',
      properties: {
        birthDateTime: { type: 'string', description: 'Birth date/time in "YYYY-MM-DD HH:mm".' },
        claimedYear: { type: 'string', description: 'Claimed Year Pillar GanZhi (e.g., "丙子").' },
        claimedMonth: { type: 'string', description: 'Claimed Month Pillar GanZhi (e.g., "庚寅").' },
        claimedDay: { type: 'string', description: 'Claimed Day Pillar GanZhi (e.g., "戊午").' },
        claimedHour: { type: 'string', description: 'Optional claimed Hour Pillar GanZhi (e.g., "壬子").' },
        city: { type: 'string', description: 'Optional birthplace city.' },
        timeZone: { type: 'string', description: 'Optional explicit IANA time zone.' },
        longitude: { type: 'number', description: 'Optional explicit longitude.' },
        useTrueSolarTime: { type: 'boolean', default: true },
      },
      required: ['birthDateTime', 'claimedYear', 'claimedMonth', 'claimedDay'],
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'analyze_bazi_compatibility_summary',
    description:
      'Compute a deterministic, non-fatalistic dual BaZi (Four Pillars) relationship synastry summary for two people. Evaluates Day Master interaction (Five Combination / Five-Element flow / Ten Gods), Spouse Palace (Day Branch) dynamics, cross-pillar Year/Month/Day branch harmonies and friction, and Five Elements complementarity—with clean 3-pillar handling when either birth hour is unknown and strictly no numeric compatibility scores.',
    inputSchema: {
      type: 'object',
      properties: {
        personA: {
          ...PERSON_INPUT_SCHEMA,
          description: 'Birth data for Person A.',
        },
        personB: {
          ...PERSON_INPUT_SCHEMA,
          description: 'Birth data for Person B.',
        },
        locale: {
          type: 'string',
          enum: ['en', 'zh-hant', 'zh-hans', 'ja'],
          description: 'Preferred locale for next-step Fate Partner tool links (default: "en").',
          default: 'en',
        },
      },
      required: ['personA', 'personB'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'check_2027_love_timing',
    description:
      'Compute deterministic 2027 Ding-Wei (Yin Fire Goat / 丁未) relationship timing signals and all 12 exact solar-term monthly pacing windows for an individual (solo mode) or a couple (when personB is provided). Uses exact UTC solar-term transitions, Spouse Palace vs Wei interactions, Ten Gods, HongLuan/TianXi/Peach Blossom flags, and Tai Sui month signals—calmly distinguishing supportive windows from mindful-communication months without fatalism.',
    inputSchema: {
      type: 'object',
      properties: {
        personA: {
          ...PERSON_INPUT_SCHEMA,
          description: 'Birth data for Person A (required).',
        },
        personB: {
          ...PERSON_INPUT_SCHEMA,
          description: 'Optional birth data for Person B. When supplied, runs in couple synchronization mode.',
        },
        locale: {
          type: 'string',
          enum: ['en', 'zh-hant', 'zh-hans', 'ja'],
          description: 'Preferred locale for calendar date-range convention (JST for ja, CST UTC+8 for others) and next-step links (default: "en").',
          default: 'en',
        },
      },
      required: ['personA'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  },
];

export function handleJsonRpcMessage(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const { id, method, params } = msg;

  // Notifications carry no id and expect no response
  if (id === undefined || id === null) return null;

  try {
    if (method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion ?? PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      };
    }

    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };
    }

    if (method === 'resources/list') {
      return { jsonrpc: '2.0', id, result: { resources: [] } };
    }

    if (method === 'resources/templates/list') {
      return { jsonrpc: '2.0', id, result: { resourceTemplates: [] } };
    }

    if (method === 'prompts/list') {
      return { jsonrpc: '2.0', id, result: { prompts: [] } };
    }

    if (method === 'tools/call') {
      const toolName = params?.name;
      const args = params?.arguments ?? {};
      let output;
      if (toolName === 'calculate_bazi_chart') {
        output = calculateBaziChart(args);
      } else if (toolName === 'check_solar_term_boundary') {
        output = checkSolarTermBoundary(args);
      } else if (toolName === 'audit_llm_bazi_answer') {
        output = auditLlmBaziAnswer(args);
      } else if (toolName === 'analyze_bazi_compatibility_summary') {
        output = analyzeBaziCompatibilitySummary(args);
      } else if (toolName === 'check_2027_love_timing') {
        output = check2027LoveTiming(args);
      } else {
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Unknown tool: ${toolName}` },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(output, null, 2) }],
          isError: false,
        },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    };
  } catch (error) {
    if (method === 'tools/call') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: `Error: ${error?.message ?? String(error)}` }],
          isError: true,
        },
      };
    }
    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message: error?.message ?? 'Internal error' },
    };
  }
}

export function startMcpStdioServer() {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })}\n`,
      );
      return;
    }
    const response = handleJsonRpcMessage(parsed);
    if (response) {
      process.stdout.write(`${JSON.stringify(response)}\n`);
    }
  });
}
