import express, { Request, Response } from 'express'
import {
  getChaptersByManga,
  getChapterById,
  getChapterPages,
  createChapter,
  getPreviousChapter,
  getNextChapter
} from '../controllers/chapterController'
import { authenticate, authorize } from '../middlewares/auth'

const router = express.Router()

router.get(
  '/manga/:mangaId',
  getChaptersByManga as unknown as (req: Request, res: Response) => void
)

router.get(
  '/manga/:mangaId/previous/:chapterNumber',
  getPreviousChapter as unknown as (req: Request, res: Response) => void
)

router.get(
  '/manga/:mangaId/next/:chapterNumber',
  getNextChapter as unknown as (req: Request, res: Response) => void
)

router.get(
  '/:id',
  getChapterById as unknown as (req: Request, res: Response) => void
)

router.get(
  '/:id/pages',
  getChapterPages as unknown as (req: Request, res: Response) => void
)

router.post(
  '/',
  authenticate as unknown as express.RequestHandler,
  authorize('admin') as unknown as express.RequestHandler,
  createChapter as unknown as (req: Request, res: Response) => void
)

export default router
