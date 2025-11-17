'use client'

import { mangaApi, chapterApi } from '@/lib/api'
import { Chapter } from '@/types'
import { BookOpen, Plus, Upload } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import ChaptersList from '@/components/chaptersList'

export default function AdminDashboardPage() {
  const [recentChapters, setRecentChapters] = useState<Chapter[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalMangas: 0,
    totalChapters: 0,
    totalViews: 0
  })

  useEffect(() => {
    const fetchData = async () => {
      try {
        const mangasRes = await mangaApi.getAll({ limit: 100 })
        const mangasData = mangasRes.data.mangas

        console.log('mangasData:', mangasData)

        // Calcular estadísticas
        let totalChapters = 0
        let totalViews = 0

        // Obtener capítulos recientes
        const allChapters: Chapter[] = []

        for (const manga of mangasData.slice(0, 10)) {
          try {
            const chaptersRes = await chapterApi.getByManga(manga.manga_id)
            const chapters = chaptersRes.data.chapters || []
            allChapters.push(...chapters)
            totalChapters += chapters.length
            totalViews += chapters.reduce(
              (sum: number, ch: Chapter) => sum + (ch.views || 0),
              0
            )
          } catch (error) {
            console.error(
              `Error fetching chapters for manga ${manga.manga_id}:`,
              error
            )
          }
        }

        // Ordenar por fecha de lanzamiento reciente
        const recent = allChapters
          .sort(
            (a, b) =>
              new Date(b.release_date).getTime() -
              new Date(a.release_date).getTime()
          )
          .slice(0, 5)

        setRecentChapters(recent)
        setStats({
          totalMangas: mangasData.length,
          totalChapters,
          totalViews
        })
      } catch (error) {
        console.error('Error fetching admin data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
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
            <h1 className="text-3xl font-bold text-white">
              Panel de Administración
            </h1>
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
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total de Mangas</p>
                <p className="text-3xl font-bold text-white mt-2">
                  {stats.totalMangas}
                </p>
              </div>
              <BookOpen className="w-8 h-8 text-purple-400 opacity-20" />
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Total de Capítulos</p>
                <p className="text-3xl font-bold text-white mt-2">
                  {stats.totalChapters}
                </p>
              </div>
              <Plus className="w-8 h-8 text-green-400 opacity-20" />
            </div>
          </div>

          <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">Vistas Totales</p>
                <p className="text-3xl font-bold text-white mt-2">
                  {stats.totalViews.toLocaleString()}
                </p>
              </div>
              <Upload className="w-8 h-8 text-blue-400 opacity-20" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Acciones rápidas */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
              <h2 className="text-white font-semibold text-lg mb-4">
                Acciones Rápidas
              </h2>
              <div className="space-y-3">
                <Link
                  href="/admin/chapters"
                  className="flex items-center gap-3 p-4 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition"
                >
                  <Upload className="w-5 h-5" />
                  <span>Subir Capítulo</span>
                </Link>
                <Link
                  href="/admin/mangas"
                  className="flex items-center gap-3 p-4 bg-green-600 hover:bg-green-700 text-white rounded-lg transition"
                >
                  <Plus className="w-5 h-5" />
                  <span>Crear Manga</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Capítulos recientes */}
          <div className="lg:col-span-2">
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
              <h2 className="text-white font-semibold text-lg mb-4">
                Capítulos Recientes
              </h2>
              {recentChapters.length > 0 ? (
                <ChaptersList chapters={recentChapters} />
              ) : (
                <p className="text-gray-400 text-center py-8">
                  No hay capítulos disponibles
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
