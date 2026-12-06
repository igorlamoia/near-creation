# Compras e movimentações auditáveis

## Intenção

Criar o primeiro ciclo operacional completo do NEAR CREATION 3D: registrar uma
compra ou despesa, refletir materiais adquiridos no estoque e acompanhar seu
pagamento sem tratar toda compra de material como custo do resultado. Esta
entrega também substitui as alterações destrutivas do estoque por um histórico
auditável, preparando a base para Produção, Vendas e relatórios financeiros.

## Por que esta entrega vem primeiro

Produção e vendas dependem de uma regra confiável para transferir valor entre
estoques e reconhecer caixa. Construí-las sobre o modelo atual, que permite
editar saldos e apagar movimentações, faria os custos históricos mudarem depois
dos fatos. O primeiro incremento deve tornar os fatos confirmados imutáveis e
separar desde já caixa, resultado e patrimônio em estoque.

## Objetivos

- Cadastrar compras de materiais com uma ou mais linhas de itens.
- Cadastrar despesas sem entrada em estoque.
- Classificar lançamentos como custo variável, custo fixo ou investimento.
- Registrar compra, vencimento, pagamentos, forma de pagamento e observações.
- Permitir situações pendente, parcialmente paga e paga, derivadas dos
  pagamentos registrados.
- Fazer a confirmação de uma compra gerar entradas valorizadas no estoque.
- Manter custo médio ponderado sem reescrever o custo das entradas anteriores.
- Corrigir fatos confirmados por cancelamento/estorno e novo lançamento.
- Migrar os dados locais existentes sem alterar o saldo ou o custo médio atual.
- Exibir separadamente o valor pago no caixa e o valor mantido no estoque.

## Não objetivos

- Ordens de produção, consumo de ficha técnica e estoque de produtos acabados.
- Vendas, pedidos, contas a receber e custo dos produtos vendidos.
- DRE ou lucro operacional completo, que ainda não seria confiável sem vendas e
  produção.
- Fornecedores completos, centros de custo, contas bancárias, conciliação e
  parcelamento com calendário de parcelas.
- Anexos fiscais, integrações ou sincronização entre dispositivos.

## Antiobjetivos

- Não criar um saldo editável que esconda a origem das diferenças.
- Não gerar despesa operacional integral quando um material entra no estoque.
- Não inferir pagamentos retroativos para movimentações antigas migradas.
- Não apresentar lucro enquanto o sistema ainda não possui os fatos necessários.

## Abordagens consideradas

1. **Cadastrar todos os módulos antes das regras:** criaria rapidamente as telas,
   mas deixaria as integrações e a auditoria para o fim, com alto risco de
   retrabalho.
2. **Implementar cada item na ordem do menu:** faria Financeiro existir antes dos
   eventos operacionais que deveriam alimentá-lo e dificultaria validar a
   separação entre caixa, resultado e estoque.
3. **Entregar ciclos verticais auditáveis (escolhida):** começar por compra,
   estoque e pagamento; seguir com produção; depois venda e recebimento. Cada
   incremento produz um fluxo utilizável e valida a arquitetura do seguinte.

## Modelo conceitual

### Compra ou despesa

Um `Purchase` representa o documento operacional e financeiro. Possui:

- identificador;
- tipo `materials` ou `expense`;
- descrição;
- classificação `variable`, `fixed` ou `investment`;
- categoria descritiva, separada da classificação contábil;
- data da compra e vencimento;
- observações;
- estado persistido `draft` ou `posted`;
- referência opcional ao documento original, quando for um estorno;
- linhas de material, quando for uma compra de estoque;
- valor informado, quando for uma despesa sem estoque;
- datas de criação e confirmação.

Cada linha de material guarda material, quantidade, custo unitário e valor total.
O valor financeiro do documento é a soma das linhas. Para evitar divergência,
esse total não será digitado separadamente.

