interface Env { PAYMENT_KV: KVNamespace; }

interface PaymentLink {
  id: string;
  beneficiaryName: string;
  amount: number;
  currency: string;
  description: string;
  chaletName?: string;
  checkInDate?: string;
  checkOutDate?: string;
  createdAt: string;
  status: 'active' | 'paid' | 'blocked' | 'expired';
  otpAttempts: number;
  paidAt?: string;
  transactionDetails?: {
    bankName: string;
    maskedCardNumber: string;
    authCode: string;
    referenceId: string;
    receiptId: string;
  };
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  if (request.method === 'GET') {
    const links = await env.PAYMENT_KV.get<PaymentLink[]>('links', 'json') || [];
    return Response.json(links);
  }
  if (request.method === 'POST') {
    let body: any = {};
    try { body = await request.json(); } catch {}
    const { beneficiaryName, amount, description, chaletName, checkInDate, checkOutDate } = body;
    if (!beneficiaryName || !amount || isNaN(Number(amount))) {
      return new Response(JSON.stringify({ error: 'اسم العميل والمبلغ مطلوبان بشكل صحيح' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    const id = `QTR-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const newLink: PaymentLink = {
      id,
      beneficiaryName: String(beneficiaryName).trim(),
      amount: Number(amount),
      currency: 'QAR',
      description: description ? String(description).trim() : 'حجز شاليه قطري',
      chaletName: chaletName ? String(chaletName).trim() : 'شاليه سيلين الفاخر',
      checkInDate: checkInDate || '',
      checkOutDate: checkOutDate || '',
      createdAt: new Date().toISOString(),
      status: 'active',
      otpAttempts: 0
    };
    const links = await env.PAYMENT_KV.get<PaymentLink[]>('links', 'json') || [];
    links.unshift(newLink);
    await env.PAYMENT_KV.put('links', JSON.stringify(links));
    return new Response(JSON.stringify(newLink), { status: 201, headers: { 'Content-Type': 'application/json' } });
  }
  return new Response('Method not allowed', { status: 405 });
};
