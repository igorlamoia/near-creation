# Modelo PostgreSQL

## Decisão

Um banco e um schema compartilhado atendem N empresas. Toda tabela de negócio contém `company_id`; PKs e FKs compostas mantêm referências dentro da empresa. A empresa vem da sessão, nunca do comando enviado pelo navegador. A migração SQL versionada está em `drizzle/`.

| Grupo | Tabelas e chaves principais |
| --- | --- |
| Acesso | `companies(id uuid, revision)`, `users(id uuid, company_id unique, login_key unique, password_hash)`, `sessions(token_hash, user_id, expires_at)` |
| Configuração | `settings(company_id)`, `printers(company_id,id)`, `channels(company_id,id)` |
| Categorias | `product_categories(company_id,name_key)`, `expense_categories(company_id,name_key)` |
| Estoque | `materials(company_id,id)`, `material_movements(company_id,id)` |
| Financeiro | `purchases(company_id,id)`, `purchase_lines(company_id,purchase_id,id)`, `payments(company_id,id)` |
| Catálogo | `products(company_id,id)`, `quotes(company_id,id)` |
| Concorrência | `command_receipts(company_id,operation_id)` |

Valores e quantidades são `numeric`; datas de negócio são `date`, e instantes são `timestamptz`. Atributos restantes, constraints `CHECK`, índices e FKs estão declarados em `src/server/db/schema.ts`. `position` preserva a ordem de arrays anterior. `reversal_of_id`, `reverses_payment_id` e `reverses_movement_id` são autorreferências únicas por empresa. `source_purchase_id` referencia compras quando aplicável; `source_type/source_id` preservam a origem legada sem FK polimórfica artificial.

`quotes.snapshot` é JSONB versionado e imutável. Guarda ficha, custos, premissas, custos de origem e resultados, inclusive campos calculados presentes nos documentos antigos. Ele não exige FK para canal ou impressora histórica, que podem mudar ou ser removidos. As demais coleções são relacionais. Saldo, custo médio e situação financeira continuam derivados.

O banco impõe SKU único por empresa em `sku_key`, categoria única em `name_key` e FKs de categorias com exclusão restrita. As chaves normalizadas são calculadas no domínio para preservar a semântica atual de caixa e `pt-BR`. O serviço valida saldo, estornos e pagamento remanescente dentro da transação. Um administrador por empresa é imposto por `UNIQUE(users.company_id)`; essa constraint poderá ser revista quando funcionários entrarem no escopo.

## ORM

Drizzle foi escolhido por manter o schema em TypeScript próximo do SQL e permitir revisar migrations e transações diretamente. Prisma seria viável, mas acrescentaria cliente gerado e uma camada de schema para este domínio. Os pacotes de runtime são `drizzle-orm` e `pg`; `drizzle-kit` gera as migrations.

## Relações

```mermaid
erDiagram
  COMPANIES ||--o| USERS : possui
  USERS ||--o{ SESSIONS : abre
  COMPANIES ||--|| SETTINGS : configura
  COMPANIES ||--o{ PRINTERS : possui
  COMPANIES ||--o{ CHANNELS : possui
  COMPANIES ||--o{ PRODUCT_CATEGORIES : define
  COMPANIES ||--o{ EXPENSE_CATEGORIES : define
  COMPANIES ||--o{ MATERIALS : possui
  COMPANIES ||--o{ PRODUCTS : possui
  COMPANIES ||--o{ PURCHASES : registra
  MATERIALS ||--o{ MATERIAL_MOVEMENTS : movimenta
  MATERIALS ||--o{ PURCHASE_LINES : integra
  PURCHASES ||--o{ PURCHASE_LINES : contem
  PURCHASES ||--o{ PAYMENTS : recebe
  PURCHASES o|--o{ MATERIAL_MOVEMENTS : origina
  PRODUCT_CATEGORIES o|--o{ PRODUCTS : classifica
  EXPENSE_CATEGORIES ||--o{ PURCHASES : classifica
  PRODUCTS ||--|{ QUOTES : versiona
  COMPANIES ||--o{ COMMAND_RECEIPTS : deduplica
```
