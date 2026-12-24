/** The sizes of a user's own computer. Each processor comes with 2 GB of memory. The hour is a little above what Vercel asks for the memory. */
export const SIZES = {
  small: { name: 'Small', cpus: 2, gb: 4, hour: 120_000, for: 'One agent, a browser, everyday work' },
  medium: { name: 'Medium', cpus: 4, gb: 8, hour: 240_000, for: 'Two or three agents, larger projects' },
  large: { name: 'Large', cpus: 8, gb: 16, hour: 480_000, for: 'Builds, tests and data that take long' },
} as const;
export type Size = keyof typeof SIZES;
/** What one processor costs for an hour of real work, on every size. */
export const CPU_HOUR = 170_000;
export const isSize = (v: unknown): v is Size => typeof v === 'string' && Object.hasOwn(SIZES, v);

/** Agents that open with one press. `first` is how long the first start takes when it is not on the computer yet. worker/box/desk.py knows the same names. */
export const AGENTS = [
  { id: 'claude', name: 'Claude Code', by: 'Anthropic', does: 'Writes and changes code, runs it and fixes what breaks.', account: 'your Claude account' },
  { id: 'codex', name: 'Codex', by: 'OpenAI', does: 'Works through a coding task and shows you the changes.', account: 'your ChatGPT account' },
  { id: 'opencode', name: 'OpenCode', by: 'open source', does: 'A coding agent that works with the model you choose.', account: 'the model provider you choose' },
  { id: 'openclaw', name: 'OpenClaw', by: 'open source', does: 'A personal assistant you reach from WhatsApp, Telegram or Slack.', account: 'the model provider you choose', first: 'about a minute' },
  { id: 'hermes', name: 'Hermes Agent', by: 'Nous Research', does: 'An agent that remembers and writes its own skills as it works.', account: 'the model provider you choose', first: 'about two minutes' },
  { id: 'gemini', name: 'Gemini CLI', by: 'Google', does: 'Reads large projects and answers in the terminal.', account: 'your Google account or key', first: 'under a minute' },
] as const;
export const isAgent = (v: unknown) => AGENTS.some((a) => a.id === v);
