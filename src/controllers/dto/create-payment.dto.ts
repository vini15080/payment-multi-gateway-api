import { IsString, IsNumber, IsIn, IsOptional, ValidateNested, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

class CardDto {
    @IsString()
    number: string;

    @IsNumber()
    expMonth: number;

    @IsNumber()
    expYear: number;

    @IsString()
    cvv: string;

    @IsString()
    holderName: string;
}

export class CreatePaymentDto {
    @IsNumber()
    amount: number;

    @IsString()
    currency: string;

    @IsIn(['stripe', 'mercadopago', 'paypal'])
    gateway: string;

    @IsString()
    paymentMethod: string;

    @IsOptional()
    @ValidateNested()
    @Type(() => CardDto)
    card?: CardDto;

    @IsOptional()
    @IsObject()
    metadata?: Record<string, string>;
}
