# Plano de implementação: compras e movimentações auditáveis

1. Evoluir o domínio para o schema 6 com documentos, pagamentos e movimentos de
   estoque valorizados; implementar comandos puros de confirmação, ajuste,
   pagamento e estorno.
2. Cobrir as regras com testes unitários, incluindo custo médio, pagamentos
   parciais, estornos e separação entre caixa, resultado e estoque.
3. Migrar schema 5 para 6 preservando exatamente os saldos, custos, fichas e
   configurações existentes, sem criar obrigações retroativas.
4. Adaptar Materiais para o ledger imutável: compras redirecionadas, ajustes por
   eventos, detalhes de origem e estornos no lugar de editar/excluir.
5. Criar Despesas e compras com cadastro multilinha, filtros, pagamentos e
   detalhes auditáveis.
6. Criar a visão Financeiro com caixa pago, obrigações, despesas por competência,
   investimentos e patrimônio em materiais.
7. Habilitar rotas e navegação, complementar estilos responsivos e atualizar a
   documentação do armazenamento.
8. Executar testes, lint e build; corrigir regressões antes da entrega.
