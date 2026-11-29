interface Env { PAYMENT_KV: KVNamespace; }

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const txs = await context.env.PAYMENT_KV.get<any[]>('transactions', 'json') || [];
  return Response.json(txs);
};
