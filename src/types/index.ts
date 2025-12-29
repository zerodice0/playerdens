// 사용자 프로필
export interface UserProfile {
  id: string
  username: string | null
  bio: string | null
  avatarUrl: string | null
  createdAt: string
  updatedAt: string
}

// 게임 정보 (IGDB API 응답)
export interface Game {
  id: number
  name: string
  slug: string
  backgroundImage: string | null
  released: string | null
  metacritic: number | null
  platforms: Platform[]
  genres: Genre[]
}

export interface Platform {
  id: number
  name: string
  slug: string
}

export interface Genre {
  id: number
  name: string
  slug: string
}

// 게임 추천 통계
export interface GameRecommendationStats {
  gameId: number
  totalReviews: number
  recommendedCount: number
  notRecommendedCount: number
  recommendationRate: number
  averageRating: number
  updatedAt: string
}

// 리뷰
export interface Review {
  id: number
  userId: string
  gameId: number
  title: string
  content: string
  rating: number
  isRecommended: boolean
  platform: string | null
  playtimeHours: number | null
  createdAt: string
  updatedAt: string
  // 조인 데이터
  user?: UserProfile
  game?: Game
  likesCount?: number
  commentsCount?: number
  isLiked?: boolean
}

// 댓글
export interface Comment {
  id: number
  userId: string
  reviewId: number
  content: string
  createdAt: string
  updatedAt: string
  // 조인 데이터
  user?: UserProfile
  likesCount?: number
  isLiked?: boolean
}

// 좋아요
export interface Like {
  id: number
  userId: string
  reviewId: number | null
  commentId: number | null
  createdAt: string
}

// 팔로우
export interface Follow {
  id: number
  followerId: string
  followingId: string
  createdAt: string
}

// 가격 정보
export interface PriceInfo {
  id: number
  gameName: string
  storeId: string
  storeName: string
  currentPrice: number | null
  normalPrice: number | null
  discountPercent: number | null
  dealUrl: string | null
  cachedAt: string
}

// 플랫폼 필터 옵션
export type PlatformFilter = 'all' | 'pc' | 'playstation' | 'xbox' | 'nintendo'

// 정렬 옵션
export type SortOption = 'recent' | 'rating' | 'popular' | 'recommended'

// 페이지네이션
export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}
