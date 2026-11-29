export type InvoiceStatus = 'pending' | 'partial' | 'paid' | 'cancelled';

export interface ChaletPreset {
  id: string;
  name: string;
  location: string;
  nightlyRate: number;
  cleaningFee: number;
  securityDeposit: number;
  maxGuests: number;
  checkInTime: string;
  checkOutTime: string;
  amenities: string[];
  description: string;
  imageKey?: 'sealine' | 'simaisma' | 'pearl';
}

export interface InvoicePaymentDetails {
  method: string;
  bankName: string;
  referenceId: string;
  paidAmount: number;
  receiptId: string;
  paidAt: string;
}

export interface ChaletInvoice {
  id: string;
  invoiceNumber: string;
  chaletName: string;
  location: string;
  guestName: string;
  guestPhone: string;
  guestQid?: string;
  checkInDate: string;
  checkOutDate: string;
  checkInTime: string;
  checkOutTime: string;
  nights: number;
  adultsCount: number;
  childrenCount: number;
  nightlyRate: number;
  cleaningFee: number;
  securityDeposit: number;
  discount: number;
  subtotal: number;
  totalAmount: number;
  depositPaid: number;
  remainingBalance: number;
  currency: string;
  amenities: string[];
  notes: string;
  status: InvoiceStatus;
  createdAt: string;
  paidAt?: string;
  paymentDetails?: InvoicePaymentDetails;
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  chaletName: string;
  guestName: string;
  amount: number;
  currency: string;
  method: string;
  bankName: string;
  referenceId: string;
  status: 'CONFIRMED' | 'CANCELLED';
  timestamp: string;
}
