# 로컬 서버와 API 설명서

작성 기준: `local-preview.mjs` 코드. 사람·Codex·Claude Code가 같이 읽는다.

## 한 줄 요약
- 이 PC에서만 켜지는 작은 서버다. 사전 화면(웹 페이지)과 API를 같이 내준다.
- API는 `127.0.0.1`(이 PC 자신)에서만 열린다. 인터넷·같은 와이파이의 다른 기기는 못 들어온다.
- 콘티(`contiBoard`) 같은 JSON을 파일로 읽고 쓸 수 있어서, AI가 화면을 클릭하지 않고 파일을 직접 고칠 수 있다.

## 켜는 법
```powershell
node "D:\조롱이\local-preview.mjs" --open
```
- `--open`을 빼면 브라우저는 안 열리고 주소만 출력한다.
- 포트: 환경변수 `MANCLS_PREVIEW_PORT` (기본 8765). 주소는 항상 `http://127.0.0.1:포트`다. `localhost`로 접속하면 거절된다(403).
- 데이터 폴더: 기본 `local/data/`, 콘티 파일은 `local/data/boards/*.json`. 바꾸려면 환경변수 `MANCLS_DATA_DIR`.
- 설정 파일: `local/config.json` (git에 안 올라간다). `local/config.example.json`을 복사해 `{"administrator": "내 계정 이메일"}`로 고친다. 환경변수 `MANCLS_ADMIN_EMAIL`로도 줄 수 있다. 비어 있으면 AI 연결(Codex·Claude)만 거절되고 콘티 파일 API는 된다.

## 작업 종류와 한 줄 도구
- `export-strips` `{which:'both'|'t'|'n'}`, `build-conti` `{story, cuts, provider:'claude'|'codex', model, export}`. 결과는 `{files:[그림 아이디], boardHash, parts, cuts}`.
- `node local/mancls.mjs status` · `export [--which both] [--out 폴더]` · `make "스토리" [--cuts 12] [--model haiku|sonnet] [--provider claude] [--headless]`. 서버 주소는 `MANCLS_URL`(기본 `http://127.0.0.1:8765`), 토큰은 `MANCLS_TOKEN` 또는 `local/config.json`. 결과 그림은 `local/data/out/<작업id>/`에 저장한다. `--model`은 sonnet·haiku만(기본 haiku, opus 거절).
- 화면이 없으면 `node local-preview.mjs --open`으로 열거나 `--headless`를 붙인다.

## 작업 종류 v2
모든 작업은 `POST /api/jobs` `{type, args}`. 결과 `{files, boardHash, parts, cuts, changed?:[컷번호], scenes?:[{a,b,sum,place,set}], cast?:[이름], warn?:[문장]}`. 콘티 읽기는 작업이 아니라 `GET /api/boards/:id`.

| type | args |
|---|---|
| `build-conti` | `story, cuts(8~150), provider, model, export(기본 true), cast?, bg?` |
| `conti-idea` | `story, cuts, provider, model, bg?` (장면 뼈대) |
| `conti-cast` | `cast, replace?` |
| `conti-write` | `provider, model, from?(1~150), export?` |
| `cut-rewrite` | `n(1~150), note(1000자 이하), provider, model` |
| `cut-set` | `n, fields` (허용 필드: k ang scr line nar who(3명까지) wp set size focus flash silent hook s3lock) |
| `cut-insert` | `at, count(1~10), spec?` |
| `cut-delete` | `n` |

- `cast`: 최대 12명 `[{name, role?, hair?, color?, outfit?, build?, glasses?:true, dark?:true}]`, 문자열은 각 40자 이하.
- `bg`: `'auto'` 또는 `{장면순번:배경id}` (id는 `D3_SETS`·`D3_PACK`·`'none'`). 목록은 `node local/mancls.mjs bgs [검색어]`.
- 서버 검사(400): `args.model`에 opus가 있으면 **어느 종류든** 거절, n 범위·note 길이·fields 허용 필드·cast 12명·문자열 길이·story/cuts. 모르는 type은 검사하지 않는다.
- 긴 작업: 화면이 `progress`를 보고할 때마다 `startedAt`이 갱신된다. 15분 동안 아무 보고도 없을 때만 대기열로 되돌린다.
- 한 줄 도구: `make`(`--char "민지:hair=단발,outfit=교복,glasses"` 여러 번, `--cast cast.json`, `--bg`, `--spec`, `--no-export`), `idea`, `cast [--replace]`, `conti [--from n] [--export]`, `show [--board current] [--cut n] [--json]`(한 줄 요약 `n|구도|인물|화면|대사|배경`), `cut rewrite N "메모"` · `cut set N k=값…` · `cut insert AT [--count n] [--scr 글]` · `cut delete N`, `bgs`. AI 작업은 모델을 늘 보내고 기본 haiku, opus는 거절. `--json`은 결과를 JSON으로 출력.

