'use client'

import { chapterApi } from '@/lib/api'
import { Chapter, Page } from '@/types'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { use } from 'react'
import { useInView } from 'react-intersection-observer'

interface PageProps {
  params: Promise<{ slug: string; chapterId: string }>
}

export default function ReaderPage({ params }: PageProps) {
  const router = useRouter()
  const { slug, chapterId } = use(params)

  const [chapter, setChapter] = useState<Chapter | null>(null)
  const [pages, setPages] = useState<Page[]>([])
  const [loading, setLoading] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [previousChapter, setPreviousChapter] = useState<Chapter | null>(null)
  const [nextChapter, setNextChapter] = useState<Chapter | null>(null)

  useEffect(() => {
    if (!chapterId) return

    const fetchData = async () => {
      try {
        const [chapterRes, pagesRes] = await Promise.all([
          chapterApi.getById(parseInt(chapterId as string)),
          chapterApi.getPages(parseInt(chapterId as string))
        ])

        const chapterData = chapterRes.data
        setChapter(chapterData)
        setPages(pagesRes.data)

        // Obtener capítulo anterior y siguiente
        if (chapterData.manga_id) {
          try {
            const prevRes = await chapterApi.getPrevious(
              chapterData.manga_id,
              chapterData.chapter_number
            )
            setPreviousChapter(prevRes.data)
          } catch {
            // No hay capítulo anterior
          }

          try {
            const nextRes = await chapterApi.getNext(
              chapterData.manga_id,
              chapterData.chapter_number
            )
            setNextChapter(nextRes.data)
          } catch {
            // No hay capítulo siguiente
          }
        }
      } catch (error) {
        console.error('Error fetching chapter:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [chapterId])

  if (!chapterId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-xl">Capítulo no encontrado</div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-xl">Cargando...</div>
      </div>
    )
  }

  if (!chapter || !pages.length) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-white text-xl">Capítulo no encontrado</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      {/* Reader Header */}
      <div className="sticky top-0 z-50 bg-black bg-opacity-90 backdrop-blur-sm border-b border-gray-800">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link
              href={`/manga/${slug}`}
              className="flex items-center gap-2 text-white hover:text-purple-400 transition"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Volver</span>
            </Link>

            <div className="text-center">
              <h1 className="text-white font-semibold">
                {chapter.manga_title}
              </h1>
              <p className="text-gray-400 text-sm">
                Capítulo {chapter.chapter_number}
                {chapter.title && `: ${chapter.title}`}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-gray-800 rounded-lg px-3 py-2">
                <button
                  onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
                  className="text-white hover:text-purple-400 transition p-1"
                  title="Achicar"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M20 12H4"
                    />
                  </svg>
                </button>
                <span className="text-white text-sm min-w-[3rem] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom(Math.min(3, zoom + 0.25))}
                  className="text-white hover:text-purple-400 transition p-1"
                  title="Agrandar"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reader Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {pages.map((page) => (
            <PageImage key={page.page_id} page={page} zoom={zoom} />
          ))}
        </div>
      </div>

      {/* Reader Footer */}
      <div className="bottom-0 bg-black bg-opacity-90 backdrop-blur-sm border-t border-gray-800 py-4">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center">
            <button
              onClick={() => {
                if (previousChapter) {
                  router.push(
                    `/manga/${slug}/chapter/${previousChapter.chapter_id}`
                  )
                }
              }}
              disabled={!previousChapter}
              className="flex items-center gap-2 px-6 py-2 bg-gray-800 hover:bg-gray-700 disabled:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Capítulo Anterior</span>
            </button>

            <span className="text-gray-400">{pages.length} páginas</span>

            <button
              onClick={() => {
                if (nextChapter) {
                  router.push(
                    `/manga/${slug}/chapter/${nextChapter.chapter_id}`
                  )
                }
              }}
              disabled={!nextChapter}
              className="flex items-center gap-2 px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-900 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition"
            >
              <span>Siguiente Capítulo</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// Componente para lazy loading de imágenes
function PageImage({ page, zoom }: { page: Page; zoom: number }) {
  const { ref, inView } = useInView({
    triggerOnce: true,
    threshold: 0.1
  })

  return (
    <div ref={ref} className="mb-4 flex justify-center">
      {inView ? (
        <div
          className="relative transition-transform duration-200"
          style={{
            width: `${500 * zoom}px`,
            aspectRatio: `${page.image_width}/${page.image_height}`
          }}
        >
          <Image
            src={page.image_url}
            alt={`Página ${page.page_number}`}
            fill
            className="object-contain"
            priority={page.page_number <= 3}
          />
        </div>
      ) : (
        <div
          className="bg-gray-800 animate-pulse"
          style={{
            width: `${500 * zoom}px`,
            aspectRatio: `${page.image_width}/${page.image_height}`
          }}
        />
      )}
    </div>
  )
}
