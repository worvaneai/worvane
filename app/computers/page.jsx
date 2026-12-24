import { Computers } from '@/components/site/Computers';
import { visitor } from '@/lib/accounts/door';

export const metadata = { title: 'Cloud computers', description: 'A cloud computer of your own with Claude Code, Codex, OpenCode, OpenClaw, Hermes Agent or Gemini CLI. Your files and sign-ins stay. From $0.12 an hour, and nothing while it is off.', alternates: { canonical: '/computers' } };
export default async function Page() { return <Computers {...await visitor()} />; }
