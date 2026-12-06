# NEAR Creation 3D

Aplicação de gestão de materiais, compras, finanças e precificação de impressão 3D. O simulador de escala é público. A interface original em React, Tailwind, Radix e React Three Fiber roda no Next.js App Router na raiz do domínio.

## Desenvolvimento

Requer Node.js 24, npm e PostgreSQL 17. Copie `.env.example` para `.env` e troque a senha de exemplo. Em execução fora do Docker, use `DATABASE_URL` apontando para o PostgreSQL acessível pelo host, defina `STORAGE_ROOT=./storage` e crie esse diretório.

```bash
npm ci
npm run db:migrate
npm run admin:provision
npm run dev
```

O provisionamento requer `PROVISION_COMPANY`, `PROVISION_LOGIN` e `PROVISION_PASSWORD` (mínimo de 12 caracteres) no ambiente do comando. Ele cria uma empresa, o administrador, as configurações iniciais e o canal de venda direta numa transação. Há um administrador por empresa nesta versão. Não existe cadastro público ou recuperação de senha.

Para desenvolvimento com Docker, configure `.env` e execute `docker compose -f compose.yaml -f compose.dev.yaml up --build`. Esse Compose aplica as migrations e roda um seed local idempotente antes de iniciar o app. O seed cria a empresa **Near Creation** e o usuário definido por `DEV_ADMIN_LOGIN`/`DEV_ADMIN_PASSWORD` (padrões de exemplo: `admin@near.local` / `near-creation-local-123`). Ele não altera credenciais nem dados existentes quando executado novamente. Para rodá-lo manualmente, use `docker compose -f compose.yaml -f compose.dev.yaml run --rm seed`.

No Beekeeper Studio, crie uma conexão **PostgreSQL** com:

| Campo    | Valor no Compose de desenvolvimento                   |
| -------- | ----------------------------------------------------- |
| Host     | `127.0.0.1`                                           |
| Port     | `5432` ou o valor de `DEV_DB_PORT`                    |
| Database | valor de `POSTGRES_DB` (`near_creation` no exemplo)   |
| User     | valor de `POSTGRES_USER` (`near_creation` no exemplo) |
| Password | valor de `POSTGRES_PASSWORD` no seu `.env`            |
| SSL      | desabilitado para conexão local                       |

O banco publica a porta somente em `127.0.0.1` no Compose de desenvolvimento. Se a porta 5432 estiver ocupada, ajuste `DEV_DB_PORT` no `.env`. Alterar `POSTGRES_PASSWORD` depois de criar o volume PostgreSQL não troca a senha já gravada no banco.

Em produção, execute `docker compose build`, `docker compose up -d db`, `docker compose run --rm migrate` e `docker compose up -d app`. O app fica vinculado a `127.0.0.1:${APP_PORT}`; configure o proxy HTTPS da VPS para encaminhar `Host` e `X-Forwarded-Proto`. O Compose de produção não publica a porta do banco nem executa o seed local. Senhas com caracteres reservados em URL precisam ser codificadas em `DATABASE_URL`.

## Dados e storage

PostgreSQL guarda os dados de negócio de N empresas, isolados por `company_id`. O navegador usa Zustand apenas para snapshot, mensagens e rascunhos. Nenhum dado antigo do `localStorage` é importado ou apagado. Uma futura importação por planilha será planejada separadamente.

`src/server/storage/local.ts` define um contrato de objetos e uma implementação em volume Docker. Esta versão não oferece upload; a escolha de um fornecedor externo permanece aberta. Os SVGs da marca são servidos de `public/img`.

## Verificação

```bash
npm run typecheck
npm run lint
npm run check:styles
npm test
npm run build
```

Os testes de integração exigem um banco PostgreSQL **descartável e separado** já migrado, com `DATABASE_URL` e `TEST_DATABASE_URL` apontando para ele. Execute `npm run test:integration`; os testes criam empresas e registros próprios. `npm run format:check` ainda identifica divergências de formatação em arquivos anteriores à migração e não faz parte do aceite funcional.

## Backup e recuperação

Pare gravações durante o corte e faça uma cópia lógica com `pg_dump -Fc` usando `docker compose exec -T db`. Guarde o arquivo fora da VPS, junto com uma cópia consistente do volume `storage_data`, caso arquivos venham a ser usados. Teste a restauração em outro banco com `pg_restore --clean --if-exists` antes de publicar. Registre o horário do backup e valide contagem de empresas, usuários, compras, movimentos, pagamentos, produtos e cotações após restaurar. Não restaure sobre um banco com gravações posteriores sem decidir como preservá-las.

Os detalhes do modelo, arquitetura e fases estão em `DATABASE_MODEL.md`, `ARCHITECTURE.md` e `MIGRATION_PLAN.md`.

RESTARTANDO TUDO:

```bash
docker compose -f compose.yaml -f compose.dev.yaml down -v
docker compose -f compose.yaml -f compose.dev.yaml up --build

Se os containers já estiverem rodando e você quiser apenas executar o seed novamente:

docker compose -f compose.yaml -f compose.dev.yaml run --rm seed

```
