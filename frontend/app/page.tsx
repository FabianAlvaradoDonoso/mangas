import MangaCard from '@/components/mangaCard'
import { mangaApi } from '@/lib/api'
import { Manga } from '@/types'

export default async function Home() {
  const response = await mangaApi.getAll({ limit: 20 })
  const mangas: Manga[] = response.data.mangas

  return (
    <div className="container mx-auto px-4 py-8">
      <section className="mb-12">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-white mb-4">
            Bienvenido a MangaVerse
          </h1>
          <p className="text-xl text-gray-300">
            Descubre y lee tus mangas favoritos gratis
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-3xl font-bold text-white mb-6">Mangas Populares</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {mangas.map((manga) => (
            <MangaCard key={manga.manga_id} manga={manga} />
          ))}
        </div>
      </section>
    </div>
  )
}
