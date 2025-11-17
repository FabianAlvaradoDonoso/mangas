import sharp from 'sharp'
import { uploadToR2 } from '../config/r2'
import crypto from 'crypto'

export const processAndUploadImage = async (
  file: { mimetype: string; buffer: sharp.SharpOptions | undefined },
  type = 'manga',
  id: any
) => {
  const fileExtension = file.mimetype.split('/')[1]
  const timestamp = Date.now()
  const randomString = crypto.randomBytes(8).toString('hex')

  // Generar diferentes versiones de la imagen
  const versions: { original?: string; webp?: string; thumbnail?: string } = {}

  // 1. Imagen original optimizada
  const optimizedBuffer = await sharp(file.buffer)
    .jpeg({ quality: 90, progressive: true })
    .toBuffer()

  const originalKey = `${type}/${id}/original_${timestamp}_${randomString}.jpg`
  versions.original = await uploadToR2(
    originalKey,
    optimizedBuffer,
    'image/jpeg'
  )

  // 2. Versión WebP (mejor compresión)
  const webpBuffer = await sharp(file.buffer)
    .resize(1200, null, { withoutEnlargement: true })
    .webp({ quality: 85 })
    .toBuffer()

  const webpKey = `${type}/${id}/webp_${timestamp}_${randomString}.webp`
  versions.webp = await uploadToR2(webpKey, webpBuffer, 'image/webp')

  // 3. Thumbnail
  const thumbnailBuffer = await sharp(file.buffer)
    .resize(300, 400, { fit: 'cover' })
    .jpeg({ quality: 80 })
    .toBuffer()

  const thumbKey = `${type}/${id}/thumb_${timestamp}_${randomString}.jpg`
  versions.thumbnail = await uploadToR2(thumbKey, thumbnailBuffer, 'image/jpeg')

  return versions
}

export const processChapterPages = async (
  files: string | any[],
  mangaId: any,
  chapterNumber: any
) => {
  const pages = []

  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const pageNumber = i + 1

    // Optimizar imagen
    const optimizedBuffer = await sharp(file.buffer)
      .resize(1200, null, { withoutEnlargement: true })
      .jpeg({ quality: 85, progressive: true })
      .toBuffer()

    // Obtener dimensiones
    const metadata = await sharp(file.buffer).metadata()

    // Subir a R2
    const key = `chapters/manga_${mangaId}/chapter_${chapterNumber}/page_${pageNumber
      .toString()
      .padStart(3, '0')}.jpg`
    const url = await uploadToR2(key, optimizedBuffer, 'image/jpeg')

    pages.push({
      page_number: pageNumber,
      image_url: url,
      image_width: metadata.width,
      image_height: metadata.height,
      file_size_kb: Math.round(optimizedBuffer.length / 1024)
    })
  }

  return pages
}
