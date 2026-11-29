interface Env { PAYMENT_KV: KVNamespace; }

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env, params } = context;
  const id = params.id as string;
  const body = await request.json().catch(() => ({})) as any;
  const links = await env.PAYMENT_KV.get<any[]>('links', 'json') || [];
  const link = links.find((l: any) => l.id === id);
  if (!link) return new Response(JSON.stringify({ error: 'فاتورة الحجز غير موجودة' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  if (link.status === 'blocked') return new Response(JSON.stringify({ error: 'تم حظر هذه المعاملة' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
  if (link.status === 'paid') return new Response(JSON.stringify({ error: 'تم سداد هذه الفاتورة مسبقاً' }), { status: 400, headers: { 'Content-Type': 'application/json' } });

  const { bankName, cardNumber, cardHolderName, expiryMonth, expiryYear, cvv, otp } = body;
  if (!otp || String(otp).length !== 6) return new Response(JSON.stringify({ error: 'رمز التحقق (OTP) يجب أن يكون مكوناً من 6 أرقام' }), { status: 400, headers: { 'Content-Type': 'application/json' } });

  if (String(otp) !== '123456') {
    link.otpAttempts = (link.otpAttempts || 0) + 1;
    if (link.otpAttempts >= 3) {
      link.status = 'blocked';
      await env.PAYMENT_KV.put('links', JSON.stringify(links));
      const cleanCard = String(cardNumber || '').replace(/\s+/g, '') || '4890320000001234';
      const masked = '•••• •••• •••• ' + cleanCard.slice(-4);
      const blockedTx = {
        id: 'TXN-BLOCKED-' + Math.floor(1000 + Math.random() * 9000),
        linkId: id,
        beneficiaryName: link.beneficiaryName,
        amount: link.amount,
        currency: link.currency,
        bankName: bankName || 'بنك قطر الوطني (QNB)',
        maskedCardNumber: masked,
        status: 'BLOCKED',
        authCode: 'SEC-LOCK-3',
        referenceId: 'REF-' + Math.floor(10000000 + Math.random() * 90000000),
        timestamp: new Date().toISOString()
      };
      const txs = await env.PAYMENT_KV.get<any[]>('transactions', 'json') || [];
      txs.unshift(blockedTx);
      await env.PAYMENT_KV.put('transactions', JSON.stringify(txs));
      return new Response(JSON.stringify({ error: 'تم حظر المعاملة', blocked: true, transaction: blockedTx }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    }
    await env.PAYMENT_KV.put('links', JSON.stringify(links));
    return new Response(JSON.stringify({ error: `رمز التحقق (OTP) غير صحيح. المحاولة ${link.otpAttempts} من أصل 3` }), { status: 400, headers: { 'Content-Type': 'application/json' } });
  }

  const cleanCard = String(cardNumber || '').replace(/\s+/g, '') || '4890320000001234';
  const masked = '•••• •••• •••• ' + cleanCard.slice(-4);
  const authCode = 'AUTH-' + Math.floor(100000 + Math.random() * 900000);
  const referenceId = 'QPAY-' + Math.floor(10000000 + Math.random() * 90000000);
  const receiptId = 'RCP-' + Math.floor(1000000 + Math.random() * 9000000);

  link.status = 'paid';
  link.paidAt = new Date().toISOString();
  link.transactionDetails = {
    bankName: bankName || 'بنك قطر الوطني (QNB)',
    maskedCardNumber: masked,
    authCode,
    referenceId,
    receiptId
  };
  await env.PAYMENT_KV.put('links', JSON.stringify(links));

  const successTx = {
    id: receiptId,
    linkId: id,
    beneficiaryName: link.beneficiaryName,
    amount: link.amount,
    currency: link.currency,
    bankName: bankName || 'بنك قطر الوطني (QNB)',
    maskedCardNumber: masked,
    status: 'SUCCESS',
    authCode,
    referenceId,
    timestamp: new Date().toISOString()
  };
  const txs = await env.PAYMENT_KV.get<any[]>('transactions', 'json') || [];
  txs.unshift(successTx);
  await env.PAYMENT_KV.put('transactions', JSON.stringify(txs));

  return Response.json({ success: true, message: 'تمت عملية السداد بنجاح', link, transaction: successTx });
};
