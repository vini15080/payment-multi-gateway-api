export interface ChargeInput {
  amount: number;
  currency: string;
  paymentMethod: string;
  card?: {
    number: string;
    expMonth: number;
    expYear: number;
    cvv: string;
    holderName: string;
  };
  metadata?: Record<string, string>;
  idempotencyKey?: string;
}

export interface ChargeResult {
  transactionId: string;
  status: 'approved' | 'pending' | 'declined';
  amount: number;
  currency: string;
  gatewayResponse?: Record<string, unknown>;
}

export interface RefundResult {
  refundId: string;
  status: 'refunded' | 'pending';
  amount: number;
}

export interface TransactionDetails {
  transactionId: string;
  status: string;
  amount: number;
  currency: string;
  createdAt: Date;
}

export interface PaymentGateway {
  charge(data: ChargeInput): Promise<ChargeResult>;
  refund(transactionId: string, amount?: number): Promise<RefundResult>;
  getTransaction(transactionId: string): Promise<TransactionDetails>;
}
