import pool from '../config/database'
import redisClient from '../config/redis'

export const getAllMangas = async (
  req: {
    query: {
      page?: 1 | undefined
      limit?: 20 | undefined
      status: any
      genre: any
      search: any
    }
  },
  res: {
    json: (arg0: {
      mangas: any[]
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
    const { page = 1, limit = 20, status, genre, search } = req.query
    const offset = (page - 1) * limit

    // Intentar obtener de caché
    const cacheKey = `mangas:list:${page}:${limit}:${status}:${genre}:${search}`
    const cached = await redisClient.get(cacheKey)

    if (cached) {
      console.log('Returning cached mangas list')
      return res.json(JSON.parse(cached))
    }

    let query = `
      SELECT m.*, 
             COALESCE(json_agg(DISTINCT g.name) FILTER (WHERE g.name IS NOT NULL), '[]') as genres,
             COUNT(DISTINCT c.chapter_id) as total_chapters
      FROM mangas m
      LEFT JOIN manga_genres mg ON m.manga_id = mg.manga_id
      LEFT JOIN genres g ON mg.genre_id = g.genre_id
      LEFT JOIN chapters c ON m.manga_id = c.manga_id
      WHERE m.is_published = true
    `

    const params = []
    let paramCount = 1

    if (status) {
      query += ` AND m.status = $${paramCount}`
      params.push(status)
      paramCount++
    }

    if (genre) {
      query += ` AND EXISTS (
        SELECT 1 FROM manga_genres mg2 
        JOIN genres g2 ON mg2.genre_id = g2.genre_id 
        WHERE mg2.manga_id = m.manga_id AND g2.slug = $${paramCount}
      )`
      params.push(genre)
      paramCount++
    }

    if (search) {
      query += ` AND m.title ILIKE $${paramCount}`
      params.push(`%${search}%`)
      paramCount++
    }

    query += `
      GROUP BY m.manga_id
      ORDER BY m.updated_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `
    params.push(limit, offset)

    const result = await pool.query(query, params)

    // Obtener total de mangas
    const countQuery = `SELECT COUNT(*) FROM mangas WHERE is_published = true`
    const countResult = await pool.query(countQuery)
    const total = parseInt(countResult.rows[0].count)

    const response = {
      mangas: result.rows,
      pagination: {
        page: page,
        limit: limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }

    // Guardar en caché por 5 minutos
    try {
      await redisClient.setEx(cacheKey, 300, JSON.stringify(response))
    } catch (cacheError) {
      console.warn('Cache set error:', cacheError)
    }

    res.json(response)
  } catch (error) {
    console.error('Error fetching mangas:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getMangaById = async (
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

    // Intentar obtener de caché
    const cacheKey = `manga:${id}`
    const cached = await redisClient.get(cacheKey)

    if (cached) {
      return res.json(JSON.parse(cached))
    }

    const query = `
      SELECT m.*, 
             COALESCE(json_agg(DISTINCT jsonb_build_object(
               'genre_id', g.genre_id,
               'name', g.name,
               'slug', g.slug
             )) FILTER (WHERE g.genre_id IS NOT NULL), '[]') as genres
      FROM mangas m
      LEFT JOIN manga_genres mg ON m.manga_id = mg.manga_id
      LEFT JOIN genres g ON mg.genre_id = g.genre_id
      WHERE m.manga_id = $1 AND m.is_published = true
      GROUP BY m.manga_id
    `

    const result = await pool.query(query, [id])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Manga not found' })
    }

    // Incrementar vistas
    await pool.query(
      'UPDATE mangas SET total_views = total_views + 1 WHERE manga_id = $1',
      [id]
    )

    // Invalidar cache de lista de mangas
    try {
      const keys = await redisClient.keys('mangas:list:*')
      if (keys.length > 0) {
        await redisClient.del(keys)
      }
    } catch (cacheError) {
      console.warn('Cache invalidation error:', cacheError)
    }

    const manga = result.rows[0]

    // Guardar en caché por 1 hora
    try {
      await redisClient.setEx(cacheKey, 3600, JSON.stringify(manga))
    } catch (cacheError) {
      console.warn('Cache set error:', cacheError)
    }

    res.json(manga)
  } catch (error) {
    console.error('Error fetching manga:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getMangaBySlug = async (
  req: { params: { slug: any } },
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
    const { slug } = req.params

    const cacheKey = `manga:slug:${slug}`
    const cached = await redisClient.get(cacheKey)

    if (cached) {
      return res.json(JSON.parse(cached))
    }

    const query = `
      SELECT m.*, 
             COALESCE(json_agg(DISTINCT jsonb_build_object(
               'genre_id', g.genre_id,
               'name', g.name,
               'slug', g.slug
             )) FILTER (WHERE g.genre_id IS NOT NULL), '[]') as genres
      FROM mangas m
      LEFT JOIN manga_genres mg ON m.manga_id = mg.manga_id
      LEFT JOIN genres g ON mg.genre_id = g.genre_id
      WHERE m.slug = $1 AND m.is_published = true
      GROUP BY m.manga_id
    `

    const result = await pool.query(query, [slug])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Manga not found' })
    }

    const mangaId = result.rows[0].manga_id

    await pool.query(
      'UPDATE mangas SET total_views = total_views + 1 WHERE manga_id = $1',
      [mangaId]
    )

    // Invalidar cache de lista y cache por ID
    try {
      const keys = await redisClient.keys('mangas:list:*')
      if (keys.length > 0) {
        await redisClient.del(keys)
      }
      await redisClient.del(`manga:${mangaId}`)
    } catch (cacheError) {
      console.warn('Cache invalidation error:', cacheError)
    }

    const manga = result.rows[0]
    try {
      await redisClient.setEx(cacheKey, 3600, JSON.stringify(manga))
    } catch (cacheError) {
      console.warn('Cache set error:', cacheError)
    }

    res.json(manga)
  } catch (error) {
    console.error('Error fetching manga:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const createManga = async (
  req: {
    body: {
      title: any
      slug: any
      synopsis: any
      author: any
      artist: any
      status: any
      publication_year: any
      genres: any[]
    }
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
    const {
      title,
      slug,
      synopsis,
      author,
      artist,
      status,
      publication_year,
      genres
    } = req.body

    // Iniciar transacción
    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      // Insertar manga
      const insertQuery = `
        INSERT INTO mangas (title, slug, synopsis, author, artist, status, publication_year)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `

      const result = await client.query(insertQuery, [
        title,
        slug,
        synopsis,
        author,
        artist,
        status,
        publication_year
      ])

      const manga = result.rows[0]

      // Insertar géneros
      if (genres && genres.length > 0) {
        for (const genreId of genres) {
          await client.query(
            'INSERT INTO manga_genres (manga_id, genre_id) VALUES ($1, $2)',
            [manga.manga_id, genreId]
          )
        }
      }

      await client.query('COMMIT')

      // Invalidar caché
      try {
        const keys = await redisClient.keys('mangas:list:*')
        if (keys.length > 0) {
          await redisClient.del(keys)
        }
      } catch (cacheError) {
        console.warn('Cache invalidation error:', cacheError)
      }

      res.status(201).json(manga)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Error creating manga:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const updateManga = async (
  req: { params: { id: any }; body: any },
  res: {
    json: (arg0: { message: string }) => void
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
  }
) => {
  try {
    const { id } = req.params
    const updates = req.body

    const fields = Object.keys(updates)
      .filter((key) => key !== 'genres')
      .map((key, index) => `${key} = $${index + 2}`)
      .join(', ')

    if (fields) {
      const values = Object.keys(updates)
        .filter((key) => key !== 'genres')
        .map((key) => updates[key])

      const query = `UPDATE mangas SET ${fields} WHERE manga_id = $1 RETURNING *`
      await pool.query(query, [id, ...values])
    }

    // Actualizar géneros si están presentes
    if (updates.genres) {
      await pool.query('DELETE FROM manga_genres WHERE manga_id = $1', [id])

      for (const genreId of updates.genres) {
        await pool.query(
          'INSERT INTO manga_genres (manga_id, genre_id) VALUES ($1, $2)',
          [id, genreId]
        )
      }
    }

    // Invalidar caché
    try {
      await redisClient.del(`manga:${id}`)
      const keys = await redisClient.keys('mangas:list:*')
      if (keys.length > 0) {
        await redisClient.del(keys)
      }
    } catch (cacheError) {
      console.warn('Cache invalidation error:', cacheError)
    }

    res.json({ message: 'Manga updated successfully' })
  } catch (error) {
    console.error('Error updating manga:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const invalidateMangaCache = async (mangaId: number | null) => {
  try {
    if (mangaId !== null) {
      await redisClient.del(`manga:${mangaId}`)
    } else {
      const keys = await redisClient.keys('manga:*')
      if (keys.length > 0) {
        await redisClient.del(keys)
      }
    }
    const listKeys = await redisClient.keys('mangas:list:*')
    if (listKeys.length > 0) {
      await redisClient.del(listKeys)
    }
  } catch (error) {
    console.error('Error invalidating manga cache:', error)
  }
}
