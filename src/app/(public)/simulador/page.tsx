import Simulator from '@/views/Simulator'

export default async function Page({ searchParams }: { searchParams: Promise<{ n?: string }> }) {
  const { n } = await searchParams
  return <Simulator encoded={n ?? null} />
}
