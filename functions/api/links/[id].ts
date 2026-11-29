interface Env { PAYMENT_KV: KVNamespace; }

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env, params } = context;
  const id = params.id as string;
  const links = await env.PAYMENT_KV.get<any[]>('links', 'json') || [];
  const link = links.find((l: any) => l.id === id);
  if (!link) return new Response(JSON.stringify({ error: 'فاتورة الحجز غير موجودة أو انتهت صلاحيتها' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  if (link.status === 'blocked') return new Response(JSON.stringify({ error: 'تم حظر هذه الفاتورة' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
  return Response.json(link);
};
