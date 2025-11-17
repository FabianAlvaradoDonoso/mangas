import axios from 'axios'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json'
  }
})

// Interceptor para agregar token
api.interceptors.request.use((config) => {
  //   const token = localStorage.getItem('token')
  const token =
    'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc2MzM5Njg2MywiZXhwIjoxNzY0MDAxNjYzfQ.Jz32Psxf6i25v_lgQzR6omUhGrktHW96KAKKJsBEbtc' // No usar localStorage en Next.js (SSR)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const mangaApi = {
  getAll: (params?: unknown) => api.get('/mangas', { params }),
  getById: (id: number) => api.get(`/mangas/${id}`),
  getBySlug: (slug: string) => api.get(`/mangas/slug/${slug}`)
}

export const chapterApi = {
  getByManga: (mangaId: number) => api.get(`/chapters/manga/${mangaId}`),
  getById: (id: number) => api.get(`/chapters/${id}`),
  getPages: (id: number) => api.get(`/chapters/${id}/pages`),
  getPrevious: (mangaId: number, chapterNumber: number) =>
    api.get(`/chapters/manga/${mangaId}/previous/${chapterNumber}`),
  getNext: (mangaId: number, chapterNumber: number) =>
    api.get(`/chapters/manga/${mangaId}/next/${chapterNumber}`),
  create: (data: unknown) => api.post('/chapters', data),
  update: (id: number, data: unknown) => api.put(`/chapters/${id}`, data),
  delete: (id: number) => api.delete(`/chapters/${id}`)
}

export const userApi = {
  register: (data: unknown) => api.post('/users/register', data),
  login: (data: unknown) => api.post('/users/login', data),
  getBookmarks: () => api.get('/users/bookmarks'),
  addBookmark: (mangaId: number) => api.post(`/users/bookmarks/${mangaId}`),
  removeBookmark: (mangaId: number) =>
    api.delete(`/users/bookmarks/${mangaId}`),
  updateProgress: (data: unknown) => api.post('/users/reading-progress', data)
}

export default api
