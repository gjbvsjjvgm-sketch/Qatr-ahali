interface Env { PAYMENT_KV: KVNamespace; }

export const onRequestPost: PagesFunction<Env> = async () => {
  return Response.json({ success: true });
};
