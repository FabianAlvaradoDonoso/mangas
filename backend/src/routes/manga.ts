import express, { Request, Response } from 'express'
import {
  getAllMangas,
  getMangaById,
  getMangaBySlug,
  createManga,
  updateManga,
  invalidateMangaCache
} from '../controllers/mangaController'
import { authenticate, authorize } from '../middlewares/auth'

const router = express.Router()

router.get(
  '/',
  getAllMangas as unknown as (req: Request, res: Response) => void
)

router.get(
  '/:id',
  getMangaById as unknown as (req: Request, res: Response) => void
)

router.get(
  '/slug/:slug',
  getMangaBySlug as unknown as (req: Request, res: Response) => void
)

router.post(
  '/',
  authenticate as unknown as express.RequestHandler,
  authorize('admin') as unknown as express.RequestHandler,
  createManga as unknown as (req: Request, res: Response) => void
)

router.put(
  '/:id',
  authenticate as unknown as express.RequestHandler,
  authorize('admin') as unknown as express.RequestHandler,
  updateManga as unknown as (req: Request, res: Response) => void
)

router.delete(
  '/invalidate-manga-cache/:mangaId',
  authenticate as unknown as express.RequestHandler,
  authorize('admin') as unknown as express.RequestHandler,
  invalidateMangaCache as unknown as (req: Request, res: Response) => void
)

export default router