## 접근 범위 (어디까지 열려 있나)
**문은 이 PC 안에만 있다.** 그 안에서는 암호가 없다.
1. 서버가 `127.0.0.1`에만 귀를 연다. 밖에서는 연결 자체가 안 된다.
2. `Host` 머리글이 `127.0.0.1:포트`가 아니면 403.
3. `/api/`는 `X-Mancls-Preview: 1` 머리글이 없으면 403.
4. 브라우저가 `Origin`을 보내면 같은 주소(origin)여야 한다. `Sec-Fetch-Site`는 `same-origin` 또는 `none`만 허용.
5. CORS 머리글을 주지 않는다. 그래서 다른 웹사이트의 스크립트가 이 API를 읽을 수 없다.
6. **선택 토큰.** `local/config.json`에 `"token": "16자 이상 문자열"`(또는 환경변수 `MANCLS_TOKEN`)을 넣으면 모든 `/api/*`가 `Authorization: Bearer 토큰` 머리글 또는 쿠키 `mancls_t=토큰`을 요구한다(없거나 틀리면 401, 상수 시간 비교). 서버가 `.html` 페이지를 내줄 때 `mancls_t` 쿠키(`HttpOnly; SameSite=Strict; Path=/`)를 심어서 화면은 그대로 동작한다. 토큰이 없으면 아래 한계가 그대로다.
7. 한계: 토큰을 안 켜면 **이 PC에서 도는 아무 프로그램이든 `X-Mancls-Preview: 1`만 붙이면 쓸 수 있다.** 토큰을 켜도 같은 PC의 프로그램이 `local/config.json`을 읽으면 쓸 수 있다(밖에서 오는 요청만 막는 장치가 아니라 같은 PC의 다른 프로그램을 거르는 용도).

**API로 할 수 있는 것**
- 콘티 JSON 목록·읽기·쓰기(만들기/덮어쓰기). 파일 하나는 `local/data/boards/아이디.json` 한 폴더 안에만 생긴다.
- 아이디 규칙: 영문·숫자·밑줄·붙임표 1~60자(`[A-Za-z0-9_-]{1,60}`). 그 밖은 400.
- 파일 하나 최대 25MB. 내용은 JSON **객체**여야 한다(배열·숫자 불가).
- AI 요청(`/api/ai`): 이 PC에 로그인된 Codex 또는 Claude Code 계정이 관리자 이메일과 같을 때만. 동시에 2건까지(넘으면 429).

**API로 할 수 없는 것**
- 지우기(DELETE는 405). 다른 폴더의 파일 읽기·쓰기. 임의 경로 읽기.
- `local/` 폴더는 정적 파일로도 안 내준다(`/local/config.json` 등은 404). 점(.)으로 시작하는 경로도 404.
- 화면의 IndexedDB 그림과 `/api/art` 파일의 자동 연결은 아직 없다(파일만 다룬다).

## 엔드포인트
공통: 모든 요청에 `X-Mancls-Preview: 1`. 응답은 JSON, 캐시 안 함.

