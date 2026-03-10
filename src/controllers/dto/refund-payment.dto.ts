import { IsOptional, IsNumber, Min } from 'class-validator';

export class RefundPaymentDto {
    @IsOptional()
    @IsNumber()
    @Min(1)
    amount?: number;
}
