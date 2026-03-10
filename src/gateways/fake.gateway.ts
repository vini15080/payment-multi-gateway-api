import { Injectable } from '@nestjs/common';
import {
    PaymentGateway,
    ChargeInput,
    ChargeResult,
    RefundResult,
    TransactionDetails,
} from '../interfaces/payment-gateway.interface';
import { randomUUID } from 'crypto';

// Gateway fake pra testar sem precisar de chaves reais de API
@Injectable()
export class FakeGateway implements PaymentGateway {
    async charge(data: ChargeInput): Promise<ChargeResult> {
        // simula aprovação se o CVV for "000" → recusado, qualquer outro → aprovado
        const isDeclined = data.card?.cvv === '000';

        if (isDeclined) {
            throw new Error('Cartão recusado pelo gateway fake (cvv 000).');
        }

        return {
            transactionId: `fake_${randomUUID()}`,
            status: 'approved',
            amount: data.amount,
            currency: data.currency,
            gatewayResponse: { provider: 'fake', env: 'test' },
        };
    }

    async refund(transactionId: string, amount?: number): Promise<RefundResult> {
        return {
            refundId: `refund_${randomUUID()}`,
            status: 'refunded',
            amount: amount ?? 0,
        };
    }

    async getTransaction(transactionId: string): Promise<TransactionDetails> {
        return {
            transactionId,
            status: 'approved',
            amount: 1000,
            currency: 'BRL',
            createdAt: new Date(),
        };
    }
}
