import { serve } from '@/lib/publish/sites';

/** Sites that Builder made. They are strangers here: see the rules that serve() sends along. */
export async function GET(req: Request, { params }: { params: Promise<{ p?: string[] }> }) {
  return serve(((await params).p ?? []).map((x) => { try { return decodeURIComponent(x); } catch { return x; } }), req);
}
