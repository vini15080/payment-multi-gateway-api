import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import {
    PaymentGateway,
    ChargeInput,
    ChargeResult,
    RefundResult,
    TransactionDetails,
} from '../interfaces/payment-gateway.interface';

@Injectable()
export class StripeGateway implements PaymentGateway {
    private stripe: Stripe;

    constructor(private configService: ConfigService) {
        this.stripe = new Stripe(this.configService.get<string>('STRIPE_SECRET_KEY'), {
            apiVersion: '2023-10-16',
        });
    }

    async charge(data: ChargeInput): Promise<ChargeResult> {
        // cria um paymentIntent no stripe
        const paymentIntent = await this.stripe.paymentIntents.create({
            amount: data.amount, // stripe trabalha em centavos
            currency: data.currency.toLowerCase(),
            payment_method_types: ['card'],
            metadata: data.metadata ?? {},
        });

        return {
            transactionId: paymentIntent.id,
            status: this.mapStatus(paymentIntent.status),
            amount: paymentIntent.amount,
            currency: paymentIntent.currency,
            gatewayResponse: { id: paymentIntent.id, status: paymentIntent.status },
        };
    }

    async refund(transactionId: string, amount?: number): Promise<RefundResult> {
        const refundData: Stripe.RefundCreateParams = { payment_intent: transactionId };
        if (amount) refundData.amount = amount;

        const refund = await this.stripe.refunds.create(refundData);

        return {
            refundId: refund.id,
            status: refund.status === 'succeeded' ? 'refunded' : 'pending',
            amount: refund.amount,
        };
    }

    async getTransaction(transactionId: string): Promise<TransactionDetails> {
        const intent = await this.stripe.paymentIntents.retrieve(transactionId);

        return {
            transactionId: intent.id,
            status: intent.status,
            amount: intent.amount,
            currency: intent.currency,
            createdAt: new Date(intent.created * 1000),
        };
    }

    private mapStatus(stripeStatus: string): 'approved' | 'pending' | 'declined' {
        const map: Record<string, 'approved' | 'pending' | 'declined'> = {
            succeeded: 'approved',
            requires_payment_method: 'declined',
            processing: 'pending',
            requires_action: 'pending',
        };
        return map[stripeStatus] ?? 'pending';
    }
}
