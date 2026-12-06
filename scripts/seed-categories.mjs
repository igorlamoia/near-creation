export const productCategories = [
  'Decoração',
  'Organizadores e utilidades',
  'Chaveiros e acessórios',
  'Presentes personalizados',
  'Miniaturas e colecionáveis',
  'Peças técnicas e funcionais',
  'Brindes corporativos',
  'Festas e eventos',
  'Modelagem 3D sob demanda',
  'Impressão 3D sob demanda',
]

export const financialCategories = [
  'Venda de produtos',
  'Impressão 3D sob demanda',
  'Outras receitas',
  'Matéria-prima',
  'Insumos e embalagens',
  'Energia elétrica',
  'Manutenção',
  'Equipamentos e investimentos',
  'Softwares e assinaturas',
  'Marketing',
  'Taxas de vendas',
  'Fretes',
  'Impostos',
  'Pessoal e terceiros',
  'Outras despesas',
]

const categoryKey = (name) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase()

export async function seedCategories(client, companyId) {
  for (const name of productCategories)
    await client.query(
      'INSERT INTO product_categories (company_id, name_key, name) VALUES ($1, $2, $3) ON CONFLICT (company_id, name_key) DO NOTHING',
      [companyId, categoryKey(name), name],
    )
  for (const name of financialCategories)
    await client.query(
      'INSERT INTO expense_categories (company_id, name_key, name) VALUES ($1, $2, $3) ON CONFLICT (company_id, name_key) DO NOTHING',
      [companyId, categoryKey(name), name],
    )
}
