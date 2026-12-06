# Categorias configuráveis

## Intenção

Centralizar em Configurações as categorias usadas pelo catálogo de produtos e
pelos lançamentos financeiros, substituindo textos livres por seletores
consistentes sem modificar silenciosamente registros históricos.

## Abordagens consideradas

1. **Uma lista única:** seria simples, mas misturaria categorias comerciais como
   `Chaveiros` com categorias financeiras como `Internet`.
2. **Duas listas configuráveis com nomes preservados nos registros (escolhida):**
   mantém os conceitos separados e preserva a descrição histórica usada em cada
   produto ou lançamento.
3. **Entidades relacionais completas com versionamento:** seria adequada para um
   backend multiusuário, mas amplia desnecessariamente o MVP local.

## Desenho

- `Settings` recebe `productCategories: string[]` e
  `expenseCategories: string[]`.
- Configurações ganha uma seção de categorias com duas listas independentes,
  cadastro por modal e remoção protegida.
- Nomes são obrigatórios, aparados e únicos sem diferenciar maiúsculas de
  minúsculas dentro da mesma lista.
- Uma categoria em uso não pode ser removida. A interface informa quais registros
  ainda a utilizam.
- A categoria de produto na Precificação vira um select opcional.
- A categoria financeira em Despesas e compras vira um select obrigatório.
- Produtos e compras continuam armazenando o nome selecionado. Assim, registros
  históricos não mudam quando a lista de opções evolui.
- O armazenamento passa para um novo schema. A migração coleta automaticamente
  as categorias distintas já presentes em produtos e compras, ignorando valores
  vazios e `Sem categoria`.
- A classificação financeira (variável, fixa ou investimento) permanece separada
  da categoria.

## Não objetivos

- Hierarquia de categorias e subcategorias.
- Cores, ícones ou ordenação manual.
- Renomear em massa registros históricos.

## Critérios de conclusão

- As duas listas podem ser administradas em Configurações.
- Precificação e Purchases aceitam somente as respectivas categorias cadastradas.
- Categorias usadas não podem ser removidas.
- Dados existentes são migrados e continuam exibindo suas categorias.
- Testes, lint e build passam.