| 요청 | 하는 일 |
|---|---|
| `GET /api/health` | `{ok, administrator, time, data(데이터 폴더), tokenRequired, viewers:{count, visible, worker, contiShown, lastSeen}, worker:{running, pid}}` |
| `POST /api/viewer` | 열린 화면의 하트비트. 본문 `{id(16진 8~16자), visible, contiShown, dirty, boardHash, worker}`. 잘못된 id는 400. 20초(환경변수 `MANCLS_VIEWER_TTL`, 초) 소식이 없으면 끊긴 것으로 친다. 메모리에만 저장 |
| `POST /api/worker/start` | 헤드리스 작업 화면(Edge·Chrome)을 하나 띄운다. 이미 있으면 `already:true`. 브라우저는 `MANCLS_BROWSER` 또는 기본 경로에서 찾고 없으면 503. 전용 프로필 `<data>/worker-profile`, 디버깅 포트 없음. 대기 작업 없이 10분 또는 서버 종료 시 닫힘 |
| `POST /api/worker/stop` | 그 작업 화면을 닫는다 |
| `GET /api/art` | 그림 목록 `{art:[{id, bytes, at, type}]}` |
| `PUT /api/art/:id` | 그림 저장(본문은 원본 바이트). `Content-Type`은 image/png·jpeg·webp, application/zip, application/octet-stream만(아니면 415). 40MB 초과 413. 아이디 `[A-Za-z0-9_.-]{1,80}`, 점으로 시작·`..`·`.type`/`.tmp` 끝 불가(400). `If-None-Match: *`면 이미 있을 때 409. `<data>/art/<id>` + `<id>.type` |
| `GET /api/art/:id` · `/meta` | 원본 바이트(저장한 타입으로) · `{id, bytes, at, type}`. 없으면 404. 지우기 없음 |
| `GET /api/kv` | 다른 localStorage 키 목록 `{keys:[{key, bytes, at}]}` |
| `GET /api/kv/:key` · `/meta` | 값(JSON, `X-Board-Hash` 머리글) · `{key, hash, bytes, at}` |
| `PUT /api/kv/:key` | 아무 JSON 값(문자열·배열 포함) 저장, 10MB까지, `Content-Type: application/json`. `If-Match` 낡으면 409. 키 `[A-Za-z0-9_-]{1,60}`이고 이름에 key·token·secret·auth·password(대소문자 무관)가 들어가면 400(비밀이 디스크에 안 가게). `<data>/kv/<key>.json` |
| `POST /api/jobs` | `{type(40자 이하), args(객체)}` → `{id, status:'queued', viewers, notice?}`. 열린 화면이 없으면 `notice`에 안내가 붙는다. 종류는 자유 문자열(서버는 해석 안 함). 본문 1MB까지. 예외: `build-conti`는 `story`(1~8000자)·`cuts`(8~150 정수)를 검사하고 `model`에 opus가 들어 있으면 400 |
| `GET /api/jobs` | 최근 50건 `{jobs:[{id, type, status, at}]}` |
| `GET /api/jobs/:id` | `{id, type, args, status(queued\|running\|done\|error), result, error, at, startedAt, doneAt}` |
| `GET /api/jobs/next?types=a,b` | (화면이 부른다) 그 종류의 가장 오래된 대기 작업을 running으로 바꿔 돌려줌. 없으면 204. running이 15분 넘게 끝나지 않으면 다시 queued |
| `POST /api/jobs/:id/result` | `{ok, result?, error?}` → done 또는 error |

작업 12자리 16진 아이디, 메모리 + `<data>/jobs/<id>.json`에 저장, 최근 200건만 남긴다. 화면이 `next`를 주기적으로 부르고 처리한 뒤 `result`를 올리는 방식이다.
| `GET /api/boards` | 콘티 목록 `{boards:[{id, bytes, at, title, cuts}]}` 최근 수정 순 |
| `GET /api/boards/:id` | 콘티 JSON 원문. 응답 머리글 `X-Board-Hash`가 내용 해시 |
| `GET /api/boards/:id/meta` | `{id, hash, bytes, at}` 만 (가볍게 바뀌었는지 확인) |
| `PUT /api/boards/:id` | 저장. `Content-Type: application/json` 필수(아니면 415). `If-Match: 해시`를 보내면 그사이 바뀐 경우 409 `{hash}`. 성공 `{ok, id, hash, bytes, at}` |
| `POST /api/ai?provider=claude\|codex` | AI 텍스트 답. `provider` 생략하면 claude. 본문은 아래 |

`/api/ai` 본문(JSON): 필수 `system`(문자), `user`(문자), `model`(문자; claude는 `sonnet`·`haiku`·`opus` 중 하나, codex는 Codex 모델 목록에 있는 이름). 선택 `history`(문자), `json`(true면 JSON만 답하게), `schema`(객체), `maxTokens`(정수). 본문은 18만 자까지. 응답 `{text}`. 로그인이 없거나 관리자 계정이 아니면 403, 그 밖의 실패 502.

기타 오류: 아이디 형식 틀림 400, 없는 콘티 404, 지원 안 하는 요청 405.

## 따라 쓰기 (PowerShell)
Windows의 `curl.exe`는 한글이 깨진다. `Invoke-RestMethod`나 node를 쓴다.
```powershell
$h = @{'X-Mancls-Preview'='1'}
$b = 'http://127.0.0.1:8765/api'
Invoke-RestMethod "$b/health" -Headers $h
(Invoke-RestMethod "$b/boards" -Headers $h).boards

# 읽기 (해시도 같이 얻기)
$r = Invoke-WebRequest "$b/boards/current" -Headers $h
$hash = $r.Headers['X-Board-Hash']
$board = $r.Content | ConvertFrom-Json -Depth 100

# 고쳐서 저장 (UTF-8 바이트로 보내야 한글이 안 깨진다)
$board.title = '새 제목'
$bytes = [Text.Encoding]::UTF8.GetBytes(($board | ConvertTo-Json -Depth 100 -Compress))
Invoke-RestMethod "$b/boards/current" -Method Put -Headers ($h + @{'If-Match'=$hash}) `
  -ContentType 'application/json' -Body $bytes

