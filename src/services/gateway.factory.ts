import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StripeGateway } from '../gateways/stripe.gateway';
import { MercadoPagoGateway } from '../gateways/mercadopago.gateway';
import { FakeGateway } from '../gateways/fake.gateway';
import { PaymentGateway } from '../interfaces/payment-gateway.interface';

@Injectable()
export class GatewayFactory {
    constructor(private configService: ConfigService) { }

    create(provider: string): PaymentGateway {
        switch (provider) {
            case 'stripe':
                return new StripeGateway(this.configService);
            case 'mercadopago':
                return new MercadoPagoGateway(this.configService);
            case 'fake':
                return new FakeGateway();
            default:
                throw new BadRequestException(`Gateway "${provider}" não é suportado.`);
        }
    }
}
