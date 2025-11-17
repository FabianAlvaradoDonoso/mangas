import pool from '../config/database'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

export const register = async (
  req: { body: { username: any; email: any; password: any } },
  res: {
    status: (arg0: number) => {
      (): any
      new (): any
      json: {
        (arg0: { user?: any; token?: string; error?: string }): void
        new (): any
      }
    }
  }
) => {
  try {
    const { username, email, password } = req.body

    // Hash password
    const password_hash = await bcrypt.hash(password, 10)

    const query = `
      INSERT INTO users (username, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING user_id, username, email, role, created_at
    `

    const result = await pool.query(query, [username, email, password_hash])
    const user = result.rows[0]

    // Generar token
    const token = jwt.sign(
      { userId: user.user_id, role: user.role },
      process.env.JWT_SECRET || 'default-secret',
      { expiresIn: '7d' }
    )

    res.status(201).json({ user, token })
  } catch (error) {
    const err = error as any
    if (err.constraint === 'users_username_key') {
      return res.status(400).json({ error: 'Username already exists' })
    }
    if (err.constraint === 'users_email_key') {
      return res.status(400).json({ error: 'Email already exists' })
    }
    console.error('Error registering user:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const login = async (
  req: { body: { email: any; password: any } },
  res: {
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): void; new (): any }
    }
    json: (arg0: { user: any; token: string }) => void
  }
) => {
  try {
    const { email, password } = req.body

    const query = `SELECT * FROM users WHERE email = $1 AND is_active = true`
    const result = await pool.query(query, [email])

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const user = result.rows[0]

    // Verificar password
    const isValid = await bcrypt.compare(password, user.password_hash)

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Actualizar último login
    await pool.query(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE user_id = $1',
      [user.user_id]
    )

    // Generar token
    const token = jwt.sign(
      { userId: user.user_id, role: user.role },
      process.env.JWT_SECRET || 'default-secret',
      { expiresIn: '7d' }
    )

    // No enviar password_hash
    delete user.password_hash

    res.json({ user, token })
  } catch (error) {
    console.error('Error logging in:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const getBookmarks = async (
  req: { user: { userId: any } },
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
    const userId = req.user.userId

    const query = `
      SELECT m.*, b.created_at as bookmarked_at
      FROM bookmarks b
      JOIN mangas m ON b.manga_id = m.manga_id
      WHERE b.user_id = $1
      ORDER BY b.created_at DESC
    `

    const result = await pool.query(query, [userId])

    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching bookmarks:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const addBookmark = async (
  req: { user: { userId: any }; params: { mangaId: any } },
  res: {
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { message?: string; error?: string }): void; new (): any }
    }
  }
) => {
  try {
    const userId = req.user.userId
    const { mangaId } = req.params

    const query = `
      INSERT INTO bookmarks (user_id, manga_id)
      VALUES ($1, $2)
      ON CONFLICT (user_id, manga_id) DO NOTHING
      RETURNING *
    `

    await pool.query(query, [userId, mangaId])

    // Incrementar contador en manga
    await pool.query(
      'UPDATE mangas SET total_bookmarks = total_bookmarks + 1 WHERE manga_id = $1',
      [mangaId]
    )

    res.status(201).json({ message: 'Bookmark added' })
  } catch (error) {
    console.error('Error adding bookmark:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const removeBookmark = async (
  req: { user: { userId: any }; params: { mangaId: any } },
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
    const userId = req.user.userId
    const { mangaId } = req.params

    await pool.query(
      'DELETE FROM bookmarks WHERE user_id = $1 AND manga_id = $2',
      [userId, mangaId]
    )

    // Decrementar contador
    await pool.query(
      'UPDATE mangas SET total_bookmarks = GREATEST(total_bookmarks - 1, 0) WHERE manga_id = $1',
      [mangaId]
    )

    res.json({ message: 'Bookmark removed' })
  } catch (error) {
    console.error('Error removing bookmark:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const updateReadingProgress = async (
  req: {
    user: { userId: any }
    body: { mangaId: any; chapterId: any; lastPage: any }
  },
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
    const userId = req.user.userId
    const { mangaId, chapterId, lastPage } = req.body

    const query = `
      INSERT INTO reading_progress (user_id, manga_id, chapter_id, last_page_read)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id, manga_id) 
      DO UPDATE SET 
        chapter_id = $3,
        last_page_read = $4,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `

    const result = await pool.query(query, [
      userId,
      mangaId,
      chapterId,
      lastPage
    ])

    res.json(result.rows[0])
  } catch (error) {
    console.error('Error updating progress:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}
