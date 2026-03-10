# Payment API — Multi-Gateway

API RESTful para processamento de pagamentos com suporte a múltiplos gateways. Desenvolvida com **NestJS + TypeScript** como parte de um teste técnico.

---

## 1. Entendimento do problema

A ideia é construir uma API de pagamentos que não fique amarrada a um único provedor (Stripe, MercadoPago, PayPal etc.). Se amanhã a empresa quiser trocar de gateway ou adicionar um novo, o sistema suporta isso sem precisar reescrever metade do código — só criar uma nova classe implementando a interface e registrar no factory.

---

## 2. Arquitetura da solução

Escolhi **NestJS** por ser o framework preferido na vaga, além de trazer uma estrutura de injeção de dependência nativa que facilita bastante o isolamento de responsabilidades. Cada peça do sistema tem um papel bem definido.

### Estrutura de pastas

```
src/
├── controllers/
│   ├── dto/
│   │   ├── create-payment.dto.ts
│   │   └── refund-payment.dto.ts
│   └── payment.controller.ts
├── services/
│   ├── gateway.factory.ts    # cria o gateway certo baseado no provider
│   └── payment.service.ts   # regras de negócio
├── gateways/
│   ├── stripe.gateway.ts
│   └── mercadopago.gateway.ts
├── interfaces/
│   └── payment-gateway.interface.ts  # contrato comum pra todos os gateways
├── middlewares/
│   ├── auth.guard.ts               # autenticação JWT
│   └── http-exception.filter.ts    # tratamento global de erros
├── app.module.ts
└── app.ts                          # bootstrap

```

---

## 3. Fluxo de pagamento

```
Cliente
  └─> POST /payments  (body + Bearer token)
        └─> AuthGuard (verifica JWT)
              └─> ValidationPipe (valida o DTO)
                    └─> PaymentController
                          └─> PaymentService
                                ├─> GatewayFactory.create("stripe")
                                ├─> StripeGateway.charge(data)
                                │     └─> Stripe API
                                ├─> salva resultado (sem dados de cartão)
                                └─> retorna pro cliente
```

Se o gateway falhar, o `GlobalExceptionFilter` captura e devolve uma resposta limpa pro cliente — sem vazar detalhes internos.

---

## 4. Multi-gateway com Strategy Pattern

Cada gateway implementa a mesma interface `PaymentGateway`:

```typescript
export interface PaymentGateway {
  charge(data: ChargeInput): Promise<ChargeResult>;
  refund(transactionId: string, amount?: number): Promise<RefundResult>;
  getTransaction(transactionId: string): Promise<TransactionDetails>;
}
```

O `GatewayFactory` decide qual implementação instanciar:

```typescript
create(provider: string): PaymentGateway {
  switch (provider) {
    case 'stripe': return new StripeGateway(this.configService);
    case 'mercadopago': return new MercadoPagoGateway(this.configService);
    default: throw new BadRequestException(`Gateway "${provider}" não suportado.`);
  }
}
```

Para adicionar um novo gateway: cria o arquivo implementando `PaymentGateway` e adiciona um `case` no factory. Não toca em nada que já existe.

---

## 5. Rotas principais

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/payments` | Cria uma nova cobrança |
| `GET` | `/payments` | Lista todas as transações |
| `GET` | `/payments/:id` | Consulta uma transação pelo ID |
| `POST` | `/payments/:id/refund` | Solicita reembolso (total ou parcial) |

### Exemplo de body para POST /payments

```json
{
  "amount": 5000,
  "currency": "BRL",
  "gateway": "stripe",
  "paymentMethod": "card",
  "card": {
    "number": "4111111111111111",
    "expMonth": 12,
    "expYear": 2025,
    "cvv": "123",
    "holderName": "João Silva"
  },
  "metadata": {
    "orderId": "order_abc123"
  }
}
```

---

## 6. Tratamento de erros

Usei um `GlobalExceptionFilter` que captura todas as exceções da aplicação e padroniza o formato de resposta:

- **400** — validação do DTO falhou (campo inválido, gateway não suportado etc.)
- **401** — token ausente ou expirado
- **404** — pagamento não encontrado
- **402/422** — erro do gateway (cartão recusado etc.)
- **500** — erro inesperado (logado internamente com detalhes)

O formato de erro é sempre:
```json
{
  "statusCode": 400,
  "message": "Gateway \"pagseguro\" não é suportado.",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/payments"
}
```

---

## 7. Segurança

**Validação de entrada**
O `ValidationPipe` global com `whitelist: true` garante que só entram campos declarados no DTO. Se mandar campo extra, é ignorado (ou rejeitado com `forbidNonWhitelisted`).

**Autenticação**
`AuthGuard` verifica o JWT em todas as rotas do `PaymentController`. O token é validado com a `JWT_SECRET` das variáveis de ambiente.

**Dados sensíveis**
Números de cartão nunca são salvos no banco — só o token/ID que o gateway retorna. As chaves de API ficam em variáveis de ambiente via `@nestjs/config`.

**Idempotência**
O controller aceita um header `Idempotency-Key`. Em produção, isso seria implementado num middleware que salva a resposta no Redis e reutiliza se a mesma chave aparecer novamente — evitando cobranças duplicadas por retry do cliente.

---

## 8. Exemplo de código

### PaymentController (NestJS)

```typescript
@Controller('payments')
@UseGuards(AuthGuard)
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreatePaymentDto) {
    return this.paymentService.processPayment(dto);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.paymentService.findById(id);
  }

  @Post(':id/refund')
  async refund(@Param('id') id: string, @Body() dto: RefundPaymentDto) {
    return this.paymentService.refund(id, dto);
  }
}
```

O legal do NestJS aqui é que o `ValidationPipe` global já valida o body automaticamente antes de chegar no método — sem precisar de validação manual no controller.

---

## 9. Como rodar

```bash
# instalar dependências
npm install

# copiar variáveis de ambiente
cp .env.example .env
# preencha com suas chaves reais

# rodar em dev (com watch)
npm run dev
```

A API vai subir em `http://localhost:3000`.

---

## 10. Melhorias futuras

- **Fila com Bull/RabbitMQ** — pagamentos assíncronos, cliente recebe `202 Accepted` imediatamente
- **Webhooks** — receber notificações dos gateways sobre mudanças de status
- **Retry automático** — com delay exponencial quando o gateway retornar erro temporário  
- **Circuit Breaker** — pausar tentativas a um gateway que está falhando muito
- **Fallback de gateway** — se o Stripe falhar, tentar automaticamente no MercadoPago
- **Logs estruturados** — Pino com JSON pra enviar pro CloudWatch, Datadog etc.
- **Banco de dados real** — TypeORM ou Prisma, atualmente usa Map em memória
- **Testes** — unitários nos services e e2e nas rotas com `@nestjs/testing`
