'use client'

import { BookOpen, Search, User, Menu } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

export default function Header() {
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <header className="bg-black bg-opacity-50 backdrop-blur-md sticky top-0 z-50 border-b border-purple-500">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <BookOpen className="w-8 h-8 text-purple-400" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              MangaVerse
            </h1>
          </Link>

          <nav className="hidden md:flex space-x-6 items-center">
            <Link
              href="/"
              className="text-white hover:text-purple-400 transition"
            >
              Inicio
            </Link>
            <Link
              href="/mangas"
              className="text-white hover:text-purple-400 transition"
            >
              Biblioteca
            </Link>
            <Link
              href="/genres"
              className="text-white hover:text-purple-400 transition"
            >
              Géneros
            </Link>
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="text-white hover:text-purple-400 transition"
            >
              <Search className="w-5 h-5" />
            </button>
            <Link
              href="/admin"
              className="text-white hover:text-purple-400 transition text-sm px-3 py-1 bg-purple-600 hover:bg-purple-700 rounded-lg"
            >
              Admin
            </Link>
            <Link
              href="/profile"
              className="text-white hover:text-purple-400 transition"
            >
              <User className="w-5 h-5" />
            </Link>
          </nav>

          <button className="md:hidden text-white">
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {searchOpen && (
          <div className="mt-4">
            <input
              type="text"
              placeholder="Buscar manga..."
              className="w-full px-4 py-2 rounded-lg bg-white bg-opacity-10 backdrop-blur-md border border-purple-500 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-400"
              autoFocus
            />
          </div>
        )}
      </div>
    </header>
  )
}
