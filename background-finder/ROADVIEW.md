# 거리뷰 연동 조사 · 2026-12-16

## 이번 브랜치에서 적용한 범위

공개 사진의 미리보기가 없을 때 외부 서비스로 직접 이동한다. 한국은 네이버 지도 검색, 카카오맵 로드뷰, 구글 지도와 스트리트 뷰, 일본은 구글 지도를 이용한다. 검색 조건이나 사용자 키를 외부로 넘기지 않는다. 링크를 열면 촬영 좌표 또는 검색 지명이 해당 업체로 전달된다. 구글 스트리트 뷰 링크에 추천 방위와 화각·상하각을 포함한다. 각 서비스의 실제 촬영점과 촬영일은 다를 수 있다. 링크 유무를 사진 보유나 점수의 근거로 삼지 않는다.

한국에서는 현재 받은 지도 타일에서 주변 동네·도로 이름을 찾는다. 도로명은 도로선까지 60m, 동네는 중심점까지 2km 이내 표본이라 실제 행정구역과 다를 수 있다. ‘인근 주소 조회’를 누른 좌표에 한해 [OSM Nominatim](https://operations.osmfoundation.org/policies/nominatim/)을 조회한다. 탭에서 중복 좌표를 캐시하고 요청 간 1.1초 이상 간격을 둔다. 전체 사이트 합산 초당 1건 제한이 있어 다중 사용자 배포 전 공용 속도 제한·캐시 또는 자체 서비스가 필요하다. 건물 번호가 없는 도로에서는 인근 주소까지만 제공한다.

## 서비스별 판단

| 서비스 | 키 없는 연결 | 운영자 키 사용 시 | 요금과 권한 |
|---|---|---|---|
| 네이버 | 웹 주소 검색. 공식 [앱 좌표 스킴](https://guide.ncloud-docs.com/docs/ko/application-maps-url-scheme-vpc)은 앱 설치 필요. 공식 웹 거리뷰 직통 링크는 확인되지 않았다. | [Panorama](https://navermaps.github.io/maps.js.ncp/docs/naver.maps.Panorama.html) 모듈은 최근접 촬영 지점 탐색, 촬영일·좌표 확인, 방향·화각 지정 지원. 웹 도메인 등록 필요. 오류가 무조건 촬영 데이터 부재를 뜻하지 않는다. | [NCP 가격표](https://m.ncloud.com/charge/price/ko)의 대표계정 Dynamic Map 월 600만 건 무료 후 건당 0.1원. 거리뷰 개별 이동의 집계 방식은 별도 확인 필요. [이용 안내](https://guide.ncloud-docs.com/docs/application-maps-spec)에 따라 임의 경로로 원본을 추출하지 않는다. |
| 카카오맵(다음) | [공식 좌표 링크](https://apis.map.kakao.com/web/guide/) link/roadview/위도,경도 | [JS SDK](https://apis.map.kakao.com/web/documentation/)의 RoadviewClient.getNearestPanoId로 근처 파노라마 조회. Roadview에서 ID와 시점 지정. 앱 활성화·도메인 등록 필요. | [카카오 쿼터](https://developers.kakao.com/docs/ko/getting-started/quota) 무료 적용 앱 기준 웹 일 30만 건 및 전체 API 월 300만 건 확인 필요. 유료 설정 시 웹 건당 0.1원. [공식 답변](https://devtalk.kakao.com/t/topic/152943)에서 로드뷰 일회성 이미지 추론도 금지한다. [운영 FAQ](https://devtalk.kakao.com/t/faq-api/153591) 참고. |
| 구글 | [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)로 위치·방향·화각 전달. | [Metadata](https://developers.google.com/maps/documentation/streetview/metadata)는 운영자 키 필요, 조회 무료. ZERO_RESULTS와 인증·한도 오류를 분리할 수 있다. [Embed](https://developers.google.com/maps/documentation/embed/usage-and-billing)는 무료이나 키와 결제 설정이 필요하다. | [표준 요금표](https://developers.google.com/maps/billing-and-pricing/pricing)에서 정적 Street View는 월 1만 건 이후 첫 구간 1천 건당 7달러, 동적은 월 5천 건 이후 14달러. [플랫폼 약관](https://cloud.google.com/maps-platform/terms)과 [사진 정책](https://developers.google.com/maps/documentation/streetview/policies)을 고려해 기존 Leaflet 옆에 구글 거리뷰를 삽입하거나 이미지 분석·저장에 사용하지 않는다. |

요금은 조사 시점 기준이며 운영 전 계정별 무료 대상, 통화, 세금, 한도와 최신 약관을 재확인한다. 이 브랜치에서는 유료 API를 활성화하지 않았다.

## GitHub 조사

- [네이버 공식 예제](https://github.com/navermaps/maps.js.ncp)와 [react-naver-maps](https://github.com/zeakd/react-naver-maps), [react-kakao-maps-sdk](https://github.com/JaeSeoKim/react-kakao-maps-sdk)의 React 래퍼는 정식 SDK 사용이 필요하다. 기존 순수 JS 페이지에 별도 프레임워크를 넣을 이점이 작다.
- [구글 공식 JS 로더](https://github.com/googlemaps/js-api-loader) 및 [예제](https://github.com/googlemaps-samples/js-api-samples)는 Apache-2.0이다. 소스 라이선스는 거리 사진의 이용권과 다르다. [비공식 streetview](https://github.com/robolyst/streetview)는 공개 지원 경로가 아니어서 제외했다.
- 세 업체 사진은 CLIP 비교나 구도 편집·PNG 저장 입력에서 제외한다. 향후 자동 보유 확인을 원할 경우 운영자 키를 이용한 별도 공식 연동 검토가 필요하다.

## 구글 전용 화면 연동 코드 · 2026-12-16

위의 링크 방식에 별도 Google 전용 페이지를 추가했다. /api/google-view는 위도·경도, 방위, 기울기, 화각만 받고 입력 범위를 검사한다. 공개 지도와 구글 거리뷰는 같은 화면에 표시하지 않는다. 구글 사진을 캔버스·CLIP·사진 저장에 쓰지 않는다. Google 응답은 캐시하지 않으며 추천 지도에 옮기지 않는다.

- GOOGLE_MAPS_EMBED_KEY는 Cloudflare Pages 운영 환경에 등록한다. 브라우저의 공식 iframe URL에 포함되므로 Maps Embed API와 https://namul-workroom.pages.dev/* 리퍼러로 제한해야 한다.
- GOOGLE_STREETVIEW_METADATA_KEY는 선택 사항으로 별도 서버 비밀값에 저장한다. 서버는 [메타데이터 경로](https://developers.google.com/maps/documentation/streetview/metadata)만 호출한다. 정지 사진 경로는 호출하지 않는다. 키 권한은 Street View Static API로 한정한다. 이 키 자체는 유료 이미지 호출 권한도 가질 수 있으므로 브라우저에 전달하지 않는다.
- Embed 키 미설정 시 외부 링크만 제공한다. 메타데이터 미설정 또는 오류는 촬영 유무 미확인으로 표시하고 [좌표 기반 뷰어](https://developers.google.com/maps/documentation/embed/embedding-map)를 시도한다. ZERO_RESULTS인 경우는 촬영 자료 미발견으로 표시한다.
- node background-finder/google-view.test.cjs 로 오류 처리와 서버 키 비노출을 검사한다. 실제 활성화 여부는 배포 환경에서 별도로 확인해야 한다.
