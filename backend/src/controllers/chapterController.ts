import pool from '../config/database'
import redisClient from '../config/redis'

export const getChaptersByManga = async (
  req: {
    params: { mangaId: any }
    query: { page?: 1 | undefined; limit?: 50 | undefined }
  },
  res: {
    json: (arg0: {
      chapters: any[]
      pagination: {
        page: number
        limit: number
        total: number
        totalPages: number
      }
    }) => void
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
  }
) => {
  try {
    const { mangaId } = req.params
    const { page = 1, limit = 50 } = req.query
    const offset = (page - 1) * limit

    if (mangaId == null) {
      return res.status(400).json({ error: 'Manga ID is required' })
    }

    if (isNaN(Number(mangaId))) {
      return res.status(400).json({ error: 'Manga ID must be a number' })
    }

    const cacheKey = `chapters:manga:${mangaId}:${page}`
    const cached = await redisClient.get(cacheKey)

    if (cached) {
      console.log('Returning cached chapters list')
      return res.json(JSON.parse(cached))
    }

    const query = `
      SELECT * FROM chapters
      WHERE manga_id = $1 AND is_published = true
      ORDER BY chapter_number ASC
      LIMIT $2 OFFSET $3
    `

    const result = await pool.query(query, [mangaId, limit, offset])

    const countQuery = `
      SELECT COUNT(*) FROM chapters 
      WHERE manga_id = $1 AND is_published = true
    `
    const countResult = await pool.query(countQuery, [mangaId])
    const total = parseInt(countResult.rows[0].count)

    const response = {
      chapters: result.rows,
      pagination: {
        page: page,
        limit: limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }

    await redisClient.setEx(cacheKey, 3600, JSON.stringify(response))

    res.json(response)
  } catch (error) {
    console.error('Error fetching chapters:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getChapterById = async (
  req: { params: { id: any } },
  res: {
    json: (arg0: any) => void
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
  }
) => {
  try {
    const { id } = req.params

    const cacheKey = `chapter:${id}`
    const cached = await redisClient.get(cacheKey)

    if (cached) {
      return res.json(JSON.parse(cached))
    }

    const query = `
      SELECT c.*, m.title as manga_title, m.slug as manga_slug
      FROM chapters c
      JOIN mangas m ON c.manga_id = m.manga_id
      WHERE c.chapter_id = $1 AND c.is_published = true
    `

    const result = await pool.query(query, [id])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Chapter not found' })
    }

    // Incrementar vistas
    await pool.query(
      'UPDATE chapters SET views = views + 1 WHERE chapter_id = $1',
      [id]
    )

    // Invalidar cache de capítulos por manga
    const mangaId = result.rows[0].manga_id
    try {
      const keys = await redisClient.keys(`chapters:manga:${mangaId}:*`)
      if (keys.length > 0) {
        await redisClient.del(keys)
      }
    } catch (cacheError) {
      console.warn('Cache invalidation error:', cacheError)
    }

    const chapter = result.rows[0]
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(chapter))

    res.json(chapter)
  } catch (error) {
    console.error('Error fetching chapter:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getChapterPages = async (
  req: { params: { id: any } },
  res: {
    json: (arg0: any[]) => void
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
  }
) => {
  try {
    const { id } = req.params

    const cacheKey = `chapter:${id}:pages`
    const cached = await redisClient.get(cacheKey)

    if (cached) {
      return res.json(JSON.parse(cached))
    }

    const query = `
      SELECT * FROM chapter_pages
      WHERE chapter_id = $1
      ORDER BY page_number ASC
    `

    const result = await pool.query(query, [id])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pages not found' })
    }

    const pages = result.rows
    try {
      await redisClient.setEx(cacheKey, 86400, JSON.stringify(pages)) // 24 horas
    } catch (cacheError) {
      console.warn('Cache set error:', cacheError)
    }

    res.json(pages)
  } catch (error) {
    console.error('Error fetching pages:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const createChapter = async (
  req: {
    body: { manga_id: any; chapter_number: any; title: any; volume_number: any }
  },
  res: {
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
  }
) => {
  try {
    const { manga_id, chapter_number, title, volume_number } = req.body

    const query = `
      INSERT INTO chapters (manga_id, chapter_number, title, volume_number, page_count)
      VALUES ($1, $2, $3, $4, 0)
      RETURNING *
    `

    const result = await pool.query(query, [
      manga_id,
      chapter_number,
      title,
      volume_number
    ])

    // Invalidar cache usando KEYS + DEL (Redis no soporta patrones en DEL)
    try {
      const keys = await redisClient.keys(`chapters:manga:${manga_id}:*`)
      if (keys.length > 0) {
        await redisClient.del(keys)
      }
    } catch (cacheError) {
      console.warn('Cache invalidation error:', cacheError)
    }

    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error('Error creating chapter:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getPreviousChapter = async (
  req: { params: { mangaId: any; chapterNumber: any } },
  res: {
    json: (arg0: any) => void
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
  }
) => {
  try {
    const { mangaId, chapterNumber } = req.params

    const cacheKey = `chapter:manga:${mangaId}:previous:${chapterNumber}`
    const cached = await redisClient.get(cacheKey)

    if (cached) {
      return res.json(JSON.parse(cached))
    }

    const query = `
      SELECT c.*, m.title as manga_title, m.slug as manga_slug
      FROM chapters c
      JOIN mangas m ON c.manga_id = m.manga_id
      WHERE c.manga_id = $1 AND c.chapter_number < $2 AND c.is_published = true
      ORDER BY c.chapter_number DESC
      LIMIT 1
    `

    const result = await pool.query(query, [mangaId, chapterNumber])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No previous chapter found' })
    }

    const chapter = result.rows[0]
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(chapter))

    res.json(chapter)
  } catch (error) {
    console.error('Error fetching previous chapter:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getNextChapter = async (
  req: { params: { mangaId: any; chapterNumber: any } },
  res: {
    json: (arg0: any) => void
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
  }
) => {
  try {
    const { mangaId, chapterNumber } = req.params

    const cacheKey = `chapter:manga:${mangaId}:next:${chapterNumber}`
    const cached = await redisClient.get(cacheKey)

    if (cached) {
      return res.json(JSON.parse(cached))
    }

    const query = `
      SELECT c.*, m.title as manga_title, m.slug as manga_slug
      FROM chapters c
      JOIN mangas m ON c.manga_id = m.manga_id
      WHERE c.manga_id = $1 AND c.chapter_number > $2 AND c.is_published = true
      ORDER BY c.chapter_number ASC
      LIMIT 1
    `

    const result = await pool.query(query, [mangaId, chapterNumber])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'No next chapter found' })
    }

    const chapter = result.rows[0]
    await redisClient.setEx(cacheKey, 3600, JSON.stringify(chapter))

    res.json(chapter)
  } catch (error) {
    console.error('Error fetching next chapter:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}
