# 배경 탐색기 v0.3 — 배포 및 Codex 인계

기존 나물의 작업실 정적 사이트에 추가하는 독립 페이지입니다. 홈페이지 카드 → /background-finder/ → Cloudflare Pages Function /api/roadview.
    
## 실행 및 설정
- 기존 Cloudflare Pages 프로젝트에서 브랜치 미리보기 배포를 활성화하고 이 브랜치를 선택합니다. 빌드 결과는 루트 index.html 및 background-finder/를 포함해야 하며, Pages Functions는 프로젝트 루트 functions/를 사용해야 합니다.
- 로컬: 저장소 루트에서 `npx wrangler pages dev .` (Node.js 설치 필요).
- Overpass, Panoramax, KartaView는 공개 조회 API라 개인 API 키를 입력하지 않습니다. 서비스 정책/쿼터에 따릅니다. 공개 서버에 대규모 트래픽을 보내지 마세요.
- Mapillary는 선택 기능: 운영자 MAPILLARY_TOKEN 비밀값과 ROADVIEW_LIMITER 레이트 리밋 바인딩을 모두 설정해야 호출됩니다. Pages에서 직접 바인딩이 지원되지 않는 경우 별도 Worker/service binding으로 구성하세요. 키를 GitHub나 브라우저에 공개하지 않습니다.
- Gemini 자동 생성은 미활성화. 로그인 검증, 사용자/전역 크레딧 및 비용 제한, 저장소/전송 동의가 구현된 후에만 서버에서 키를 사용하세요. 구글 로그인으로 Gemini API 키나 유료 구독 쿼터가 발급되지 않습니다.

## Codex 다음 작업 및 인수 조건
1. 브랜치에서 기존 홈페이지 및 도구의 회귀 여부 확인. 미리보기 URL에서 /api/roadview?status=1 호출하여 JSON 반환 확인.
2. 서울/교토/군산 및 Panoramax 촬영 밀도가 높은 파리에서 실제 Overpass/Panoramax/KartaView 요청 테스트. 사진이 없는 경우를 연결 실패와 구분. KartaView 공개 처리 사진 URL 필드 및 Panoramax panorama/라이선스 메타데이터 실제 응답으로 검증.
3. CORS 실패, API 429, 타임아웃, 빈 결과, 잘못된 좌표를 테스트하고 UI 상태를 개선. 원본 라이선스 조건을 준수하며 제한된 이미지에 대한 프록시 우회 금지.
4. 로컬 2:1 파노라마 및 일반 사진으로 16:9와 9:16 PNG 렌더/저장 검증. 모바일 Safari 및 Android Chrome 확인.
5. 공개 배포 전에 요청 한도, 캐시 및 남용 방지, 제공자별 출처 표기/라이선스 의무를 확인. AI 호출은 비용 승인 없이 활성화하지 말 것.
6. 기존 콘티 구성기의 배경 보관 기능 연결 및 이미지 유사도 재순위는 후속 작업.

## 확인 상태
현재 소스 커밋만 작성됨. 실제 Cloudflare 배포 및 API 응답, 브라우저 실행, 인증키 발급은 이 채팅에서 검증되지 않았음. main에 병합하기 전 위 인수 조건을 충족할 것.

## 공식 자료
- https://docs.panoramax.fr/backend/api/api/
- https://kartaview.org/doc/photos
- https://developers.cloudflare.com/pages/functions/
- https://www.mapillary.com/developer/api-documentation/
- https://www.openstreetmap.org/copyright

## v0.5 개발 브랜치
[실제 검색 검증 및 한계](DEVELOPMENT.md)에서 최신 변경 사항을 확인하세요.
[국내·일본 거리뷰 API 및 오픈소스 조사](ROADVIEW.md)
