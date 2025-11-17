import express, { Request, Response } from 'express'
import {
  register,
  login,
  getBookmarks,
  addBookmark,
  removeBookmark,
  updateReadingProgress
} from '../controllers/userController'
import { authenticate } from '../middlewares/auth'
import { authLimiter } from '../middlewares/rateLimiter'

const router = express.Router()

router.post(
  '/register',
  authLimiter,
  register as unknown as (req: Request, res: Response) => void
)
router.post(
  '/login',
  authLimiter,
  login as unknown as (req: Request, res: Response) => void
)
router.get(
  '/bookmarks',
  authenticate as unknown as express.RequestHandler,
  getBookmarks as unknown as (req: Request, res: Response) => void
)
router.post(
  '/bookmarks/:mangaId',
  authenticate as unknown as express.RequestHandler,
  addBookmark as unknown as (req: Request, res: Response) => void
)
router.delete(
  '/bookmarks/:mangaId',
  authenticate as unknown as express.RequestHandler,
  removeBookmark as unknown as (req: Request, res: Response) => void
)
router.post(
  '/reading-progress',
  authenticate as unknown as express.RequestHandler,
  updateReadingProgress as unknown as (req: Request, res: Response) => void
)

export default router