# AI
$ai = [Text.Encoding]::UTF8.GetBytes((@{system='한 줄로 답해.';user='안녕';model='haiku'} | ConvertTo-Json -Compress))
Invoke-RestMethod "$b/ai?provider=claude" -Method Post -Headers $h -ContentType 'application/json' -Body $ai
```
주의: `ConvertFrom-Json`/`ConvertTo-Json`은 큰 콘티에서 모양이 바뀔 수 있다. 큰 수정은 node에서 `fetch`로 하는 쪽이 안전하다.

## 화면과 파일 맞추기 (거울)
`contiBoard`(브라우저 저장소) ⇄ `/api/boards/current`(파일).
- 화면이 4~5초마다 서로 맞춘다.
- 한쪽만 바뀌었으면 그쪽을 따라간다. 양쪽이 다 바뀌었으면 배너로 물어본다.
- 몰래 덮어쓰지 않는다.
- (다른 에이전트가 만드는 중이다. 완성되기 전에는 이 동작이 없을 수 있다.)
- 서버는 `current`를 덮어쓸 때 이전 내용을 `current.prev.json`에 한 단계만 남긴다. 다른 이름의 콘티에는 이런 백업이 없다.

## Codex·Claude Code가 쓰는 법
1. 화면을 클릭하지 말고 API로 읽고 고친다: `GET /api/boards/current` → 수정 → `PUT`.
2. **PUT에는 항상 `If-Match`를 붙인다.** 값은 마지막 GET의 `X-Board-Hash`(또는 meta의 `hash`). 409가 오면 다시 읽고 합쳐서 재시도한다.
3. 컷 배열 등 구조는 `NOTES.md`의 `contiBoard` 항목을 확인한 뒤 건드린다. 모르는 필드는 지우지 말고 그대로 둔다.
4. 시험·실험은 `current`가 아니라 `_selftest` 같은 별도 이름으로 한다.
5. 잘못 덮었으면 직전 내용이 `GET /api/boards/current.prev`(파일은 `local/data/boards/current.prev.json`)에 있다. 읽기 전용이라 PUT은 400이다.

## 시험
임시 데이터 폴더로 서버를 따로 켜고 돌린다(실제 콘티를 건드리지 않게).
```powershell
$env:MANCLS_DATA_DIR="$env:TEMP\mancls-test"; $env:MANCLS_PREVIEW_PORT=8767; node D:\조롱이\local-preview.mjs
node D:\조롱이\local\test-api.mjs http://127.0.0.1:8767
```
시험 옵션: 서버를 `MANCLS_VIEWER_TTL=2`로 켜고 `--ttl 2`, `MANCLS_BROWSER=없는경로`로 켜고 `--no-browser`를 주면 끊김·503 시험도 한다.
### export-psd (레이어 PSD 내보내기)
| type | args |
|---|---|
| `export-psd` | `border?:bool`, `originals?:bool(기본 true)`, `part?:1~50 정수` — 그 밖은 400 |

- 한 줄 도구: `node local/mancls.mjs export --layers [--border] [--no-originals] [--part n] [--out 폴더] [--headless]` (`--which`와 함께 쓰면 거절).
- 결과 `{files:['export-<작업id>-psd-01.psd'…], parts, cuts, boardHash, warn:[문장]}`. 화면이 `PUT /api/art/<id>`(Content-Type `application/octet-stream`)로 올린 파일을 도구가 받아 저장하고, `warn`은 `주의: 문장`으로 출력한다.
- `.psd`로 끝나는 그림 아이디만 크기 제한이 **200MB**다(나머지 그림은 40MB 그대로).
- 층 순서(위가 앞): 나레이션·자막 / 말풍선+효과음 / 인물 선 / 인물 색 / 배경 선 / 배경 색 / 컷 흰바탕 / 페이지 바탕 / 숨김 원본 3(배경·인물·완성컷).
- 쓰는 법: 클립스튜디오에서 열어 그림 그리는 층을 「컷 흰바탕」에 클리핑하면 컷 밖으로 번지지 않는다.

토큰 시험: 서버를 `$env:MANCLS_TOKEN='16자이상문자열'`로 켜고 `node local\test-api.mjs 주소 --token 16자이상문자열`.

## 크기 초과
- 그림(`/api/art`)은 40MB(`.psd`만 200MB)를 넘으면 413이다.
- 25MB를 넘는 PUT은 **413**으로 거절한다(예전에는 502로 나왔다).
