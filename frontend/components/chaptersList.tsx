'use client'

import { Chapter } from '@/types'
import { Trash2 } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

interface ChaptersListProps {
  chapters: Chapter[]
  onDelete?: (chapterId: number) => void
}

export default function ChaptersList({
  chapters,
  onDelete
}: ChaptersListProps) {
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const handleDelete = async (chapterId: number) => {
    if (
      !window.confirm('¿Estás seguro de que deseas eliminar este capítulo?')
    ) {
      return
    }

    setDeletingId(chapterId)
    try {
      const response = await fetch(
        `${
          process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'
        }/chapters/${chapterId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${
              localStorage.getItem('token') ||
              'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc2MzM5Njg2MywiZXhwIjoxNzY0MDAxNjYzfQ.Jz32Psxf6i25v_lgQzR6omUhGrktHW96KAKKJsBEbtc'
            }`
          }
        }
      )

      if (!response.ok) {
        throw new Error('Error al eliminar el capítulo')
      }

      onDelete?.(chapterId)
    } catch (error) {
      console.error('Error deleting chapter:', error)
      alert('Error al eliminar el capítulo')
    } finally {
      setDeletingId(null)
    }
  }

  if (chapters.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">No hay capítulos disponibles</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {chapters.map((chapter) => (
        <div
          key={chapter.chapter_id}
          className="bg-gray-700 rounded-lg p-4 flex items-center justify-between hover:bg-gray-600 transition"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <div className="font-medium text-white">
                Capítulo {chapter.chapter_number}
              </div>
              {chapter.title && (
                <div className="text-gray-300 text-sm truncate">
                  - {chapter.title}
                </div>
              )}
            </div>
            <div className="text-gray-400 text-xs mt-1">
              {chapter.page_count} páginas •{' '}
              {new Date(chapter.release_date).toLocaleDateString()} •{' '}
              {chapter.views} vistas
            </div>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <Link
              href={`/admin/chapters/${chapter.chapter_id}/edit`}
              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded transition"
            >
              Editar
            </Link>
            <button
              onClick={() => handleDelete(chapter.chapter_id)}
              disabled={deletingId === chapter.chapter_id}
              className="p-2 bg-red-600 hover:bg-red-700 disabled:bg-red-800 disabled:opacity-50 text-white rounded transition"
              title="Eliminar"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
