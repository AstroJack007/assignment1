CREATE TABLE IF NOT EXISTS articles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  url TEXT,
  author TEXT,
  published_date TIMESTAMPTZ,
  is_enhanced BOOLEAN DEFAULT FALSE,
  original_id UUID REFERENCES articles(id),
  citations JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_articles_is_enhanced ON articles(is_enhanced);
CREATE INDEX idx_articles_original_id ON articles(original_id);
CREATE INDEX idx_articles_created_at ON articles(created_at DESC);
