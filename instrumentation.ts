/** A page or an address of the site broke on the server: it goes to the owner's page like every other problem. */
export async function onRequestError(error: unknown, _request: unknown, context: { routePath: string }) {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { alarm } = await import('./lib/core/alarm');
  await alarm('SITE ' + context.routePath, error);
}
