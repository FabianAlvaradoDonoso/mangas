import jwt from 'jsonwebtoken'

export const authenticate = (
  req: {
    headers: { authorization: string }
    user: jwt.JwtPayload
  },
  res: {
    status: (arg0: number) => {
      (): any
      new (): any
      json: { (arg0: { error: string }): any; new (): any }
    }
  },
  next: () => void
) => {
  const token = req.headers.authorization?.split(' ')[1]

  if (!token) {
    return res.status(401).json({ error: 'No token provided' })
  }

  try {
    const secret = process.env.JWT_SECRET
    if (!secret) {
      return res.status(500).json({ error: 'JWT_SECRET is not configured' })
    }
    const decoded = jwt.verify(token, secret)

    req.user = decoded as jwt.JwtPayload
    next()
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' })
  }
}

export const authorize = (...roles: any[]) => {
  return (
    req: { user: { role: any } },
    res: {
      status: (arg0: number) => {
        (): any
        new (): any
        json: { (arg0: { error: string }): any; new (): any }
      }
    },
    next: () => void
  ) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }
    next()
  }
}
