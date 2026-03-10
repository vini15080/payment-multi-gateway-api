import { Injectable, NotFoundException } from '@nestjs/common';
import { GatewayFactory } from './gateway.factory';
import { CreatePaymentDto } from '../controllers/dto/create-payment.dto';
import { RefundPaymentDto } from '../controllers/dto/refund-payment.dto';

// em prod isso viria do banco (TypeORM, Prisma etc.)
// aqui uso um Map em memória pra simplificar
const paymentsStore = new Map<string, any>();

@Injectable()
export class PaymentService {
    constructor(private gatewayFactory: GatewayFactory) { }

    async processPayment(data: CreatePaymentDto) {
        const gateway = this.gatewayFactory.create(data.gateway);

        const result = await gateway.charge({
            amount: data.amount,
            currency: data.currency,
            paymentMethod: data.paymentMethod,
            card: data.card,
            metadata: data.metadata,
        });

        // nunca salvo dados de cartão — só o token/id do gateway
        const payment = {
            id: result.transactionId,
            gateway: data.gateway,
            amount: result.amount,
            currency: result.currency,
            status: result.status,
            gatewayRef: result.transactionId,
            metadata: data.metadata ?? {},
            createdAt: new Date(),
        };

        paymentsStore.set(payment.id, payment);

        return payment;
    }

    async findById(id: string) {
        const payment = paymentsStore.get(id);
        if (!payment) {
            throw new NotFoundException(`Pagamento com id "${id}" não encontrado.`);
        }
        return payment;
    }

    async refund(paymentId: string, dto: RefundPaymentDto) {
        const payment = await this.findById(paymentId);
        const gateway = this.gatewayFactory.create(payment.gateway);

        const result = await gateway.refund(payment.gatewayRef, dto.amount);

        // atualiza o status no store
        payment.status = 'refunded';
        paymentsStore.set(paymentId, payment);

        return result;
    }

    async listAll() {
        return Array.from(paymentsStore.values());
    }
}
