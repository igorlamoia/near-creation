# Materiais, compras e despesas

## Intenção

Permitir cadastrar um material e sua primeira compra em uma única operação, sem exigir dois cadastros. Manter despesas comuns independentes do inventário.

## Abordagens

- **Pré-selecionar o material em `/purchases`:** reaproveita o formulário existente, mas ainda exige sair do cadastro e preencher uma segunda tela.
- **Compra opcional em `/materials` (proposta):** o usuário informa os dados da compra junto com o material e salva tudo de uma vez. O mesmo fluxo pode registrar novas compras de materiais já cadastrados.

## Comportamento proposto

- O cadastro de material continua independente. Uma opção “Registrar compra agora” revela quantidade, custo unitário, categoria financeira, datas, classificação, observações e pagamento opcional.
- Ao salvar um material novo com essa opção, material, compra, entrada de estoque e eventual pagamento são persistidos em uma única atualização. Se algum dado da compra for inválido, nada é salvo.
- Um material existente oferece “Registrar compra”, com o item já selecionado, sem repetir seu cadastro. A página de compras continua permitindo compras com vários materiais.
- Em `/purchases`, “Nova despesa” inicia um lançamento sem linhas de material; “Nova compra de materiais” inicia uma compra de estoque. Uma despesa avulsa informa seu próprio valor e não altera estoque.
- A classificação financeira e as categorias existentes continuam sendo usadas. Compras de material permanecem no valor do estoque; despesas sem material entram no resultado pela data do lançamento, como já ocorre no domínio atual.
- Lançamentos confirmados seguem imutáveis e corrigidos por estorno. Dados existentes não precisam de migração.

## Limites e verificação

- Não inclui fornecedores, parcelamento ou mudança na regra contábil de estoque.
- Testes cobrem gravação atômica do material com compra, compra posterior de um material existente, despesa sem material e validações. Executar testes relevantes, lint e build.
