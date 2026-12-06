# Arquitetura Next.js

## Organização e fluxo

`src/app` define App Router com rotas públicas (`login`, `simulator`, `simulador`) e layout de gestão protegido. `src/views` guarda as telas React aproveitadas da SPA; `src/components` preserva a interface existente. `src/lib` mantém cálculo e regras puras. `src/server/auth`, `db`, `services`, `actions` e `storage` concentram o trabalho de servidor.

Páginas e layout são Server Components. O layout de gestão valida sessão, lê um snapshot por empresa e o entrega ao provider Zustand. Views e efeitos são Client Components. Formulários enviam comandos específicos a Server Actions. Os serviços validam o comando, bloqueiam a linha da empresa, verificam idempotência e revisão, aplicam as regras de domínio e gravam as entidades afetadas em uma transação. Leitura privada e cada ação validam a sessão. A rota pública recebe somente `?n=...` e não consulta dados da empresa.

O Zustand guarda o snapshot carregado, revisão, avisos e rascunho de ficha. O PostgreSQL é a fonte dos dados de negócio. As antigas chaves localStorage permanecem intocadas, sem novo uso produtivo. Respostas fora de ordem não substituem revisões mais novas. Após conflito, a UI mantém o rascunho para nova confirmação.

O visualizador 3D usa carregamento cliente sem SSR e conserva OrbitControls, Bounds, AdaptiveDpr e fallback. O simulador mantém links v1–v4. `src/app/layout.tsx` importa os mesmos tokens Tailwind/Radix e os SVGs agora são servidos de `public/img`.

## Storage

`ObjectStorage` define `put/get/stat/delete`. `LocalObjectStorage` guarda objetos no volume `/app/storage`, valida chaves e usa arquivo temporário com rename. Não há upload de negócio nem rotas públicas de arquivo nesta versão. Um provider futuro poderá implementar o mesmo contrato.

## Segurança e operação

Login usa hash `scrypt` com salt, token aleatório e sessão armazenada por hash. Cookie é `HttpOnly`, `SameSite=Lax` e `Secure` em produção; logout revoga a sessão. Não há cadastro público ou recuperação de senha. Em produção, o operador provisiona uma empresa e um administrador por vez com `npm run admin:provision`; em desenvolvimento, `seed` cria a empresa Near Creation apenas se ainda não existir. O banco publica a porta em loopback somente no Compose de desenvolvimento. O app fica em loopback atrás do proxy HTTPS da VPS. A proteção de login no proxy pode limitar tentativas sem acrescentar biblioteca à aplicação.

Docker Compose usa containers `db`, `migrate` e `app`, volumes separados, health checks e migrations antes de iniciar o app. A aplicação tem handlers de liveness e readiness. Backup lógico do banco via `pg_dump -Fc`, cópia do volume de arquivos e ensaio de restauração são procedimentos operacionais obrigatórios antes do corte.

```mermaid
flowchart TD
  A[Administrador] --> P[Proxy HTTPS]
  V[Visitante] --> P
  P --> N[Next.js App Router]
  N --> U[Simulador público e cena 3D]
  N --> S[Sessão e layout protegido]
  S --> Z[Views React e Zustand]
  Z --> X[Server Actions]
  X --> D[Domínio e validação Zod]
  D --> O[Drizzle e PostgreSQL]
  O --> B[(Volume PostgreSQL)]
  N -. uso futuro .-> L[ObjectStorage local]
  L --> F[(Volume de arquivos)]
  M[Job de migrations] --> O
```
