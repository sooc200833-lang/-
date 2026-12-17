# 건물 외관 검색 자료

© OpenStreetMap contributors. 이 디렉터리의 파생 데이터베이스는 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)으로 제공합니다. [저작권 표시와 이용 조건](https://www.openstreetmap.org/copyright)

[BBBike 서울](https://download.bbbike.org/osm/bbbike/Seoul/)과 [BBBike 도쿄](https://download.bbbike.org/osm/bbbike/Tokyo/)의 2026-12-12 OSM 추출본에서 지붕 색·모양, 외벽 색·자재, 층수 중 하나 이상을 가진 폐합된 건물 way를 추렸습니다. 행정구역 경계와 다르며 누락이 있습니다. 사진은 포함하지 않습니다.

| 권역 | 건물 수 | 층수 이외 외관 태그 보유 |
| --- | ---: | ---: |
| 서울 주변 | 88,447 | 1,973 |
| 도쿄 주변 | 492,410 | 7,614 |

전체 파일과 범위는 [catalog.json](./catalog.json)에서 확인할 수 있습니다. 각 권역의 name.bin 파일은 외관 정보 자료입니다. files 배열 중 levels가 양수인 key.bin은 층수 위주의 별도 자료입니다. 모두 gzip으로 압축된 JSON 배열이며 한 행은 OSM way ID, 태그, 기준 위도, 기준 경도, 위도·경도 오프셋 쌍 목록입니다. 좌표 단위는 0.000001도입니다.

재생성은 background-finder 폴더에서 별도 Node.js 환경에 osm-pbf-parser-node 1.1.4를 설치한 후 다음 명령으로 수행합니다. 유지보수가 중단된 이 도구는 오프라인 변환에만 사용했습니다. 버전을 바꿀 때 실제 추출 개수와 좌표를 검증하세요.

    node build-exterior.mjs 2026-12-12 Seoul.osm.pbf Tokyo.osm.pbf
    node exterior-index.test.cjs

새 추출본을 쓰면 날짜 인자와 exterior-index.js 캐시 버전을 함께 바꾸세요.
