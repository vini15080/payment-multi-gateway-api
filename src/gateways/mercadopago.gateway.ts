import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import {
    PaymentGateway,
    ChargeInput,
    ChargeResult,
    RefundResult,
    TransactionDetails,
} from '../interfaces/payment-gateway.interface';

@Injectable()
export class MercadoPagoGateway implements PaymentGateway {
    private baseUrl = 'https://api.mercadopago.com';
    private accessToken: string;

    constructor(private configService: ConfigService) {
        this.accessToken = this.configService.get<string>('MP_ACCESS_TOKEN');
    }

    private get headers() {
        return {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
        };
    }

    async charge(data: ChargeInput): Promise<ChargeResult> {
        const body = {
            transaction_amount: data.amount / 100, // MP trabalha com valor real, não centavos
            installments: 1,
            payment_method_id: 'visa',
            token: data.card?.number, // em prod seria o token gerado pelo SDK do MP no frontend
            metadata: data.metadata ?? {},
        };

        const response = await axios.post(`${this.baseUrl}/v1/payments`, body, {
            headers: this.headers,
        });

        const payment = response.data;

        return {
            transactionId: String(payment.id),
            status: this.mapStatus(payment.status),
            amount: payment.transaction_amount * 100,
            currency: payment.currency_id,
            gatewayResponse: { id: payment.id, status: payment.status },
        };
    }

    async refund(transactionId: string, amount?: number): Promise<RefundResult> {
        const body = amount ? { amount: amount / 100 } : {};
        const response = await axios.post(
            `${this.baseUrl}/v1/payments/${transactionId}/refunds`,
            body,
            { headers: this.headers },
        );

        return {
            refundId: String(response.data.id),
            status: 'refunded',
            amount: response.data.amount * 100,
        };
    }

    async getTransaction(transactionId: string): Promise<TransactionDetails> {
        const response = await axios.get(
            `${this.baseUrl}/v1/payments/${transactionId}`,
            { headers: this.headers },
        );

        const payment = response.data;

        return {
            transactionId: String(payment.id),
            status: payment.status,
            amount: payment.transaction_amount * 100,
            currency: payment.currency_id,
            createdAt: new Date(payment.date_created),
        };
    }

    private mapStatus(mpStatus: string): 'approved' | 'pending' | 'declined' {
        const map: Record<string, 'approved' | 'pending' | 'declined'> = {
            approved: 'approved',
            rejected: 'declined',
            pending: 'pending',
            in_process: 'pending',
        };
        return map[mpStatus] ?? 'pending';
    }
}
