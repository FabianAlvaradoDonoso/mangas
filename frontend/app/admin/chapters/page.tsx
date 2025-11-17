'use client'

import { mangaApi } from '@/lib/api'
import { Manga } from '@/types'
import { ChevronDown, Plus } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import ChapterUploadForm from '@/components/chapterUploadForm'

export default function AdminChaptersPage() {
  const [mangas, setMangas] = useState<Manga[]>([])
  const [selectedManga, setSelectedManga] = useState<Manga | null>(null)
  const [loading, setLoading] = useState(true)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const fetchMangas = async () => {
      try {
        const res = await mangaApi.getAll({ limit: 100 })
        console.log('mangasData:', res.data)
        setMangas(res.data.mangas)
      } catch (error) {
        console.error('Error fetching mangas:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchMangas()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-white text-xl">Cargando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="bg-black bg-opacity-90 backdrop-blur-sm border-b border-gray-800 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-white">Subir Capítulos</h1>
            <Link
              href="/"
              className="text-gray-400 hover:text-white transition"
            >
              Volver
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Selector de Manga */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
              <h2 className="text-white font-semibold mb-4">
                Selecciona un Manga
              </h2>

              {/* Manga actual seleccionado */}
              {selectedManga ? (
                <div className="mb-4 p-4 bg-gray-700 rounded-lg border border-purple-500">
                  <div className="flex items-start gap-3">
                    <div className="relative w-16 h-24 shrink-0">
                      <Image
                        src={selectedManga.cover_image_url}
                        alt={selectedManga.title}
                        fill
                        className="object-cover rounded"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-white font-medium truncate">
                        {selectedManga.title}
                      </h3>
                      <p className="text-gray-400 text-sm">
                        {selectedManga.total_chapters || 0} capítulos
                      </p>
                      <button
                        onClick={() => setSelectedManga(null)}
                        className="mt-2 text-red-400 hover:text-red-300 text-sm transition"
                      >
                        Cambiar
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Dropdown de mangas */}
              <div className="relative">
                <button
                  onClick={() => setIsOpen(!isOpen)}
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center justify-between transition"
                >
                  <span>
                    {selectedManga ? 'Cambiar manga' : 'Seleccionar manga'}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-gray-700 border border-gray-600 rounded-lg max-h-96 overflow-y-auto z-50 shadow-lg">
                    {mangas.map((manga) => (
                      <button
                        key={manga.manga_id}
                        onClick={() => {
                          setSelectedManga(manga)
                          setIsOpen(false)
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-gray-600 border-b border-gray-600 last:border-b-0 transition flex items-center gap-3"
                      >
                        <div className="relative w-10 h-14 shrink-0">
                          <Image
                            src={manga.cover_image_url}
                            alt={manga.title}
                            fill
                            className="object-cover rounded"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white truncate text-sm">
                            {manga.title}
                          </p>
                          <p className="text-gray-400 text-xs">
                            {manga.total_chapters || 0} capítulos
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Información útil */}
              <div className="mt-6 p-4 bg-gray-700 rounded-lg">
                <h3 className="text-white font-medium text-sm mb-2">
                  Consejos para subir
                </h3>
                <ul className="text-gray-300 text-xs space-y-2">
                  <li>• Ordena las imágenes por número de página</li>
                  <li>• Máximo 10MB por imagen</li>
                  <li>• Formatos: JPG, PNG, WEBP</li>
                  <li>• Mínimo 100 x 150 píxeles</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Formulario */}
          <div className="lg:col-span-2">
            {selectedManga ? (
              <div className="bg-gray-800 rounded-lg border border-gray-700 p-8">
                <h2 className="text-2xl font-bold text-white mb-6">
                  Nuevo Capítulo: {selectedManga.title}
                </h2>
                <ChapterUploadForm
                  mangaId={selectedManga.manga_id}
                  onSuccess={() => {
                    // Recargar mangas para actualizar el contador
                    mangaApi.getAll({ limit: 100 }).then((res) => {
                      setMangas(res.data)
                    })
                  }}
                />
              </div>
            ) : (
              <div className="bg-gray-800 rounded-lg border border-gray-700 p-16 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mb-4">
                  <Plus className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-white text-xl font-medium mb-2">
                  Selecciona un Manga
                </h3>
                <p className="text-gray-400">
                  Elige un manga de la lista para comenzar a subir capítulos
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
