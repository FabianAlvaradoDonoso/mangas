import express from 'express'
import multer from 'multer'
import {
  uploadMangaCover,
  uploadChapterPages
} from '../controllers/uploadController'
import { authenticate, authorize } from '../middlewares/auth'
import { uploadLimiter } from '../middlewares/rateLimiter'

const router = express.Router()

// Configurar multer para memoria
const storage = multer.memoryStorage()
const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Only images are allowed'))
    }
  }
})

router.post(
  '/manga/:mangaId/cover',
  authenticate as unknown as express.RequestHandler,
  authorize('admin') as unknown as express.RequestHandler,
  upload.single('cover'),
  uploadLimiter,
  uploadMangaCover as unknown as (
    req: express.Request,
    res: express.Response
  ) => void
)

router.post(
  '/chapter/:chapterId/pages',
  authenticate as unknown as express.RequestHandler,
  authorize('admin') as unknown as express.RequestHandler,
  upload.array('pages', 100),
  uploadLimiter,
  uploadChapterPages as unknown as (
    req: express.Request,
    res: express.Response
  ) => void
)

export default router
