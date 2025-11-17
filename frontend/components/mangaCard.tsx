import { Manga } from '@/types'
import Image from 'next/image'
import Link from 'next/link'
import { Star } from 'lucide-react'

interface MangaCardProps {
  manga: Manga
}

export default function MangaCard({ manga }: MangaCardProps) {
  return (
    <Link href={`/manga/${manga.slug}`}>
      <div className="group cursor-pointer">
        <div className="relative aspect-[2/3] rounded-lg overflow-hidden mb-3 shadow-lg">
          <Image
            src={manga.cover_image_url}
            alt={manga.title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

          {/* Rating badge */}
          <div className="absolute top-2 right-2 bg-black bg-opacity-70 backdrop-blur-sm px-2 py-1 rounded-full flex items-center space-x-1">
            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
            <span className="text-white text-sm font-semibold">
              {manga.rating}
            </span>
          </div>

          {/* Status badge */}
          <div className="absolute bottom-2 left-2 px-3 py-1 rounded-full text-xs font-semibold bg-purple-600 text-white">
            {manga.status === 'ongoing' ? 'En emisión' : 'Completo'}
          </div>
        </div>

        <h3 className="text-white font-semibold mb-1 truncate group-hover:text-purple-400 transition">
          {manga.title}
        </h3>

        <div className="flex flex-wrap gap-1 mb-2">
          {manga.genres?.slice(0, 2).map((genre, index) => (
            <span
              key={index}
              className="text-xs text-gray-400 bg-gray-800 bg-opacity-50 px-2 py-1 rounded"
            >
              {typeof genre === 'string' ? genre : genre.name}
            </span>
          ))}
        </div>

        <p className="text-sm text-gray-400">
          {manga.total_chapters} capítulos
        </p>
      </div>
    </Link>
  )
}
