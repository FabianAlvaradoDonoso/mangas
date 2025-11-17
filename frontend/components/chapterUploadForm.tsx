'use client'

import { Upload, X } from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

interface ChapterUploadFormProps {
  mangaId: number
  onSuccess?: () => void
}

export default function ChapterUploadForm({
  mangaId,
  onSuccess
}: ChapterUploadFormProps) {
  const router = useRouter()
  const [formData, setFormData] = useState({
    chapter_number: '',
    title: '',
    volume_number: '1'
  })
  const [pages, setPages] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }))
  }

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const fileList = Array.from(e.target.files)
      // Filtrar solo imágenes y ordenar por nombre
      const imageFiles = fileList
        .filter((file) => file.type.startsWith('image/'))
        .sort((a, b) => a.name.localeCompare(b.name))

      if (imageFiles.length === 0) {
        setError('Por favor selecciona al menos una imagen')
        return
      }

      setPages(imageFiles)
      setError(null)
    }
  }

  const removeFile = (index: number) => {
    setPages((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!formData.chapter_number || !pages.length) {
      setError('Por favor completa todos los campos y selecciona imágenes')
      return
    }

    setUploading(true)

    try {
      // Crear capítulo primero
      const payload = {
        manga_id: mangaId,
        chapter_number: Number(formData.chapter_number),
        title: formData.title,
        volume_number: formData.volume_number,
        release_date: new Date().toISOString()
      }

      const chapterRes = await fetch(
        `${
          process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'
        }/chapters`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${
              localStorage.getItem('token') ||
              'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc2MzM5Njg2MywiZXhwIjoxNzY0MDAxNjYzfQ.Jz32Psxf6i25v_lgQzR6omUhGrktHW96KAKKJsBEbtc'
            }`
          }
        }
      )

      if (!chapterRes.ok) {
        throw new Error('Error al crear el capítulo')
      }

      const chapterData = await chapterRes.json()
      const chapterId = chapterData.chapter_id

      // Subir páginas
      const pagesFormData = new FormData()
      pages.forEach((file) => {
        pagesFormData.append('pages', file)
      })

      const uploadRes = await fetch(
        `${
          process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api'
        }/upload/chapter/${chapterId}/pages`,
        {
          method: 'POST',
          body: pagesFormData,
          headers: {
            Authorization: `Bearer ${
              localStorage.getItem('token') ||
              'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc2MzM5Njg2MywiZXhwIjoxNzY0MDAxNjYzfQ.Jz32Psxf6i25v_lgQzR6omUhGrktHW96KAKKJsBEbtc'
            }`
          }
        }
      )

      if (!uploadRes.ok) {
        throw new Error('Error al subir las páginas')
      }

      setSuccess(true)
      setFormData({
        chapter_number: '',
        title: '',
        volume_number: '1'
      })
      setPages([])

      setTimeout(() => {
        onSuccess?.()
        router.refresh()
      }, 1500)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al procesar el capítulo'
      )
    } finally {
      setUploading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-500 bg-opacity-10 border border-red-500 text-red-400 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-500 bg-opacity-10 border border-green-500 text-green-400 px-4 py-3 rounded-lg">
          ✓ Capítulo subido exitosamente
        </div>
      )}

      {/* Número de capítulo */}
      <div>
        <label className="block text-white font-medium mb-2">
          Número de Capítulo *
        </label>
        <input
          type="number"
          name="chapter_number"
          value={formData.chapter_number}
          onChange={handleInputChange}
          step="0.1"
          placeholder="Ej: 1, 1.5, 2"
          className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-purple-500"
          disabled={uploading}
        />
      </div>

      {/* Título del capítulo */}
      <div>
        <label className="block text-white font-medium mb-2">
          Título del Capítulo (Opcional)
        </label>
        <input
          type="text"
          name="title"
          value={formData.title}
          onChange={handleInputChange}
          placeholder="Ej: El Gran Duelo"
          className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-purple-500"
          disabled={uploading}
        />
      </div>

      {/* Número de volumen */}
      <div>
        <label className="block text-white font-medium mb-2">
          Número de Volumen
        </label>
        <input
          type="number"
          name="volume_number"
          value={formData.volume_number}
          onChange={handleInputChange}
          min="1"
          className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-purple-500"
          disabled={uploading}
        />
      </div>

      {/* Selector de imágenes */}
      <div>
        <label className="block text-white font-medium mb-2">
          Páginas del Capítulo *
        </label>
        <div className="border-2 border-dashed border-gray-500 rounded-lg p-8 text-center hover:border-purple-400 transition">
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handleFilesChange}
            disabled={uploading}
            className="hidden"
            id="pages-input"
          />
          <label
            htmlFor="pages-input"
            className="cursor-pointer flex flex-col items-center gap-2"
          >
            <Upload className="w-8 h-8 text-gray-400" />
            <span className="text-white">Selecciona imágenes</span>
            <span className="text-gray-400 text-sm">
              o arrastra y suelta aquí
            </span>
          </label>
        </div>
      </div>

      {/* Vista previa de archivos */}
      {pages.length > 0 && (
        <div>
          <h3 className="text-white font-medium mb-3">
            Páginas seleccionadas ({pages.length})
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {pages.map((file, index) => (
              <div
                key={index}
                className="relative group bg-gray-700 rounded-lg overflow-hidden"
              >
                <div className="aspect-2/3 flex items-center justify-center">
                  <span className="text-gray-400 text-sm text-center px-2">
                    {index + 1}
                    <Image
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="object-cover"
                      fill
                    />
                  </span>
                </div>
                <div className="absolute inset-0  bg-opacity-50 group-hover:bg-opacity-50 transition flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="opacity-0 group-hover:opacity-100 transition"
                    title="Eliminar"
                  >
                    <X className="w-6 h-6 text-red-400" />
                  </button>
                </div>
                <div className="absolute bottom-0 left-0 px-2 py-1 bg-gray-600 w-full">
                  <p className="text-white text-xs truncate">{file.name}</p>
                  <p className="text-gray-400 text-xs">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Botones de acción */}
      <div className="flex gap-4 pt-4">
        <button
          type="submit"
          disabled={uploading || !formData.chapter_number || pages.length === 0}
          className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-900 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 rounded-lg transition"
        >
          {uploading ? 'Subiendo...' : 'Subir Capítulo'}
        </button>
      </div>
    </form>
  )
}
