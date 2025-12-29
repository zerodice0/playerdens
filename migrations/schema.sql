-- Playerdens Database Schema
-- Cloudflare D1 (SQLite)

-- 사용자 프로필 (Clerk에서 기본 정보 관리, 추가 정보만 저장)
CREATE TABLE IF NOT EXISTS user_profiles (
  id TEXT PRIMARY KEY,  -- Clerk user ID
  username TEXT UNIQUE,
  bio TEXT,
  avatar_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 게임 정보 캐시 (RAWG API에서 가져온 정보)
CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY,  -- RAWG game ID
  name TEXT NOT NULL,
  slug TEXT UNIQUE,
  background_image TEXT,
  released TEXT,
  metacritic INTEGER,
  platforms TEXT,  -- JSON array
  genres TEXT,  -- JSON array
  cached_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 게임별 추천 통계 (성능 최적화를 위한 캐싱)
CREATE TABLE IF NOT EXISTS game_recommendation_stats (
  game_id INTEGER PRIMARY KEY,
  total_reviews INTEGER DEFAULT 0,
  recommended_count INTEGER DEFAULT 0,
  not_recommended_count INTEGER DEFAULT 0,
  recommendation_rate REAL DEFAULT 0,  -- 추천 비율 (0.0 ~ 1.0)
  average_rating REAL DEFAULT 0,  -- 평균 평점
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- 리뷰
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  game_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 10),
  is_recommended BOOLEAN NOT NULL,  -- 추천(1) / 비추천(0)
  platform TEXT,  -- 플레이한 플랫폼 (PC, PlayStation, Xbox, Nintendo Switch 등)
  playtime_hours INTEGER,  -- 플레이 시간 (선택)
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- 리뷰 인덱스
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_game_id ON reviews(game_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);

-- 사용자당 게임별 리뷰는 하나만 허용
CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_user_game ON reviews(user_id, game_id);

-- 댓글
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  review_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
);

-- 댓글 인덱스
CREATE INDEX IF NOT EXISTS idx_comments_review_id ON comments(review_id);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON comments(user_id);

-- 좋아요 (리뷰 또는 댓글에 적용 가능)
CREATE TABLE IF NOT EXISTS likes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  review_id INTEGER,
  comment_id INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE,
  FOREIGN KEY (comment_id) REFERENCES comments(id) ON DELETE CASCADE,
  CHECK (
    (review_id IS NOT NULL AND comment_id IS NULL) OR
    (review_id IS NULL AND comment_id IS NOT NULL)
  )
);

-- 좋아요 인덱스 (중복 방지)
CREATE UNIQUE INDEX IF NOT EXISTS idx_likes_user_review ON likes(user_id, review_id) WHERE review_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_likes_user_comment ON likes(user_id, comment_id) WHERE comment_id IS NOT NULL;

-- 팔로우
CREATE TABLE IF NOT EXISTS follows (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  follower_id TEXT NOT NULL,
  following_id TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (follower_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (following_id) REFERENCES user_profiles(id) ON DELETE CASCADE,
  CHECK (follower_id != following_id)  -- 자기 자신 팔로우 방지
);

-- 팔로우 인덱스 (중복 방지 및 조회 최적화)
CREATE UNIQUE INDEX IF NOT EXISTS idx_follows_unique ON follows(follower_id, following_id);
CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);

-- 가격 정보 캐시 (CheapShark API)
CREATE TABLE IF NOT EXISTS price_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_name TEXT NOT NULL,
  store_id TEXT NOT NULL,
  store_name TEXT NOT NULL,
  current_price REAL,
  normal_price REAL,
  discount_percent INTEGER,
  deal_url TEXT,
  cached_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 가격 캐시 인덱스
CREATE INDEX IF NOT EXISTS idx_price_cache_game_name ON price_cache(game_name);
CREATE INDEX IF NOT EXISTS idx_price_cache_cached_at ON price_cache(cached_at);

-- 트리거: 리뷰 생성/수정/삭제 시 추천 통계 업데이트
CREATE TRIGGER IF NOT EXISTS update_stats_on_review_insert
AFTER INSERT ON reviews
BEGIN
  INSERT INTO game_recommendation_stats (game_id, total_reviews, recommended_count, not_recommended_count, recommendation_rate, average_rating, updated_at)
  VALUES (NEW.game_id, 1, NEW.is_recommended, NOT NEW.is_recommended, NEW.is_recommended * 1.0, NEW.rating, CURRENT_TIMESTAMP)
  ON CONFLICT(game_id) DO UPDATE SET
    total_reviews = total_reviews + 1,
    recommended_count = recommended_count + NEW.is_recommended,
    not_recommended_count = not_recommended_count + (NOT NEW.is_recommended),
    recommendation_rate = CAST((recommended_count + NEW.is_recommended) AS REAL) / (total_reviews + 1),
    average_rating = (average_rating * total_reviews + NEW.rating) / (total_reviews + 1),
    updated_at = CURRENT_TIMESTAMP;
END;

CREATE TRIGGER IF NOT EXISTS update_stats_on_review_delete
AFTER DELETE ON reviews
BEGIN
  UPDATE game_recommendation_stats
  SET
    total_reviews = total_reviews - 1,
    recommended_count = recommended_count - OLD.is_recommended,
    not_recommended_count = not_recommended_count - (NOT OLD.is_recommended),
    recommendation_rate = CASE
      WHEN total_reviews - 1 = 0 THEN 0
      ELSE CAST((recommended_count - OLD.is_recommended) AS REAL) / (total_reviews - 1)
    END,
    average_rating = CASE
      WHEN total_reviews - 1 = 0 THEN 0
      ELSE (average_rating * total_reviews - OLD.rating) / (total_reviews - 1)
    END,
    updated_at = CURRENT_TIMESTAMP
  WHERE game_id = OLD.game_id;
END;
