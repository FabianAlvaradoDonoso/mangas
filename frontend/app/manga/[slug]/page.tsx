import { mangaApi, chapterApi } from '@/lib/api'
import { Manga, Chapter } from '@/types'
import Image from 'next/image'
import Link from 'next/link'
import { Star, BookOpen, Calendar } from 'lucide-react'

interface PageProps {
  params: { slug: string }
}

export default async function MangaDetailPage({ params }: PageProps) {
  const { slug } = await params
  const mangaResponse = await mangaApi.getBySlug(slug)
  const manga: Manga = mangaResponse.data

  const chaptersResponse = await chapterApi.getByManga(manga.manga_id)
  const chapters: Chapter[] = chaptersResponse.data.chapters

  return (
    <div className="min-h-screen text-white">
      {/* Banner Section */}
      <div className="relative h-96 w-full">
        <Image
          src={manga.banner_image_url || manga.cover_image_url}
          alt={manga.title}
          fill
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />

        <div className="absolute bottom-0 left-0 right-0 p-8">
          <div className="container mx-auto flex gap-8">
            <div className="relative w-48 h-72 flex-shrink-0 rounded-lg overflow-hidden shadow-2xl">
              <Image
                src={manga.cover_image_url}
                alt={manga.title}
                fill
                className="object-cover"
              />
            </div>

            <div className="flex flex-col justify-end">
              <h1 className="text-4xl font-bold mb-4">{manga.title}</h1>

              <div className="flex items-center gap-6 mb-4">
                <div className="flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                  <span className="text-lg font-semibold">{manga.rating}</span>
                </div>

                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-purple-400" />
                  <span>{chapters.length} capítulos</span>
                </div>

                <div className="px-3 py-1 bg-purple-600 rounded-full text-sm font-semibold">
                  {manga.status === 'ongoing' ? 'En emisión' : 'Completo'}
                </div>
              </div>

              <div className="flex gap-2 flex-wrap">
                {manga.genres?.map((genre, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-gray-800 bg-opacity-70 rounded-full text-sm"
                  >
                    {typeof genre === 'string' ? genre : genre.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <section className="mb-8">
              <h2 className="text-2xl font-bold mb-4">Sinopsis</h2>
              <p className="text-gray-300 leading-relaxed">{manga.synopsis}</p>
            </section>

            <section className="mb-8">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm text-gray-400 mb-1">Autor</h3>
                  <p className="font-semibold">{manga.author}</p>
                </div>
                <div>
                  <h3 className="text-sm text-gray-400 mb-1">Artista</h3>
                  <p className="font-semibold">{manga.artist}</p>
                </div>
                <div>
                  <h3 className="text-sm text-gray-400 mb-1">Año</h3>
                  <p className="font-semibold">{manga.publication_year}</p>
                </div>
                <div>
                  <h3 className="text-sm text-gray-400 mb-1">Vistas</h3>
                  <p className="font-semibold">
                    {manga.total_views.toLocaleString()}
                  </p>
                </div>
              </div>
            </section>

            {/* Chapters List */}
            <section>
              <h2 className="text-2xl font-bold mb-4">Capítulos</h2>
              <div className="space-y-2">
                {chapters.map((chapter) => (
                  <Link
                    key={chapter.chapter_id}
                    href={`/manga/${manga.slug}/chapter/${chapter.chapter_id}`}
                    className="block"
                  >
                    <div className="bg-gray-800 bg-opacity-50 rounded-lg p-4 hover:bg-opacity-70 transition">
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-semibold">
                            Capítulo {chapter.chapter_number}
                            {chapter.title && `: ${chapter.title}`}
                          </h3>
                          <div className="flex items-center gap-4 text-sm text-gray-400 mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              {new Date(
                                chapter.release_date
                              ).toLocaleDateString('es-ES')}
                            </span>
                            <span>{chapter.views} vistas</span>
                          </div>
                        </div>
                        <div className="text-sm text-gray-400">
                          {chapter.page_count} páginas
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 bg-opacity-50 rounded-lg p-6 sticky top-24">
              <button className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg transition mb-3">
                Leer Ahora
              </button>
              <button className="w-full bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition">
                Agregar a Favoritos
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