Rascunhos podem ser alterados ou descartados. Depois de confirmado, o documento
é imutável. Uma correção confirma um novo documento ligado ao original por
`reversalOfId` e, quando necessário, cria depois um novo documento correto. Os
valores e quantidades do documento de estorno continuam positivos; o domínio
deriva seus efeitos invertidos. A situação visual `reversed` do original também
é derivada pela existência desse documento, sem alterar o fato antigo.

### Movimentação de material

Um `MaterialMovement` é um evento imutável com:

- material;
- tipo `purchase`, `adjustment_in`, `adjustment_out` ou `reversal`;
- variação de quantidade;
- variação de valor do estoque;
- custo unitário de referência;
- data do fato e data de registro;
- origem e identificador do documento de origem;
- justificativa obrigatória para ajustes;
- referência ao evento revertido, quando aplicável.

O saldo é a soma das variações de quantidade. O patrimônio em estoque é a
soma das variações de valor. O custo médio atual é valor dividido por quantidade.

Entradas de compra registram `quantidade × custo unitário`. Saídas por ajuste
congelam o custo médio existente no momento da confirmação. Um estorno inverte
exatamente quantidade e valor do evento original; ele não usa o custo médio do
momento do estorno. Assim, eventos posteriores não mudam de valor silenciosamente.

### Pagamento e caixa

Um `Payment` é um evento imutável ligado ao documento e possui valor, data, forma
de pagamento, observação e eventual referência a um pagamento estornado.

O estado financeiro não é editado diretamente:

- sem pagamentos válidos: pendente;
- pagamentos menores que o total: parcialmente paga;
- pagamentos iguais ao total: paga.

A interface oferece por padrão quitar todo o saldo, mas aceita pagamento parcial
para que a estrutura não precise ser refeita quando houver parcelamento. A soma
dos pagamentos não pode ultrapassar o valor do documento. Correções usam estorno.

Um documento que possua pagamentos válidos só pode ser estornado depois que
esses pagamentos forem explicitamente estornados. Cada estorno de pagamento é
um novo evento de caixa, com sua própria data e forma, e inverte exatamente o
valor do pagamento original. O sistema não devolve dinheiro nem cria crédito de
forma automática.

### Reconhecimento nesta etapa

- Pagamentos de compras e despesas afetam o caixa na data do pagamento.
- Compra de materiais aumenta o patrimônio em estoque e não entra integralmente
  como despesa do resultado.
- Despesa sem estoque entra no resultado por sua data de compra/competência,
  independentemente de quando for paga.
- O estorno de uma despesa entra como valor negativo na competência informada no
  documento de estorno, por padrão a data atual. O período original permanece
  intacto e os dois documentos ficam vinculados para conferência.
- Investimentos ficam separados de despesas operacionais no resumo. Depreciação
  contábil completa permanece fora desta entrega; a depreciação gerencial da
  impressora continua na precificação.
- Custos variáveis comprados para estoque só chegarão ao resultado por consumo e
  venda nas entregas de Produção e Vendas.

## Fluxos de interface

### Despesas e compras

A opção atualmente desabilitada no menu passa a abrir `/purchases`.

A tela apresenta:

- resumo de total pendente, total pago no período e compras em estoque;
- filtros por período, tipo, classificação e situação;
- tabela de documentos;
- ação para nova compra de materiais;
- ação para nova despesa;
- detalhe com linhas, pagamentos, eventos de estoque e estornos relacionados.

O formulário de compra permite adicionar vários materiais. Confirmar a compra
grava, em uma única atualização do repositório, o documento e todos os eventos de
estoque. O usuário pode registrar o pagamento junto com a confirmação ou depois.

### Materiais e insumos

A tela existente continua exibindo inventários e um histórico unificado, mas:

- `Entrada / compra` direciona para a criação de compra com o material preenchido;
- ajuste de entrada ou saída exige justificativa;
- eventos confirmados deixam de oferecer editar e excluir;
- o detalhe mostra origem, valor e, quando houver, o estorno relacionado;
- a edição do material permite nome, cor e estoque mínimo, mas não saldo ou
  custo médio.

### Financeiro

Nesta entrega, `/finance` é habilitado com uma visão resumida, sem prometer uma
DRE completa. Exibe no período:

- pagamentos efetuados;
- obrigações pendentes;
- despesas operacionais por competência;
- investimentos;
- patrimônio atual em materiais.

Receitas e lucro ficam explicitamente identificados como dependentes do módulo de
Vendas, em vez de aparecerem como zero e sugerirem um cálculo completo.

## Migração dos dados atuais

O banco local passa da versão 5 para uma nova versão, preservando as chaves
anteriores como recuperação.

- Movimentações atuais de compra sem `stockBaseline` viram eventos de estoque com
  origem legada. Elas não criam contas a pagar ou pagamentos, pois o sistema não
  conhece o estado financeiro histórico.
- Ajustes atuais sem baseline viram eventos legados com a variação de valor que
  reproduz o cálculo atual.
- Quando existe `stockBaseline`, não há informação suficiente para reconstruir a
  data e a causa da edição manual. As movimentações incluídas no baseline ficam
  preservadas como histórico legado sem efeito contábil, e é criado um evento de
  saldo inicial com a quantidade e o custo do baseline. Movimentos posteriores
  continuam sendo migrados normalmente.
- A migração deve produzir exatamente a mesma quantidade, valor e custo médio que
  o banco versão 5 apresentava antes da atualização.
- Produtos, fichas, impressoras, canais e configurações permanecem inalterados.

## Regras e validações

- Quantidades e valores devem ser finitos e positivos nas compras.
- Ajustes não podem deixar o estoque negativo.
- Pagamentos válidos não podem exceder o saldo do documento.
- Um pagamento não pode ser estornado duas vezes, e seu estorno inverte o caixa
  na data do novo evento.
- Um documento pago, mesmo parcialmente, exige o estorno explícito de todos os
  pagamentos válidos antes do estorno operacional.
- Um documento confirmado não pode receber mais de um estorno operacional.
- Não se pode estornar uma compra se o estoque disponível não comportar a saída;
  futuramente, quando houver produção, será necessário estornar também os eventos
  dependentes ou registrar uma correção financeira sem desfazer o consumo.
- A exclusão de um material continua impedida quando houver qualquer histórico.
- Datas de competência e registro são distintas. A valorização segue a ordem de
  confirmação dos eventos, evitando que um lançamento retroativo reescreva o
  valor de uma saída já confirmada.

## Persistência e estrutura

O `DataRepository` continua sendo a fronteira de persistência e o `localStorage`
continua aceito para este MVP local. A gravação de cada comando deve construir um
novo `Database` completo e salvá-lo uma vez, para que documento, estoque e caixa
não fiquem parcialmente atualizados.

As regras de confirmação, estorno, pagamento e cálculo de saldos devem ficar em
funções de domínio puras, não em componentes React. As páginas apenas validam a
entrada, executam o comando de domínio e persistem seu resultado.

## Testes e critérios de conclusão

- Uma compra com duas linhas cria duas entradas de estoque e uma obrigação pelo
  total correto.
- Pagar uma compra altera o caixa, mas não reduz o resultado operacional como se
  todo o estoque tivesse sido consumido.
- Uma despesa comum entra no resultado por competência e no caixa por pagamento.
- Pagamentos parciais derivam corretamente as três situações.
- Ajustes de saída congelam o valor pelo custo médio no momento da confirmação.
- Estornos invertem exatamente os valores originais.
- Nenhum fato confirmado pode ser editado ou excluído pela interface.
- A migração mantém saldos, custos médios, produtos e fichas existentes.
- O histórico informa claramente origem, evento revertido e data de registro.
- Testes de domínio, armazenamento, interface afetada, lint e build passam.

## Chamadas deixadas ao implementador

- Nomes internos dos tipos e divisão exata dos arquivos de domínio.
- Composição visual dos modais e tabelas, seguindo os componentes e tokens atuais.
- Estratégia de filtros em memória e detalhes responsivos.
- Identificadores e formato interno da referência entre eventos, desde que a
  auditoria e os vínculos descritos sejam preservados.
