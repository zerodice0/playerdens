# RAWG → IGDB API 마이그레이션

게임 데이터 API를 RAWG에서 IGDB(Twitch)로 전환합니다. **Cloudflare Workers 프록시**를 통해 안전하게 토큰을 관리합니다.

---

## Proposed Changes

### 1. 백엔드 (Cloudflare Workers)

#### [MODIFY] [wrangler.toml](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/wrangler.toml)

- `IGDB_CLIENT_ID`, `IGDB_CLIENT_SECRET` 환경변수 설정 안내 추가 (실제 시크릿은 Cloudflare 대시보드에서 설정)

#### [NEW] [igdb.ts](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/functions/api/igdb.ts)

IGDB 프록시 API 엔드포인트:

- 토큰 자동 발급 및 캐싱 (KV 또는 메모리)
- `GET /api/igdb?action=search&query=...` - 게임 검색
- `GET /api/igdb?action=popular` - 인기 게임
- `GET /api/igdb?action=recent` - 최신 게임
- `GET /api/igdb?action=game&id=...` - 게임 상세

---

### 2. 프론트엔드 환경 설정

#### [MODIFY] [.env.example](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/.env.example)

- `VITE_RAWG_API_KEY` 제거 (더 이상 프론트에서 직접 호출 안함)

#### [MODIFY] [vite-env.d.ts](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/src/vite-env.d.ts)

- `VITE_RAWG_API_KEY` 타입 제거

---

### 3. 프론트엔드 API 레이어

#### [NEW] [igdb.ts](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/src/lib/api/igdb.ts)

프록시 API를 호출하는 클라이언트:

- `searchGames()` → `/api/igdb?action=search&query=...`
- `getPopularGames()` → `/api/igdb?action=popular`
- `getRecentGames()` → `/api/igdb?action=recent`

#### [DELETE] [rawg.ts](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/src/lib/api/rawg.ts)

#### [MODIFY] [index.ts](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/src/types/index.ts)

- `RAWGGameResponse`, `RAWGSearchResponse` 타입 제거
- 내부 `Game` 타입 유지 (변환은 백엔드에서 처리)

---

### 4. 컴포넌트 업데이트

#### [MODIFY] [useGameSearch.ts](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/src/hooks/useGameSearch.ts)

- import 경로 `rawg` → `igdb`

#### [MODIFY] [GamesPage.tsx](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/src/pages/GamesPage.tsx)

- 에러 메시지 "RAWG" → "IGDB"

#### [MODIFY] [Footer.tsx](file:///Users/zerodice0/workspace/zerodice0/development/playerdens/src/components/ui/Footer.tsx)

- 링크 및 텍스트 업데이트

---

## Cloudflare 환경변수 설정

배포 전 **Cloudflare Pages > Settings > Environment variables**에서 설정 필요:

| 변수명               | 값                   |
| -------------------- | -------------------- |
| `IGDB_CLIENT_ID`     | Twitch Client ID     |
| `IGDB_CLIENT_SECRET` | Twitch Client Secret |

---

## Verification Plan

### 빌드 테스트

```bash
npm run build
```

### 로컬 테스트

```bash
npx wrangler pages dev ./dist
```

- 게임 검색 기능 동작 확인
- 토큰 자동 발급 확인 (서버 로그)
