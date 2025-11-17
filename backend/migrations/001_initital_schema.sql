-- Crear extensiones
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- Para búsqueda full-text

-- Tabla de usuarios
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(500),
    role VARCHAR(20) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- Tabla de mangas
CREATE TABLE mangas (
    manga_id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    alternative_titles TEXT[],
    synopsis TEXT,
    author VARCHAR(100),
    artist VARCHAR(100),
    status VARCHAR(20) DEFAULT 'ongoing',
    publication_year INTEGER,
    cover_image_url VARCHAR(500),
    banner_image_url VARCHAR(500),
    rating DECIMAL(3,2) DEFAULT 0.00,
    total_views BIGINT DEFAULT 0,
    total_bookmarks INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_published BOOLEAN DEFAULT FALSE
);

-- Tabla de géneros
CREATE TABLE genres (
    genre_id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    slug VARCHAR(50) UNIQUE NOT NULL
);

-- Relación manga-géneros
CREATE TABLE manga_genres (
    manga_id INTEGER REFERENCES mangas(manga_id) ON DELETE CASCADE,
    genre_id INTEGER REFERENCES genres(genre_id) ON DELETE CASCADE,
    PRIMARY KEY (manga_id, genre_id)
);

-- Tabla de capítulos
CREATE TABLE chapters (
    chapter_id SERIAL PRIMARY KEY,
    manga_id INTEGER REFERENCES mangas(manga_id) ON DELETE CASCADE,
    chapter_number DECIMAL(6,2) NOT NULL,
    title VARCHAR(255),
    volume_number INTEGER,
    release_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    views INTEGER DEFAULT 0,
    page_count INTEGER NOT NULL,
    is_published BOOLEAN DEFAULT FALSE,
    UNIQUE(manga_id, chapter_number)
);

-- Tabla de páginas
CREATE TABLE chapter_pages (
    page_id SERIAL PRIMARY KEY,
    chapter_id INTEGER REFERENCES chapters(chapter_id) ON DELETE CASCADE,
    page_number INTEGER NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    image_width INTEGER,
    image_height INTEGER,
    file_size_kb INTEGER,
    UNIQUE(chapter_id, page_number)
);

-- Tabla de favoritos
CREATE TABLE bookmarks (
    bookmark_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    manga_id INTEGER REFERENCES mangas(manga_id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, manga_id)
);

-- Tabla de progreso de lectura
CREATE TABLE reading_progress (
    progress_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    manga_id INTEGER REFERENCES mangas(manga_id) ON DELETE CASCADE,
    chapter_id INTEGER REFERENCES chapters(chapter_id) ON DELETE SET NULL,
    last_page_read INTEGER DEFAULT 1,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, manga_id)
);

-- Índices para optimización
CREATE INDEX idx_mangas_slug ON mangas(slug);
CREATE INDEX idx_mangas_status ON mangas(status);
CREATE INDEX idx_chapters_manga ON chapters(manga_id);
CREATE INDEX idx_chapter_pages_chapter ON chapter_pages(chapter_id);
CREATE INDEX idx_bookmarks_user ON bookmarks(user_id);
CREATE INDEX idx_reading_progress_user ON reading_progress(user_id);

-- Índice para búsqueda full-text
CREATE INDEX idx_mangas_title_trgm ON mangas USING gin(title gin_trgm_ops);

-- Función para actualizar timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para actualizar updated_at en mangas
CREATE TRIGGER update_mangas_updated_at BEFORE UPDATE ON mangas
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insertar géneros iniciales
INSERT INTO genres (name, slug) VALUES
('Acción', 'accion'),
('Aventura', 'aventura'),
('Comedia', 'comedia'),
('Drama', 'drama'),
('Fantasía', 'fantasia'),
('Romance', 'romance'),
('Sci-Fi', 'sci-fi'),
('Misterio', 'misterio'),
('Horror', 'horror'),
('Slice of Life', 'slice-of-life'),
('Deportes', 'deportes'),
('Sobrenatural', 'sobrenatural');