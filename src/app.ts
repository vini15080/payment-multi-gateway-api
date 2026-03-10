import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './middlewares/http-exception.filter';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    // validação automática baseada nos DTOs
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,          // remove campos não declarados no DTO
            forbidNonWhitelisted: true,
            transform: true,          // converte tipos automaticamente
        }),
    );

    // filtro global de erros
    app.useGlobalFilters(new GlobalExceptionFilter());

    const port = process.env.PORT ?? 3000;
    await app.listen(port);

    console.log(`API rodando em http://localhost:${port}`);
}

bootstrap();
