import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PaymentController } from './controllers/payment.controller';
import { PaymentService } from './services/payment.service';
import { GatewayFactory } from './services/gateway.factory';
import { AuthGuard } from './middlewares/auth.guard';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true, // torna o ConfigService disponível em toda a aplicação
        }),
    ],
    controllers: [PaymentController],
    providers: [PaymentService, GatewayFactory, AuthGuard],
})
export class AppModule { }
