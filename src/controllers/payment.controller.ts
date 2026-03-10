import {
    Controller,
    Post,
    Get,
    Param,
    Body,
    UseGuards,
    HttpCode,
    HttpStatus,
    Headers,
} from '@nestjs/common';
import { PaymentService } from '../services/payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { RefundPaymentDto } from './dto/refund-payment.dto';
import { AuthGuard } from '../middlewares/auth.guard';

@Controller('payments')
@UseGuards(AuthGuard)
export class PaymentController {
    constructor(private readonly paymentService: PaymentService) { }

    @Post()
    @HttpCode(HttpStatus.CREATED)
    async create(
        @Body() createPaymentDto: CreatePaymentDto,
        @Headers('idempotency-key') idempotencyKey?: string,
    ) {
        // o idempotency-key seria usado num middleware pra evitar cobranças duplicadas
        return this.paymentService.processPayment(createPaymentDto);
    }

    @Get()
    async findAll() {
        return this.paymentService.listAll();
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.paymentService.findById(id);
    }

    @Post(':id/refund')
    async refund(@Param('id') id: string, @Body() refundDto: RefundPaymentDto) {
        return this.paymentService.refund(id, refundDto);
    }
}
