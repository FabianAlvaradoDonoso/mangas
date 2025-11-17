import { SharpOptions } from 'sharp'
import pool from '../config/database'
import redisClient from '../config/redis'
import {
  processAndUploadImage,
  processChapterPages
} from '../services/imageService'

export const uploadMangaCover = async (
  req: {
    params: { mangaId: any }
    file: { mimetype: string; buffer: SharpOptions | undefined }
  },
  res: {
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
    json: (arg0: {
      message: string
      urls: { original?: string; webp?: string; thumbnail?: string }
    }) => void
  }
) => {
  try {
    const { mangaId } = req.params

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    // Procesar y subir imagen
    const versions = await processAndUploadImage(req.file, 'covers', mangaId)

    // Actualizar URL en base de datos
    await pool.query(
      'UPDATE mangas SET cover_image_url = $1 WHERE manga_id = $2',
      [versions.webp, mangaId]
    )

    // Invalidar cache
    try {
      await redisClient.del(`manga:${mangaId}`)
      const keys = await redisClient.keys('mangas:list:*')
      if (keys.length > 0) {
        await redisClient.del(keys)
      }
    } catch (cacheError) {
      console.warn('Cache invalidation error:', cacheError)
    }

    res.json({
      message: 'Cover uploaded successfully',
      urls: versions
    })
  } catch (error) {
    console.error('Error uploading cover:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const uploadChapterPages = async (
  req: { params: { chapterId: any }; files: string | any[] },
  res: {
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
    json: (arg0: { message: string; pages: number }) => void
  }
) => {
  try {
    const { chapterId } = req.params

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' })
    }

    // Obtener información del capítulo
    const chapterResult = await pool.query(
      'SELECT manga_id, chapter_number FROM chapters WHERE chapter_id = $1',
      [chapterId]
    )

    if (chapterResult.rows.length === 0) {
      return res.status(404).json({ error: 'Chapter not found' })
    }

    const { manga_id, chapter_number } = chapterResult.rows[0]

    // Procesar páginas
    const pages = await processChapterPages(req.files, manga_id, chapter_number)

    // Iniciar transacción
    const client = await pool.connect()

    try {
      await client.query('BEGIN')

      // Insertar páginas
      for (const page of pages) {
        await client.query(
          `INSERT INTO chapter_pages 
           (chapter_id, page_number, image_url, image_width, image_height, file_size_kb)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            chapterId,
            page.page_number,
            page.image_url,
            page.image_width,
            page.image_height,
            page.file_size_kb
          ]
        )
      }

      // Actualizar conteo de páginas
      await client.query(
        'UPDATE chapters SET page_count = $1 WHERE chapter_id = $2',
        [pages.length, chapterId]
      )

      await client.query('COMMIT')

      // Invalidar cache de capítulos
      try {
        const keys = await redisClient.keys(`chapters:manga:*:*`)
        if (keys.length > 0) {
          await redisClient.del(keys)
        }
        await redisClient.del(`chapter:${chapterId}:pages`)
      } catch (cacheError) {
        console.warn('Cache invalidation error:', cacheError)
      }

      res.json({
        message: 'Pages uploaded successfully',
        pages: pages.length
      })
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  } catch (error) {
    console.error('Error uploading pages:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}
