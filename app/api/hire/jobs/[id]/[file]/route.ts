import { jobFile } from '@/lib/money/hire';
import { sendFile } from '@/lib/core/send';

export const GET = async (req: Request, { params }: { params: Promise<{ id: string; file: string }> }) => {
  const { id, file } = await params, f = await jobFile(id.slice(0, 60), file.slice(0, 40));
  return f ? sendFile(f, req, 'private, max-age=86400') : Response.json({ error: 'There is no such file.' }, { status: 404 });
};
