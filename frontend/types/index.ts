export interface Manga {
  manga_id: number
  title: string
  slug: string
  synopsis: string
  author: string
  artist: string
  status: 'ongoing' | 'completed' | 'hiatus' | 'cancelled'
  publication_year: number
  cover_image_url: string
  banner_image_url: string
  rating: number
  total_views: number
  total_bookmarks: number
  genres: Genre[] | string[]
  total_chapters?: number
}

export interface Genre {
  genre_id: number
  name: string
  slug: string
}

export interface Chapter {
  chapter_id: number
  manga_id: number
  chapter_number: number
  title: string
  volume_number: number
  release_date: string
  views: number
  page_count: number
  manga_title?: string
  manga_slug?: string
}

export interface Page {
  page_id: number
  chapter_id: number
  page_number: number
  image_url: string
  image_width: number
  image_height: number
}

export interface User {
  user_id: number
  username: string
  email: string
  role: string
  avatar_url: string
}
