# Diagnóstico do projeto

## Base anterior à migração

O projeto era uma SPA React 19/TypeScript/Vite publicada no GitHub Pages. O TanStack Router definia as rotas sob `/near-creation`. `src/lib/storage.ts` lia `near-creation-3d:v7` e convertia formatos locais v1–v6; `useAppStore` gravava o documento inteiro em cada alteração. `usePricingDraft` guardava apenas o rascunho em memória, sem middleware `persist` do Zustand. Não havia autenticação, backend, upload, imagens de produto nem modelos 3D armazenados.

O documento v7 contém `materials`, `movements`, `purchases`, `payments`, `products` e `settings` (impressoras, energia, canais e dois catálogos de categorias). `src/lib/domain.ts` concentra custo médio, estoque, compras, pagamentos, estornos e precificação. `src/lib/scaleSimulation.ts` codifica links públicos em Base64URL, versões 1–4. O visualizador usa geometrias geradas no código com Fiber, Drei e Three.js. As únicas imagens versionadas são logos SVG.

## Inventário de telas e estado

| Tela | Dados e operações |
| --- | --- |
| Dashboard | Saldos, alertas e atalhos derivados |
| Materials | Materiais, compra inicial opcional, ajustes e estornos |
| Purchases | Compras, despesas, pagamentos e estornos |
| Finance | Caixa, obrigações, despesas, investimentos e estoque derivados |
| Pricing | Ficha, preview de preço e nova versão do produto |
| Products | Catálogo e histórico de fichas |
| Settings | Impressoras, tarifa, canais e categorias |
| Simulator | Simulação pública a partir de `?n=...` |

Os formulários usam TanStack Form em `PrinterSettings` e estado React nos demais fluxos. Zod existia para impressoras/energia e agora valida os comandos no servidor. Radix/shadcn, Tailwind, Lucide e os tokens de `src/styles/app.css` definem a interface.

## Relações e regras observadas

- Material → movimentos e linhas de compra; compra → linhas, movimentos de estoque e pagamentos.
- Compra, pagamento e movimento podem apontar para um estorno. Fatos confirmados permanecem no histórico.
- Produto → versões de ficha. A ficha guarda custos e premissas calculados no momento, para manter o histórico.
- SKU é único sem distinguir caixa. Categorias são comparadas com `trim().toLocaleLowerCase('pt-BR')`; categoria em uso não pode ser removida.
- Saldos e custo médio são derivados dos movimentos valorizados. Compras de estoque não integram a despesa operacional integral; pagamentos afetam o caixa.
- Link de simulação carrega os próprios números, inclusive custos/margem. Base64URL não é sigilo.

## Riscos encontrados e tratados

- Gravação integral da base local causaria perda de dados com múltiplos administradores; foi substituída por comandos transacionais e revisão por empresa.
- `window.location.search`, `document.activeElement` e `import.meta.env.BASE_URL` exigiam adaptação ao Next. Efeitos Canvas/WebGL foram mantidos em componentes cliente.
- Estorno de compra verificava repetição do mesmo material por linha; agora agrega as quantidades antes da checagem. Estorno de um movimento de estorno deixou de ser permitido como ajuste original.
- O antigo teste de estilos dependia do import CSS em `main.tsx`; foi adaptado ao layout Next.
- Datas de negócio e números mantêm o comportamento JavaScript anterior. Conversão para aritmética decimal exata seria uma mudança de regra separada.

## Linha de base

Antes das alterações: 89 testes, lint, build Vite e auditoria de estilos aprovados. O build Vite indicava chunks grandes, inclusive do visualizador 3D. A suíte não cobria navegação real no navegador, autenticação nem banco, por isso a migração acrescenta verificações próprias.

Os dados dos navegadores e suas chaves antigas não são importados ou apagados nesta entrega. Uma futura importação por planilha terá especificação separada.
