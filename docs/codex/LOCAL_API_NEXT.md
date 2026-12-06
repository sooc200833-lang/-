# 고덱스(Codex) 인수인계 — 로컬 서버 API 다음 작업

작성: 2026-12-06 (Claude). 먼저 `CLAUDE.md`와 `docs/LOCAL_API.md`를 읽는다. 코드는 함수 이름으로 검색한다. 사용자는 코드를 읽지 않으니 설명은 한국어로 짧게, 결과 위주로.

## Codex에게 줄 첫 문장 (복사해서 쓴다)
> `D:\조롱이\docs\codex\LOCAL_API_NEXT.md`를 읽고 「2. 다음 작업」을 위에서부터 하나씩 구현해 줘. 먼저 `CLAUDE.md`와 `docs/LOCAL_API.md`를 읽는다. 시험은 임시 데이터 폴더(`MANCLS_DATA_DIR`)로 서버를 따로 켜서 하고, 커밋·push는 내가 말할 때만 한다.

## 1. 이미 된 것
- `local-preview.mjs`: 127.0.0.1 전용 서버, `/api/health`, `/api/boards`(목록·읽기·쓰기·meta, 25MB, `If-Match` 충돌 막기, `current.prev.json` 한 단계 백업), `/api/ai`(Claude Code·Codex 텍스트 답).
- `local/test-api.mjs`: 위 API 자동 시험(`_selftest` 콘티만 건드림).
- 화면 ⇄ 파일 거울(`contiBoard` ⇄ `current`)은 다른 작업에서 만드는 중이다. 이 문서의 범위가 아니다.

## 2. 다음 작업 (순서대로)
**완료(2026-12-06): a 그림 API(`/api/art`), d 선택 토큰, e의 서버 쪽 키-값 거울(`/api/kv`), b를 위한 작업 대기열(`/api/jobs`).** 자세한 규칙은 `docs/LOCAL_API.md`. 화면 쪽 연결(IndexedDB ⇄ art, localStorage ⇄ kv, `next` 폴링)은 화면 작업에서 한다.

a. [DONE] **그림을 파일로** — 그림은 IndexedDB(기기별)에만 있다. `/api/art/...`(목록·읽기·쓰기)를 만들어 AI가 그림 파일을 다룰 수 있게 한다. 저장 위치 `local/data/art/`, 이름 규칙·크기 제한·지우기 금지는 boards와 같은 방식. 화면과의 연결(IndexedDB ⇄ 파일)은 따로 설계한다.
b. [대기열 `/api/jobs`는 DONE, `/api/export` 자체는 남음] **`/api/export`** — 완성 콘티 PNG/ZIP을 서버가 만들어 주게 한다. 화면의 `spRun`(`spPlan`/`spRender`/`spZip`)을 브라우저로 돌려야 하므로, 서버가 열린 화면에 일을 시키는 방식(화면이 요청을 가져가 결과를 올리는 방식)을 먼저 정한다.
c. **`/api/ai` 작업 종류 래퍼** — 지금은 `system`/`user`/`model`을 직접 넣어야 한다. 화면의 작업 종류(스토리·흐름 점검 등, `aiAsk` 호출들)를 이름으로 부르면 서버가 같은 프롬프트를 만들어 주게 한다. **요금 원칙: 비싼 최신 모델을 기본값·자동 선택으로 쓰지 않는다.**
d. [DONE] **선택 토큰** — `local/config.json`에 `"token"`이 있으면 `/api/`에 `Authorization` 또는 별도 머리글을 요구한다. 없으면 지금처럼 동작. 화면이 같은 주소에서 열릴 때 토큰을 어떻게 받을지(서버가 페이지에 심기 등)를 정한다.
e. [서버 DONE: `/api/kv`, 화면 연결은 남음] **localStorage에만 있는 다른 데이터** — 지금 파일로 다루는 것은 콘티 판뿐이다. `dictionary_step_7_5_fast_gemini.html`의 `GD_KEYS`(구글 드라이브 동기화 대상)는 `seqVers, mangaFav, mangaFolders, folderMemo, pinoMemo, pinoTodo, arcForm, ideaText, userAdds, mangaCast, mangaTexts, deskLayout, favPick, mangaCuts, contiBoard, contiSaved, seqWork, seqWorks, userPoses, userC3`이다. 이 중 `contiBoard`만 거울 대상이고, 나머지(특히 `seqWork`/`seqWorks`, `mangaCast`, `userAdds`)는 아직 API로 못 읽는다. 키 이름은 바꾸지 않는다.
f. **나중에: 데스크톱 앱으로 묶기** — Electron 또는 Tauri 껍데기가 같은 서버 코드를 띄우고 창에 사전 화면을 보여 준다. 서버는 그대로 두고 포장만 한다. 그때는 토큰(d)을 먼저 끝낸다.

## 3. 아직 안 된 것 (분명히)
- 그림 파일 API, 내보내기 API, AI 작업 래퍼, 토큰, 다른 저장 키의 파일화, 데스크톱 앱 — 전부 미구현.
- 지우기(DELETE)는 일부러 없다. 넣으려면 사용자에게 먼저 묻는다.
- 서버 알려진 위험(고칠 거리): 25MB 초과 요청이 413이 아니라 502로 나온다. 목록에 `current.prev`가 보이는데 아이디 규칙(점 불가) 때문에 `GET /api/boards/current.prev`는 400이다. `If-Match`는 선택이라 안 보내면 덮어써진다. 비밀번호가 없어 이 PC의 다른 프로그램도 쓸 수 있다.

## 4. 지킬 것
- 서버는 `127.0.0.1`에만 연다. CORS 머리글을 추가하지 않는다. `local/` 폴더를 정적 파일로 내주지 않는다. 관리자 이메일을 코드·문서·로그에 쓰지 않는다(`local/config.json`은 git 제외).
- 새 엔드포인트마다 `local/test-api.mjs`에 시험을 넣고, 임시 폴더로만 돌린다.
- `docs/LOCAL_API.md`를 같이 고친다. 사전 본문(`dictionary_step_7_5_fast_gemini.html`)을 고치면 `CLAUDE.md`의 문법 검사를 통과해야 한다.
- 중요한 결정은 `NOTES.md` 끝에 날짜와 함께 덧붙인다. 커밋·push는 사용자가 요청할 때만.
