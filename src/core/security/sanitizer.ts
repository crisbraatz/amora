export interface SanitizeResult {
  readonly text: string;
  readonly redactedCount: number;
  readonly categories: readonly string[];
}

interface RedactionRule {
  readonly category: string;
  readonly pattern: RegExp;
  readonly replace: (match: string, ...groups: string[]) => string;
}

const PLACEHOLDER_VALUE = /^(?:<[^>]+>|\[REDACTED[^\]]*\]|redacted|example|changeme|placeholder|dummy|test|none|null|true|false|\$\{[^}]+\}|\$[A-Z0-9_]+)$/i;

const REDACTION_RULES: readonly RedactionRule[] = [
  {
    category: "private_key",
    pattern:
      /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
    replace: () => "[REDACTED:PRIVATE_KEY]",
  },
  {
    category: "provider_token",
    pattern:
      /\b(?:ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|ghu_[A-Za-z0-9]{20,}|ghs_[A-Za-z0-9]{20,}|ghr_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}|rk_live_[A-Za-z0-9]{16,}|npm_[A-Za-z0-9]{20,}|pypi-[A-Za-z0-9_-]{20,}|hf_[A-Za-z0-9]{20,}|glpat-[A-Za-z0-9_-]{16,}|xox[baprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35})\b/g,
    replace: () => "[REDACTED:TOKEN]",
  },
  {
    category: "jwt",
    pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
    replace: () => "[REDACTED:JWT]",
  },
  {
    category: "auth_header",
    pattern: /\b(Authorization\s*:\s*(?:Bearer|Basic|Token)\s+)([A-Za-z0-9._~+/=-]{8,})/gi,
    replace: (_match: string, prefix = "") => `${prefix}[REDACTED:AUTH]`,
  },
  {
    category: "bearer_token",
    pattern: /\b(Bearer\s+)([A-Za-z0-9._~+/=-]{16,})/g,
    replace: (_match: string, prefix = "") => `${prefix}[REDACTED:AUTH]`,
  },
  {
    category: "url_credentials",
    pattern: /\b([a-z][a-z0-9+.-]*:\/\/)([^/\s:@]+):([^/\s@]+)@/gi,
    replace: (_match: string, scheme = "", user = "") => `${scheme}${user}:[REDACTED:PASSWORD]@`,
  },
  {
    category: "secret_assignment",
    pattern:
      /\b([A-Z0-9_]*(?:API_KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_KEY|CLIENT_SECRET|PRIVATE_KEY|PASSWORD|PASSWD|DB_PASS|WEBHOOK_SECRET)\s*[:=]\s*["']?)([^\s"'`,;]{8,})(["']?)/gi,
    replace: (match: string, prefix = "", value = "", suffix = "") => {
      if (PLACEHOLDER_VALUE.test(value)) {
        return match;
      }
      return `${prefix}[REDACTED:SECRET]${suffix}`;
    },
  },
];

export function sanitizeText(input: string): SanitizeResult {
  let current = input;
  let redactedCount = 0;
  const foundCategories = new Set<string>();

  for (const rule of REDACTION_RULES) {
    current = current.replace(rule.pattern, (match: string, ...args: unknown[]) => {
      const groups = args.filter((item): item is string => typeof item === "string");
      const replaced = rule.replace(match, ...groups);
      if (replaced !== match) {
        redactedCount += 1;
        foundCategories.add(rule.category);
      }
      return replaced;
    });
  }

  return {
    text: current,
    redactedCount,
    categories: [...foundCategories],
  };
}

export function sanitizeJsonValue<T>(value: T): {
  readonly value: T;
  readonly redactedCount: number;
  readonly categories: readonly string[];
} {
  let totalRedacted = 0;
  const allCategories = new Set<string>();

  function walk(node: unknown): unknown {
    if (typeof node === "string") {
      const res = sanitizeText(node);
      totalRedacted += res.redactedCount;
      for (const cat of res.categories) {
        allCategories.add(cat);
      }
      return res.text;
    }
    if (Array.isArray(node)) {
      return node.map((item) => walk(item));
    }
    if (node !== null && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node)) {
        out[k] = walk(v);
      }
      return out;
    }
    return node;
  }

  return {
    value: walk(value) as T,
    redactedCount: totalRedacted,
    categories: [...allCategories],
  };
}
