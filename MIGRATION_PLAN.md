# Implantação e migração incremental

## Fases

| Fase | Objetivo e aceite | Validação | Reversão |
| --- | --- | --- | --- |
| 0. Base | Registrar testes, rotas e regras atuais | `npm test`, lint, build antigo | Sem dados alterados |
| 1. Domínio | Validar comandos e corrigir estornos, preservando cálculos | Vitest domínio | Reverter código |
| 2. Next | Migrar rotas, estilos e cena sem mudar URLs | `npm run build`, rotas e links | Release Vite anterior |
| 3. Dados e login | Criar schema, empresa, administrador e sessão | Migration e isolamento em PostgreSQL | Banco de homologação separado |
| 4. Serviços | Comandos, transações, revisão e idempotência | Testes de concorrência, retry, estorno | Não publicar antes da homologação |
| 5. Telas | Conectar formulários às ações e preservar rascunhos | Fluxos de navegador e Vitest | Release anterior antes do corte |
| 6. Infra | Containers, volumes, health e backup | `docker compose config`, build, restore | Imagem anterior compatível |
| 7. Publicação | Validar VPS e substituir a SPA | Login, gestão, simulador, saúde e logs | Imagem PostgreSQL anterior compatível |

O corte para PostgreSQL exige aprovação operacional separada, backup verificado e credenciais reais. Depois de gravar dados novos no banco, voltar à SPA localStorage perderia continuidade e não é rollback aceitável. Migrations em produção devem ser expansivas; restauração de backup requer decisão explícita sobre gravações posteriores.

## Dados do navegador

Esta versão não importa, converte, mescla nem apaga os documentos `near-creation-3d:v1`–`:v7`. Cada empresa inicia vazia com canal de venda direta. A futura importação por planilha terá contrato, validação, deduplicação, verificação e reversão próprios.

## Comandos de operação

Copie `.env.example` para `.env` e substitua senhas e origem. Para desenvolvimento em containers: `docker compose -f compose.yaml -f compose.dev.yaml up --build`. Para produção: `docker compose build`, `docker compose up -d db`, `docker compose run --rm migrate`, `docker compose up -d app`.

Para criar a primeira empresa, configure `PROVISION_COMPANY`, `PROVISION_LOGIN` e `PROVISION_PASSWORD` no ambiente do comando e execute `docker compose run --rm migrate npm run admin:provision`. A senha deve ter pelo menos 12 caracteres; o script guarda apenas o hash. Execute uma vez por empresa. Não salve credenciais no repositório.

No Compose de desenvolvimento, `seed` cria a empresa Near Creation e o administrador definidos em `.env` após a migration. Repetir o seed não altera a senha nem duplica a empresa. A porta do PostgreSQL fica acessível ao Beekeeper em `127.0.0.1:${DEV_DB_PORT:-5432}` somente com `compose.dev.yaml`.

Antes de publicar, execute `npm test`, `npm run lint`, `npm run check:styles`, `npm run typecheck`, `npm run build`, testes de integração com banco de teste e ensaio de restauração. Não rode `drizzle-kit push` em produção. O destino da cópia externa de backup e os detalhes do proxy da VPS dependem do ambiente real.

Em validação local, a migration foi aplicada em `near_creation_test`, os testes de isolamento, concorrência, cotação e estorno passaram, e um dump `pg_dump -Fc` foi restaurado em `near_creation_restore_test` com contagens iguais nas tabelas verificadas. O ensaio de produção ainda deve usar o ambiente e o procedimento de backup reais.
