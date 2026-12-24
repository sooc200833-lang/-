# 만화 클리셰 · 연출 사전 — 작업 메모

새 대화에서 이 파일을 먼저 읽고 이어서 작업한다. **사이트 전체를 화면에 펼치지 않는다.** 필요한 부분만 검색해서 고친다.

## 기본
- 저장소 `sooc200833-lang/-` · 브랜치 `main` · 사이트는 루트의 **`index.html` 한 파일**(약 1.7MB, 압축 전송 약 510KB, 2026-10-17 기준)
- 주소 https://sooc200833-lang.github.io/-/ · 올리면 1~2분 뒤 반영
- 서버 없음. 전부 브라우저에서 돈다. 데이터는 `localStorage` + 구글 드라이브 동기화
- 클로드 아티팩트 미리보기에서는 외부 호출(제미나이, 구글)이 막힌다. **깃허브 주소에서만** AI·동기화가 된다
- 구글 OAuth 클라이언트 ID는 파일 안 `GD.cid`. 앱은 테스트 상태이며 테스트 사용자로 등록된 본인 구글 계정만 로그인된다

## 작업 방법
1. 저장소의 `index.html`을 받아 `/home/claude/work/manga.html`로 작업한다
2. **직접 덮어쓰지 말고** `manga.tmp`에 쓴 뒤 `<script>` 문법 검사(`node --check`)를 통과하면 `mv`로 교체한다 (파일이 통째로 비는 사고가 있었다)
3. jsdom(`npm install jsdom`)으로 기능별 시험. 가짜 `fetch`로 AI 호출을 흉내 낸다
4. 통과하면 GitHub Contents API(PUT, 기존 sha 필요)로 `index.html`을 올린다
5. 사용자는 코드를 읽지 않는다. 설명은 짧게, 결과 위주로
- 큰 파일이라 `<script>` 태그가 여러 개 잡히면 플랫폼이 주입한 스크립트다. 가장 긴 것이 본 코드다

## 페이지 (섹션 id)
oneshot, length, redflag, grammar, authors, pagemap, shuffle, ideacomp, arc, epidx, pino, pcre, pmemo, ai, index, motifidx, chars, favs, endidx, combo, refs, advice, final
- `m1`~`m10`은 본편 해설
- **피노 전용**(`pino`, `pcre`, `pmemo`)은 즐겨찾기 폴더 이름이 **피노설정집**일 때만 홈·목차에 나타난다 (`pinoInsert`, `PINOPAGES`)

## 데이터 규모 (코드 안 배열)
- ROWS(클리셰) 813(기본 611 + TVNEW 202: 트로프 대응 133 + 서사 구조 69) · MOTIFDATA(소재) 138 · CHARS(캐릭터) 221 · ENDINGS(엔딩) 334(기본 264 + ENDNEW 70)
- EPM(에피소드 소재, 갈래별) · CREA(피노 크리쳐 생물·사물) · ARCEX(아크 예시)
- ROWS 한 행: `[이름, 장르, 기능, 배치(|로 여러 값), 상태코드, 상태, 지면, 도구, 정의, 연출포인트, ...]`

## 주요 함수
aiBar, favAiBar, twistAsk, writePrompt, wfmtHTML, aiAsk, aiCall, aiResult, ideaBlock, ixSearch, fmAppend, gdSync, gdMerge, dataMigrate, trBlock, placeHint, pinoInsert, pinoContext, bkDump

## AI 제공처 — 2026-10-16부터 구글 제미나이 직접 연결
- 사용자 요청으로 **OpenRouter → 구글 제미나이 API**(`generativelanguage.googleapis.com/v1beta`)로 바꿨다. 아래 OpenRouter 관련 줄(잔액 402·무료 모델 자동 전환·openrouter:web_search·free-models-per-day)은 **옛 내용**이다
- 키·모델: localStorage `gmKey`(AIza…), `gmModel`, 모델 목록 캐시 `gmModels`(12시간). `PROV='gm'`. 키 헤더는 `x-goog-api-key`. 동기화 `GD_AIKEYS=['gmKey','gmModel','webOn']`
- `ormLoad`가 `models` 목록을 받아(generateContent 되는 gemini-* 텍스트 모델만) 계열별 최신 Flash·Flash-Lite·Pro를 「추천」으로(`ormPickRec`, `gmVer`). 키를 넣으면 0.7초 뒤 목록을 받는다
- `aiCall`: systemInstruction + contents(history는 user/model로 바꿔 같은 역할끼리 합침). 생각: 2.5 Flash 계열 `thinkingBudget:0`, 2.5 Pro 128, 3.x 이후는 보내지 않음(`gmThink`). 400에 thinking이 나오면 빼고 다시. 답의 `thought` 조각은 버린다. 웹 검색은 `tools:[{google_search:{}}]`, 출처는 `groundingMetadata.groundingChunks`
- 429: `limit: 0` → `qMarkZero`(무료 등급 불가), PerDay → `qMark`(다음 08:00 UTC까지 건너뜀), 분당 한도 → `retryDelay`만큼(5초·10초·15초 이상, 최대 65초) 세 번까지 기다렸다 다시. 그래도 안 되면 `aiAlt`(한도면 Flash-Lite 우선)로 이번만 대신. 원문은 `aiLastRaw`
- 「AI로 줄거리 짜기」(`ct-plot`)는 **사용자 요청으로 삭제**(이야기 칸을 덮어썼다). 다시 넣지 않는다
- **대강 이야기 칸(`ct-story`)은 말없이 덮어쓰지 않는다.** 비어 있을 때만 글쓰기 결과를 채우고, 아니면 `storyOffer`가 「새 글쓰기 결과로 바꾸기」(두 번 눌러야 함)와 「바꾸기 전 글로 되돌리기」(`contiStoryPrev`)를 보인다

## AI (옛 OpenRouter 시절 기록) — 세 가지만 남겼다
1. **비틀기** `twistAsk` — 색인 행, 랜덤 구성기 칸, 즐겨찾기 클리셰 옆
2. **연관짓기** — 구성기(`ai-rel`, `AI로 잇기`), 즐겨찾기(`fav-ai-rel`)
3. **글쓰기** `writePrompt` — 줄거리 / 컷별 / 웹소설 라디오(`wfg`, `wff`)
- **작품 분석** 페이지(`probe`, `pbRun`): 줄거리에서 쓰인 클리셰·소재를 찾고, 새 장치는 사용자가 골라 `localStorage.userAdds`에 저장 → 시작할 때 ROWS/MOTIFDATA에 합쳐진다(ROWS 정의 바로 뒤 로더). 동기화·백업 대상
- **🔎 색인 채팅창**(`ix-box`) 복구됨. 사용자 요청
- 그 밖에 크리쳐 사연(`crstory`)만 피노 전용으로 유지. 아이디어 칸(`ideaBlock`)이 글쓰기에 반영된다
- 세계관·인물 자동 생성, 콘티 점검 등은 **사용자 요청으로 삭제**했다. 다시 넣지 않는다

## AI 모델
- **모델 이름을 코드에 박지 않는다.** `ormLoad`가 제미나이 `models` 목록을 받아(12시간 캐시 `gmModels`) 「추천」을 계열별 최신으로 고른다(`ormPickRec`). (옛 OpenRouter 시절엔 `orModels`)
- 저장된 모델이 목록에 없으면 추천 첫 번째로 바꾼다. 호출 중 404·유효하지 않은 모델이면 `ormFallback`으로 한 번 자동 재시도
- 2026-06-01 gemini-2.0-flash-001 종료로 AI가 전부 실패했던 적이 있다

- (옛 OpenRouter) 모든 호출에 `reasoning:{effort:'low',exclude:true}`를 보냈다. 지금은 `gmThink` 참고. 빼면 모델의 속생각이 답에 섞이고, 속생각이 분량 한도를 먹어 답이 잘린다. `max_tokens`는 요청값+1500
- `aiClean`이 `<think>` 블록과 앞쪽 영어 속생각 줄을 걷어낸다
- 🔎 채팅창에서 작품 이야기(영화·만화 등 + 25자 이상)를 하면 `pbAnalyze`로 분석하고 새 장치는 **자동 추가**(`pbCommit`), 줄마다 「빼기」(`pbUndo`). 작품 분석 페이지는 체크 후 추가 방식 유지

- 웹 검색: `webPlot`이 `tools:[{type:'openrouter:web_search'}]`로 줄거리를 찾는다. 400이면 옛 방식 `plugins:[{id:'web'}]`로 한 번 재시도. 채팅창 🌐 체크(`webOn`, localStorage `webOn`)와 작품 분석의 「🌐 웹에서 줄거리 찾기」. 호출마다 검색비가 추가된다

- (옛 내용, 2026-10-16에 뒤집힘) 제공처는 OpenRouter 하나였다. 제미나이 직접 연결은 무료 등급 한도 문제로 한때 뺐었다. 시작할 때 `gmKey/gmModel/gmModels`를 지우고 `aiProv`를 `or`로 돌린다
- 오류 문구는 `aiIsErr`로 판별한다(오류를 결과로 착각하지 않게)

- 🔎 채팅창은 자유 대화. 최근 12개 메시지를 `opts.history`로 보내고, 대화는 **여러 개**를 localStorage `ixChats`(`{cur, list:[{id,title,at,hist}]}`, 대화마다 최근 40개, 최대 20개, 동기화 안 함)에 남긴다. 옛 `ixChat`은 첫 대화로 옮기고 지운다. 위쪽 줄에서 고르기·＋ 새 대화·이름·삭제. 답이 오는 중에 다른 대화로 옮겨도 보낸 대화(`TT`/`H`)에 저장된다. 사전 검색 결과·피노 설정·지금 뽑힌 구성·아이디어를 말에 따라 붙인다(`ctxFor`). 작품 분석은 《제목》+분석 의도가 있을 때만(`isWork`)

- **다시 부르기 (2026-10-17)**: 503 등 붐빔은 2초 뒤 1번, 429 분당 한도는 구글 `retryDelay`(최소 6초, 최대 60초)만큼 기다렸다 최대 2번. 그래도 안 되면 `aiAlt` 모델로 **1번만**(`_alt`면 더 다시 부르지 않음). 한 요청이 많아야 3~4번 호출. 예전엔 503 한 번에 8번까지 불러 무료 한도를 스스로 소진했다

- **동기화 빈 기기 규칙은 `!base`(한 번도 동기화 안 한 기기)일 때만.** 예전엔 일부러 비운 것도 빈 기기로 보고 드라이브 것을 되살렸다
- 정리 버튼(비우기·삭제·✕·빼기)은 `gdIntent()`를 찍어 10분간 급감 경고를 건너뛴다
- 즐겨찾기 `fold-list`(폴더별 담는 곳/보기/비우기/메모 비우기/삭제, 두 번 눌러 실행). `renderFavs`가 시작 직후에도 불리므로 `FMEMO`가 아직 없을 수 있다 — `fmGet`은 `(FMEMO||{})`로 읽는다
- 채팅 「○○ 색인에 넣어줘」 → `addFromChat`이 최근 대화에서 골라 `userAdds`에 바로 추가(빼기 가능)
- 하루 한도(429의 QuotaFailure `PerDay`) 모델은 `qMark`로 다음 08:00 UTC까지 기억(`aiOut`)하고 건너뛴다. OpenRouter `free-models-per-day`도 같은 방식


## 폴더 삭제 (2026-10 수정)
- 지운 폴더는 `mangaFolders.gone[이름]=시각`(묘비), 만든 폴더는 `made[이름]=시각`. `foldDead`가 `gone>made`이면 죽은 폴더로 본다. `foldKill`/`foldMake`로만 지우고 만든다(`FOLDERS.push` 직접 쓰지 않는다)
- `gdMerge`는 묘비를 양쪽 최댓값으로 합치고, 죽은 폴더와 그 안 항목·메모를 뺀다. 「합치기」(기준 없음)로 다시 연결해도 되살아나지 않는다
- 되살아나던 세 경우: ① 옛 화면(다른 탭·기기)이 저장 ② 동기화 도중 삭제 ③ 다시 연결 후 합치기. ①은 `window.__stale`(이면 `keepSave` 안 함)과 `storage` 이벤트 새로고침, ②는 `gdSync`가 내려받은 뒤 `local`을 다시 읽고 올린 뒤 바뀌었으면 기준을 저장하지 않고 한 번 더(`GD.pending`)
- 폴더 정리 동작은 `foldAct(a,f)`. 즐겨찾기 「전체」 보기는 폴더별로 묶이고 머리줄에 「폴더 삭제」
- 피노설정집을 지우면 `pinoDrop`이 전용 페이지를 내린다. `PINOPAGES`는 `if(pinoOn()) pinoInsert()`보다 **앞에** 정의돼야 한다(뒤에 있어서 그 폴더가 있으면 사이트가 시작하다 멈추는 버그가 있었다)

## 채팅창의 사전 쓰기
- 시스템 글에 [사전 쓰기 권한]. AI가 답 끝에 `<<등록>>[JSON 배열]<<끝>>`, `<<삭제>>["이름"]<<끝>>`을 붙이면 `regParse`→`regApply`가 실행하고 블록은 화면·기록에서 뗀다. 삭제는 `userAdds` 항목만
- 답마다 「사전에 등록」 버튼(`regButton`) → `pickAndAdd`가 그 답에서 장치를 골라 넣는다. 「사전에 넣어줘」(`isAddReq`)도 같은 함수
- 행 만들기는 `mkNews`, 결과 표시는 `addedHTML`·`bindUndo`

## 저장 키
arcForm, deviceId, folderMemo, gdBase, gdLast, gdLinked, ideaText, mangaDataVer, mangaFav, mangaFolders, mangaPreMigrate, mangaPreRestore, orKey, orModel, pinoMemo, pinoTodo, writeFmt
- 동기화 대상: mangaFav, mangaFolders, folderMemo, pinoMemo, pinoTodo, arcForm, ideaText, userAdds (`GD_KEYS`)
- AI 키는 **백업 파일에서는 제외**. 드라이브 동기화에는 `gdKeys`(기본 켬)일 때 `GD_AIKEYS`(orKey, orModel, webOn)를 함께 올린다. 목록은 `gdKeyList()`로 얻는다. 병합 시 키는 섞지 않고 한쪽 값을 고른다

## 지켜야 할 것
- **항목 이름을 바꾸면 `ALIAS`에 「옛 키 → 새 키」를 남긴다.** 별표가 이름으로 저장돼 있다
- 저장 형식을 바꾸면 `DATA_VER`를 올리고 `dataMigrate`에서 변환한다
- 저장할 때 모르는 칸을 지우지 않는다 (`keepSave`)
- 초기화 코드를 `hashchange` 핸들러 안에 넣지 않는다 (페이지 이동마다 중복 실행되는 버그가 있었다)
- 피노 크리쳐에 목질·약점·서식지·대칭 같은 **지어낸 설정을 넣지 않는다.** 확정 설정은 설정집 페이지가 기준이다
- 사용자가 준 설정에 없는 내용을 채워 넣지 않는다. 미정은 미정으로 둔다

- 색인의 「✎ 내가 추가 (n)」 칩: 클리셰 색인 `mineonly`(행 11번 칸이 `추가|`로 시작), 소재 색인 `mmine`(`motifMine`). 개수는 `mineCount`가 갱신한다
- 채팅 AI의 폴더 담기: `<<담기>>{"folder":"이름","items":[{"type":"클리셰","name":"사전 이름"}]}<<끝>>` → `putApply`(없는 폴더는 `foldMake`, 이미 별표면 폴더만 옮김, 사전에 없는 이름은 missing). 「되돌리기」는 `putUndo`(새로 만든 빈 폴더는 지움). 폴더 이야기가 나오면 `ctxFor`가 [즐겨찾기 폴더] 목록을 붙인다
- 채팅 「참고」 선택(`ix-src`, localStorage `ixSrc`): 자동 / 내 말만(`only`) / 랜덤 구성기만(`draw`) / 폴더만(`f:이름`). 말로 「○○만」이라고 해도 `srcMode`가 잡는다. 모든 질문 앞에 `[참고 범위]` 한 줄을 붙여 싼 모델이 범위를 넘지 않게 한다. 자동에서 랜덤 구성기는 「구성기·뽑힌」을 말할 때만 붙는다(예전엔 「지금·이거」에도 붙어 문제였다). 등록·담기용 정보(`opsCtx`)는 범위와 상관없이 붙는다
- 잔액 없음(402) → 무료 모델 자동 전환(`orAutoFree`, 기본 켬, 동기화됨). `orNoCredit`에 6시간 기억하고 그동안은 처음부터 `aiFreeList` 첫 모델로 부른다(웹 검색은 뺌). 무료끼리 최대 4개까지 갈아탐. 402가 「can only afford N」이면 같은 모델로 `max_tokens`를 N-50으로 줄여 한 번 더(`_cap`). 「연결 확인」·직접 모델 고르기·「충전했다」 버튼이 기억을 지운다
- 상단 「🔄 AI」(`aiRefresh`): 저장소에서 키·모델 다시 읽기, `aiOut`·`orNoCredit` 지우기, 모델 목록 새로 받기, 짧은 연결 확인. 결과는 버튼 글자(✓/무료/안 됨/키 없음)와 툴팁
- 한글 검색(`hsHit`): 초성(ㅎㄱ→회귀, 자체 코드로도 됨) · 영타(ghlrnl→회귀) · 이름 오타(3글자 이상, 자모 단위 Fuse threshold 0.3) · 띄어쓰기·문장부호 무시. es-hangul 2.4.0(MIT)·Fuse.js 7.5.0(Apache-2.0)을 jsDelivr에서 `hsLoad`가 동적 import, 실패하면 초성·글자 검색만. 목록마다 `list.__hs`에 Fuse 색인을 캐시(길이가 바뀌면 다시 만듦). 클리셰 색인 `match`와 `makeIndex`(소재·엔딩·에피소드·캐릭터)에 적용. AI 채팅 사전 검색 `ixSearch`에는 아직 안 넣음
- **TV Tropes 연결 (2026-10)**: `TVT`(한국어 이름 → 트로프 제목, 404개)와 `TVNEW`(트로프 이름 목록과 비교해 빠진 장치를 **한국어로 새로 쓴** 133개, ROWS 뒤에 붙음). TV Tropes 본문은 옮기지 않는다(CC BY-NC-SA라 상업 이용 불가). `?`로 시작하는 대응은 느슨해서 구글 `site:tvtropes.org` 검색 링크, 나머지는 `Main/WikiWord` 직접 링크(`tvtInfo`). 색인 이름 옆 링크(`tvtLink`), 「새 항목」 칩(`newOnly`), 영어 제목으로도 검색(`match`·`ixBuild`, `ixTerms`는 소문자화). 원본 데이터는 작업 폴더 `tvt/`의 파이썬 파일에서 만들었다
- **장르 「서사 구조 (장르 공통)」** (15번째 장르): 이야기 짜임 클리셰 69개(TVNEW 뒤쪽). 랜덤 구성기에서는 「연출 문법」처럼 어느 장르로 잠가도 섞여 나온다(`NARRG`). 엔딩 70개는 `ENDNEW`로 ENDINGS 뒤에 붙는다(대표작 칸은 비움)
- **AI 검토 뽑기(기본)**: 구성기 「AI가 후보 4개 중 고름」(`sf-ai`, localStorage `sfAi`)이 켜져 있고 키가 있으면, 「전체 다시 뽑기」 때 열린 칸마다 `candsFor`로 무작위 후보 4개, 엔딩 후보 4개(`endCands`), 소재가 「AI 추천」(`cz-lv` 7, `czLv`)이면 소재 칸마다 후보 4개(`__czCands`)를 뽑아 **한 번의 호출**(`aiReview`)로 고르게 한다. 아이디어 칸·장르·고정된 칸을 함께 보낸다. 결과 칸에 「AI: 이유 · 후보였던 것」(`aiNote`, `eNote`). ↻은 그 칸만 같은 방식. 응답을 못 읽으면 첫 후보 그대로. 페이지를 열 때는 부르지 않는다(`gBooted`, `booted`). 「소재만 뽑기」는 `aiFill`(소재만 후보 검토)
- **아이디어로 추천받기(`ideaRec`, 버튼 `id-rec`)**: 한 번에 다 받으면 답 길이 한도에 걸려서, 소재 → 초반 → 중반 → 후반 → 엔딩 → 캐릭터 순으로 **하나씩 차례로** 부른다(갈래마다 그 자리에 맞는 목록만, 앞에서 고른 것을 함께 보냄). 첫 호출에서 핵심 한 줄·사전 밖 제안. 갈래마다 ↻·실패 시 「다시」. 「구성기에 채우기」는 `window.__sfApply`·`window.__czSet`, 「전부 ☆ 담기」는 지금 폴더에
- AI 검토 보강: 결과 위 상태 줄(`sf-aistat`, `aiStat`)에 무엇을 몇 개 검토했는지·흐름(flow)·어색한 곳(check)·실패 이유를 보인다. 프롬프트는 묶음마다 따로가 아니라 **이어 붙였을 때 하나의 이야기가 되는 조합**을 고르게 한다. 「궁합 점검」(`sf-fit`, `fitCheck`)은 칸을 바꾸지 않고 1~5점·흐름·약한 칸 최대 2개를 알려 주고, 약한 칸은 버튼으로 그 칸만 후보 4개 재검토. `candsFor`는 장르를 정했으면 후보 4개 중 2개 이상을 그 장르 고유 클리셰로 채운다. 「무작위 추천」 장르에서 서사 구조는 뺐다(선택칸에는 「서사 구조만」으로 남김). pick 번호가 0으로 와도 첫 후보로 받는다
- **버그 수정**: `#ix-box{display:flex}`가 `hidden`을 덮어써서 채팅창이 페이지를 열 때마다 떠 있었다 → `#ix-box[hidden]{display:none!important}`
- 실제 브라우저 시험: 작업 폴더 `pw2.js`(Playwright, `executablePath:/opt/pw-browsers/chromium`, OpenRouter를 route로 흉내)
- **소재 먼저 뽑기 (2026-10, 기본)**: 구성기 「뽑는 방식」(`sf-mode`, localStorage `sfMode`): `ai` 소재 먼저 → AI가 고름 / `fast` 소재 먼저 → 바로(AI 없음) / `rand` 무작위. 흐름 `seedFlow`: ① 소재 정하기(소재가 「AI 추천」이면 후보 4개 중 AI가 고르면서 장르·연관어 10개도 한 번에 받음, 아니면 지금 방식으로 뽑고 `askWords`로 연관어만) ② 장르: 고정 장르 > AI 답 > `MTAG`(소재 138개에 붙인 장르·연관어) > `relGenreGuess` ③ `buildCands`가 연관어로 칸별 후보 4개(그 장르 고유 2개 보장)와 엔딩 후보 4개를 `relRank`로 찾음 ④ `ai`면 `aiReview(…, pre)`로 고르고, `fast`면 `fastPick`이 점수 1등. ↻는 `lastSeed`로 그 칸만. 소재가 꺼져 있으면 아이디어 칸 글을 출발점으로
- 연관어 검색 도구: `relWordsLocal`(서술어 꼴·`REL_STOP` 제외), `relScore`(이름 3·본문 1.5·앞 두 글자 0.8/0.4), `relRank`, `motifSeedInfo`. 소재 글은 `czText`로 띄어 쓴 형태(`text`)를 넘긴다. 별표 키는 예전 `plain` 그대로
- **아이디어로 추천받기**도 같은 길: AI 1번(핵심·장르·연관어 12개·사전 밖 제안) → 연관어로 갈래별 후보 8개 → AI 1번(전부 한꺼번에 고름). 고르는 응답을 못 읽으면 점수 순. 갈래 ↻는 검색 결과 다음 후보(AI 안 부름)
- **아이디어 구성기 페이지(`ideacomp`, 2026-10)**: 아이디어 칸(`id-text`, `id-use`)과 「구성안 만들기」(`id-rec` → `ideaRec`)를 랜덤 구성기에서 떼어 냈다. 맨 위 「구성안」(갈래별 첫 추천을 이은 것, `renderPlan`), 항목마다 「구성안에」(`data-pick`)로 바꾸기, 「랜덤 구성기로 보내기」(칸에 넣고 고정 후 `#shuffle`로 이동), 「구성안 복사」. 초반·중반·후반은 같은 클리셰가 겹치지 않게(`usedC`)
- **랜덤 구성기는 아이디어를 쓰지 않는다**: AI 검토·소재 먼저·궁합 점검·AI로 잇기·소재 AI 추천에서 아이디어 글을 뺐다. 줄거리 쓰기(`aiDrawn` 기본값)만 아이디어를 읽는다(「다른 AI 글쓰기에도 반영」 체크 시). 소재가 꺼져 있으면 무작위
- 아이디어 구성기 **글쓰기**(`ideaWriteBar`, `idw-bar`): 줄거리/컷별/웹소설(`wfi`)·분량. 구성안이 있으면 `ideaRec.plan()` + 아이디어, 없으면 아이디어만. 랜덤 구성기의 글쓰기·연관짓기(`aiDrawn`)는 이제 아이디어 메모를 넣지 않는다. 주의: `ideaWriteBar`는 `WFMT`보다 먼저 부르면 시작이 멈춘다 → 스크립트 끝의 초기화 줄에서만 부른다
- **써진 글 고치기·바꾸기**(`wsStart`/`wsConv`/`wsRender`, `convPrompt`, `cutsRule`/`novelRule`): 글쓰기 결과는 편집 가능한 textarea(`.wstage`). 「바꾸기」로 줄거리→웹소설→컷별(아무 방향 가능), 고친 글을 원본으로 쓰고 처음 재료(`ref`)는 참고만. 앞 단계에서 다시 바꾸면 뒤 단계는 지워진다. 「차례로 쓰기」= 줄거리 쓰고 자동으로 웹소설→컷별. 랜덤 구성기·즐겨찾기·아이디어 구성기 세 곳. 마지막 결과는 localStorage `sfChain`/`favChain`/`idwChain`에 저장, 빈 칸일 때 복원(동기화 안 함)
- **기능 나눠 붙이기 자리 (2026-10)**: 기록 묶음 `recLoad/recSave/recPut/recDel/recList`(`{items:{id:{…,at}},gone:{id:시각}}`, `REC_KEYS`=mangaCast·mangaTexts, `recMerge`로 항목별 최신·묘비 병합). `deskLayout`·`favPick`은 단순 세 갈래. 글쓰기 훅 `WS_CTX`(프롬프트에 붙일 글)·`WS_TOOLS`(결과 머리 버튼)·`WS_DONE`(글 완성 시). `PAGE_ON[id]`(페이지 열 때). 모듈은 초기화 줄 앞 `// [[MOD:이름]]`, CSS는 `/* [[CSS:이름]] */` 안에
- **등장인물(`cast`, 2026-10)**: 기록 `mangaCast`(동기화). 인물 `{name,alias[],folder,role,desc,look,persona,lack,memo(특징),speech,rel,motifs,src:chars|auto|manual}`, 작품 폴더도 같은 키에 `{id:'cf_'+이름, kind:'folder'}`로 둔다(읽을 때 `kind` 있는 항목은 뺀다). 폴더 삭제는 안의 인물까지 지우며 인물이 있으면 두 번 눌러야 한다. 보기·넣을 폴더·자동은 동기화 안 하는 `castView`/`castDef`/`castAuto`
- 캐릭터 모티브 색인 「캐릭터 뽑기」 아래 `ch-cast` 칸: 뽑힌 모티브가 외모·성격·결핍에 들어가고(직접 고친 칸은 다시 뽑아도 유지, `__charRendered` 훅), 색인 행의 ＋(`chadd`)로 더한다. 「등장인물에 넣기」
- 글쓰기 재료·원본에 이름이나 별명(2글자 이상)이 나오면 `castCtx`가 `WS_CTX`로 [등장인물] 설정을 붙인다(1500자 이내, 아이디어 구성기 추천에도 `__castIdea`)
- 글쓰기 결과 「인물 뽑아 넣기」(`castExtract`: 글에 적힌 사실만, 고유 이름만, 이미 있는 인물 제외): 체크해서 넣기·되돌리기. 「글이 완성되면 새 인물을 자동으로 넣기」는 첫 글(바꾸기 제외)마다 한 번 불러 바로 넣고 이름마다 「빼기」. 결과 칸은 결과 상자 바로 뒤 `.cast-ws`
- **글 보관함(`texts`, 2026-10)**: 구성기에서 쓴 글을 `mangaTexts`(`{id,fmt,title,text,from,cut,ref,parent,created,at}`, 동기화)에 모은다. 결과 머리 「보관함에 저장」(`TXTOOL`)과 「쓴 글 자동 저장」(`textsAuto`, 기본 켬, `WS_DONE`). 저장한 칸은 `stage.tid`, 자동 저장이 켜져 있으면 결과 칸을 고친 것도 0.8초 뒤 따라 저장. 버튼 글자는 `txDeco`(MutationObserver). 페이지: 전체·줄거리·웹소설·컷별 콘티 탭(`textsTab`), 검색, 바로 고치기, 복사·메모·삭제(두 번), 「○○로」 바꾸기(`txConv`, 새 기록에 `parent`), 「원본 보기」·「바꾼 글」 링크(`txGo`)
- 시험에서 `WS_TOOLS` 버튼은 순서가 모듈 순서(등장인물 → 글 보관함)라 글자로 찾는다

## 콘티 구성기 (2026-10, 섹션 `conti`)
- 「구성기에서 가져오기」(`pull`): `window.__sfState()`(랜덤 구성기 IIFE 안, `placeHint` 바로 뒤)가 컷 배분 다섯 구간(`band`, 인스타 모드면 INSTA 행)과 칸별 클리셰 행·배정 컷 범위(a–b)를 준다. 분량을 바꾸면 `rescale`로 비율 조정. 아이디어로 추천받기는 `__sfApply`로 구성기에 들어오므로 같은 길로 온다
- 대강 이야기: `aiResult`가 제목이 줄거리·컷별 콘티·웹소설이면 localStorage `contiSrc`에 남기고, 콘티 페이지가 가져온다. 「AI로 줄거리 짜기」는 `writePrompt(...,'plot')`
- 뼈대(`skeleton`): 클리셰 칸은 도구(r[7])로 구도 순서를 만든다(`toolSeq`: 원경·생략→ELS, 반응 컷→OTS·BS, 클로즈업→CU·ECU, 무음·여백→LS 무음, 넘김·전환→마지막 컷 넘김 훅). 나머지 컷은 구간별 기본 패턴(`SECPAT`)
- AI 콘티 쓰기(`writeAll`): 구간을 14컷 안쪽 묶음(`chunks`)으로 나눠 **차례로** 부른다. 형식 「번호|구도|화면|대사」, 구도는 샷 코드(ELS LS FS MS BS CU ECU TWO OTS STAND FRAME BIRD)+앵글(부감·앙각·더치). `parseComp`가 한글 이름도 읽는다. 실패하면 그 묶음에서 멈추고 「이어서 쓰기」(`ct-resume`). 새 AI 기능이 아니라 글쓰기의 연장으로 본다
- 그림: Rough.js 4.6.6(MIT)을 jsDelivr에서 페이지를 열 때 불러온다(`needRough`). 그리기 코드는 컷 구도 스케치 시안에서 옮김(`figure`, `K`). 화면 글에 놀람·충격 → 놀란 얼굴, 실루엣·역광 → 검은 실루엣
- 컷 누르면 편집(구도·앵글·화면·대사, 뒤에 추가, 두 번 눌러 삭제). 저장 키 `contiBoard`(로컬만, 동기화 안 함), `contiSrc`
- **등장인물 (콘티 구성기 2번)**: `B.chars=[{name, role, look:{hair(짧은·긴·묶은·삐죽·민머리·''=미정), dark, glasses, hat, scar, build(작음·보통·큼·'')}, note}]`. 「이야기에서 인물 찾기」(`findChars`)는 이야기 칸에 **적힌 것만** 뽑게 한다(성격으로 외모를 짐작하지 않음, 없으면 미정). 아이디어 구성기 캐릭터 모티브(`window.__idPlan().ch`)는 참고로만 붙인다. 구성기에서 다시 가져와도 인물은 유지
- 콘티 줄 형식은 「번호|구도|인물|화면|대사」(인물은 왼쪽부터 쉼표). 4칸 옛 형식도 읽는다. 인물 칸이 비면 화면 글에서 등록된 이름을 찾는다(`whoOf`). 그림은 `figure`가 `D.cast`에서 차례로 인물을 받아 생김새(`figBody`의 `lk`, `hairDraw`, `hatDraw`)와 이름표(`nameTag`)를 붙인다. 어깨 너머 숏은 두 번째 인물이 등 쪽
- **작업 전에 꼭 `git fetch` 후 최신 main의 index.html로 시작한다.** 다른 대화에서 올린 변경을 옛 파일로 덮어쓴 적이 있다(2026-10-16, 바로 되살림)
- **추가 구도 (2026-10)**: INSERT(인서트 — 화면 글에 폰·문자면 휴대폰, 아니면 쪽지 + 손 `hand`), POV(시점 — 가운데 인물 + 앞쪽 두 손), BACK(뒷모습), EMPTY(빈 배경 — 화면 글로 교실·창 / 하늘·노을 / 거리 중 고름), CROWD(군중 — 뒤 두 줄은 이름 없는 사람, 앞줄 가운데·왼쪽이 등장인물). 효과: `+집중선`(`focusLines`, 컷 `focus`), `+회상`(옅은 톤 + 검은 테두리, 컷 `flash`). 편집기 체크박스로도 켠다
- 뼈대 규칙 추가: 무음·여백 → EMPTY 무음, 클리셰 이름에 관전·군중·환호 등 → 두 번째 컷 CROWD, 기능이 감정 폭발·정점 → 마지막 CU/ECU에 집중선, 이름에 회상·과거·기억 → 첫 컷 뒤로 회상 테두리. 구간 기본 패턴에 INSERT·POV·EMPTY·BACK 섞음
- **즐겨찾기 우선 뽑기 (favpick, 2026-10)**: 랜덤 구성기·아이디어 구성기 위 「즐겨찾기에서 먼저 뽑기」(localStorage `favPick` `{on, folder}`, 동기화됨, 기본 켬·전체 폴더. folder `*` 전체 · `.` 지금 폴더 · 폴더 이름). 켜면 `draw`·`candsFor`·`buildCands`·`drawEnd`·`endCands`·`czCands`가 그 칸에 맞는 즐겨찾기(배치·상태·분량·고정 장르는 원래 `pool`로 거름, 「무작위 추천」 장르는 거르지 않음 `pool(…,true)`)를 먼저 쓰고, 모자라면 원래 방식으로 채운다. 후보 4개도 즐겨찾기가 먼저(연관어 점수 순). 엔딩은 단일·난해한·연재 방식만, 소재는 `m|`와 `cz|` 둘 다. 표시는 「★ 즐겨찾기」(`fpTag`)
- 칸마다 ★ 선택(`fpSel`) → 그 칸에 넣고 📌 고정(`__sfFav.put`/`endPut`, `__czFav.put`). 아이디어 구성기는 `shortlist` 앞에 맞는 즐겨찾기 최대 6개(`fpShort`, AI에 ★로 알림), 갈래 제목 옆 ★ 선택은 `ideaRec.put`으로 구성안에. 페이지를 열 때 즐겨찾기가 바뀌었을 때만 다시 그린다(`fpSig`). 랜덤 구성기에는 캐릭터 칸이 없어 캐릭터 즐겨찾기는 아이디어 구성기에서만 쓰인다
- 즐겨찾기 페이지의 글쓰기(형식·분량·차례로 쓰기·`favChain` 복원)는 사용자 요청으로 삭제. 연관짓기만 남았다. 다시 넣지 않는다
- **홈 바탕화면 (2026-10)**: 홈 맨 위 `#desk-root`에 즐겨찾기·등장인물·글 보관함·콘티 구성기(`#conti`가 있을 때만)·폴더·휴지통 아이콘. 자리는 localStorage `deskLayout` `{v,at,pos:{"f:이름"|"s:favs"…:[열,줄]}}`(동기화, 마지막 쓴 쪽). 좁은 화면에서 열이 모자라면 빈 칸으로 흘려 보이고 저장된 자리는 그대로 둔다. 폴더를 열면(더블클릭·터치 한 번·Enter) 항목 창이 뜨고, 항목을 다른 폴더나 휴지통으로 끌어 놓는다(Pointer Events, 터치는 300ms 길게 눌러야 시작, 위쪽 고정 줄 `.topbar`를 빼고 끝에서 저절로 스크롤). 폴더를 휴지통에 놓으면 확인 후 `foldAct('del')`. 모든 지우기·옮기기에 「되돌리기」 알림(`dkToast`), 휴지통 목록은 저장하지 않는다
- 폴더 이름 바꾸기는 `dkRename`: FAVDIR·메모를 먼저 옮기고 `foldMake(새 이름)` → `foldKill(옛 이름)` 순서. 지금 폴더·`fav-view`·`ixSrc`·바탕화면 자리도 따라간다. 바탕화면은 `renderFavs`·`foldSave`·`updateFavCount`를 감싸서 홈이 보일 때만 다시 그린다(`dkSoon`, 숨어 있으면 `DK.dirty` 후 `PAGE_ON.home`). 시험 `desktest.js`·`pw_desk.js`는 콘티 구성기 섹션을 감춘 사본으로 돈다(아이콘 개수 고정)
- **등장인물 그림·빈 칸 채우기·콘티 연결 (2026-10)**: 인물에 그림용 생김새 `fig`{hair,build,dark,glasses,hat,scar}. 고르기 전에는 외모·특징·설명 글에서 `castFigGuess`로 짐작(저장 안 함), 고르면 저장(`.cast-figbox[data-touched]`). 그림은 콘티 구성기의 `drawCv`를 `window.__ctPortrait(canvas)`로 빌려 그린다(Rough.js, `castPics`가 콘티 모듈이 준비될 때까지 기다림). 카드 머리에 작은 그림, 펼치면 큰 그림과 고르기
- 「빈 칸 채우기」(`castFill`, 카드·모티브 색인 만들기 칸): 적힌 칸은 두고 빈 칸만(이름·역할·설명·외모·성격·결핍·특징·말투·관계·fig) AI가 채운다. 같은 폴더 다른 인물 이름과 겹치지 않게. 사용자 요청으로 넣은 것이다(예전 「인물 자동 생성」 삭제와는 별개)
- 콘티 구성기 ↔ 등장인물: 「등장인물에서 가져오기」(`fromCast`, 이야기에 이름·별명이 나오는 인물, 없으면 보고 있는 폴더 8명까지), 카드 「등장인물에 넣기/반영」(`__castUpsert`), 콘티에서 생김새를 고치면 등장인물에도 반영. 콘티에 없는 이름은 `charOf`가 `__castFind`로 등장인물에서 찾는다. 창구: `__castFind`·`__castList`·`__castView`·`__castUpsert`. 시험 `castfigtest.js`, `pw_castfig.js`(rough.js는 node_modules에서 route)
- **바탕화면 2차 (2026-10)**: 누르면(마우스 한 번 클릭·터치 한 번) 연다 — 폴더는 항목, 즐겨찾기는 폴더 목록, 등장인물은 인물 목록(누르면 그 카드 펼침), 글 보관함은 최근 글 10개(누르면 `txGo`), 정보 페이지 묶음 `g:갈래`(PAGES 갈래별, 바로 가기 있는 favs·cast·texts·conti는 뺌)는 페이지 칸 목록. 콘티·꺼낸 페이지 `p:id`는 바로 이동. 다시 누르면 닫힘(열고 0.45초 뒤부터)
- 길게 누르기(터치 450ms·마우스 550ms 움직이지 않고 떼기, 마우스 오른쪽 클릭, ContextMenu 키) → 정보 창 `DK.info`(`dkInfoHTML`): 폴더 이름·메모(바로 저장)·지금 폴더로·삭제, 묶음·바로 가기·꺼낸 페이지 「표시 이름」(`deskLayout.names`), 즐겨찾기 담는 곳·즐겨찾기 먼저 뽑기, 등장인물 자동 넣기·넣을 폴더, 글 자동 저장, 페이지 「바탕화면에 꺼내기/빼기」(`deskLayout.pins`), 항목 폴더 옮기기·별표 빼기. 길게 누른 뒤 움직이면 끌기(터치는 이때부터 스크롤 막음). 길게 누르면 크롬이 pointercancel을 보내므로 그것도 정보로 받는다. 길게 누른 뒤 0.6초 클릭은 무시(`DK.lpAt`, 새 창 버튼이 눌리던 문제)
- 홈을 줄였다: 머리글의 설명·분류표는 「이 사전에 대해」(`details.hero-more`)로 접고, 아래 페이지 카드는 「페이지 전체 목록」(`details.home-all`)으로 접었다. 900px 이하 홈에서는 목차(rail)를 숨긴다. 폰(520px 이하) 윗줄은 두 줄로(라벨 숨김). 아이콘 칸은 폰 70×82·넓은 화면 92×92. `dkInset`은 아직 붙지 않은 sticky 윗줄 높이도 잰다
- 시험: `deskinfotest.js`(jsdom), `pw_desk2.js`(마우스·터치 실제, 콘티 섹션 감춘 사본으로 돌림). 옛 `pw_desk.js`는 더블클릭·300ms 자동 끌기 기준이라 낡았다
- **콘티 ↔ 등장인물 자동 맞추기 (2026-10)**: 콘티 `syncCast()` — 등장인물 페이지 인물 중 대강 이야기·컷 글·컷 인물에 이름(별명, 2글자 이상)이 나오는 사람을 `B.chars`에 넣고, 이미 있는 인물은 생김새를 등장인물 페이지 것으로 덮는다(기준은 등장인물 페이지). 콘티를 열 때마다(`__contiShow`, 예전엔 처음 한 번만 그려서 고친 생김새가 안 보였다), 「구성기에서 가져오기」, 「AI로 콘티 쓰기」 전에 부른다. AI 콘티 프롬프트의 [등장인물]은 `B.chars`라서, 예전엔 가져오기를 안 누르면 이름이 안 붙었다. 시험 `contisynctest.js`
- **인물 그림 부품 늘리기 (2026-10)**: 부품 정의는 등장인물 모듈의 `FIG_SEL`(고르기: hair 8·eyes 5·build 5·pose 7·outfit 5)과 `FIG_CHK`(켜기 30개: 머리·얼굴 / 옷·소품 / 몸의 흔적). `figBlank`·`figClean`(값 검사)·`figCtlHTML`(고르는 칸, 등장인물 카드·모티브 만들기·콘티 인물 고치기 공용)·`figTags`. 글→부품 `castFigGuess`(`FIG_RULES`·`FIG_BRULES`, 캐릭터 모티브 색인 외모 모티브 이름을 그대로 잡는다. 자리 말 없는 「흉터」는 얼굴). 그리기는 콘티의 `figBody`·`hairDraw`를 새로 썼다(옛 키 hair·build·dark·glasses·hat·scar 그대로 읽음). 작은 키는 실제로 작게, 뒷짐은 팔을 몸통 뒤에. rough.js `circle`의 셋째 값은 **지름**이다(눈동자가 두 배로 커졌던 적 있음)
- 빈 칸 채우기 AI에는 부품 목록을 넘기고 받은 fig는 `figClean` 후 외모 글 짐작과 합친다. 콘티 「이야기에서 인물 찾기」는 `looktext`(외모 묘사 한 줄)도 받아 짐작한다. 그림 갤러리 확인 `pw_figs.js`
- **판타지 그림 부품 (2026-10)**: `FIG_SEL`에 race(엘프·수인·마족·용인·드워프·천사·요정·언데드)·ears·horns·wings·tail·armor·weapon·beard, outfit에 로브·사제복·귀족 옷, `FIG_CHK` 「판타지」(cape·helmet·crown·circlet·halo·crest·glow·scales·fangs·gem). 종족이 정하는 부품(`FIG_RACE`)은 그릴 때만 `figLook`으로 채우고 저장하지 않는다. 고르는 칸은 `details.fig-more.fig-fan` 「판타지」(`figCtlSync`). 그리기 도우미 `wingDraw`·`capeDraw`·`tailDraw`·`armorDraw`·`pauldron`·`weaponDraw`·`headTop`·`helmetDraw`·`beardDraw`. 투구는 hat이 아니라 helmet, 망토·로브는 긴 옷자락이 아니다. 천사 같은·뿔테·창문 등은 판타지로 잡지 않는다
- **판타지 캐릭터 모티브 (2026-10)**: CHARS 221 → 291. 판타지 전용 70개는 `CHARS_FAN`(이름 목록 `CHAR_FAN`), 갈래 외모 · 종족 19, 외모 · 장비·무기 23, 결핍 · 혈통·계약 10 등. 캐릭터 뽑기 「판타지 모티브 포함」(`chFan`, 기본 끔). 색인 「판타지」 태그·「판타지만」 칩(`cfan`). `CHAR_FIG`(모티브 이름 → 그림 부품, 92개)를 `castFigGuess`가 먼저 쓰고(`figMotif`, 긴 이름부터), **잡은 이름은 글에서 지운 뒤** 낱말 규칙을 돌린다(땋은 수염 → 묶은 머리, 등에 멘 대검 → 등짐 같은 이중 판정 방지). 시험 `fanfigtest.js`·`charsfantest.js`, 그림 `pw_figs_fan.js`
- **판타지 (2026-10)**: 그림 부품 race·ears·horns·wings·tail·armor·weapon·beard·outfit(로브·사제복·귀족 옷)·「판타지」 켜기 묶음(cape·helmet·crown·circlet·halo·crest·glow·scales·fangs·gem). 종족이 정하는 부품은 그릴 때만(`figLook`, `FIG_RACE`). 캐릭터 모티브 70개(`CHARS_FAN`, `CHAR_FAN`, 외모·종족/장비·무기, 결핍·혈통·계약), `CHAR_FIG`(모티브 이름 → 부품, `castFigGuess`가 먼저 씀). 뽑기 「판타지 모티브 포함」(`chFan`, 기본 끔), 색인 「판타지만」
- **캐릭터 모티브 확장 자리**: `CHAR_BADGE`(이름 뒤 뱃지)·`CHAR_DETAIL`(「▸」 펼침 줄)·`CHAR_OUT`(뽑기 결과 아래)·`CHAR_PICK`(뽑기 바꾸기, 하나뿐이라 덮어쓸 때 앞의 것을 넘겨 부른다). `// [[DATA:…]]`·`// [[MOD:…]]` pair·mcut·stat·poseref·bestcut
- **궁합**: `CHAR_PAIR` 결핍 71개 → 성격·외모·why, 역색인 `PAIR_REV`. 「궁합대로 뽑기」(`chPair`, 기본 켬, 열에 일곱 궁합에서), 뽑기 아래 「연결」 상자, ▸ 궁합·역링크. 시험 `pairtest.js`
- **첫 등장 컷(4+5 합침, 그림으로)**: `CHAR_CUT` 291개 `{k,ang,pose,face,focus,flash,who,line,slot}`. ▸에 콘티 그림(외모는 CHAR_FIG 부품) + 「BS · 팔짱」 + 한 줄, 뽑기 아래 결핍·성격·외모 세 컷(`mcCharLook`). 시험 `mcuttest.js`
- **흔함 정도**: `CHAR_STAT` 291개 `[live|sat|dead, "왜 → 살리는 법"]`(232·55·4), `CHAR_COMBO` 뻔한 조합 30. 이름 뒤 상태 점, ▸ 이유·살리기·조합, 「포화 빼기」 칩(MutationObserver로 행 숨김), 뽑기 경고. 시험 `stattest.js`
- **대표 사례 보강**: 빈 칸 54줄 채움(나무위키·위키로 확인한 것만), 미카사→바쿠고(치켜올라간 눈), 로이→에드워드(장갑). 42 → 96 / 291
- **만화 자세·구도 페이지(`poses`)**: `POSE_REF` 46개(자세 29·구도 17) `{id,name,kind,pose,face,k,ang,focus,flash,desc,use,tip,ex,pose2,face2,sil}`, 콘티 그림 카드, 필터·검색·출처. `window.__poseRef`. 시험 `posereftest.js`
- **베스트컷(`cutlib`)·자세 31개**: 새 자세 24개(걷기·달리기·점프·앉기·무릎 꿇기·쓰러짐·주먹·발차기·검 겨누기/휘두르기·가리키기·손 내밀기·뒤돌아보기·머리 감싸기·마법 시전·활 쏘기·착지 등)는 콘티 `POSE_J` 관절표, `figBody`는 save/restore 감싸개(`figBody0`). 인물마다 `look.face`(left·right·back·front). 기록 `mangaCuts`(동기화) `{id,title,folder,k,ang,focus,flash,chars:[{name,pose,face,x}],scr,line}`, 폴더 `bf_`, `cutView`. 등장인물 카드 「베스트컷 만들기」, 콘티 컷 고치기 인물별 자세·방향(`c.wp`)·「베스트컷에서 넣기」·「이 컷을 베스트컷으로 저장」. 그림 오류는 `window.__ctErr`. 시험 `bctest.js`. 회귀 묶음 `node /tmp/…/bestcut/reg.js <html>` → 작업 폴더에 `reg.js`로 복사
- **콘티 구성기는 대강 이야기만 쓴다 (2026-10-16 사용자 요청).** 「구성기에서 가져오기」(`ct-pull`)와 클리셰 목록·[구성]·클리셰 연출 규칙을 프롬프트에서 뺐다. 판은 `fresh()`가 분량(`ct-total`)과 `BAND_SPEC`(도입10·전개34·전환14·절정32·마지막 훅10)으로 깐다(`bandFor`). 이야기가 비면 쓰지 않는다. 옛 보드의 `B.cl`은 페이지를 열 때 지운다. `pull`·`toolSeq`의 클리셰 경로는 남아 있지만 쓰지 않는다
- 옛 판(구성기에서 가져온 것, `B.v`가 2가 아님)은 페이지를 열 때 클리셰를 지우고 `bandFor`로 다섯 구간을 다시 나눈다. 새 판은 `v:2`
- **컷 옮기기·구간 다시 쓰기 (2026-10-16)**: 컷을 끌어 순서를 바꾼다 — 마우스는 HTML5 끌어 놓기(`dragstart`는 `pointerdown`에서 잡은 카드 `DRAG.down`을 쓴다), 터치·펜은 350ms 길게 누른 뒤에만 끌기(그 전에 움직이면 보통 스크롤, 끄는 중엔 `touchmove` preventDefault, 끝에서 저절로 스크롤), 키보드는 카드에서 Alt+화살표, 편집기 「◀ 앞으로」「뒤로 ▶」. 놓는 자리는 카드 왼쪽/오른쪽 반(`dropSide`, 한 줄 한 장이면 위/아래). `moveCut(from,to)`는 컷 내용만 옮기고 `renumber` — 구간(band)·장면(scenes)·cl은 번호 자리라 그대로 둔다. 끌기 직후 400ms 클릭은 편집기를 열지 않는다(`DRAG.noClick`)
- 편집기 「이 구간 다시 쓰기」+「요청(선택)」(`redoScene`): 이 컷이 든 장면(`B.scenes`) → 없으면 구간, 16컷 넘으면 이 컷 중심 16컷(`redoRange`). `cutPrompt`에 `[작가 요청 — 이 구간에만 적용]`을 붙여 한 번 부르고 `applyLines`. 오류면 아무것도 안 바꾼다. 마지막 옮기기/다시 쓰기 하나만 상태 줄 아래 칩(`#ct-undo`, `setUndo`)으로 되돌린다(컷이 늘거나 줄었으면 거절). `{temperature:0.65}`를 넘기지만 지금 `aiCall`은 0.9 고정이라 무시된다. 시험 `tD_move.py`(마우스·CDP 터치·Alt·다시 쓰기, 그림 `s_drag.png`)
- **참고 글 (2026-10-16)**: 콘티 구성기 「글 보관함에서 함께 볼 글」에서 줄거리·웹소설·컷별 콘티를 하나씩 고른다(`renderRefs`, 기기별 localStorage `contiRefs` {plot,novel,cuts: mangaTexts id}). 하나를 고르면 `refChain`(parent로 이어진 글)으로 빈 갈래를 채운다. 대강 이야기는 비워도 된다
- 「AI로 콘티 쓰기」는 참고 글이 있으면 먼저 **검토 호출**(`reviewPrompt`, `RSYS`)로 장면 배정표 「a-b|요약|꼭 보여 줄 것」 + 「검토|어긋남」을 받아 `B.scenes`·`B.scenesNote`에 저장하고(`parseScenes`, 재료가 같으면 `srcKey`로 다시 부르지 않음), 묶음마다 겹치는 장면만 붙여 쓴다(`scenesFor`). 우선순위: 대강 이야기 → 컷별 콘티 → 웹소설 → 줄거리. 검토 실패 시 「이어서 쓰기」는 처음부터(`dataset.n=0`)
- **베스트컷 → 등장인물 탭 (2026-10)**: `#cast` 위 탭 「인물」·「베스트컷」(`castTab` p|bc, `castTabApply`→`__bcMount`). PAGES의 `cutlib`은 지웠고 옛 `#cutlib`은 `show`를 감싸 `#cast`+베스트컷 탭으로. 작품 고르기 `bc-cfold`는 `castView`와 함께, 그 작품 인물 얼굴 줄 `#bc-pcs`
- **랜덤 자세·구도**: 자세표 `BC_PI`(갈래 a액션·v대치·e감정·d일상, act·tr·im·def·an), `window.__ctPoseInfo`가 먼저. `BC_RULE` 갈래별 구도·앵글·집중선·방향(vs·team). `bcRandom` — 조용한 자세뿐이면 어느 갈래든 더치·집중선·역동 없음(순서 주의: allQ 검사가 액션보다 먼저), 액션은 dyn 1~2. 「유명 자세·구도에서 랜덤」 `bcRollRef`, 고정 `BC.lock`·줄마다 `c.lk`, 「↻ 다시」 `BC.last`. 쓰러짐은 그림표 `POSE_ACT`에도 넣었다(액션 갈래 후보라서)
- **역동성 dyn·역동 자세**: 컷 `c.dyn` 0·1·2 → `cutData`가 `data-dyn`(0보다 클 때만) → `drawCv` `D.dyn`, `look.dyn`이 먼저(`dynOf`). dyn 0은 예전과 픽셀까지 같다. 새 자세 12개 `POSE_NEW`(날아차기·돌진·내려찍기·점프 베기·몸 비틀어 피하기·미끄러지며 착지·손 뻗어 붙잡기·외치기·막아서기·도약 준비·회전 베기·날아가며 맞음), 자세 43개. 효과 `dynFx`(속도선·타격·먼지·금·칼 궤적·머리카락·망토 날림 `hairFlow`·`capeFlow`), 원근 과장 near. 콘티 컷 고치기 「역동성」(`.ct-dyn`), 베스트컷 역동성 칸. 시험 `dyntest.js`·`bc2test.js`
- **시험 (2026-10 저녁 고침)**: AI가 제미나이 직접 연결로 바뀐 뒤 실패하던 옛 시험을 고쳤다. 작업 폴더 `lib.js`가 제미나이 요청(`…/v1beta/models/X:generateContent`)을 옛 OpenRouter 모양(`chat/completions`, messages)으로 바꿔 시험의 가짜 fetch에 넘기고 답을 `candidates`로 되돌린다(`orKey`는 `gmKey`로 옮김, 모델 목록도 흉내). 제미나이 그대로 시험할 때는 `mk(...,{rawGemini:true})`. 새 `gemtest.js`(새로고침 버튼·잘못된 키·limit 0/하루 한도 → 다른 모델·없는 모델 → 추천 모델·생각 설정 400 → 빼고 다시·웹 검색 출처·대화 기록 역할·길이 한도). OpenRouter 전용이던 `freetest`·`reftest`는 `old/`로. `rtest`는 제미나이 키 기준, `contisynctest`는 「뼈대만 깔기」. 회귀 묶음 `node reg.js <html>` 30개 + contismoke 모두 통과
- **장면 단위 쓰기 (2026-10-16)**: `B.scenes`가 있으면 `chunks()`가 장면 하나를 한 묶음으로 쓴다(3컷 안 되면 이웃과 합침, 16컷 넘으면 나눔, 겹침은 뒤 장면을 자르고 빈틈은 구간 묶음으로 채워 1~끝 빈틈없이). 이름은 「구간 · 장면 요약」, 진행 표시에도 나온다. 묶음은 검토가 끝난 뒤 짠다(`writeAll` 안 `plan`)
- 앞 맥락: `writeAll`이 `ch.prev={a,b}`를 넘기고 `cutPrompt`의 [바로 앞 컷]은 앞 묶음 전체(20줄까지)를 붙인다. 참고 글이 없어도 대강 이야기가 300자를 넘으면 검토를 돌린다(짧으면 재료가 바뀐 옛 배정표는 버림)
- 모델·온도: `aiCall`이 `opts.temperature`를 받는다(기본 0.9). 검토는 `{temperature:0.5, model:strongModel()}`(추천 중 막히지 않은 Pro, 없으면 고른 모델), 컷 쓰기는 0.65. Pro가 무료 등급 `limit: 0`이면 `qMarkZero` 후 `aiAlt`로 Flash가 대신한다. 시험 `t_scene.py`(refs·story·short)
- **콘티 연출 규칙 (2026-10-16)**: `cutPrompt` 끝의 규칙은 `contiRules(ch, 장면배정표 있음)`이 만든다. 「규칙」(형식·인물 칸·구도·효과·범위, 예전 그대로) + 「연출」(「만화 연출 문법」·「페이지 배분」을 컷 단위로 줄인 11줄: 같은 샷 세 번 연속 금지, 장면 첫 컷은 넓게, CU 앞 조용한 컷, 반응 컷, 무음 컷, INSERT, 좌우 자리 유지, 대사 15~20자 한 문장, 마지막 컷은 질문으로) + 형식 예시 `CEX`(비 오는 버스 정류장 9컷, 인물 A·B — 내용은 쓰지 말라고 적음). 규칙+예시 약 1,500자. `CSYS`에 세로 스크롤 한 화면 1~2컷을 넣었다
- **다 쓴 뒤 다듬기(`polishAll`, `PSYS`, 2026-10-16)**: `writeAll`이 마지막 묶음까지 쓰면 전체 컷(+장면 배정표·등장인물)을 한 번 더 보내 180도 선·반복 대사/화면·같은 샷 연속·배정표 어긋남·이어지지 않는 행동·20자 넘는 대사를 **고칠 줄만** 받아 조용히 바꾼다(「없음」이면 그대로, 최대 컷 수의 25%, 80컷 넘으면 5컷 겹쳐 두 번). 점수·평가·보고는 없다 — 삭제한 「콘티 점검」을 되살린 것이 아니다. 실패하면 「다듬기는 건너뛰었다」만 붙이고 끝낸다
- 바꾼 컷은 `B.prePolish`(옛 값)·`B.postPolish`에 남기고 `ct-resume` 옆에 「다듬기 되돌리기」(`ct-unpolish`, `unpolishBtn`)를 띄운다. 다듬은 뒤 손으로 고친 컷은 되돌리지 않는다
- **콘티 흐름 점검 (2026-10)**: 콘티 모듈 `/* ---------- 흐름 점검 */`(연결 바로 앞). 규칙 점검 `flowRules`(AI 없이 바로): 장면 첫 컷이 넓은 컷(ELS·LS·EMPTY·BIRD·CROWD·FS)이 아님 → 장소, 장면 안에서 이미 누가 보인 뒤 새 인물이 들어오는 동작 없이 나타남 → 인물(장소 컷 다음 첫 등장은 짚지 않음), 두 사람 컷의 왼쪽·오른쪽이 앞 컷과 뒤집힘(OTS 빼고) → 시선, 같은 샷 세 번 → 리듬, 쓴 컷 사이 빈 컷 → 빈칸. AI 점검 `flowCheck`(`FSYS`, strongModel, 온도 0.3): 대강 이야기·장면 배정표·등장인물·컷 줄을 주고 「번호|종류|무엇이|고치는 법」 많아야 10줄(종류 인과·시간·장소·인물·감정·정보·리듬·시선). 결과는 `B.flow={at,items:[{n,kind,why,fix,sig}]}`, `sig`(화면|대사)로 컷을 옮겨도 따라가고 내용이 바뀌면 버린다. 「무시」는 `B.flowIgn`. 판 위 「흐름 점검」 상자(`#ct-flow`, 목록 누르면 그 컷으로)와 컷 위 「⚠ 끊김 · 종류」 표시(누르면 설명·「이 자리 다시 쓰기」 = `redoScene(n-1, 끊김+고치는 법 요청)`·「무시」, 편집기는 안 열림). `renderBoard`·`refreshCut`·`polishAll`을 감쌌다: 다 쓰고 다듬은 뒤 「다 쓴 뒤 자동으로」(`ctFlowAuto`, 기본 켬)면 AI 점검. 창구 `window.__ctFlow`. 시험 `flowtest.js`, 화면 `pw_flow.js`
- **장면 전환 표시·흐름 고치기 (2026-10-17)**: 사용자가 원한 건 「끊김」보다 **장면이 바뀌는 자리 표시**였다. AI 흐름 점검이 실제로 쓴 컷을 장면으로도 나눈다(`장면|a-b|장소·시간|요약|넘어오는 방식` 줄, `flowParseScenes`, 방식 `FLOW_TR` 시작·장소 이동·시간 경과·회상·회상 끝·시점 바뀜·교차 편집·이어짐) → `B.flow.scenes`(첫 컷 `sig`로 컷을 옮겨도 따라감). 없으면 장면 배정표 `B.scenes`(「배정표」 표시). 판에는 장면 첫 컷 앞에 구분선 `.ct-scene`(장면 n · 범위 · 장소·시간 · 요약 · 방식), 흐름 상자에 장면 줄 `.ct-scenebar`. 규칙 점검의 장면도 이것을 쓴다
- 고치기: 「이 자리 다시 쓰기」는 이제 **그 컷이 든 장면**을 다시 쓴다(예전엔 앞 장면을 다시 써서 안 고쳐졌다). 고치는 법에 「넣」·「추가」가 있으면 빈 컷을 먼저 넣고(`insertCut`, `flowShiftScenes`) 채우게 한다(컷 수 고정이라 못 넣던 문제). 「모두 고치기」(`flowFixAll`): 다시 쓰는 구간별로 묶어 뒤에서부터 차례로 고친 뒤 다시 점검. 다시 쓸 때마다(`cutPrompt` 감쌈) 그 범위의 지난 점검 내용(빈칸 빼고)을 「[지난 흐름 점검에서 짚은 곳 — 이번에는 고쳐서 쓴다]」로 붙인다. 「AI로 콘티 쓰기」를 다시 누르면 `writeAll` 감쌈이 비우기 전에 `B.flowPrev`로 남겨 쓰고 다 쓰면 지운다. 고친 뒤 「다 쓴 뒤 자동으로」가 켜져 있으면 다시 점검
- **콘티 연출 색인(`ctfx`, 2026-10-17)**: 컷 여러 개를 잇는 연출 46개 `CONTI_FX`(`// [[DATA:ctfx]]`, 갈래 `CONTI_FX_GROUPS` 전환·시간·감정·시선·공간·정보·리듬·웹툰 스크롤, media both·print·webtoon). 항목 `{id,name,group,media,desc,use,risk,tip,ex,seq,gram?}`, 컷 `{k,ang,focus,flash,silent,hook,who:['A','B'],scr,line,wp?,dyn?,gap?}`. 카드마다 3~5컷 콘티 그림(A 짧은 검은 머리·B 긴 머리 `CF_LOOK`), 웹툰 카드는 세로로 여백 표시. 갈래·지면 필터, 검색, 출처 16개, 사례는 확인한 6개만. 「이 연출로 콘티에 넣기」 → `__ctInsertCuts`. 창구 `window.__ctFx {list, groups, byId, show, spec, insert, comp, filter}`. 시험 `ctfxtest.js`
- **이미지 연출 분석 (2026-10-17)**: 작품 분석(`probe`) 탭 「줄거리 분석」(`#pb-story`)·「이미지 연출 분석」(`#imgfx-root`, `[[MOD:imgfx]]`), 탭 `pbTab`. 이미지(고르기·끌어 놓기·붙여 넣기) → 긴 변 1600px JPEG .85(세로 웹툰 너비 900·높이 3600까지) → `aiCall` `opts.images=[{mime,data}]`(REST `inline_data:{mime_type,data}`), `opts.json`이면 `responseMimeType:'application/json'`. 온도 0.2, 추천 Pro(`ifStrong`). 답 `{format,panels:[{n,box%,k,ang,focus,flash,silent,who,scr,line,pose,note}],read,tools,fx,cliches,why,use}`를 `ifParse`가 검사. 이미지 위 번호 상자 ↔ 컷 줄, 줄마다 고치기와 콘티 그림, 시선 흐름·연출 도구·콘티 연출 기법(`__ctFx.show`)·클리셰·왜·쓰는 법. 「콘티로 가져오기」(`__ctInsertCuts`, 등장인물에 있는 이름만 남김), 「베스트컷으로 저장」(`__bcFromConti`). 기록 `imgFxHist` 이 기기만 최근 20개(원본 이미지는 안 남김). 창구 `window.__imgFx`. 시험 `imgfxtest.js`(시험 어댑터 `lib.js`가 이미지 조각을 `image_url`로 넘김)
- **말풍선·나레이션 그리기 (2026-10-17)**: `c.line` 한 줄에 풍선 하나(셋까지), `이름: 대사`는 그 사람 머리로 꼬리(칸에 없으면 화면 밖), 접두어 없으면 인물 칸 첫 사람, `(속마음)` 구름, `!`·`!?` 외침, `…`만이면 작은 풍선. `c.nar`+`c.narPos` top(왼쪽 위)·bottom(오른쪽 아래)·between(컷 사이 띠, 판 카드에서는 그림 위 `.ct-narb`). `cutData` → `data-line`/`data-nar`/`data-narpos`, 그리기는 `drawCv` 끝 `bubbles`(`balParse`·`balCands`·`balPlace`·`balDraw`·`narDraw`). 머리 자리 `D.heads`(figBody `headMark`), 격자 후보 점수(얼굴·몸·이름표 덜 가림, 말한 사람 가까이, 위쪽, 읽는 순서 왼→오·위→아래). 글자 8~20px. 이름표는 풍선 뒤에(`tagFlush`). 판 「말풍선 보기」(`ctBalloons`, 끄면 `data-nob`). 컷 고치기·베스트컷에 대사 textarea·나레이션·위치. 시험 `balloontest.js`(`window.__ctBalLog`)
- **콘티 말풍선·나레이션 쓰기 (2026-10-17)**: AI 콘티 줄 「번호|구도|인물|화면|대사|나레이션」 — 대사는 「 / 」로 풍선을 잇고 「이름: 」, 나레이션은 「위:」「아래:」「사이:」(`balloonsParse`·`narParse`·`narSet`·`lineParse`; 6칸은 나레이션을 늘 정하고 5칸·4칸 옛 줄은 그대로 둔다). `cutRow`를 앞 컷 목록·다듬기·흐름 점검·「글로 복사」가 함께 씀. `contiRules`에 말풍선·나레이션 규칙, `CEX` 6칸. 「나레이션 배치」(`#ct-narr`): 대강 이야기+글 보관함 참고 글+쓴 컷 → 「번호|위치|문구」 제안 미리보기(체크·위치·문구 고치기, 「덮어쓰기」 꺼져 있으면 있던 나레이션 유지) → 넣기·되돌리기. 「대사도 웹소설에서」는 대사 없는 컷에만 「번호|대사」. 창구 `window.__ctNar`. 시험 `nartest.js`
- **뼈대 장면·장면 리셋·빈 말풍선·판형 (2026-10-17)**: 「뼈대만 깔기」(`skeleton(total,band,cl,seed)`)는 구간마다 장면 몇 개(`skSizes`, 3컷 이상)로 나누고 장면 종류 `SK_TYPES`(여는·바로 들어가는·일상·대화·움직임·이동·드러냄·여운·시간 흐름·회상·맞부딪침·고백·넘김; 구간별 후보 `SK_BAND`)의 컷 역할 순서(head·body·tail)로 깐다. 씨앗이 매번 바뀌어 누를 때마다 다르다. 컷에 `hint`(역할, 빈 컷 캡션과 AI 컷 배정표에 보임)·`bal`/`balk`(빈 말풍선 자리)·`narph`, 판에 `B.skScenes` [{a,b,type,name,desc,place?,who?,sum?,role?,ed?}](`SK_LAST`), 컷 넣기·빼기 때 `shiftAfter`가 같이 민다. 같은 구도 연속은 `skSmooth`가 후보 안에서 바꾼다. 클리셰 칸은 그대로 `toolSeq`.
  - 장면 목록 `sceneList()` = AI 흐름 점검 장면(flow) → 검토 배정표(plan) → 뼈대 장면(sk) → 구간(band). 구분선(`.ct-scene`, `sceneHTML`)에 어디·언제/누가(비면 컷 인물)/무슨 일/이 장면이 하는 일(없으면 연출 설명), 단추 「설명」(고치면 원래 자리에 저장 `sceneSave`, ed=1 — 흐름 점검을 다시 해도 같은 시작 번호면 남는다)·「글 지우기」(구도는 둔다)·「뼈대 다시」(`skRegen`, 이 장면만 새 종류로)·「AI로 다시 쓰기」(`redoScene(n,req,btn,{a,b,name})`, 24컷까지) — 모두 되돌리기. `cutPrompt`에 작가가 적은 장면 설명·뼈대 장면을 붙인다. 흐름 점검 장면 줄은 `장면|a-b|장소·시간|인물|무슨 일|하는 일|넘어오는 방식`(옛 5칸도 읽음).
  - 말풍선 고르기 `#ct-balmode`(localStorage `ctBalloons`: 기본 빈 풍선 `data-bempty` · `text` 글자 · `0` 끄기 `data-nob`). 뼈대 컷(화면·대사 없음)은 `data-bph`로 자리 표시 풍선(ㅇㅇ…)을 글자 없이 그린다. 베스트컷 미리보기는 늘 글자.
  - 판형 `#ct-mode` → `B.mode`(기본 localStorage `ctMode`): 만화 `.m-manga` 한 줄 두 컷(최대 760px), 웹툰 `.m-webtoon` 한 줄 한 컷(440px). 컷 크기 `c.size`: wide 가로로 긴 한 컷(만화 한 줄 전부 2.2:1, 웹툰 2:1)·tall 세로로 긴 한 컷(만화 두 줄 높이, 웹툰 9:16)·half(웹툰 두 컷 나란히)·n 보통·없으면 자동(`cutSize`: 만화는 집중선·넘김 → wide, 웹툰은 BIRD·과장 역동·FS+앙각 → tall). 옛 big = wide. 쓰임 `c.use` — `CUT_USE` 가로(전경·배경 묘사·대치·전체 상황·움직임 방향·결정적 순간), 세로(높이·규모·낙하·전신 등장·내려다보기·여운·위에서 아래로); 컷 고치기에서 쓰임을 고르면 어울리는 구도·앵글을 맞춘다. AI 구도 칸 `ELS+가로:전경`·`FS+앙각+세로:높이`(`parseComp` size·use, `compText`), 뼈대도 어울리는 칸에 가로·세로 컷을 넣는다(이어 붙지 않게). 시험 `sk26test.js`, 화면 `pw_sk26.js`.
  - 말풍선 줄이기(2026-10-17): 뼈대 빈 풍선은 이야기를 움직이는 말이 오는 컷 역할(`SK_SAY`)에만 하나씩, 장면의 1/3까지, 이어 붙지 않게. AI 규칙: 정보·결심·갈등·관계가 바뀌는 말만, 감탄사·맞장구·「…」·그림으로 보이는 것의 되풀이는 비우고, 대사 컷은 절반 이하·한 컷 풍선 하나(둘은 주고받을 때만). `balloonsParse`는 둘까지, 부호만인 풍선(`BAL_FILLER`)은 버린다. 「나레이션 배치」의 대사 붙이기는 빈 컷의 40%까지.
  - 만화 판형은 세로 컷을 쓰지 않는다: `cutSize`가 만화에서 tall·half를 보통으로, 컷 고치기에 세로·작게 고르기 없음, 뼈대(`SK_MODE`)는 세로 후보를 빼고, AI 규칙도 만화에선 +세로 금지.
- **콘티 구성기 검토 반영 (2026-10-17)**
  - 안전장치: 글이 있는 판에서 「AI로 콘티 쓰기」는 한 번 더 눌러야 시작하고(`dataset.arm`), 시작 전 판 통째를 `snapUndo`로 남긴다. 되돌리기는 쌓인다(`UNDOS`, 20개, `undoPaint`). 뼈대 깔기·장면 나누기·분량 바꾸기·판 불러오기도 판 되돌리기. `contiBoard`·`contiSaved`를 `GD_KEYS`·`BK_KEYS`에(판은 `gdMerge`에서 at이 새로운 쪽, 보관 판은 `REC_KEYS`), `save()`는 `window.__stale`이면 쓰지 않는다. 분량을 바꾸면 고친 장면 설명을 `scaleScenes`로 새 분량에 옮긴다.
  - 이야기 먼저: 이야기가 있으면 늘 장면 배정표부터(`needRev`), 배정표 줄은 `a-b|요약|꼭 보여 줄 것|장소·시간|장면 종류` + `분량|알맞은 컷 수|이유`(`parseScenes` → type·place·`B.scenesTot`, 옛 3칸도). `layScenes`가 장면 종류(없으면 `guessType` 낱말)대로 글 없는 컷의 구도를 다시 깔고 `B.skScenes`를 비운다. 「이야기로 장면 나누기」(`#ct-scenego`, `planScenes`)는 쓰기 전에 장면만. 추천 분량이 15%·4컷 넘게 다르면 `#ct-totgo`. 무작위 뼈대 장면은 작가가 고친 것만 AI에 넘긴다. 장면 나누기가 빈 답이면(한도·키 오류 말고) 구간대로 계속 쓴다. `reviewPrompt`에 등장인물.
  - 규칙 정리: `contiRules` 형식 7 + 연출 8, 판형별(`boardMode`)만, 장면 첫 컷 규칙은 「첫 컷이나 늦어도 둘째 컷」으로(바로 들어가는 장면과 안 부딪치게), 대사 규칙 하나로. 시스템 글 `csys()` 만화(`CSYS_M`)·웹툰. 판 점검 숫자 `boardStats`(흐름 점검 상자): 대사 컷 %, 풍선 수, 같은 샷 3연속, 가로·세로 컷, 나레이션. 실제 Gemini 측정 스크립트 `work/realtest.js`(GEMINI_KEY 필요, 이 작업 공간에선 막힘).
  - 쪽·간격: 만화 `pageMap` 한 쪽 6칸(가로 컷 2칸, 구간 바뀌면 새 줄), 짝수 쪽 마지막 컷 `PG_TURN` 「쪽 넘김 자리」(배지·AI 컷 배정표), `.ct-page` 구분선. 웹툰 `c.gap` 0~3(`+붙임`·`+여백`·`+긴 여백`, `parseComp`/`compText`, 편집기 「앞 컷과 간격」, 자동: 장면 첫 컷 2·컷 사이 나레이션·회상 경계 3) → `.gp-N` 여백. `insertCuts`가 gap·size·use를 옮긴다.
  - 화면: 늘 보이는 줄 `.ct-main`(AI로 콘티 쓰기·이어서·이야기로 장면 나누기·나레이션 배치·판형), 나머지는 `details.ct-more`(뼈대만 깔기 (무작위)·선 다시 긋기·글로 복사·그림으로 저장·말풍선·판 보관). 장면 구분선은 「설명」 + ⋯ 메뉴(`.ct-scm`). 판 보관 `#ct-saved`(recPut contiSaved {name,total,mode,board}), 그림으로 저장 `boardPng`(판 화면 그대로 PNG, 15000px마다 나눔). 시험 `p28test.js`, 화면 `pw_p28.js`.
- **콘티 저장소 (2026-10-17)**: 페이지 `#contis`(`[[MOD:ctstore]]`, PAGES 도구), 바탕화면 바로 가기 `s:contis`(콘티 페이지가 있을 때만 `req:'conti'`, 누르면 최근 10편 → `ctgo`로 열기, 길게 누르면 자동 저장 `ctauto`). 기록 묶음 `contiSaved` 항목 {id,name,folder,created,at,total,mode,scenes,written,story,chars,board(판 JSON)}(`stMeta`). 콘티 모듈의 잇기: 저장소에서 열면 `B.sid`, 그 뒤 `save()` → `stTouch`가 2초 뒤 그 항목을 고친다(항목이 지워졌으면 잇기를 푼다, `stKeep`은 save를 거치지 않고 판에만 적음). 「뼈대만 깔기」는 잇기를 풀고, 분량 바꾸기·쓰기 전 새 판(fresh)은 지킨다. AI로 다 쓰면(`ctAutoStore`, 기본 켬) 이어진 콘티를 고치거나 새로 저장(`stSave`). 콘티 구성기 「더 보기」에 저장소에 저장/새 콘티로 복제/저장소 열기, 늘 보이는 줄에 이어진 이름(`#ct-stlink`). 저장소 페이지: 찾기·판형·폴더 거르기, 카드마다 앞 4컷 그림 띠(`__ctCutData`+`__ctPortrait`, 저장한 판의 인물 생김새), 전체 미리 보기(번호·화면·대사), 열기·이름 바꾸기·복제·폴더(새 폴더)·글로 복사·지우기(한 번 더). 창구 `window.__ctStore`. 시험 `storetest.js`, 화면 `pw_store.js`.
- **콘티 포즈·45도·만화 줄 맞추기 (2026-10-17)**
  - 포즈: `autoPoses(c, whoOf)`가 정하지 않은 사람마다 자세를 고른다 — 화면 글(`POSE_RULES` 낱말, 이름 뒤 16자 안이면 그 사람 몫, 다른 사람 이름이 나오면 첫 사람에게 몰지 않음) → 뼈대 컷 역할(`POSE_HINT`) → 대화 컷엔 가끔 가벼운 자세(`POSE_IDLE`, 한 컷 안 겹치지 않게). `cutData`가 `data-pz`(|로 나눈 사람별), `figure()`가 그 사람에게 자세가 없을 때만 쓴다(wp·인물 생김새 자세가 먼저). AI 인물 칸 `서윤(달리기·왼쪽 45도)` → `whoParse` → `c.wp`(`lineParse`→`applyLines`·다듬기), 앞 컷 줄(`cutRow`)에도 자세·방향.
  - 45도(반측면): 방향 `left45`·`right45`(`faceKey`, 편집기 `WP_FACE`·베스트컷 `BC_FACE`). `figBody0`의 `q45` — 몸은 정면(어깨 조금 좁게), 얼굴 가운데를 돌아본 쪽으로 .12d, 먼 쪽 눈 좁게, 콧날, 먼 쪽 귀(긴 머리 아니면). 방향을 안 정한 사람은 칸 가운데에서 비켜 서 있으면(40%·60% 밖) 가운데를 보는 45도.
  - 만화 줄: 줄을 끊는 자리(구간 시작·장면 시작·가로 컷) 사이 보통 컷 수가 홀수면 한 줄에 작은 컷 하나가 남는다. 쓰기 전 `evenFix`(뼈대 `fresh`·`layScenes`·만화로 바꿀 때): 구간 경계를 장면 시작으로 맞추고(`snapBands`), 홀수 줄은 첫 컷이 넓은 컷이면 가로 컷으로, 아니면 목표(`B.target`) ±5컷 안에서 반응 컷을 넣거나 가운데 컷을 빼고, 안 되면 마지막 컷을 가로로. 장면·구간·뼈대 장면·흐름 장면·클리셰 범위는 첫 컷 기준으로 다시 맞춘다. 쓴 뒤에는 `loneMap`(`LONE`)이 혼자 남는 컷을 가로 컷으로 보이게(작가가 「보통」으로 정했으면 그대로). `B.target`은 고른 분량(쓰기·장면 나누기의 새 판 판단·`srcKey`), `B.total`은 실제 컷 수.

## 검토 반영 (2026-10-17)
- **HTML 거르기**: 이름에 `<>"\``를 빼는 `safeNm`, 글 칸에 `<>`를 빼는 `safeTx`, 행 단위 `safeRow`, 출력용 `hx`(본 스크립트 앞부분, userAdds 로더 위). 사전 추가 항목은 불러올 때와 `pbCommit`에서, 폴더 이름은 불러올 때·`foldMake`·`foldSave`(`foldClean`)에서 거른다. 폴더 선택 상자는 `hx`로 찍는다. AI가 만든 이름이 화면에 그대로 들어가 코드가 실행되던 구멍(채팅 <<등록>>·작품 분석 추가·폴더 이름)이었다. **새 기능에서 저장된 이름·AI 글을 innerHTML에 넣을 때는 반드시 거른다**
- **저장 실패 알림**: 본 스크립트 맨 앞에서 `Storage.prototype.setItem`을 감싸 저장 공간 부족이면 `#quota-warn` 알림(무엇이 공간을 쓰는지, 지워도 되는 캐시 지우기)을 띄우고 오류는 그대로 던진다. 스스로 정리하는 저장(이미지 분석 기록 `histSave`)은 `window.__quietQuota`로 조용히
- **페이지 여는 위치**: `show()` 끝의 `pageTop(id)`가 홈은 맨 위, 나머지는 섹션 제목이 위 고정 줄 바로 아래에 오게 즉시 이동을 몇 번 다시 한다(주소 #이름으로 브라우저가 부드럽게 스크롤하는 것과 부딪쳐 위치가 들쭉날쭉하고 폰에서 제목이 가려졌다)
- 내용 고침: 「드래곤 보이」(1983, 15+21쪽), 토리야마 액션 표현(처음 만든 게 아니라 다듬어 퍼뜨림), 데스노트 파일럿, 출처 없는 「도쿄 만화 학교」 인용 삭제. 작품 분석 웹 검색 비용 문구를 제미나이 기준으로
- **구간은 장면에서 (2026-10-17)**: 도입·전개·전환·절정·마지막 훅의 고정 비율(10·34·14·32·10)이 장면을 가운데서 자르고 만화 줄을 깨던 것 — 이제 장면이 있으면 `bandsFromScenes`가 장면마다 구간(`bandRole`: AI가 적은 6번째 칸 → 첫 장면 도입·마지막 장면 마지막 훅 → 장면 종류(시간 흐름·회상은 전환, 맞부딪침·고백은 뒤쪽이면 절정) → 위치)을 정해 같은 구간끼리 묶는다(되돌아가지 않게). `layScenes`·`evenFix`(배정표 → 뼈대 장면 순, 둘 다 없으면 `snapBands`)·흐름 점검 뒤(`flowScenes`) 다시 만든다. 장면 나누기 프롬프트는 고정 구간 범위를 주지 않고 「구간마다 몇 컷인지는 정해져 있지 않다」 + 줄 6번째 칸 구간. AI 배정표의 빈틈·겹침은 `tileScenes`로 잇는다. 무작위 뼈대도 구간 비율을 ±30% 흔든다(`bandForVar`). 시험 `p31test.js`.
- **원고 대사만 + 대사·나레이션 추천 (2026-10-18)**: `ctSrcOnly`(기본 켬) — 「AI로 콘티 쓰기」 규칙은 「대사 칸에는 원고에 적힌 대사만 글자 그대로, 없으면 비운다 / 나레이션 칸은 비운다」. `applyLines`가 `srcSplit`로 말풍선마다 `srcHas`(이름·괄호·부호 빼고 원고에 글자 그대로 있나)를 보고, 없는 말풍선과 AI 나레이션은 컷의 추천 `c.sg {line, nar, pos, on}`으로 옮긴다(컷에 붙어 옮겨도·새로고침해도 남음, 처음부터 다시 쓰면 지움). 다듬기(교정)는 이 모드에서 대사·나레이션을 건드리지 않는다. 다 쓰면(흐름 점검이 끝나길 기다려) `sgAfterWrite` → 추천 한 번(`SGSYS`, `번호|대사|나레이션`, 대사 있는·무음 컷엔 대사 추천 없음, 대사 추천은 빈 컷의 절반·나레이션은 1/3까지, `sgParse`). 옛 「나레이션 배치」 상자는 「대사·나레이션 추천 (n)」(`#ct-narr`, `#ct-narbox`)으로 바뀜: 컷마다 원고 대사(읽기만)·지금 나레이션·「더할 대사」(한 줄에 풍선 하나)·나레이션+자리, 체크, 「모든 컷 보기(직접 적기)」, 「덮어쓰기」, 「한 번에 말풍선 올리기」(원고 대사 뒤에 붙여 3개까지, 판 되돌리기), 「추천 모두 지우기」. 카드에 「추천: …」 표시. 시험 `sgtest.js`(nartest의 옛 5~7은 여기로).
- **3D 인형 그림 · Open Peeps 초상화 (2026-10-19)**: 콘티 「그림」 고르기(`#ct-draw`, localStorage `ctDraw`='3d')로 three.js r147(MIT, `three.min.js` 약 600KB)을 고를 때만 jsDelivr에서 한 번 불러온다(`d3Load`, 30초 넘거나 실패·WebGL 없음·컨텍스트 잃음·그림 오류 5번이면 `D3.st=-1` → 선 그림, 안내). 렌더러 하나(`D3.R`, preserveDrawingBuffer)를 컷마다 돌려 쓰고 그림 칸에 drawImage — 말풍선·이름표(`headAdd`/`nameTag`, 머리 3D 위치를 화면으로)·집중선·테두리는 그대로. 인형은 직접 만든 관절 모형(`d3Fig`: 캡슐·구·상자, 툰 셰이딩 3단 + 뒤집은 껍데기 외곽선): 머리카락(짧은·긴·단발·묶은·삐죽·각진·한쪽만 긴·민머리, 어두운/밝은), 안경·안대·모자·후드·투구·체격·겉옷·망토·가방·무기. 자세 43개는 `POSE3`(허리·고개·팔[앞, 옆, 팔꿈치, 비틀기]·다리·몸 전체·높이·소품), 움직임이 큰 자세는 `side:1`이면 옆에서. 샷별 카메라 `D3_SHOT`(보이는 높이 vh·가운데 cy), 부감·앙각은 카메라 높이, 더치는 원래 2D 기울이기, two·stand·ots·crowd·pov·insert·frame·empty·els 배치. 방향 `d3Face`(45도 포함). 등장인물 「초상화 그림」(`#cast-picstyle`, `castPic`: 콘티와 같게·선 그림·3D 인형·Open Peeps) — Open Peeps는 Pablo Stanley 그림(CC0)의 DiceBear 판(MIT, `@dicebear/core@9.4.3`·`@dicebear/open-peeps@9.4.2` +esm)을 고를 때만 불러와(`peepsLoad`, `new Function` import) `peepsOpts`로 머리·눈매·안경·안대·모자·수염·흰머리를 맞춰 그린다, 실패하면 선 그림. 그림 칸 `data-style`(line·3d)이 전체 설정보다 먼저. 시험 `d3test.js`(jsdom은 실제 3D 없이 불러오기·실패·되돌아가기), 화면 `pw_d3.js`(로컬 three·DiceBear 묶음을 가로채 띄움).

## 컷 연출 사전 (2026-10-19, 섹션 `cutdict`, 모듈 `[[MOD:cutdict]]`) — **2026-11-30 페이지 삭제, 아래는 옛 기록**
- **두 탭**: 「컷 배치 연출」(기본, `CUT_LAYOUT` 32개 · `CL_GROUPS` 크기·같은 구도·넓히기/좁히기·쪼개기·시선 방향·넘김/스크롤) — 사용자가 원한 것은 **여러 칸의 배치가 만드는 효과**다(예: 같은 구도로 점점 확대하며 표정 키우기, 놀란 얼굴 뒤 칸을 넓혀 상황 공개). 탭 기억 localStorage `cdTab`
- 배치도: 항목마다 `L={mode:'page'|'strip', P:[[칸[x,y,w,h](0~1), 그림함수, 모양점들?],...], cap, pre, post, num}`를 `layoutDraw`가 그린다. 칸 자리 도우미 `GR([[높이비,[너비비...]],...])`, 칸 안 그림 `CT.face({emo:shock|anger|sad|calm|smile, lv:0~3, z, x, y, body, fx, shade, sweat})`·`CT.fig`·`CT.eye`·`CT.ob(fist|hand|foot|phone|door|letter)`·`CT.scene(street|corridor|city|room|building|ruins|monster|tree|stage, {fig})`·`CT.multi`. 표정 단계 `EXP`
- 탭 2 「한 칸 연출」: 컷 **한 칸 안의** 연출 69개: 칸 모양·테두리 14 / 효과선·배경 효과 13 / 만화 기호 13 / 빛·그림자·공간 11 / 글자·말풍선 12 / 웹툰 한 칸 6. 데이터 `CUT_DICT`(id, g, name, aka, fx, when, ex[], warn, rel[[페이지,id,글]]), 갈래 `CD_GROUPS`, 참고 자료 `CD_SRC`
- 여러 칸을 잇는 연출은 `ctfx`(콘티 연출 색인), 자세·구도는 `poses`와 겹치지 않게 나눴고, 겹치는 항목은 `rel`로 이어 준다(`__ctFx.show(id)`, `__poseRef.filter('',이름)`, 같은 페이지는 `show(id)`)
- 그림은 이 모듈이 Rough.js로 직접 그린다(`DRAW[id](D)`): 칸 `pnl`·`poly`·`clipR`·`clipP`, 사람 `fig`(콘티 그림과 같은 생김새)·`bust`, 큰 얼굴 `head`(eye: open·dot·white·blank·spiral·closed·smile·sad / brow / mouth / shade: eyes·half / noBody), 말풍선 `bal`(normal·shout·think·trem·phone·narr·whisper), 선 `focusL`·`radOut`·`speedL`·`wavy`·`hatch`, 폰 화면 `phone`. 보이는 칸만 그린다(IntersectionObserver), 테마 바뀌면 다시
- 창구 `window.__cutDict={list, groups, show(id)}`
- **바탕화면 하는 일대로 묶기 (2026-10-19)**: 바탕화면 묶음은 `PAGES.g` 대신 `dkCat`(표 `DK_CAT`, 없으면 제목 낱말·옛 갈래로)으로 — 저장소(즐겨찾기·등장인물·글 보관함·콘티 저장소)·색인(클리셰·소재·캐릭터 모티브·엔딩·에피소드·콘티 연출·컷 연출 사전·금지 조합)·도구(랜덤·아이디어·콘티 구성기·아크 점검표·작품 분석·AI 연결)·배우기(기초·제작·마무리 글)·사전 본편, 순서 `DK_CAT_ORDER`. 예전 바로 가기 아이콘(s:favs 등)은 바탕화면에서 빼고(`dkSC()`는 빈 목록, 창 내용·정보는 그대로 `DK_SC0`), 「저장소」 창이 저장소마다 개수를 보이고 누르면 그 저장소 창(◀ 저장소로 돌아가기), 길게 누르면 자동 저장 설정 모음. 묶음 그림 store·idx·tool·book. 콘티 페이지가 없으면 콘티·콘티 저장소는 묶음에서 빠진다(`dkVis`).

## 컷 배치 연출 → 콘티 (2026-10-19, `CT_LAY`)
- 컷 연출 사전 「컷 배치 연출」 32가지 중 네모 격자 판으로 옮길 수 있는 25가지를 컷 몇 개의 구도·크기·간격 틀로 옮겼다(`CT_LAY.list`, 웹툰 전용 `wt:1`). 사선·기우는 칸 모양, 겹친 칸, 한 배경 나누기, 칸 건너기, 쪽 넘김 펼침은 뺐다.
- 장면 나누기(`reviewPrompt`)의 7번째 칸이 「컷 배치 이름 시작-끝」 — AI가 장면마다 골라도 되고 비워도 된다. `parseScenes` → `B.scenes[i].lay={id,a,b}`.
- `layScenes`는 장면 종류대로 깐 뒤(`skSmooth` 다음) `layApply`로 틀을 깐다. 깔린 컷: `c.lay`(id), `c.lz`(틀의 size·use·gap·focus — AI 구도 칸이 빠뜨려도 `layKeep`이 채운다), `c.hint`=「이름 i/n — 할 일」.
- 쓰기 프롬프트: 장면 줄에 `layLine`(이름·범위·효과), 연출 규칙 「같은 샷 세 번」에 틀 예외를 붙였다.
- `evenFix`는 틀 안에 컷을 끼우거나 빼지 않는다. 범위는 `layRange`가 `c.lay`로 다시 찾는다.
- 장면 머리 「배치 · 이름」 단추와 장면 메뉴 「컷 배치」 → 고르기 칸(깔기·사전에서 그림 보기·없음). 글이 있는 컷도 구도·크기만 바꾸고 되돌리기가 있다. 「뼈대 다시」도 틀을 다시 깐다.
- 시험: `/home/claude/fx/tlay.py webtoon|manga`.

## 클리셰 플레이 (2026-11-01) — `#play`, `[[MOD:play]]`, `[[CSS:play]]`
- 크랙처럼 AI가 진행하는 인터랙티브 웹툰. 판 짜기(장르·세계 MOTIFDATA·주인공 — 등장인물에서 고르거나 CHARS 외모/성격/결핍 무작위·길이 6/10/16턴) → 장르에서 클리셰 카드 5장을 뽑아 숨긴다.
- 턴마다 `aiAsk(PSYS, turnPrompt(act), 2200, {json:true, temperature:.95})` 한 번. 답 JSON: narr·lines·panel{k,ang,who,scr}·event{card,setup}·choices 3·comments 2·summary·npcs·tension·fresh·end·ending.
- 카드가 「발동」하면 선택지를 숨기고 따른다/뒤집는다(+2)를 고르게 한다. 신선도·독자 ♥·긴장 막대가 HUD. 마지막 턴에 결말 → 등급(S~C), 글 보관함(plot)·콘티 구성기(`contiSrc`)로 보내기.
- 장면 그림은 콘티 창구 `__ctCutData`+`__ctPortrait`. 인물 생김새는 주인공 fig, NPC는 `castFigGuess(look)`.
- 저장: `playSave`(진행 중), `playBest`(지난 판 20개). 창구 `window.__play`. 바탕화면 묶음 「놀이」(한 페이지라 바로 연다).
- 시험: `work/playtest.js`(jsdom, 가짜 AI), `work/pw_play.js`.

## 네비 「무료 키/유료 키」 표시 (2026-11-01) — `#ai-tier`, `#ai-tierpop`
- 구글 API는 키의 요금제를 알려 주는 창구가 없다. 그래서 `gmCall`의 오류 답(`gmRaw` 옆 `tierSniff`)에 `free_tier`/`FreeTier`가 있으면 무료, `paid_tier`면 유료로 저절로 정한다.
- 그 전에는 「요금제 ?」. 누르면 AI 스튜디오 API 키 페이지 링크와 「무료 키다/유료 키다/모름」을 고르는 칸이 뜬다.
- 저장: `gmTier={t,src:'auto'|'me',k:키 끝 6자,at}`. 키가 바뀌면 모름으로 돌아간다. 키가 없으면 숨긴다. 시험: `work/tiertest.js`.
- 바탕화면: 「놀이」 묶음은 「클리셰 플레이」 이름으로 보이고, 한 번 열기 전까지 「새로」 표시(`playSeen`).
- (2026-11-01 추가) 무슨 클리셰인지 보이게: 판 짜기에서 카드 5장을 미리 뽑아 펼쳐 둔다(`playOpen`, 끄면 숨김 모드). 카드를 누르면 설명(기능·정의·써먹는 법, `PEEK`). 발동 카드는 정의와 AI가 준 `follow`/`flip` 미리보기를 단추에 쓴다. 턴마다 AI가 `tropes`(이 장면의 클리셰 1~2개)를 내고 `rowOf`로 사전에서 정의를 찾아 접이식으로 보인다. 결말에 쓴 클리셰 정의 목록. 프롬프트는 판마다 카드 3~5장 이상 발동하라고 센다.

## 3D 콘티: three.js r186 · 배경 세트 · 그림자 · 카메라 돌리기 (2026-11-08)
- 불러오기: 0.147 UMD → `three@0.186.1` ES 모듈(`/+esm`, 안 되면 `build/three.module.js`)을 `new Function('u','return import(u)')`로. `window.THREE`에 모듈을 넣는다. 빛은 물리 단위라 세기를 약 π배(반구 1.9, 해 2.9).
- 빛·그림자: `D3.L`(반구+해)을 한 번만 만들어 장면마다 붙인다(해마다 그림자 지도가 새로 생기지 않게). `PCFShadowMap` 1024, 해 그림자 범위는 샷 크기에 맞춘다.
- 배경 세트 `d3Set(sc,key,seed)` 11종(`D3_SETS`): 방·교실·복도·옥상·거리·정류장·카페·공원·계단·홀·들판. 장소는 `cutPlace(c)`(콘티 판 컷이면 그 장면의 place·sum)과 화면 글을 `D3_SET_RX`로 본다. 장소 칸이 먼저. 못 찾으면 바닥만, 초상화(nolabel)는 빈 종이.
- 선: 상자·원기둥 외곽선은 공유 `EdgesGeometry`, 바닥 무늬·창살은 `D3.cache`에 열쇠마다 한 번 만든 선 도형. 컷마다 새 도형을 만들지 않는다.
- 분위기 `d3Mood`: 밤(배경 어둡게·빛 낮춤), 비·눈(그린 뒤 2D로 빗금·점).
- 컷 필드 `set`(''=자동, 'none', 세트 열쇠), `cam`{y 좌우°, p 위아래°, d 거리 배수} → data-set/data-cam. `draw3d`가 샷 카메라 자리를 구면좌표로 돌린다.
- 편집 창(3D일 때만): 「3D 배경」 고르기 + 「🎥 카메라 돌리기」 미리보기(끌기·휠·두 손가락, 정면/45°/옆/뒤/위/아래/멀리/가까이/처음대로). 「저장」을 눌러야 남는다(`camUI`).
- 시험: `work/pw_3d.js`(12컷 세트별), `work/pw_cam.js`(편집 창 끌기·저장). 세 파일은 저장소 밖 작업 폴더.
- (2026-11-08 추가) 기본 그림을 3D 인형으로: `drawMode()`는 `ctDrawV!=='2'`이면 한 번 `ctDraw='3d'`로 옮기고, 그 뒤엔 고른 대로(`setDraw`). 판 맨 위 `drawBar()` — 「🧍 3D 인형 / ✏️ 선 그림」 단추와 쓰는 법 한 줄. 3D일 때 컷마다 그림 오른쪽 위 `.ct-cam3` 🎥 단추 → 편집 창을 열고 카메라 미리보기까지 펼쳐 그 자리로 스크롤.
- (2026-11-08 추가) 색인·사전에도 3D: 콘티 연출 색인·만화 자세·구도는 원래 `__ctPortrait`(=drawCv)를 써서 기본 3D를 그대로 따른다. 컷 연출 사전은 자기 손그림이라 `fig()` 앞에 `fig3()` — `window.__d3Sprite({pose,yaw,sil},px)`가 인물 하나를 투명 바탕(렌더러 `alpha:true`)에 정사영으로 찍어 캐시(`SPR`, 320개까지)하고 그 자리에 붙인다. 얼굴 표정·만화 기호·배경 도식은 손그림 그대로. 반신(`legs:false`)은 위 55%만, 실루엣은 잉크색으로 채움, 반대 팔은 좌우 뒤집기.
- 세 페이지 머리에 `.drawtog` 「그림: 3D 인형 / 선 그림」(콘티 구성기와 같은 `ctDraw`). 바꾸거나 3D를 다 불러오면 `drawmode` 이벤트 → 컷 연출 사전 `repaintAll`, 나머지는 `d3RedrawAll`.
- (2026-11-08 추가) 3D 칸 나눠 그리기: `queue`→`pump`가 화면에 보이는 칸부터 한 프레임 12ms까지만 그리고 다음 프레임으로 넘긴다. `__ctPortrait`도 3D면 이 줄을 탄다. 콘티 연출 색인(158칸)에서 3D 전체를 한 번에 그리면 3.3초 멈추던 것이(swiftshader) 긴 작업 300ms 안팎으로 줄었다(`work/pw_perf2.js`).

## 3D 표정·소품·만화 연출 문법 3D 예시 (2026-11-08)
- 표정 `D3_EMO`(미소·크게 웃음·놀람·화남·격분·외침·슬픔·울음·부끄러움·눈 감음): 눈(점·반달 `G.arc`·동그란 놀란 눈·감은 눈), 눈썹 기울기, 입(선·∪·∩·벌림), 땀·눈물·홍조·핏대. `d3Fig(look,pose,{emo,prop})`.
- 누가 어떤 표정·소품인지: `d3TextFor(o,cast,i)` — 화면 글에서 그 이름 뒤 16자(다른 이름이 없으면 첫 사람은 전체)+그 사람 대사 → `D3_EMO_RX`·`D3_PROP_RX`. 정한 값(`wp[이름].emo/prop` → whoOf → cast.emo/prop)이 먼저. 편집 창 인물 줄에 「표정 자동」「소품 자동」(3D일 때).
- 소품 `D3_PROP_RX`: 우산·휴대폰·전화 통화·책·컵·꽃다발·편지·가방. 가만히 선 자세(`D3_IDLE`)면 팔을 `D3_ARM`대로 들고, 손의 자리를 몸 좌표로 옮겨 똑바로 세운다.
- 빛 조금 낮춤(반구 1.5, 해 2.4).
- 컷 연출 사전 얼굴 칸(`CT.face`): `head3()` — `__d3Sprite({head:1, emo})`로 머리만 찍어 붙인다(`EMO3` 감정·단계 → 3D 표정). 땀·핏대·집중선·눈물 기호는 손그림으로 덧그림. 그늘(shade) 칸과 한 칸 연출 탭의 기호 얼굴은 손그림 그대로.
- 만화 연출 문법(#grammar) 끝에 `#gram3d`(`[[MOD:gram3d]]`): 옥상의 서윤·도현을 샷 7가지·앵글 6가지로 찍은 줄, 반응 컷 예시 4컷, 「직접 돌려 보기」(샷·앵글·표정·소품·장소 고르기, 끌기·휠·두 손가락, 정면/45°/옆/뒤/위/아래). `PAGE_ON.grammar`에서 처음 열 때 만든다. 창구 `__d3Sets`·`__d3EmoKo`·`__d3PropKo`.


## 작업실 로비 (2026-11-15)
- GitHub Pages 루트 `index.html`은 작업물 로비다. 새 프로젝트를 추가할 때 이 화면의 카드 목록을 갱신한다.
- 기존 만화 클리셰·연출 사전 본문은 `dictionary.html`로 보존했다. 기존 섹션 해시와 localStorage 데이터는 같은 도메인에서 계속 사용한다.
- 로비의 프로젝트 링크: 이세계 주시자 https://isekaipp.netlify.app/ · 이세계 트럭 운전사 https://isekaitk.netlify.app/
- 사전 주소: https://sooc200833-lang.github.io/-/dictionary.html


## Three.js 삽화 시제품 (2026-11-15)
- `threejs-illustrations.html`의 첫 장면 「압도적인 등장」을 판타지 지휘관 캐릭터 중심으로 개선했다.
- 기존 단순 캡슐형 인물에서 얼굴(눈·홍채·눈썹·코·입), 층이 있는 머리카락, 어깨 갑옷, 코트, 가죽 가슴끈·허리띠, 금속 장식, 붉은 스카프, 검과 망토를 갖춘 저폴리 3D 모델로 변경.
- 카메라 앵글 변경·드래그 회전·확대 축소 기능은 유지. 사전 본문은 이번 시제품 작업에서 수정하지 않았다.
- 다음 단계: 사전의 기존 3D 컷 연출 모듈과 연결하기 전에, 시제품의 모바일 렌더링과 얼굴/손/관절 품질을 확인하고 캐릭터 재사용 구조를 만든다. 기존 데이터·저장·동기화 로직은 보존한다.

## 모바일 GLB 모델 불러오기 (2026-11-15)
- `threejs-illustrations.html`에 Three.js 공식 `GLTFLoader`를 추가해 모바일 파일 앱에서 GLB 캐릭터를 직접 불러올 수 있게 했다.
- 「파일 앱에서 GLB 선택」은 브라우저 안에서만 파일을 읽는다. 서버 업로드나 계정 연동 없이 로컬 `ArrayBuffer`를 `GLTFLoader.parse`에 전달한다.
- 모델의 바운딩 박스를 계산해 높이를 약 3.7 단위로 맞추고 바닥 중앙에 배치한다. 모델을 불러오면 기존 절차형 캐릭터를 숨기고, 「기본 캐릭터로 돌아가기」로 복귀한다.
- 불러온 모델에도 기존 카메라 회전·확대·축소와 캐릭터 회전 버튼을 적용한다. 이전 모델 교체 시 지오메트리·재질·텍스처를 정리한다.
- 모바일 메모리 보호를 위해 GLB 파일 크기를 35MB로 제한한다. 외부 리소스를 참조하는 .gltf는 제외하고 자체 포함형 .glb만 받는다.
- 사용 기술: Three.js r160 `GLTFLoader` (Three.js 프로젝트의 MIT 라이선스 기반 오픈소스 모듈). CDN에서 같은 버전으로 로드한다.
- 테스트 주의: GitHub 커밋은 반영했지만 실제 아이폰 브라우저에서 GLB 파일을 열어 보는 런타임 검증은 아직 하지 않았다. 압축 방식에 따라 추가 디코더가 필요한 모델은 열리지 않을 수 있다.



## 모바일 3D 모델 불러오기 보완 (2026-11-15)
- `threejs-illustrations.html`에서 HTML/JS에 잘못 삽입된 문자 그대로의 `\\n` 두 곳을 실제 줄바꿈으로 수정. 이 문제는 import 선언 구문을 깨뜨릴 수 있었음.
- Three.js r160의 `GLTFLoader`와 `OrbitControls` 기반 모바일 터치 조작을 유지.
- iOS 파일 앱에서 GLB를 선택하는 로컬 파일 입력을 유지하며 파일은 서버로 업로드하지 않음.
- GLB는 35MB 이하만 허용하고 모델 높이를 장면 크기에 맞춰 자동 정규화.
- 실제 iPhone Safari 런타임 검증은 아직 수행하지 않았으므로 배포 후 기기 확인 필요.

## 무료 3D 모델 프리뷰 확장 (2026-11-15)

- Three.js 실험실에 Quaternius CC0 모델 프리뷰 4종을 추가했다: 남성 캐주얼, 남성 캐주얼 2, 여성 캐주얼, 사슴.
- 원본 GLB는 `trebeljahr/quaternius-showcase`의 `public/glb/` 경로에서 불러온다. 해당 저장소의 `LICENSES.md`는 각 모델 팩의 원본 라이선스를 CC0-1.0으로 명시한다. 저장소 코드의 MIT 라이선스와 모델의 CC0 라이선스는 별개다.
- GLB에 애니메이션 클립이 포함된 경우 첫 번째 클립을 AnimationMixer로 자동 재생하고, 모델 교체/초기화 시 믹서를 정리한다.
- 모델 높이를 기준으로 크기를 정규화하고 화면 종횡비에 따른 카메라 거리 계산으로 전신이 보이도록 배치한다.
- 주의: GitHub 트리에서 모델 파일 경로를 확인했지만 iPhone Safari에서 실제 렌더링/애니메이션 실행은 아직 확인하지 않았다.


## 클리셰 플레이 강화 (2026-11-21) — `[[MOD:playplus]]`, `[[CSS:playplus]]` (파일 끝 별도 `<script>`)
- 웹툰 보기(`ppSet.wt`): 턴 그림을 `.pp-frame`에 넣고 비율(0.5~1.78) 선택, 대사를 칸 안 말풍선 `.pp-bb`로(끌어서 위치, 풍선−/+ 크기). 판별 컷 설정 `ppCut[게임키][턴]={h,bs,pos}`
- 선택지 스와이프(`ppSet.swipe`): 선택지를 가로 스냅 레일로, 아래 `.pp-commit`이 보이면 확정(사용자 스크롤 입력 뒤에만)
- 표정 시트(🎭): 인물마다 GPT 프로필 요청문·붙여 넣기 채우기(`ppProf`), 표정 시트 요청문(4/9/12종), 시트 사진 → 배경 제거·칸 자르기·표정 배정 → IndexedDB `pp.spr`. 「엑스트라」는 눈 안 보이게. 장면에서 시트 있는 인물은 `__ppCut`이 콘티 그림에서 빼고 표정 이미지(`panel.emo`, AI 형식에 추가)를 얹는다
- 컷 그림: 「🖌 GPT로 이 컷 그리기」/「GPT로 전체 컷 그리기」는 요청문 복사 + chatgpt.com/?q= 열기. 「그림 올리기」는 IndexedDB `pp.art`, 비율 자동
- 원고 복사: 읽기용/연출 포함(`__ppFix.manuscript`)
- 플레이 모듈 수정 3곳: 형식에 `emo`, 규칙 한 줄, `paint`에서 `__ppCut`, `render` 끝에서 `__ppDeco`. 주의: `__ctCutData`가 canvas dataset을 지우므로 턴 번호는 `.pl-turn` 순서로 센다

## 캐스팅 플레이 (2026-11-21) — 섹션 `castplay`, `[[MOD:castplay]]` (메인 스크립트 안, MOD:play 바로 뒤 — aiAsk·aiReady가 그 스크립트 안에서만 보인다)
- 장르 → 시작 소재(MOTIFDATA 후보·검색·직접 적기) → 클리셰 최대 5장(ROWS) → 주인공(등장인물 또는 직접) → 조연·엑스트라 AI 미리 생성(4/6/8명, extra 표시, 고치기·등장인물에 저장 `__castUpsert`) → 길이 → `__play.startWith`로 #play에서 진행. 초안 `cpDraft`
- 플레이 모듈 추가: `__play.startWith(o)`, PL.mode='cast'·seed·cast, 프롬프트에 [시작 소재]·[미리 만든 등장인물], 미리 만든 인물은 npcs에서 빠지지 않게
- playplus 추가: 턴마다 「📐 구도 잡기」(숏·앵글·비율·인물 2명·표정·그림 설명·자세, ★ 중요 장면, 미리보기, GPT 그리기) → `ppCut[게임][턴].pan`, `__ppCut`·`panOf`가 반영. `__ppSeedProf`가 조연 생김새를 표정 시트·그림 요청문에. extra 인물은 「엑스트라」 시트로
- 생김새 자동(2026-11-21): `window.__lookAsk({name,role,hint,genre,seed})`(castplay 모듈 안, aiAsk 사용) → {name,look,persona,speech}. 캐스팅 플레이 주인공 「✦ 생김새 알아서」, 조연 생김새 칸 ✦, 「＋ 직접 추가」는 바로 생김새까지, 주인공 설명이 비어 있으면 시작할 때 자동. 표정 시트 「✦ 생김새 알아서 짜기」

## 콘티 GPT 그림 · 캐릭터 시트 생성기 (2026-11-21)
- 콘티 구성기: 판 위 「🖌 GPT로 전체 콘티 그리기」(`ct-gptall`, 화면 글 있는 컷 30개까지)·「🎭 표정 시트」, 컷 편집기 줄 `.ct-gpt`(GPT로 이 컷 그리기·요청문만·그림 올리기/빼기). `ctGptPrompt`, 인물 생김새 `ctLook`(ppProf → 등장인물 → B.chars.look). 그림 id는 컷의 `c.art`, 이미지는 `__ppArt`(IndexedDB pp.art), `cutFill`이 canvas 위에 `.ct-artimg`로 얹는다. `pp-art-ready` 이벤트로 다시 그림
- 캐릭터 시트 생성기(섹션 `charsheet`, 도구, `[[MOD:charsheet]]` 파일 끝 별도 script): 인물(등장인물/새) → ✦ 생김새(`__lookAsk`) → 시트 7종(턴어라운드·표정·얼굴 각도·의상·포즈·컬러·한 장 모델 시트) 요청문/GPT 열기/그림 올리기. 표정 시트는 🎭(playplus)로 잘라 표정으로. 저장 `csDraft`, `csIndex{이름:{종류:art id}}`, 생김새는 `ppProf`와 공유
- 2026-11-21 저녁: 사용자가 웹툰 보기의 일정한 칸 구조를 싫어해 웹툰 보기·밀어서 선택 기본값을 끔(설정 키 ppSet2). 켜면 예전처럼 쓸 수 있다
- 2026-11-21 콘티 구성기 간소화: 기본 화면을 '장면별 보기'(장면 카드+컷 목록+장면별 GPT 프롬프트 복사/ChatGPT 열기/보기)로, 기존 컷 그림판은 '컷 그림판' 단추로 전환(localStorage ctView). 함께 볼 글·분량은 옵션으로 접음, 장면 배정표 숨김
- 2026-11-21 콘티→그림 프롬프트: 장면마다 '콘티 읽고 연출 짜기'(aiAsk가 전체 이야기·장면 흐름·컷 대사/나레이션·생김새를 읽고 setting/light/컷별 see·faces·staging·emph를 JSON으로 → B.scenePr[a]), '장면 러프 콘티 그리기'(장면 한 장에 컷을 세로로 나눈 연필 러프 프롬프트), 맨 위 전체 모음(복사/ChatGPT/모아 보기, '다음'으로 장면 순차), 장면 그림 올리기(B.sceneArt[a] → __ppArt)
- 2026-11-21 캐릭터 시트 우선 흐름: 2단계에 '🧠 AI로 캐릭터 시트 짜기'(makeSheets: 성격·말투·원함·약점·관계·생김새(한/영)·fig 플래그 → B.chars[].sheet, ppProf[이름].look=lookEn). 콘티 쓰기 프롬프트의 [등장인물]은 chLine으로 시트 전체를 넣고 말투·성격대로 쓰라고 지시. ctLook은 시트 영어 생김새 우선
- 2026-11-21 '🖌 GPT로 등장인물 시트 한번에'(#ct-chgpt): 1장 라인업 + '다음'마다 인물별 레퍼런스 시트(턴어라운드 4 + 표정 6). 인물 카드마다 '🖌 GPT 시트'(data-cg). 생김새는 sheet.lookEn 우선
- 2026-11-21 대사 배정 점검(장면별 보기 위 #sv-dckb): 규칙(화자 없음·등장인물에 없는 화자·화면에 없는 화자·무음 컷 대사·풍선 3개 초과·40자 초과·한 사람 5연속) + AI(모호한 화자·흐름상 틀린 화자·말투 불일치 → '이름: 대사' 수정안, 바꾸기 단추). 컷 목록에 화자 굵게/모호하면 빨간 ?. 콘티 쓰기 프롬프트에 화자 필수 지시
- 2026-11-21 콘티 구성기 7단계 흐름(goStep/CSTEP, localStorage ctStep, #ct-steps 단추·✓ 완료 표시, 단계 끝 ←/다음 단추):
  1 이야기 구체화(#ct-expand → 고친 뒤 바꾸기/덧붙이기/되돌리기, B.expanded)
  2 캐릭터 시트(makeSheets가 주연·조연 chars + 엑스트라·동물·사물 B.props, 🔍 시트 점검 = 규칙+AI 수정안 적용, GPT 한번에 = 라인업+인물별+엑스트라(눈 안 보이게)·동물·소품 시트)
  3 대사 배정(#ct-dlgfind: 규칙 추출 + AI 화자 추천 → B.dlg, select로 확정; cutPrompt에 [대사 배정] 블록)
  4 콘티 생성(기존 ct-write, 요약 #ct-s4sum)
  5 장면·배경(B.sceneBg[a]={place,ko,en,light,art}, AI로 짜기, GPT 배경 한번에/장면별, 배경 올리기 → 컷 프롬프트에 배경+첨부 안내)
  6 다듬기(장면별 보기·대사 배정 점검·연출 짜기·컷 그림판; ✎는 어디서든 6단계로)
  7 주요 컷(autoKey: 훅·가로/세로 큰 컷·집중선·장면 끝, c.key로 넣고 빼기 → GPT 한번에 '다음' 순차, 컷마다 그림 올리기 c.art; 장면 러프 콘티는 접어 둠)
- 2026-11-21 이야기 구체화: 미리보기 상자 없이 결과를 이야기 칸에 바로 넣음(테두리 반짝·스크롤), 진행/키 없음/오류를 단추 아래에 바로 표시, 원래대로·원래 글 아래에 남기기
- 2026-11-21 GPT 시트 그림 올리기: 인물 카드 '📥 시트 그림 넣기'(ch.sheetArt), 라인업·엑스트라·동물·사물 시트(B.sheetArts[lineup|엑스트라|동물|사물]), 눌러서 크게 보기. 7단계에 '📎 같이 첨부할 그림' 안내, 주요 컷 프롬프트에 시트 첨부 지시
- 2026-11-21 2단계 상단 '📥 GPT로 받은 시트 그림 넣기'(#ct-shfile, 여러 장): 인물이 없어도 그림마다 누구 시트(기존 인물·새 인물·라인업·엑스트라·동물·사물)인지 골라 넣기
- 2026-11-21 시트 그림 자동 자르기: __ppFix.importCharSheet(name,src,{fear}) = 배경 제거 → 줄(row) 찾기 → 줄마다 칸 찾기, 칸 많은 줄=표정(n,smile,angry,sad,shock,shy|panic → SPR/IndexedDB spr, 클리셰 플레이에도 반영), 다른 줄=전신 4(정면·3/4·옆·뒤 → ch.bodies art id). 콘티 인물 카드에 전신·표정 줄, ✂ 다시 자르기. GPT 시트 프롬프트를 '정확히 2줄, 넓은 흰 간격'으로
- 2026-11-21 6단계 컷 그림판 합성: 컷마다 장면 배경 그림(B.sceneBg[a].art) + 인물 전신(ch.bodies, 방향 face→정면/3/4/옆/뒤)·표정(클로즈업·바스트는 SPR 표정, 대사·화면 글로 감정 짐작) + 대사 풍선·나레이션을 캔버스 위에 덮어 보여 줌(.ct-col, 'GPT 배경·인물로 보기' 체크 ctCol). 컷 전체 그림(c.art)이 있으면 그게 우선
- 시트 자르기 보강: 얇은 줄(글자 라벨) 버림, 줄이 붙으면 가운데 빈 줄로 나눔, 결과가 이상하면 배경 허용치 62로 다시. 예전에 올린 시트는 2단계 열 때 한 번 자동 자르기
- 시트 따기 편집기(인물 카드의 시트 그림·'✂ 시트 따기' → .se-modal): 자동 칸 표시, 칸 이름 고르고 끌어서 네모, 배경 지우지 않기 옵션, 저장 → ch.bodies·SPR 표정(__ppFix.sheetBoxes/cropSheet/setFaces)
- 2026-11-21 6단계 '🧩 시트 점검'(#ct-shchk): 엑스트라·동물·사물(콘티에 나오는 컷 수, 무리 컷인데 엑스트라 없음 경고, 그림 유무·넣기)·배경(장면별 그림/설정 유무·넣기), AI로 빠진 것 찾기(B.props에 추가), 빠진 시트 GPT로 한번에/전부 다시(엑스트라·동물·사물·배경 '다음' 순차)
- 2026-11-21 실제 GPT 시트로 자르기 고침: 배경색=테두리에서 가장 흔한 색(모서리에 그림 닿아도), 두 줄이면 위=전신4·아래=표정6 고정, 칸이 붙어 있으면 내용 폭을 기대 칸 수로 고르게 나눔. 시트 따기 편집기에 조절 막대(위·아래 나눔 %, 전신·표정 칸 수, 칸 안쪽 여백, 배경 지우기 세기), '이 비율로 칸 나누기', 네모 옮기기·모서리 크기 바꾸기, 잘린 결과 미리보기
- 2026-11-21 시트 따기 미리보기에서 표정 칸마다 이름(감정) 고르기 — 같은 이름을 쓰는 칸과 서로 맞바꿈
- 2026-11-21 시트 그림 저장 후 새로고침하면 안 보이던 문제: 저장소(IndexedDB) 읽기 전에 그려서였음 → pp-art-ready에서 인물·단계 다시 그림, 자동 자르기는 저장소 읽은 뒤에만. 모든 GPT 시트 요청문을 '투명 배경 PNG(안 되면 순백 #FFFFFF, 그림자·그라데이션 없음)'으로
- 2026-11-21 시트 따기: 큰 그림에 배경 지운 결과를 체크무늬 위로 보여 줌(배경 지우기 세기가 바로 보임), '원본으로 보기' 체크
- 2026-11-21 콘티에서 지운 인물이 다시 생기던 문제: syncCast가 등장인물 페이지 인물을 이야기에 이름이 있으면 다시 넣었음 → B.removed[이름]로 기억해 건너뜀(시트 짜기·인물 찾기·새 인물로 직접 다시 만들면 풀림)
- 2026-11-21 시트 따기 저장 시 칸·표정 이름·조절값을 ch.slice에 남기고(시트 그림 id 같을 때만), 다시 열면 그대로 불러옴
- 2026-11-21 배경 파노라마: GPT 배경 요청문을 3:1 파노라마(지평선 45%, 좌→우 구역 다양, 인물 없음)로. 컷 그림판 합성은 파노라마에서 컷마다 다른 곳(장면 안 순서로 분산, c.bgx 저장)을 샷 크기만큼 확대(ls 100%→cu 215%), 앵글로 위아래 조정, ◀ ▶ 배경으로 옮김
- 2026-11-21 6단계 컷 구성(.ct-col + 🎛 구성 창): c.comp={bg:{x,y,z,blur}, ppl:[{nm,src:b0~b3|f:감정,x,y,s,flip}]}(없으면 compAuto), 인물 끌어 옮기기·그림 바꾸기·크기·반전·추가·빼기, '이 컷은 3D로 구성'(c.use3d) 체크 때만 3D. 'GPT로 하기'(c.gpt, 빨간 테두리) → #ct-gptq에서 표시한 컷만 구성 기반 요청문(COMPOSITION 줄) 차례대로·복사·모아 보기, '구성 그림 저장'(표시 컷 배치 PNG 한 장, 첨부용)
- 시트 요청문 표정 줄을 상반신(허리 위, 양 어깨·팔 안 잘리게)으로 — 캐릭터 시트와 🎭 표정 시트 둘 다
- 2026-11-21 '📤 시트·배경 그림과 같이 GPT로 보내기'(6단계 GPT로 하기 칸·7단계 주요 컷): 컷에 나오는 인물 시트·장면 배경·라인업(+6단계는 컷별 구성 그림)을 모아, 폰은 navigator.share(files+text)로 공유 창(ChatGPT 앱 선택), 안 되면 이름 붙인 참고 그림 한 장(gpt-참고그림.png) 저장 + 요청문 복사 + ChatGPT 열기
- 2026-11-21 GPT로 하기 요청문에 CAMERA & FRAMING(비율·샷·앵글·렌즈 느낌·배경 부분/흐림·인물별 방향/위치/앞뒤/잘리는 곳/크기·두 인물 관계·말풍선 빈자리·연출 메모 c.cnote). 6단계 목록에 컷마다 한국어 배치·구도 요약 + 연출 메모 칸 + 🎛, 구성 창에도 구도 요약
- 2026-11-21 8단계 완성·영상(#ct-s8): ① 완성 콘티 — 컷을 장면 순서로 세로 한 장(폭 800, 장면 바뀜·긴 여백 간격), 컷 그림 우선순위 c.art → 시트 합성(compPng) → 그림판 캔버스(+화면 글), 대사 풍선·나레이션 그린 판과 없는 판 2장(폰은 공유, 아니면 저장), B.exported ② 애니메이션 — cutSec(샷 크기·대사 글자/6.5·나레이션·훅)으로 컷 시간, 15초 넘음·장면 바뀜·6컷·대사 5줄·110자·큰 움직임 3번째면 다음 클립으로 끊고, 모자라면 비율대로 늘려 딱 15초. 클립마다 시간표(시간·컷·화면·대사) + 영어 프롬프트(TIMELINE, 카메라 움직임, 한국어 음성 립싱크, 자막 없음), 복사·시트와 같이 보내기
- 2026-11-21 애니메이션은 Grok Imagine용으로: 클립 요청문을 채팅식 '다음' 없이 클립 하나씩(15초, 샷별 [시간] 카메라·화면·한국어 대사 립싱크, 자막 없음). '📤 Grok으로'=시작 프레임(첫 컷)+키프레임 시트(클립 모든 컷을 시간 붙여 2열)+인물 시트 ≤2+요청문(폰 공유/저장+grok.com/imagine 열기). '📦 전체 클립 한번에'=모든 클립 시작 프레임·키프레임 시트 + grok-prompts.txt
- 2026-11-21 8단계 '✏ 최종 편집'(#ct-fx): 컷을 일렬로(말풍선 없는 컷 그림) 놓고 그 위에 말풍선·나레이션(DOM)을 끌어 배치(c.bp[i], c.np — 컷 기준 %, 컷 밖 간격에도), 컷 아래 ⇕로 높이(c.fr), 컷마다 앞 간격(c.gpx), 말풍선 크기(B.fz), 자동 위치로/컷 크기 원래대로. 완성 콘티는 이 값으로: 컷을 일렬로 그린 뒤 말풍선을 맨 위에 얹음(대사 없는 판은 컷만)
- 2026-11-21 프롬프트 나열 복사: 2단계 '📦 모든 시트 프롬프트 한 번에'(라인업→인물→엑스트라·동물·사물→배경 파노라마; 한 덩어리 / '📋 하나씩 나열해서 복사' 카드마다 복사·전부 이어서 복사), '👥🐾📦 엑스트라·동물·사물 프롬프트'(고른 것만·종류별, 콘티 속 쓰임 포함, AI로 찾기), 6단계 GPT로 하기 '📋 컷마다 나열해서 복사'
- 2026-11-21 Grok 요청문 다시: 클립 하나씩, 컷마다 따로 그림(clipK-shotN, 최종 컷 우선 c.art) + SHOT마다 [시간]·카메라 움직임·Composition(구도: 샷·앵글·렌즈·배경 부분·인물 방향/위치/잘림/크기·관계·연출 메모)·Situation(화면 + AI 연출 see/staging/faces/emph)·Audio(한국어 대사·나레이션). 키프레임 합친 시트·전체 한번에는 뺌, '📋 클립마다 나열해서 복사'
- 2026-11-21 모든 시트 요청문 맨 앞에 '⚠ OUTPUT: PNG, 완전 투명 배경(바닥·그림자 없음) 컷아웃 시트' 문장(캐릭터 시트·라인업·엑스트라·동물·사물·🎭 표정 시트·캐릭터 시트 생성기), 'white gaps'→'empty gaps'. 배경 파노라마·컷 그림은 투명 아님
- 2026-11-21 GPT 여러 장 보내기 방식 전역 선택(단계 줄 위 '한 번에 모두'(기본)/'한 장씩(다음)', localStorage gptMode): 모든 묶음 요청문 머리말을 gptHead()로. 보기 칸 글은 직접 고친 때만(dataset.dirty) 보내기에 씀
- 2026-11-21 그록 음성 일본어: '🇯🇵 대사 일본어로 옮기기(AI)'(대사·나레이션 → c.ja[i], c.narJa, 이름 가타카나 B.jaNames), 그록 요청문은 일본어 애니 성우 연기(안 옮긴 줄은 그록이 옮겨 말하게). 자막: 일본어/한글 대사 모음 복사(클립·시간별), .srt 저장(클립마다 15초씩 이어 붙인 시간). 시간표에 일본어 줄 표시
- 2026-11-21 컷 그리기 묶음(GPT로 하기·주요 컷·장면 러프)은 늘 한 장씩('다음'), 전역 '한 번에 모두'는 시트에만
- 2026-11-21 컷 구성 창 배경 고르기(c.comp.bgSrc): 이 장면 배경(자동)·다른 장면 배경·이 컷만 올린 그림(art:id + 설명 bgTxt)·배경 없음. bgPick(c)로 합성·완성 콘티·요청문(구도 줄·배경 줄)·첨부 목록에 반영
- 2026-11-22 장면 단위 배경 설정(sceneBgCtl): 5단계·6단계 장면 카드에 '이 장면 배경 / ○○ 배경 같이 쓰기(B.sceneBg[a].use) / 배경 없음(none)' + 📥 올리기 + 미리보기. bgPick이 use·none을 따라감 → 그 장면 컷 전부(합성·완성 콘티·요청문·첨부)에 적용, 컷 구성 창 선택이 있으면 그게 우선
- 2026-11-22 6단계 GPT로 하기·7단계 주요 컷에 '5컷씩 복사'(묶음 버튼, part k of m) — 묶음 안 5컷은 한 번에 동시에 그려 달라고(gptHead('all')), 그 밖 컷 묶음은 한 장씩
- 2026-11-22 배경 사라짐 대응: 그림은 IndexedDB(브라우저·기기별, 드라이브 동기화 안 됨). 단계 줄 아래 경고(#ct-stwarn) — 저장소 못 씀/올린 그림이 이 브라우저에 없음(배경·시트·컷 수). navigator.storage.persist() 요청. 장면 배경을 장면 시작 컷 번호(a)로만 찾던 것 → 이름(nm)·장소로도 찾음(sbgFind), 저장할 때 nm 기록
- 2026-11-22 그록 요청문에는 일본어 대사만(한국어 대사·번역 지시 안 넣음). 클립 복사·Grok으로·나열 복사 누르면 안 옮긴 대사가 있으면 먼저 AI로 일본어 번역(withJa) 후 만듦
- 2026-11-22 그록 음성 언어 선택(B.vLang ja 기본/ko): 한국어면 한국어 대사·나레이션 그대로, 일본어면 일본어만(자동 번역)
- 2026-11-22 그록 Audio 줄 정리: 대사 | 나레이션(화면 밖, 차분하게) | 효과음(sfxOf: 화면 글의 따옴표 의성어 + 바람·발소리·검 뽑기 등 낱말) — 없으면 'ambient sound only'
- 2026-11-22 그림 5장 한도: 그록 클립은 최대 5컷(=5장)으로 끊음, GPT로 같이 보내는 그림도 5장 넘으면 앞 4장 + 나머지를 한 장으로 합침(cap5)
- 2026-11-22 6단계 '🧠 AI로 컷 추가'(#ct-aiadd, 장면 카드 '＋ 이 장면 끝에 AI로 컷 추가'): 위치(N번 뒤/맨 앞)·컷 수(0~20, 0=AI)·대강 쓴 내용(빠른 단추: 리액션·회상·여운·액션·전환·훅) → 이야기·캐릭터 시트·엑스트라·장면 배경·앞 8컷·뒤 3컷을 읽고 번호|구도|인물|화면|대사|나레이션 줄로, 대사는 문맥·말투로 화자 배정 → insertCuts(장면 범위 밀림·되돌리기)
- 2026-11-22 콘티 구성기 다듬기(디테일): 단계마다 지금 보이는 단계만 그림(renderSteps 성능), 단계 줄 한 줄 가로 스크롤·현재 단계 가운데로, 단계 바꾸면 상태 글 지움, 'GPT 한 번에/한 장씩' 선택은 2·5단계 안으로(.ct-gmh). 인물 카드 정리(이름 먼저, 시트 그림 있으면 3D 미리보기 대신 시트·전신·표정, 버튼 줄 + '더 보기'에 등장인물 페이지·지우기, 넓은 한 줄 카드), ✎ 고치기에서 캐릭터 시트 글(성격·말투·원함·약점·관계·생김새·영어 생김새) 직접 수정, 이름 바꾸면 대사 '이름:'·인물 위치·구성·대사 배정·일본어 이름·표정까지 같이 바꿈. 5단계 배경 줄 중복(작은 그림·올리기) 정리. 6단계: 시트 점검 접기(확인할 것 수), GPT로 하기 0컷이면 한 줄, 장면 카드 그림 버튼은 '이 장면 그림 프롬프트'로 접기, 컷 목록에 나레이션 표시, 합성 컷에 🎥 숨김, 나레이션 위/아래 자리 따름(위면 말풍선 아래로), 컷 인물 중 시트 없는 사람이 있으면 자동 합성 안 하고 3D 유지. 7단계 그림 없는 주요 컷은 합성 미리보기, 5컷 묶음은 6컷 이상일 때만. 8단계 시간표를 줄 형식으로(폰에서 안 잘림), 완성 콘티의 3D 대체 컷은 말풍선·이름표 없이 새로 그림. 일본어 번역 키 없으면 빠진 줄 알리고 진행
- 2026-11-22 6단계 '🗂 장면 정리'(#ct-sorg, 흐름 점검 줄의 장면 단추 옆 + 장면 ⋯ 메뉴 '장면 정리'): 컷 번호 칩을 골라(여러 개) 다른 장면으로 보내기(앞→뒤면 그 장면 맨 앞, 뒤→앞이면 맨 끝), 장면 추가(컷 수 1~12)·고른 컷부터 나누기·다음과 합치기·삭제(두 번 눌러야)·▲▼ 순서 바꾸기(컷도 같이 이동)·＋컷/－컷. soModel/soApply가 컷을 다시 잇고 번호·장면(flow/plan/sk/band 중 쓰는 쪽)·구간·sceneBg/scenePr/sceneArt(시작 컷 번호 열쇠)를 옮김, 흐름 점검 AI 항목은 비움. 모두 snapUndo로 되돌리기
- 2026-11-22 2단계 '🧪 연재용 시트(머리·몸 따로) — 테스트'(#ct-serial, renderSerial): 인물 선택 → ①머리 다각도 5×6(좌우 돌림×위아래+뒤통수 줄) ②몸통 다각도 5×3(돌림×시점 높이, 머리 없이 목 아래, 목 자리 고정) ③두 시트를 첨부해 전신 여러 각도(기본: 정면·3/4·옆·뒤·로우·하이앵글, 입력으로 바꿈) 조립. 단계마다 GPT로(요청문 복사+열기, 기존 시트 있으면 같이 첨부)·요청문 복사·보기·그린 그림 넣기/빼기. ch.serial{head,body,out}에 저장, 기존 GPT 시트·시트 따기·컷 합성과 분리(참고용)
- 2026-11-22 컷 구성(🎛) 필터: 층(배경·인물)마다 밝기·대비·채도·색조·투명도(+인물 흐림, 배경 흐림은 기존), 인물 ◀뒤로/앞으로▶ 순서(cp.zo=1이면 순서가 앞뒤 기준), 컷 전체 색감(분위기 7종: 석양·밤·회상·공포·흑백·창백·선명 + 밝기·대비·채도·색조 + 색 입히기 + 비네트). cp.bg.f / p.f / cp.all. 미리보기(renderComp, .ct-collay/.ct-coltint/.ct-colvig)와 GPT 첨부용 PNG(compPng, ctx.filter·multiply)에 같이 적용, 요청문(compDesc)에 'look:'·Layering·Overall color grading 줄 추가
- 2026-11-22 새 페이지 '에셋 모음'(#assets, 도구 묶음; 모듈 [[MOD:assets]]): 배경·사물·기타 그림을 모아 두고(localStorage assetLib + IndexedDB art, 이 브라우저에만) ✎ 선따기(윤곽선=Sobel / 스케치=적응 임계, 민감도·단순화·선 굵기·선 색·바탕 투명/흰색/원본 연하게)·배경 지우기(__ppFix.removeBg)로 선화·컷아웃 PNG를 만들어 저장, 카드별 PNG 내려받기와 목록 ZIP(압축 없는 ZIP 직접 작성, 종류 폴더별), 콘티 구성기 장면 배경으로 쓰기(window.__ctScenes/__ctSetBg), 콘티 구성기의 장면 배경·사물 시트 가져오기. 콘티 5단계에 링크
- 2026-11-22 선따기 '선 양 자동 조절'(기본 켬): 그림마다 윤곽 세기 분포의 상위 N%(선 양 슬라이더, 기본 11%)를 선으로 잡아 알아서 맞춤. 끄면 예전 민감도 슬라이더.
- 2026-11-22 에셋 모음 '📦 기본 에셋 팩'(assets/pack/index.json + bg/ obj/, 출처·라이선스는 assets/pack/CREDITS.md와 카드 '출처'): 배경 119장(위키미디어 커먼즈 CC0·퍼블릭 도메인 사진, 교실·복도·카페·지하철·골목·해변·성·한옥 등)과 사물 109장(Openclipart CC0) 각각 원본(축소)+선화 PNG. 종류·검색 필터(영어 태그도 검색), 내 에셋에 담기, PNG 내려받기, 목록 ZIP(출처 txt 포함). 사진을 받아 선화로 바꾼 도구는 /tmp 스크립트(저장소 밖) — 다시 만들려면 위키미디어 API(haslicense:unrestricted)+Sobel 상위 12%.
- 2026-11-22 에셋 모음 분류: 기본 팩 항목에 cat(배경: 학교·실내·도시·거리·교통·자연·야외·판타지·옛 건물 / 사물: 가구·집·가전·조명·식기·음식·패션·소지품·무기·판타지·탈것·거리 사물·동물·기타) 추가, 종류 칩 아래 '분류' 칩(팩·내 에셋 모두 적용), '지금 목록 전부 내 에셋에 담기'(이미 담은 건 건너뜀, item.pk). 내 에셋 카드에 분류 표시
- 2026-11-22 연재 시트 '4. 자동 조립기'(asmOpen/asSplit/asAssemble, 2단계 🧪 연재용 시트): 머리 5×6·몸통 5×3 시트를 배경 지우기(__ppFix.removeBg, 세기 슬라이더)→열·행 투영으로 칸 자동 찾기(못 찾으면 균등 나누기, 열·행 수·여백·가로/세로 이동 조절, 칸 상자 미리보기)→같은 돌림·시점 높이끼리 짝지어(정면·3/4·옆·3/4뒤·뒤, 왼쪽은 몸통 좌우 반전, 올려보기=머리 위줄↔몸통 아래시점 / 내려보기=반대) 목 자리(몸통 윗면 중앙↔머리 아랫면 중앙)에서 붙임. 머리 크기·가로/위아래 맞춤·목 겹침·머리 위/아래 조절, 조립 시트 PNG/칸별 PNG 받기, 연재 시트 3번 자리에 저장(ch.serial.out, 설정은 ch.serial.cfg). 하체는 시트에 없어 상반신까지 조립
- 2026-11-22 조립기 개선: '머리 골라 몸통 나열' 모드(기본) — 머리 시트에서 쓸 칸을 눌러 고르면(파란 칸) 그 머리를 몸통 시트 15칸(좌우 반전 포함 시 30칸)마다 붙여 나열, 쓸 몸통을 눌러 담으면(✓) 담은 것만 조립 시트/칸별 PNG·저장. '각도 자동 짝짓기'는 두 번째 모드. 머리 목 자리는 얼굴 아래 폭이 가장 좁은 줄(asNeck)로 찾아 몸통 목 윗면에 맞춤(목 깊이 슬라이더). 화질: 연재 시트 업로드는 serStore로 원본 그대로(2600px 넘거나 7MB 넘을 때만 PNG로 줄임) 저장, 조립기 작업 해상도 2600px
- 2026-11-22 조립기 순서 정리: 열 때 머리를 고르지 않은 상태(cfg.sel=null) → ①머리 30칸을 그림 버튼으로 나열(누르면 파란 테두리) ②그 머리를 붙인 몸통 나열 ③담은 것. 미리보기 캔버스를 devicePixelRatio 배로 그려 폰에서 안 깨지게(asThumb), 시트 미리보기 1040px
- 2026-11-22 조립기 배치·화질: 순서 ①머리 고르기 → '조절'(머리 크기·가로/위아래·목 깊이·내보낼 크기·머리 위/아래, 스크롤해도 위에 붙음 sticky) → ②몸통 나열 → ③담은 것. 칸 나누기 조절은 맨 아래 접기. 배경 지우기 기본 세기 34→18(흰 줄무늬·밝은 피부가 안 날아가게, 예전 저장값 34도 18로). 내보낼 크기 1~3배(기본 2배, 부드럽게 키움). 예전 방식(x… id, 1100px JPEG)으로 올린 시트면 다시 올리라고 경고, 몸통 한 칸이 380px 미만이면 시트를 줄별로 나눠 그려 달라고 안내. GPT 시트 요청문에 '가장 큰 크기, 칸을 꽉 채우게' 추가
- 2026-11-23 조립기: 안 맞는 조합 미리 빼기(asFit — 머리 열(돌림)→몸통 열: 정면→정면, 3/4→3/4, 옆→옆, 뒤통수 줄→3/4뒤·뒤 / 머리 행(기울기)→몸통 행: 든 머리→아래에서, 수평→눈높이, 숙인 머리→위에서; ★추천 먼저, 방향 있는 몸통은 원본·↔반전 둘 다, '안 맞는 것도 다 보기'로 해제; 시트가 5×6·5×3이 아니면 거르지 않음). 담은 칸을 누르면 터치 위치 조절 창(asEdBox): 머리를 끌어 옮기고 두 손가락 벌려 크기, 머리 －/＋·◀▲▼▶·되돌리기·이 칸 PNG·빼기. 칸별 오프셋은 picks[].ox/oy(몸통 폭 %)·ks(배율)에 저장, 조립 시트·저장에도 반영
- 2026-11-23 웹툰 연재 시트 본격 사용: 조립기 '💾 저장하고 콘티에 쓰기'(asRegister)가 머리 30칸(ch.serial.heads{'행.열':id})과 담은 전신(ch.serial.figs[{id,hr,hc,br,bc}])을 따로 PNG 저장. 컷 구성 소스에 'h:행.열'(연재 얼굴)·'s:번호'(연재 전신) 추가(srcUrl/srcOpts/viewOf/cropOf). compAuto: 클로즈업(cu/bs/ecu)은 wp.face·c.ang에 맞는 머리 각도(serHeadKey: 왼/왼45/정면/오른45/오른 → 열 0~4, 앙각 → 올려봄 행1, 부감 → 숙임 행3, 뒤 → 5.2; 없으면 가까운 칸 serHeadNear), 단 정면·보통 앵글이고 표정 얼굴이 있으면 표정 얼굴 우선. 그 밖의 컷은 serFigPick(방향 열 일치 + 시점 행 + 왼/오른 방향, 다르면 뒤집기)로 서 있는 전신. 본판 시트밖에 없는 인물은 예전대로. GPT 첨부(refImgs)에 연재 머리 시트·조립 시트 추가. 2단계 박스 이름 '🧩 웹툰 연재 시트', '콘티 컷 구성에 자동으로 쓰기'(B.serUse=false로 끔), '이 인물 컷 구성 다시 맞추기'(직접 고친 c.comp 지움, 되돌리기 가능)
- 2026-11-23 조립기 머리 크기: 기본 62→40, 슬라이더 범위 35~140 → 15~100. 예전 기본값 62로 저장된 건 40으로, 45 이하로 줄여 쓰던 값은 한 번만 0.8배(cfg.kv=2 표시)
- 2026-11-23 연재 시트 3장 체계: ①머리 각도(5×6) ②표정 시트(새, 5×6: 수평 5각도 × 무표정·미소·화남·슬픔·놀람·당황/부끄 SER_EMO, 요청문 serEmo, 머리 시트 첨부) ③몸통(5×3), ④조립 전신 GPT ⑤자동 조립기. 표정 시트는 올리면 serEmoSlice가 바로 칸을 따서 ch.serial.emo{'표정.열':id} 등록(원본 시트 id는 ch.serial.esh, 배경 지우기 세기 슬라이더·다시 따기, 칸 70% 미만이면 균등 나누기). 소스 'e:표정.열'. compAuto 클로즈업: 컷 표정(emoOfCut→serEmoKey로 6종에 맞춤)·얼굴 방향 열의 표정 칸 우선(무표정이고 부감·앙각이면 머리 각도 칸). 클래스 이름 .se-emo는 시트 따기와 겹쳐 .ser-emo로
- 2026-11-23 연재 시트를 콘티 2.5단계로 분리(STEPS에 [2.5,'연재 시트'], .ct-step[data-st="2.5"], 이전/다음 버튼은 STEPS 순서 기준, stepDone(2.5)=표정·전신 등록). 칸 따기 개선(asSplit, 머리·몸통·표정 공통): 균등 나누기일 때 경계 ±18% 안에서 그림이 가장 적게 걸치는 선으로 자름(colCut/rowCut), 칸 안에서 가장 큰 덩어리와 그 근처 조각만 남기고 옆 칸에서 넘어온 조각은 지움(asClean). 표정 시트: 칸을 눌러 범위 고치기(ch.serial.eov{'행.열':[왼,위,오른,아래 %]}, 놓을 때 다시 따기), '균등 나누기' 체크(ch.serial.eeven)
- 2026-11-23 연재 시트 → 일반 시트 대체 규칙 정리: 연재 시트 없는 인물은 예전대로 일반 시트(전신·표정 얼굴). 연재 시트가 있어도 클로즈업에서 딱 맞는 각도 칸이 없고 일반 표정 얼굴이 있으면 일반 얼굴, 서 있는 컷에서 방향이 다른 전신밖에 없고(weak) 일반 전신이 있으면 일반 전신
- 2026-11-23 4단계 이어서 쓰기·저장 안내: #ct-resume을 실패 때만이 아니라 늘 계산(resumeAt: 쓴 컷 사이·뒤의 첫 빈 컷, 새로고침 뒤에도) '▶ 이어서 쓰기 (N번 컷부터)'로 표시. #ct-s4save(s4Bar): 몇 컷 썼는지, 자동 저장 위치(이 브라우저 contiBoard), 콘티 저장소 연결 여부, '콘티 저장소에 저장'(이름 묻기)/'새 이름으로 따로 저장'/'저장소 열기'/'백업 파일 받기'(bkDump, 그림 제외). stLinkPaint·setBusy(false)·renderS4에서 갱신
- 2026-11-23 콘티 저장소 항상 자동 저장: save()가 sid 없어도 stTouch를 부르고, 쓴 컷이 있는 판(boardHasWork)은 2초 뒤 저장소에 자동으로 넣음(이야기 첫머리 이름, auto=1). 저장소에서 지운 콘티는 B.stOff=1로 다시 넣지 않음(직접 저장하면 해제). 4단계 '✎ 이름 바꾸기'

## 그림 AI 고르기(ChatGPT / Gemini) · 캐릭터 모티브 색인 AI 그림 (2026-11-28) — `[[MOD:imgai]]` (메인 스크립트 안, `CHAR_OUT.push(cstOutHTML…)` 바로 뒤)
- 위쪽 바 🖌 단추(`#img-ai`, `data-imgai="tog"`)와 콘티 단계 줄의 「그림 AI ChatGPT / Gemini」 칩(`imgAIChips`, stepNav의 `.ct-gmh`)으로 고른다. localStorage `imgAI`('gpt' 기본 / 'gm')
- ChatGPT를 열던 17곳은 모두 `imgAIOpen(미리 채울 글)`로 바꿨다. Gemini는 주소로 글을 미리 채울 수 없어 `gemini.google.com/app`만 연다(요청문은 부르는 쪽이 이미 복사). 사진이 있는 요청(`sendGpt0`)은 폰 공유 창 → Gemini 앱을 고르면 사진+요청문이 같이 간다. 공유가 안 되는 PC에선 참고 그림 한 장 저장(gemini-참고그림.png) + 요청문 복사
- Gemini를 고르면 단추·상태 글(`button, summary, label, option, legend, [id*=stat], .ct-gm`)의 「GPT」「ChatGPT」를 「Gemini」로 바꿔 보인다(MutationObserver, 원래 글은 WeakMap → ChatGPT로 돌리면 되돌림). textarea·pre·`[data-imgai]`·`.noimgrel`은 건드리지 않는다. 요청문 본문은 바꾸지 않는다
- 캐릭터 모티브 색인: 뽑기 결과 아래(`CHAR_OUT`) 「🎨 AI 그림」 — 뽑힌 외모·성격·결핍으로 캐릭터 시트(전신 정면·3/4·얼굴) 요청문. 색인 「▸」 펼침 줄(`CHAR_DETAIL`) — 그 모티브를 보여 주는 한 컷 요청문. 기존 작품 예시는 "베끼지 말 것"으로만 넣는다
- 「덧붙일 설명」(localStorage `iaNote`)이 요청문에 들어간다. 「받은 그림 넣기」는 1280px로 줄여 IndexedDB(`__ppArt`, id `ia_<hash>`)에, 키→id는 localStorage `iaImgs`(`combo|외모들/성격들/결핍들`, `motif|이름`). 기기별, 드라이브 동기화 안 됨
- 시험: jsdom 16항목(전환·주소·요청문·글자 바꾸기·textarea 보존·색인 상자) 통과. 실제 폰 공유 창에서 Gemini 앱으로 보내기는 아직 확인 안 함

## 제미나이 호출 점검·개선 (2026-11-28) — `aiCall`·`gmThink`·`ormPickRec`
- 점검: 37개 페이지를 데스크톱·폰 폭(375px)에서 열어 스크립트 오류·가로 넘침 없음, 중복 id 없음, 에셋 팩 456장 빠짐 없음. `#imageconti`는 콘티의 가상 주소라 정상
- 고친 문제 ① 모델 추천이 이름에 flash/flash-lite/pro가 있는 것만 골라 4세대(gemini-4-hydrogen·carbon…)가 추천에 안 나왔다 → Hydrogen·Carbon 추천 추가. 3세대 이상이 있으면 2.x는 추천에서 뺀다(전체 목록엔 남음). 기본값 `GM_DEFAULT='gemini-3.5-flash-lite'`(옛 'gemini-2.5-flash')
- ② 모든 요청에 temperature를 보냈다 → 3.x 이후 모델에는 보내지 않는다(4세대·3.6+는 무시하고 경고, 3.x는 기본값 1.0에서 벗어나면 반복·품질 저하). 2.x는 예전대로
- ③ 생각 설정이 2.5 전용이라 4세대가 기본값(high)으로 돌아 느리고 한도를 많이 썼다 → `gmThink(id, opts, maxTok)`: 3.x 이후 `thinkingConfig.thinkingLevel` — JSON·짧은 답(≤700) low, 긴 글 medium, Lite는 low. `opts.think`로 직접. 거부(400 thinking)면 빼고 다시. 생각 토큰도 출력 한도에 들어가므로 maxOutputTokens 여유를 low +3000 / medium +6000으로
- ④ 「JSON만」 달라는 요청 30곳 가까이가 JSON 모드 없이 글로 받아 정규식으로 잘라 읽었다 → aiCall이 system/user에 「JSON만」이 있으면 `responseMimeType: application/json` 자동(opts.json:false로 끔). `opts.schema` 주면 `responseJsonSchema`, 거부(400 schema)면 빼고 다시
- 무거운 계열 `GM_HEAVY=/pro|carbon|neon|hydrogen|argon/`은 한도·붐빔 때 대신 부르기(aiAlt·ormFallback)에서 뺀다. 검토용 strongModel은 Pro 또는 Carbon
- 글·대사 작법 `KO_CRAFT`(번역투·상투구 피하기, 감정은 행동·감각으로) · `KO_DLG`(인물마다 말투 구분, 속뜻, 설명 대사 금지, 존댓말·반말 일관)를 WSYS(웹소설)·CSYS/CSYS_M(콘티)·SGSYS(대사·나레이션 추천)에 붙였다. novelRule에 「장면마다 원하는 것·막는 것, 장면 끝의 변화」
- 시험: 가짜 제미나이(jsdom)로 요청 본문 확인 11항목 통과(temperature 없음, JSON 모드, thinkingLevel, 2.5 예전대로, 생각 거부 재시도, limit 0 → 가벼운 모델 대신)

## 기본 에셋 팩 → 블렌더 3D 배경으로 교체 (2026-11-28)
- 사용자 요청으로 예전 팩(위키미디어 사진 배경 119장·Openclipart 사물 109장, `assets/pack/bg`·`obj`)을 모두 지웠다. 깃 기록에만 남아 있다. 다시 넣지 않는다.
- 새 팩: 블렌더로 만든 교실 5장(정면·45도·창가 쪽·교탁에서 본 뒤쪽·위에서 본 배치). 선화 `bg/3d-classroom-<각도>_l.png`(8비트 회색, Freestyle 선) + 원본 `_o.jpg`(같은 각도 색 버전). license `직접 제작`, page는 GLB 경로. 사전 코드(`[[MOD:assets]]` packHTML)는 안내 문구만 바꿨다.
- 원본: `assets/3d/classroom/` — `build_classroom.py`(모델 만들고 .blend·GLB 저장), `render_classroom.py`(5각도 × 선화/색 렌더), `pack_classroom.py`(팩 파일·index.json 생성). 실행: `blender -b --factory-startup -P build_classroom.py -- <출력폴더>` 순서로.
- `classroom.glb`(약 470KB, 삼각형 6.6천, 재질 11개, 한 메시로 합침): 3D 콘티 `d3Set('class')`와 같은 배치(칠판 벽 three z=-3.6, 창가 x=+4.2, 원점 둘레 비움). 뒷벽·사물함·복도 벽·천장은 렌더 전용(`RenderOnly` 컬렉션)이라 GLB에 없다 — 궤도 카메라를 가리지 않게. 아직 3D 콘티에 연결하지 않았다.

## 요금 원칙 (2026-11-28, 사용자 결정) — 최신(4세대) 모델은 자동으로 쓰지 않는다
- 사용자는 **요금 때문에 일부러 최신 모델을 쓰지 않는다.** 4세대(gemini-4-hydrogen·carbon·neon 등)는 추천 목록에 넣지 않고(전체 목록에서 직접 고를 수만 있음), 어떤 자동 선택(기본값·검토용 strongModel·한도 때 대신 부르기 aiAlt·ormFallback)에도 쓰지 않는다
- 위 「제미나이 호출 점검·개선」 항목 중 ①의 「Hydrogen·Carbon 추천 추가」「2.x 추천에서 빼기」와 strongModel의 Carbon은 **되돌렸다**. strongModel은 다시 Pro만
- Lite 모델은 생각 설정을 보내지 않는다(기본 minimal이 가장 쌈). 생각 토큰도 출력 요금이다
- 남겨 둔 것(요금이 줄거나 같음): 3.x 이후 temperature 안 보냄, JSON·짧은 일 thinkingLevel low, 「JSON만」 자동 JSON 모드, 무거운 계열(GM_HEAVY) 자동 대체 금지

## 원근·왜곡 지시 (2026-11-28) — `[[MOD:persp]]` `perspBlock(c)` (compDesc 바로 앞)
- 문제: 샷·앵글·렌즈를 낱말(「low angle」「wide lens」)로만 줘서 GPT·Gemini 그림이 평면적이었다
- 그림 요청문(콘티 「GPT로 하기」·주요 컷 `ctKeyPrompt`, 전체 콘티·컷 편집기 `ctGptPrompt`, 클리셰 플레이 `cutPrompt`)에 「PERSPECTIVE & DEPTH」 블록을 넣는다: 렌즈 mm(광각 24 / 표준 35-50 / 망원 85-135), 카메라 높이·기울기와 3점 투시(앙각은 위로, 부감은 아래로 모이는 소실점), 눈높이 지평선 + 2점 투시, 더치 회전 각도, OTS 앞어깨·POV 손, 깊이 3층(앞 물체가 프레임 가장자리를 가림·중간 인물·멀어지는 배경), 움직이는 팔·주먹·발 단축법, 클로즈업도 3/4 각도 + 얕은 심도, 「무대처럼 일렬로 세우지 말 것」
- 렌즈: 작가가 구도(🎛)를 직접 잡은 컷만 배경 확대값(bg.z)으로, 아니면 샷 종류로. 앙각·부감은 보통에서도 광각
- 세기 localStorage `perspFx`: 0 끔 · 1 약 · 2 보통(기본) · 3 강(초광각 16-20mm 왜곡, 더치 25-30도, 앙각/부감 과장). 콘티 단계 줄 「원근·왜곡」 칩(`data-persp`)

## 3D 콘티 교실 = 블렌더 GLB (2026-11-28)
- `d3Set` 앞에 `D3_GLB`(세트 열쇠 → GLB 경로, 지금은 `class`만)·`d3Glb`·`d3GlbParse`·`d3GlbMat`·`d3GlbPut`. 처음 쓸 때 `fetch`로 받아 GLB를 직접 읽는다(GLTFLoader 안 씀, 노드 translation·scale만 적용). 받는 동안·실패면 원래 상자 세트, 받으면 `d3RedrawAll`.
- 재질은 GLB 재질 이름(M_Floor·Wall·Trim·Wood·Dark·Glass·Paper·Chalk·Curtain·Board·Metal)으로 `D3.M` 툰 재질에 맞춘다(Board·Metal은 `D3.M.glb`에 한 번 만듦). 외곽선은 부분마다 `EdgesGeometry(30°)` 한 번. 좌우 뒤집기(mir)는 `scale.x`. GLB 바깥 바닥은 큰 `d3Floor`(y -0.012)로 잇는다.
- 다른 세트를 블렌더로 만들면 `assets/3d/<이름>/`에 GLB를 두고 `D3_GLB`에 한 줄 더한다. 배치는 기존 상자 세트와 같은 좌표(인물 원점, 카메라 +z, 블렌더 y = three -z).

## 완성 콘티 파트로 나눠 만들기 (2026-11-28) — `[[MOD:strip-parts]]` (exportStrips 자리)
- 원인: 8단계 완성 콘티가 모든 컷을 세로 한 장(컷 100개면 7만 px)에 한꺼번에 그려 그림판 한도·메모리를 넘었다.
- `spPlan`: 높이 `SP_MAXH`(12000px) 이하 파트로 나누고, 반을 넘겼으면 장면이 바뀌는 곳에서 끊는다. `spRender`: 컷을 하나씩 그리고 바로 비운 뒤 대사 없는 판 → 같은 판에 말풍선 → 대사 있는 판(PNG 2장).
- `SP.cache`(이 탭에서만, 파트 열쇠 = fz + 파트 컷 JSON 해시): 멈춤(`data-spx=stop`)·실패 뒤 「이어서 만들기」는 남은 파트부터, 파트별 「다시」·「대사 있음/없음 ⬇」, 「ZIP으로 받기」(대사있음/·대사없음/ 폴더). 한 파트면 예전처럼 두 장 공유·저장, 여러 파트면 다 끝나면 ZIP. 파일 이름 `콘티-대사있음-01.png`.
- 시험(로컬): 90컷 → 7파트, 중간 멈춤 6/7 → 이어서 7/7, ZIP 14장(23MB), 파트 800×8080 등.

## 최종 편집 말풍선·글자 자유 편집 (2026-11-28) — `[[MOD:bubble-edit]]` (fxBubbles~drawFx 자리)
- 그리기 하나로: `bubLayout`·`bubDraw`가 편집 화면(컷마다 위 60%·아래 60% 넓은 덮개 캔버스 `.fx-ov`, 가상 폭 800)과 완성 콘티(`drawFx`→`spRender`)를 같이 그린다. 예전 DOM 풍선(`.fx-b`)은 안 쓴다.
- 컷 값: `bp[i]`(자리, 예전 그대로) + `bs[i]`={sh 모양 11종(oval 타원(대사 기본)·round 동그라미·soft 둥근 네모·normal 알약·shout·think·whisper·tremble·phone·narr·none), sk 손그림 선(타원·동그라미·둥근 네모는 기본 켬, bubSeed로 늘 같은 흔들림), sd 그림자, fs 글자 배율, w 폭 %(0 자동), tail auto·none·{x,y}, b 굵게, v 세로쓰기, al 정렬, t 바꾼 글(줄바꿈), hide}. 나레이션 `np`·`ns`. 효과음·자유 글자 `fxt`=[{t,x,y,fs,rot,col,ol}]. 모두 컷 기준 %. 바꾼 글(t)은 그림에만 쓰고 c.line(대사·그록 요청문)은 그대로.
- 편집: 눌러 고르면 아래 편집 상자(`#fx-pan`, sticky·40vh) — 글, 모양, 글자 크기, 폭, 굵게, 세로쓰기, 정렬, 꼬리 자동/없음, 숨기기(편집 화면에서는 흐리게 보임), 「이 모양을 장면 전체에」, 원래대로, 스타일 저장(localStorage `fxStyles` 6개)·불러오기. 끌기: 몸통=자리, ● 꼬리 끝, ■ 모서리=폭(글자는 크기). 컷마다 「＋글자」. 되돌리기 `FXU`(60칸, 이 탭). 터치에서 풍선을 끌 때만 화면 스크롤을 막는다(touchstart 판정).
- 참고 이미지(사용자, 2026-11-28)처럼: 꼬리는 끝에서 가장 가까운 테두리에서 나와 살짝 휜 짧은 꼬리(bubTail, 자동이면 말하는 사람 쪽 아래), 타원·동그라미는 글을 납작하지 않게 줄바꿈(√2배로 품음, 타원 세로≥가로×0.6), 줄바꿈은 띄어쓰기 단위(bubWrap).
- 시험(로컬): 11가지 모양·그림자·긴 글 줄바꿈, 줄바꿈 글, 「쾅!」 회전·외곽선, 파트 PNG가 편집 화면과 같음, 되돌리기.
- 이어진 풍선(2026-11-28): 대사 풍선 `lk`는 `bs[i].ln`(0/1 직접) 아니면 자동(바로 앞 풍선과 말하는 사람이 같으면). 그리기를 단계로 나눔 — `bubPrep`(자리·테두리 점), `bubDraw(opt.ph 'st'·'fl'·'tx'·'sel')`, `bubDrawAll`이 컷의 풍선을 모두 긋고 → `bubNeck`(서로 가까운 테두리 점을 잇는 잘록한 목) → 칠하고 → 글을 얹어 겹치거나 이어진 몸통이 한 덩어리로 보인다. 이어진 묶음은 마지막 풍선에만 자동 꼬리(`hf` 뒤에 이어진 풍선 있음 → 꼬리 자동이면 없음, `bubTip`. 사용자 요청). 자리를 안 옮긴(`ap`) 이어진 풍선은 겹치지 않게 — 앞 풍선에서 비스듬히 아래(오른쪽, 자리가 없으면 왼쪽)로, 실제 테두리끼리 가장 가까운 거리가 글자 크기의 1.6배가 될 때까지 밀어 놓고 목으로 잇는다(사용자 요청: 겹쳐 합쳐지는 게 아니라 떨어진 채 이어지게). 목은 반폭 글자×0.5·덜 잘록하게(가늘고 길면 어색하다는 의견), 선 굵기는 풍선 선과 같다. 두 풍선 테두리 사이가 글자 한 개 크기보다 가까우면(겹친 것 포함) 목을 그리지 않는다(사용자 요청). 앞 풍선을 끌면 이어진 뒤 풍선들도 같이 옮긴다(`drag.fol`). 편집 상자 「🔗 앞 풍선과 잇기」.

## 3D 인형 → 관절 인형 (2026-11-28) — `d3Init`의 `G.mq`, `d3Fig` 몸·팔·다리
- 뼈대(그룹 hips·sp·hd·sh·el·hn·hp·kn과 자리)와 `POSE3` 각도는 그대로 두고, 붙이는 도형만 미술용 목각 관절 인형처럼 바꿨다. 자세·표정·소품·머리카락·옷 덧붙임은 그대로 동작.
- `G.mq`: 회전체(`LatheGeometry`) 실제 크기 부품 — uarm·farm·thigh·shin(굵기가 자연스럽게 줄어드는 팔다리, 팔 1.15배·다리 1.12배 굵게), chest(갈비뼈 모양, z 0.66배로 납작), pelvis(z 0.72), neck, foot(눕힌 회전체, 발끝 +z), joint(공). 윤곽은 아래→위 순서로 넣어야 면이 바깥을 본다(거꾸로면 검게 보였다 — `lathe`가 자동으로 뒤집음).
- 마디 공: 어깨 .052·팔꿈치 .038·손목 .026·엉덩이 .066·무릎 .05·발목 .032, 허리는 납작한 공. 재질 `M.joint`(0xd8d1c3, 옷 입은 인형은 `M.jointC`) — 몸보다 한 톤 어둡게. 손은 손바닥(납작한 공)+엄지. 넓적다리·정강이는 예전처럼 `M.cloth`(바지 색), 발은 `M.ink`.
- 시험(로컬): 연출 문법 「직접 돌려 보기」 정면·옆·바스트숏, `__d3Sprite`로 12자세(기본·달리기·앉기·팔짱·점프·주먹 지르기·검 휘두르기·무릎 꿇기·손 흔들기·뒷짐·쓰러짐·외치기).

## 3D 인형 → 블렌더 사람 몸(스키닝) (2026-11-28) — `D3_BODY_URL` `d3Body`·`d3BodyParse`·`d3BodyBind`·`d3OutlineSkin` (`d3Set` 앞), `d3Fig`의 `BD`/`bn`/`mq`
- 사용자: 관절 인형이 딱딱하다 → 블렌더로 실감나는 사람 몸. 나중에 캐릭터 시트 그림으로 감쌀 수 있게.
- `assets/3d/human/`: `build_body.py`(Skin 모디파이어 뼈대 점+반지름 → 서브디비전 2 → 데시메이트 0.45, 재질 Top·Bottom·Skin·Shoes를 면 위치로, smart UV, 뼈 hips sp hd sh/el/hn/hp/kn.L·R 자동 가중치), `render_human.py`(미리보기), `human.glb`(약 190KB, 삼각형 약 4천), `human.blend`. 머리는 만들지 않는다 — 사전의 머리·표정·머리카락을 그대로 쓴다.
- 관절 자리는 d3Fig 그룹과 같다(hips .95, sp +.08, sh ±.2/+.45, el −.29, hn −.27, hp ±.09/−.03, kn −.44). 바인드 자세는 팔 22°·다리 4° 벌림(`D3_BIND`, 겨드랑이·가랑이 가중치가 새지 않게). L = +x.
- 사전: 처음 쓸 때 GLB를 직접 읽어(JOINTS_0 ubyte·WEIGHTS_0 float, UV 보관) 캐시, 받기 전·실패면 관절 인형(`G.mq`) 그대로. 받으면 `SPR` 비우고 `d3RedrawAll`+`drawmode`. `d3Fig`는 그룹(hips…kn)을 `bn`에 모으고 몸이 있으면 관절 인형 부품을 만들지 않는다(`mq`). `d3BodyBind`가 그룹을 바인드 자세로 돌려놓고 SkinnedMesh(재질 Top=옷/몸, Bottom=M.cloth, Skin, Shoes=ink)+외곽선(스키닝된 법선으로 0.011 부풀린 뒷면, onBeforeCompile)을 붙여 Skeleton을 잡은 뒤 원래 자세로 되돌린다. 빈 소매 등 없는 뼈는 가까운 위 뼈로.
- 시트 그림 입히기(다음): UV가 있으니 Top/Bottom 재질에 시트에서 잘라 낸 그림을 텍스처로 넣으면 된다(아직 안 함).
- 시험(로컬): `__d3Sprite`로 12자세, 크게 4자세(기본·달리기·주먹 지르기·앉기).

## 모션 캡처 자세 129개 (2026-11-28) — `[[MOD:mocap-poses]]` `POSE_MC` (`var D3_DEG` 바로 앞, POSE3에 합침)
- 출처: CMU Graphics Lab Motion Capture Database(공식 FAQ 「허락 없이 복사·수정·재배포 가능」), BVH는 깃허브 미러 una-dinosauria/cmu-mocap에서 33개만. 출처·동작 목록 `assets/3d/mocap/CREDITS.md`.
- 변환기 `assets/3d/mocap/mocap_convert.js`(node): BVH 파싱·FK → 매 프레임 엉덩이 방향으로 정면(+z) 돌리기 → 골반·가슴·머리 틀로 rt·sp·hd 오일러(XYZ) → 팔(la/ra [x, 옆, 팔꿈치≤0, 비틀기])·다리(ll/rl [x, 옆, 무릎≥0])는 우리 인형 회전식으로 위팔·아래팔 방향을 맞추는 수치 풀이 → 0.1초마다, 맞춤 오차 큰 프레임 버림 → 기본 자세에서 먼 순간부터 서로 다른 것 최대 4개. dy는 다리 뼈 길이 비율(넓적다리+정강이 .87)로. 앉는 동작에서 허벅지가 앞·몸이 섰으면 prop seat.
- 이름 「모캡·<동작> n」. 3D 그림 전용: 선 그림(POSE_J)·FIG_SEL·POSE_INFO(AI에 보내는 자세 목록)에는 안 넣는다(요금·목록 길이). 고르는 곳: 편집 창 인물 줄 자세 칸(3D일 때 optgroup 「모션 캡처 · 동작」, `d3PoseMcOpts`), 연출 문법 「직접 돌려 보기」 자세 칸(`window.__d3PoseMcOpts`, PV.pose → who[0].pose·look.pose).
- 시험(로컬): 24자세 그림, 「직접 돌려 보기」 복싱 1.

## 사람 머리(MPFB) · 컷 간격 전체 · 말풍선 모양 더 (2026-11-28)
- 3D 머리: `assets/3d/head/head.glb`(만든 곳 `build_mpfb_head.py`, 출처 `CREDITS.md`) — MPFB 2.0.18 사람(CC0 에셋) 머리만 잘라 턱~정수리 .27·앞뒤 ±.122로 맞춤, 눈(EyeWhite/EyeIris)·눈썹·속눈썹(webp 그림)·입 속. ARKit 표정을 좌우 합친 키 12개(eyeBlink eyeSquint eyeWide browDown browInnerUp browOuterUp mouthSmile mouthFrown jawOpen noseSneer mouthUpperUp mouthStretch). 눈썹·속눈썹 키는 가까운 얼굴 점 3개 움직임을 옮김.
  - 사전: `d3Head`·`d3HeadParse`(sparse 접근자·webp 텍스처 지원)·`d3HeadPut`, 표정 `D3_EMO_KEYS`. 머리가 있으면 예전 공 머리·도형 얼굴 대신. 머리카락 덮개는 `G.capF`(뒤로 젖혀 이마선 위로)·`G.bobF`(얼굴 앞 창) + 외곽선 없음.
  - 먼저 만든 만화풍 동그란 머리는 사용자가 「너무 별로」라 버렸다. 사용자는 일본 애니식 머리도 원함(VRoid 또는 블렌더 직접 — 미정).
- 컷 간격 전체: `fxGap` = `fxGap0`(컷마다·자동 간격) × `B.gk`%(최종 편집 「컷 간격(전체)」 0~300, 기본 100). 완성 콘티·파트 나누기에도 같이.
- 말풍선 꼬리 뿌리 반폭을 절반으로(사용자: 두껍다).
- 말풍선 모양 더(참고 그림): 외침 = 가시 끝 뾰족·가시 사이 안쪽으로 휜 곡선·길이 제각각, 생각 = 혹이 제각각인 구름 + 가장자리에서 작아지는 동그라미 꼬리, 새 「구름 말풍선」(cloud, 구름+보통 꼬리), 새 「집중 외침」(flash, 흰 타원+바깥으로 가늘어지는 방사선, 꼬리 없음). 곡선 테두리도 촘촘한 점으로 만들어 꼬리·이음·고르기가 그대로 쓴다.
- (2026-11-28 추가) 머리 모델은 사용자가 고르는 중이라 `D3_HEAD_URL=''`로 꺼 두고 말풍선·간격만 사이트에 올렸다. 만든 머리 파일(`assets/3d/head/` 애니풍, `assets/3d/head/mpfb/` 사람)은 이 노트북에만 있고 저장소에 안 올렸다. 다음 후보: VRoid 공식 CC0 샘플 모델에서 머리·머리카락·표정을 떼어 쓰기.

## 사전 참고 (2026-11-28) — `[[MOD:dictref]]` (`var WS_CTX` 바로 뒤)
- 글쓰기(줄거리·웹소설·컷별)와 콘티 구성기(구간마다 `cutPrompt`)에 「[사전 참고]」 묶음을 붙인다: 이야기와 가까운 클리셰(정의·연출 포인트·도구)·소재·캐릭터 모티브·엔딩(연출 팁)·한 칸 연출·컷 배치 연출을 최대 10~12개, 2,200자 안쪽
- 브라우저 안 검색(추가 AI 호출 없음) `dictFind(text,max)`: 항목 이름·뜻을 낱말로 나눠 조사·어미를 떼고(`DR_END`) 흔한 말(`DR_STOP`)을 뺀 뒤, 그 낱말이 이야기에 나오는지 본다. 점수 = 3×이름 낱말 IDF 합×√(이름 덮은 비율)×(2개 이상 맞으면 1.5) + 0.7×뜻 낱말 IDF 합/√(뜻 낱말 수). 종류별 한도 `DR_QUOTA`(클리셰 5, 나머지 2), 잘라 내는 기준 min(1등×0.3, 8)
- 글쓰기는 `WS_CTX` 훅(`wsCtx`), 콘티는 그 구간의 장면 배정표(요약·꼭 보여 줄 것·하는 일)·컷 역할을 두 번 + 원고 앞 6,000자로 찾는다
- 끄기: AI 연결 페이지 체크 상자 `#dictref-on`(localStorage `dictRef`='0'). 마지막 참고 목록 `window.__dictLast`. 시험용 `window.__dictFind`·`__dictCtx`
- 시험: 예시 이야기 4개(회귀 복수·우산 재회·학원 미스터리·시한부 고백)에서 관련 항목이 위로 오는지, 가짜 제미나이로 글쓰기 요청 본문에 묶음이 들어가는지 확인

## 캐릭터 보관함 · 주인공 목표·재미 설계 (2026-11-28) — `[[MOD:castkit]]` `[[MOD:ctfun]]` (콘티, 「등장인물 페이지에서 가져오기」 연결 자리)
- 보관함 = 등장인물 페이지(작품 폴더, 드라이브 동기화). 기록에 `kit`={sheet, sheetArt, bodies, serial, slice, art, at}를 더했다 — 콘티 캐릭터 시트(성격·말투·원하는 것·두려움·관계·생김새)와 그림 id. 그림은 이 기기 IndexedDB id라 다른 기기에선 시트(글)만 온다
- `__castUpsert(o)`가 `o.kit`·`o.folder`를 받는다(kit은 늘 최신으로 덮음). `__castList`가 kit·lack·looktxt를 돌려준다. `__castFolders`
- 콘티 2단계: 「📁 보관함에서 골라 넣기」(`#ct-castpick` → `#ct-castpk` 폴더 고르기·그림 미리보기·시트✓/그림✓/연재 시트✓ 표시, 여러 명 골라 넣기), 「📁 이 콘티 인물 모두 보관함에 저장」(`#ct-castall`, 두 번 눌러야, 지금 보고 있는 등장인물 폴더로). 카드의 「등장인물에 넣기」도 kit을 같이 넣는다. 가져올 때 `kitApply`가 빈 칸만 채움(kit.art는 sheetArt가 없을 때 시트 그림으로). 예전 `fromCast`는 `castAddList`를 쓰도록 바꿈. 이미지 구성기에서도 같은 단추
- 캐릭터 모티브 색인 「등장인물에 넣기」(`#chb-save`)가 그 조합의 「🎨 AI 그림」(`window.__iaComboArt`)을 kit.art로 같이 저장
- 재미 설계 `B.fun`={logline, goal, need, obstacle, stakes, fun:[id]}. 1단계 `#ct-fun`(칸 5개 + 재미 요소 12개 `FUN_LIST` [id, 이름, 쓰는 법] + 「✦ AI로 목표·재미 추천」 → 목표 후보 3개·재미 2~4개, JSON). `funBlock()`이 [재미 설계]로 이야기 구체화(EXSYS)·장면 배정표(reviewPrompt)·컷 쓰기(cutPrompt)에 들어간다: 목표는 앞 10% 안에 독자가 알게, 장면마다 목표에 가까워지거나 멀어지게, 재미 요소마다 쌓기·터뜨리기 자리. 단계 줄 아래 `funLine` 한 줄(고치기 → 1단계)
- 판을 다시 까는 `fresh()`·`pull()`이 chars만 남기던 것에 `fun`도 남긴다
- 시험(jsdom·가짜 제미나이): 보관함 저장·고르기·시트/그림 id 복원·모두 저장·색인 AI 그림·재미 추천·요청문에 [재미 설계]와 [사전 참고] 15항목 통과
## 3D 머리: VRoid CC0 샘플 (2026-11-28)
- 머리 파일: `assets/3d/head/vroid/female.glb`·`male.glb` (출처·라이선스 `assets/3d/head/vroid/CREDITS.md`, 만든 스크립트 `build_vroid_head.py`). VRoid 공식 샘플 중 CC0인 HairSample_Female/Male만 쓴다(AvatarSample D~G는 라이선스 "Other"라 안 씀).
- 사전: `D3_HEAD_URL=''`이면 `D3_HEADS`(f/m)에서 인물 머리 모양으로 고른다(`긴|단발|묶은|한쪽만` → 여자 샘플, 나머지 → 남자 샘플). `d3HeadParse`가 재질 이름에 HAIR가 있으면 `vroid:true` → `d3HeadPutV`: 그림 그대로(MeshBasic), 피부·머리카락은 알파 잘라 내기, 눈·눈썹·입은 겹쳐 그리기, 피부에만 외곽선. 검은 머리(`lk.dark`)는 머리카락을 어둡게, 민머리·후드·헬멧은 머리카락 숨김. VRoid 머리가 있으면 기존 만든 머리카락은 안 그림.
- 표정 `D3_EMO_KEYS_V`: smile=fun, laugh=joy+a, anger=angry, rage/shout=angry+a, sad=sorrow, cry=sorrow+blink 반, shock=surprised, blush=fun 반, closed=blink. 감은 눈 → blink, 입 벌림 → a.
- 블렌더 주의: 모양 키가 있는 메시는 `mesh.transform(M, shape_keys=True)`로 옮겨야 한다(안 하면 내보낼 때 얼굴만 제자리에 남는다). VRoid를 불러오면 얼굴이 블렌더 +Y 쪽 → 180° 돌려야 three에서 앞(+Z)을 본다. 머리 불러오기 실패는 콘솔에 `3D 머리 불러오기 실패`로 남는다.
- 쓰지 않는 시험작: `assets/3d/head/head.glb`(만화풍), `assets/3d/head/mpfb/`(MPFB 사람) — 사용자가 별로라 해서 안 씀, 저장소에 올리지 않는다.

## 3D 머리: 마네킹 계란형 머리로 결정 (2026-11-28)
- 사용자 요청: "마네킹스럽게 단순히, 계란형 얼굴에 턱이 있는 정도, 나중에 캐릭터 시트 얼굴을 넣어도 이상하지 않게". VRoid 애니 머리는 `D3_HEADS={}`로 꺼 둠(코드·파일은 남김, 파일은 저장소에 안 올림).
- `G.egg`(d3Init): 구를 늘려 만든 실제 크기 머리(정수리~턱 .27). 위쪽은 뒤통수가 조금 나오고, 아래쪽은 양옆·뒤가 좁아지며 턱이 앞으로. 코 없음(예전 원뿔 코 삭제). uv = 정면 평면 투영(가로 .24 × 세로 .28 → 0~1) — 나중에 시트 얼굴 그림을 그대로 씌우는 용도.
- 표정은 예전처럼 도형 눈·눈썹·입(D3_EMO). 머리카락·후드·헬멧은 얼굴 앞이 트인 `G.bobF`/`G.capF`만 쓴다(닫힌 덮개는 얼굴을 가렸다).
- 귀·턱선 추가(사용자 요청): 턱선은 광대 아래(아래쪽 42%)부터 턱 끝까지 곧게 좁아짐, 뒤쪽 아래는 크게 들어감. 귀는 납작한 공(`G.sph` .012×.036×.027)을 머리 옆(x ±.117, y -.01)에 앞쪽으로 .6 돌려 붙임(외곽선 있음).
- (같은 날 고침) 사용자: 계란 아래를 좁힌 건 턱이 아니다 → **턱은 머리에 덧붙인 따로 된 덩어리** `G.jaw`(머리 `G.egg`와 같은 자리 기준): 뒤(귀 밑 턱 모서리, z -.045)는 넓고(반폭 .097) 높게, 앞(턱 끝, z .09)으로 갈수록 좁아지고(.037) 아래로 내려옴(y -.148), 모서리를 둥글린 상자. uv는 머리와 같은 정면 투영. 계란 머리 아래쪽은 다시 완만하게.
- (같은 날 다시) 사용자: 블렌더로 제대로 만들어 붙여, 얼굴과 턱이 부드럽게 이어지게, 광대 없이 → **`assets/3d/head/mannequin.glb`** (`build_mannequin_head.py`, 직접 만든 것이라 출처 표기 필요 없음). 높이별 단면표(가로 반폭·앞·뒤, 캣멀롬 보간, 얼굴 앞쪽은 조금 각진 초타원 n 2.4)로 한 번에 만든 두상 + 오목한 귀 → 복셀 다시 짜기(.0016) + 살짝 부드럽게 → 8,000삼각형, uv는 정면 투영(시트 얼굴용).
  - 사전: `D3_HEAD_URL`=`mannequin.glb`. `d3HeadParse`가 표정 키·그림이 없으면 `plain:true` → `d3HeadPut`이 피부+크기 1.035 외곽선만 붙인다. `HDf`(=얼굴까지 든 머리 모델)일 때만 도형 눈·입을 안 그리므로 마네킹 머리에는 표정이 그대로 그려진다. 파일을 받기 전·실패하면 `G.egg`+`G.jaw`+공 귀로 그린다.
  - 블렌더 미리보기: 스크래치의 review_head.py(워크벤치 정면·35°·90°).

## 3D 머리에 시트 얼굴 씌우기 + 직접 맞추기 (2026-11-28)
- 콘티 3D 컷(`draw3d`의 `add`)이 인물 이름으로 얼굴 그림을 찾는다: `d3FaceTex(이름, 3D 표정)` → `d3FaceUrl`: 연재 표정 시트 `ch.serial.emo`의 **정면 열(2)** 칸(표정은 `D3_FACE_EMO`로 SER_EMO 6종에 맞춤, 없으면 `n.2`) → 없으면 「🎭 표정 시트」(`faceUrl`). 3D 머리가 스스로 돌아서 늘 정면 칸을 쓴다.
- `d3Fig`: 마네킹 머리(`HDm.plain`)이고 얼굴 그림이 있으면 `FT` → 도형 눈·눈썹·입·앞머리 공을 안 그리고, `d3HeadPut`이 머리 앞을 보는 면만 떼어 낸 `d3FrontGeo`(법선 z>.12, z>.01)에 그림을 씌운다(MeshBasic, 투명, polygonOffset). 그림은 머리 uv(정면 투영 .24×.28) 안에 비율을 지켜 가운데 맞춤, glTF uv라 `flipY=false`.
- 직접 맞추기: 2.5단계 연재 시트 → 표정 시트 아래 「3D 얼굴 맞추기」: 크기 %(40~250)·좌우·위아래(±40, 머리 uv의 %)·기울기(±30°), 미리보기 표정 고르기, 원래대로. 인물마다 `ch.serial.ff={s,x,y,r}`(기본값이면 지움). 미리보기는 `d3Sprite({head, force, faceUrl, faceFit, yaw 0/35/90})` — `force`는 그림 방식이 3D가 아니어도 그린다. 머리 파일·얼굴 그림이 다 읽힌 뒤에 그린다(먼저 그리면 그린 눈·입으로 캐시된다).
- 텍스처: 그림은 `D3FI[url]`에 한 번 읽고, 맞추기 값마다 `D3FT[url|s,x,y,r]` 텍스처(80개 넘으면 비움). 변환은 three `setUvTransform`(center .5) 기준으로 offset을 풀어 계산.
- 같이 고침: 몸 외곽선(`d3OutlineSkin`) 셰이더가 이 three 버전의 기본 재질에 없는 `objectNormal`을 써서 컴파일이 안 되던 것 → 스키닝 법선을 직접 계산(`customProgramCacheKey 'd3outS1'`).
- 시험: 가짜 5×6 표정 시트를 2.5단계에 넣어 30칸 따기 → 미리보기에 얼굴이 씌워짐, 크기 135·위아래 -8·기울기 10·화남으로 바뀜, `__d3FaceUrl(이름, 표정)`이 표정마다 다른 칸. 실제 콘티 3D 컷 화면에서는 아직 안 봄.

## 콘티 3D: 장면 인물 모두 세우기 · 어깨 너머 · 몸동작 세부 · 자세 카드 · VRoid 머리카락 (2026-11-28)
- 장면 무대: `B.stg[장면 첫 컷 번호]={pos:{이름:{x,z,yaw}}, off, noOts}`. `stgNames`(장면 컷들의 인물 칸 합, 6명까지)·`stgAuto`(1명 가운데, 2명 ±0.55 서로 50°, 3명+ 줄·가운데를 봄)·`stgGet`. `cutData`가 `stgData`로 `data-stg`={all:[인물+sx,sz,syaw], foc:[이 컷 인물 칸], ots:[말하는 사람, 듣는 사람]}를 붙이면 `draw3d`가 장면 인물을 모두 자리대로 세우고(`addC(…, staged)`, 방향 칸 무시) 카메라는 foc를 잡는다: 1명 → 그 사람이 보는 쪽+앞, 2명 → 둘을 잇는 선의 수직(앞쪽), 3명+ → 정면. 넓은 샷은 다 들어오게 거리를 늘리고, 높이는 실제 머리 높이(앉음 등)에 맞춤. 그 뒤 컷의 카메라 돌림(`c.cam`)이 그대로 얹힌다. insert·pov·empty 컷은 예전대로.
- 어깨 너머: 말하는 사람 = 대사 「이름:」 중 장면 인물(없으면 인물 칸 첫 사람), 듣는 사람 = 인물 칸의 다른 사람(없으면 가장 가까운 장면 인물). 자동 조건: 대사가 있고 ms·bs·two 컷(구도 ots면 늘), 장면 「대화 컷은 어깨 너머로」 켬. 컷마다 「대화 컷: 자동/어깨 너머로/일반」(`c.ots3` 1/0). 그 컷에서 두 사람이 서로 마주 보게 돌리고, 듣는 사람 머리 뒤 0.95(bs·cu 0.75)·옆 0.42에서 말하는 사람 머리를 본다.
- 배치도: 🎥 3D 카메라·배치 안 「장면 인물 배치」(`stgUI`): 위에서 본 그림(아래=카메라 쪽), 인물 끌기, ⟲⟳ 30°, 가운데 보기, 자동 배치로, 체크 「장면 인물 모두 세우기」「대화 컷은 어깨 너머로」. 바로 저장(장면 전체), 미리보기·판 다시 그림.
- 몸동작 세부: 편집 창 인물 줄 「🦴 몸동작」 → 부위(머리·몸통·왼팔·오른팔·왼다리·오른다리·몸 전체) 고르고 슬라이더 3개(`D3_PD`: 이름·관절 칸·범위·부호). 값은 고른 자세에 더하는 각도 `wp[이름].pa`(저장 때 남김), `whoOf`→cast→`d3Fig(ex.pa)`→`d3PoseAdd`. 미리보기(🎥)는 저장 전 인물 설정을 쓴다(`wpLive`→camUI `cur().wp/who/ots3`).
- 자세·구도 카드: 이름과 3D 그림이 어긋나던 12장에 3D 전용 자세 `POSE_FAMOUS`(겐도 포즈·죠죠 서기·히어로 착지·하늘에 절규·무릎 안고 고개 묻기·벽쿵·하얗게 불탄 코너·주먹 들고 선 최후·베고 선 자세·대자로 눕기·무릎 꿇고 땅 짚기)와 자리(`PR_3D`, `data-pos3`). 선 그림은 예전 자세 그대로(`look.pose3`는 3D만 읽음). 기본 자세 「주머니에 손」(손이 허리춤)·「쓰러짐」(팔이 위로 솟던 것) 고침.
- 머리카락: 마네킹 머리에 VRoid CC0 샘플 머리카락만 얹는다(`D3_HAIRS`, `d3HairV`, `d3HeadPutV(…, onlyHair)`, 크기 1.04·y -.004). 긴·단발·묶은·한쪽만 → 여자 샘플(트윈테일), 나머지 → 남자 샘플. 받기 전·민머리·후드·헬멧은 예전대로. 파일 `assets/3d/head/vroid/`(출처 CREDITS.md).
- 시험(로컬): 3인 장면 6컷 — 롱숏 셋 다, 대화 ms 2컷이 서로 어깨 너머, 배치도 끌기 저장·미리보기 반영, 오른팔 들기·갸웃 미리보기 반영, 자세 카드 12장 그림, 머리카락 앞·옆·뒤.
- (같은 날 고침) 사용자: 트윈테일 꼬리만 떼고 단발로 → `build_vroid_head.py`(여자 샘플): 한쪽에만 있고 ±.18 넘게 뻗은 조각 = 꼬리 삭제, .15~.18 조각(꼬리 뿌리·뒤통수 옆)은 머리 밖(|x|>.14·뒤 y>.135)·목 아래(z<-.09) 면만 지움. 사전은 여자 머리카락 밑에 턱선까지 오는 단발 덮개(`G.bobF` .138×.15×.136, 단색 0x2c2538 / 검은 머리 0x15121c, 양면)를 깐다. 그래서 긴·단발·묶은·한쪽만 긴 머리는 모두 이 단발로 보인다.

## 3D 머리카락: 블렌더 애니풍 6종 (2026-11-28)
- 사용자 요청으로 블렌더 스킬 더 설치(전역): `scenario-blender-hair`(scenario-labs, 머리카락 그루밍·카드·메시 머리), `anime-style`(arjun988, 셀 셰이딩 방향), `blender-modeling`(roble3). 기존 el4cteo blender-* 세트에 더해.
- `assets/3d/head/hair/build_anime_hair.py` → `anime_hair.glb`(+.blend): 객체 Hair_short·spiky·bob·long·pony·side, 재질 Hair(그림 없음). 방식: 다발 경로를 데이터로 — 머리 표면(+두께 pad)을 따라 경도·위도로 흐르다 필요하면 귀 높이에서 수직으로 떨어짐(`lock`), 단면 납작한 렌즈·뿌리 넓고 끝 뾰족(`tube`), 이웃과 겹치게 폭, 밑에 두피 덮개(`cap`, 이마→관자놀이→귀 위→목덜미 가장자리가 다발 끝보다 위). 앞머리 `bangs`, 정수리 `crown`, 고리 `ring_layer`, 옆머리 `sidelocks`, 포니테일은 위·옆 다발을 뒤통수 묶은 자리로 모으고 꼬리 9가닥+머리끈. 블렌더 확인 그림: 스크래치 review_hair.py(정면·40°·옆·뒤).
- 사전: `D3_HAIR_SET`·`D3_HAIR_STYLE`(짧은·각진→short, 삐죽→spiky, 단발→bob, 긴→long, 묶은→pony, 한쪽만 긴→side). 마네킹 머리면 그 객체를 머리 그룹에 붙이고 재질은 검은 머리 `M.hairD` / 밝은 머리 `M.hairL`(셀 셰이딩) + `d3OutlineSkin` 외곽선. 받기 전·실패면 VRoid 머리카락 → 예전 덮개 순.

## 시트 표정 고르기 · 이목구비 자동 맞춤 (2026-11-28)
- 편집 창 인물 줄 「표정」: 그 인물에게 표정 시트가 있으면 시트 요청문의 표정 그대로(`sheetEmoOpts`: 연재 표정 시트 SER_EMO 이름·순서 — 무표정·미소·화남·슬픔·놀람·당황·부끄, 🎭 표정 시트는 그 모듈 이름 EMN — 보통·미소·활짝·수줍·당황·충격·화남·슬픔·울음·비웃음·생각·위압). 값은 시트 열쇠(n·smile·grin·shy·panic·shock·angry·sad·cry·smirk·think·menace) 그대로 `wp.emo`에 저장. 3D 그린 얼굴용으로 `D3_SHEETK`가 가까운 3D 표정에 연결(D3_EMO에 별칭 추가), 얼굴 칸은 `d3FaceUrl`이 시트 열쇠로 바로 고른다(연재 시트는 `serEmoKey`로 6종에 맞춤).
- 이목구비 자동 맞춤: 얼굴 그림이 읽힐 때 `d3FaceFeat` — 가운데 아래쪽 밝은 색 중앙값 = 피부, 피부가 아닌 덩어리 중 테두리·배경에 닿지 않는 것 = 이목구비, 높이 비슷·좌우로 떨어진 큰 한 쌍 = 눈(가늘면 눈썹으로 보고 감점), 눈 아래 가운데 = 입. `d3FaceFit`이 두 눈 간격·가운데를 3D 머리 눈 자리(x ±.045, y .012)에 맞춘 {s,x,y}(그림마다 `D3FA[url]`, 이 탭에서만). 슬라이더 값(`ser.ff`)은 그 위에 더하는 손보기(크기는 곱). 「👁 이목구비 자동 맞춤」 체크(`ser.ffoff`)·결과 한 줄(`#se-ffst`).
- 피부색: 찾은 피부색으로 그 인물 머리(마네킹 머리 메시)를 칠한다(`t.__skin` → `M['sk'+rgb]`) — 얼굴 그림 테두리가 가면처럼 보이지 않게.
- 시험(로컬): 가짜 5×6 표정 시트 — 「눈·입 자리를 찾아 맞췄다」, 무표정·미소·화남·놀람 정면/3/4, 편집 창 표정 칸이 시트 6종으로.
- (같은 날 고침) 사용자: 표정 칸은 보통 상반신까지 있어 얼굴이 너무 작게 나온다 → `d3FaceFeat`가 먼저 얼굴을 찾는다: 밝고 따뜻한 색(피부 후보) 덩어리 중 그림 위쪽(가운데 y < 72%)에서 큰 것 = 얼굴, 목이 붙으면 폭×1.35 높이까지만 얼굴 상자. 피부색은 그 덩어리 중앙값, 이목구비는 얼굴 상자 안에서만(상자 밖·배경에 닿으면 제외). 눈을 못 찾으면 `d3FaceFit`이 얼굴 상자 폭을 3D 얼굴 폭(.19)에, 가운데를 y -.035에 맞춘다(ok:2). 크기 상한 900%.
- 사용자: 슬라이더가 어디 있는지 모르겠다 → 편집 창 인물 줄에 「🙂 얼굴 맞추기」(시트 얼굴이 있는 인물만): `faceFitUI(el, 이름)` — 정면·3/4 미리보기(인물 머리카락 포함), 미리보기 표정, 크기·좌우·위아래·기울기, 👁 자동 맞춤, 원래대로, 결과 한 줄. 값은 인물마다 `ch.serial.ff`(🎭 표정 시트만 있는 인물도 `ch.serial`을 만들어 저장), 바로 저장·판과 🎥 미리보기 다시 그림. 2.5단계 연재 시트의 「3D 얼굴 맞추기」도 그대로.
- 시험(로컬): 상반신(셔츠·목) 가짜 표정 시트 — 「눈·입 자리를 찾아 맞췄다」, 얼굴이 머리를 채움. 편집 창 🙂 칸 미리보기 2장·상태 글.

## 이미지 구성기에 2.5 연재 시트 (2026-11-28)
- 사용자: 이미지 구성기에도 추가 → `CT_IMAGE_STEPS`에 `[2.5,'연재 시트']`(캐릭터 시트 다음), `goStep`의 이미지 모드 2.5 → 3 건너뛰기 삭제, `stepDone`·`renderSteps`의 이미지 모드 1~4 분기에서 2.5 제외(콘티와 같은 `renderSerial`). 이전·다음 단추는 단계 목록에서 자동. 6단계 이후(컷 편집 창 🦴 몸동작·🙂 얼굴 맞추기·장면 배치·어깨 너머)는 원래 두 모드가 같은 코드.

## 시트 프롬프트 표정 = 얼굴만 (2026-11-28)
- 사용자: 예전엔 컷에 쓰려고 상반신이었지만 이제 표정은 얼굴만 → 캐릭터 시트 GPT 요청문(`chGptOne`) 아래 줄 표정 6개를 「FACE CLOSE-UPS (머리카락 끝~턱, 목·어깨·몸 없음, 정면, 얼굴이 칸을 채움, 머리 크기·높이 같게)」로, 연재 표정 시트(`serEmo`)도 칸마다 머리만(목·어깨 없이). 시트 따기(`importCharSheet`·`serEmoSlice`)는 칸 전체를 쓰므로 그대로 된다. 🎭 표정 시트(놀이 모드 캐릭터 그림, `sheetPrompt` 쪽)는 허리 위 그대로 둠.
- **연재 표정 시트 삭제(사용자 요청, 2026-11-28 — 다시 넣지 말 것)**: 2.5단계는 이제 ①머리 각도 ②몸통 2장 + ③실시간 조합. 표정 얼굴은 2단계 캐릭터 시트 아래 줄 얼굴 6개(요청문이 얼굴만). 예전에 넣은 연재 표정 칸(`ch.serial.emo`/`esh`)은 계속 쓰고 「빼기」만 보인다(`rm-esh`). `serEmo`·`serEmoSlice`·`serFitHTML` 코드는 예전 자료용으로 남김. `stepDone(2.5)`는 머리·몸통 시트로도 완료.
- 3D 얼굴 맞추기 자리: 2단계 캐릭터 카드 「🙂 3D 얼굴 맞추기」(details, `window.__faceFitUI` — 카드 클릭 처리는 다른 묶음이라 창구로 부름) + 컷 편집 창 인물 줄 「🙂 얼굴 맞추기」. 캐릭터 시트에서 딴 얼굴의 표정 이름은 시트 요청문대로(`CHSHEET_EMO_KO`: 무표정·미소·화남·슬픔·놀람·당황/겁먹음).
- 얼굴만 그림 표시(`sprHead`, localStorage {이름:1}): 캐릭터 시트에서 딴 얼굴(`importCharSheet`·`setFaces`)은 얼굴만이라 놀이 장면 그림(`.pp-spr`, 바닥에 붙여 크게)에서는 작게·위로(cu 62%/바닥 12%, 넓은 샷 22%/42%, 그 밖 40%/34%). 🎭 표정 시트(허리 위)로 다시 저장하면 해제, 이름 바꾸면 따라감(`__ppFix.isHead`).
- 오류 점검(올리기 전): 시트 자르기는 칸을 통째로 써서 얼굴만이어도 그대로, 컷 구성 합성은 원래 얼굴 그림(f:/h:/e:)을 얼굴 크기로 다룸, 이목구비 찾기는 얼굴이 그림 위 72% 안이면 됨. 놀이 장면만 위처럼 손봄.

## 3D 배경 세트: Kenney CC0 키트 (2026-11-28)
- 사용자 확인 후 kenney.nl에서 Furniture·Nature·City Commercial·City Suburban·City Roads·Food 키트(CC0, 약 29MB) 받음(원본 zip은 저장소 밖 스크래치). `assets/3d/kenney/build_kenney_sets.py`가 필요한 모델만 배치해 `sets/{room,cafe,park,field,street,stop}.glb`(세트마다 한 메시, 거리·정류장 약 870KB, 나머지 100~220KB). 출처 `assets/3d/kenney/CREDITS.md`.
- 배율(측정): 가구 ×1.9(의자 0.9m), 자연 ×3(나무 약 5m), 건물·도로 ×7, 음식 ×0.7. 키트 재질 색 / colormap 그림의 면 색을 사전 팔레트 이름으로 나눔(`classify`: 초록=Leaf(땅이면 Grass), 파랑=Glass, 갈색=Wood, 빨강=Curtain, 밝기로 Dark·Metal·Trim·Floor·Wall, 도로 조각의 어두운 색=Road).
- 사전: `D3_GLB`에 여섯 세트 추가, `d3GlbMat`에 Road·Grass·Leaf. 받는 동안·실패면 예전 상자 세트. 교실(class)은 예전 블렌더 GLB, 복도·옥상·계단·홀은 아직 상자 세트.
- 세트 배치: 인물 자리(|x|<1.8, -1<z<1.5)는 비움. 방(침대·책상·의자·노트북·책장·TV·러그·창), 카페(카운터·커피머신·바 의자·원탁 3개·의자·컵·접시·창 벽), 공원(길·나무 12그루·덤불·꽃·벤치·가로등·바위), 들판(울타리·먼 나무·바위·풀), 거리(보도·연석·차도·상가 9채·고층 2·가로등·신호등·표지판·전봇대), 정류장(거리+지붕·뒤 유리·기둥·벤치·표지판). 카페 천장 등은 천장이 없어 뺐다.

## 순서대로만화작업 (2026-11-29) — `#seqwork`, `[[MOD:seqwork]]`(메인 script 끝, `dataMigrate()` 바로 앞) · `[[CSS:seqwork]]`
- 사용자 요청: 만화 작업 순서대로 간단하게 따라가는 보조 페이지(콘티 구성기·이미지 구성기보다 단순, 실제 작업 보조). PAGES 「생성기·구성기」 맨 앞.
- 12단계를 4묶음으로: ① 기획(1 장르 · 2 아이디어·오마주 · 3 대략 아이디어 · 4 캐릭터) ② 이야기(5 스토리라인 · 6 연재 분량 · 7 클리셰 조언 · 8 화 배치) ③ 화 작업(9 화별 줄거리 · 10 대사 글 · 11 장소·인물·대사) ④ 그리기(12 콘티로 넘기기). 위에 묶음별 번호 단추(✓=한 것), 아래 이전/다음.
- 저장: localStorage `seqWork`(지금 작품) · `seqWorks`({id: 작품}, 지운 작품은 {gone:1,at}). GD_KEYS·BK_KEYS에 넣고 gdMerge는 나중에 고친 쪽(목록은 작품마다).
- 사전·AI: `sqFind`(dictFind 점수식, 종류별 한도를 늘림), 장르 목록은 ROWS[1](공통 제외). 2단계는 후보를 aiAsk에 넘겨 8~12개 고르게 하고(+인물 재료·연출 기법) 나머지 후보도 카드로, ☆는 `favToggle`(c|·m|·ch|·e|). 작품 이름은 웹 검색이 켜져 있으면 `webPlot`. 「그림으로 컷 연출 읽기」는 작품 분석 이미지 탭으로 보낸다. 3단계 랜덤은 장르로 거른 ROWS + MOTIFDATA + ENDINGS. 4단계 AI 제안은 캐릭터 모티브 후보 참고, GPT 시트는 콘티의 `chGptOne`(창구 `window.__ctSheetPrompt`) → `imgAIOpen` + 복사, 시트·배경 그림은 `__ppArt`, 「등장인물에 저장」은 `__castUpsert`.
- 5단계: AI가 먼저 질문 4개 → 작가 답 2개 이상이어야 스토리라인(작가 개입). 6단계 아크, 7단계 `dictCtx` + CHAR_COMBO로 조언(체크한 것만 화 배치에), 8단계 20화씩 나눠 채움. 10단계는 대본 형식([장면]/이름: 대사/나레이션:) 글, 「고쳐 쓰기」 요청. 11단계 장면 나누기(JSON) + 장소 배경 요청문.
- 12단계: `window.__ctFromSeq({name, story, total, chars})`(콘티 IIFE, renderProjectList 앞) — 「새로 하기」처럼 새 판(이야기 칸=대사 글+장소 목록, 캐릭터=시트·생김새·sheetArt, 컷 수=대사 줄×1.3+장면×2, 16~80)을 만들고 `stSave`로 저장소에 넣어 1단계로 연다. 화마다 `sid`를 남겨 「만든 콘티 열기」(`__ctStore.open`).
- AI 모델은 고르지 않는다(AI 연결 페이지 선택 그대로, 요금 원칙).
- 시험(로컬 미리보기): AI 없이 1→12 진행·콘티로 넘기기(이야기 칸·인물 2명·저장소 등록), 가짜 제미나이 응답으로 AI 단계 11종(재료 17카드·다듬기·인물 제안·질문→스토리라인·아크·조언·화 배치·줄거리·대본·장면), 휴대폰 폭 가로 넘침 없음. 실제 제미나이 호출은 사이트에서만.

- (2026-11-29) 순서대로만화작업 캐릭터에 성별·나이·체격(gender·age·build) 칸 추가 — AI 제안·아이디어 인물 재료·등장인물 저장·GPT 시트·콘티 넘기기에 함께 반영(사용자 요청).
- (2026-11-29) 순서대로만화작업에 6단계 「재미 요소」 추가(스토리라인 다음, 사용자 요청): 주인공 목표(목표·진짜 필요·장애물·걸린 것) + 재미 요소 칩. 목록은 콘티 [[MOD:ctfun]]의 FUN_LIST(창구 `window.__funList`), 추천 요청은 콘티 🎯 칸과 같은 형식(목표 후보 3개 + 재미 요소 2~4개·이유). `P.fun={goal,need,obstacle,stakes,ids}`, ctx에 들어가 뒤 단계 AI가 참고. 콘티로 넘길 때 `__ctFromSeq`가 `B.fun`(콘티 1단계 「🎯 주인공 목표 · 재미 요소」)에 넣는다. 단계 번호가 하나씩 밀림(12→13단계).

## 2026-11-29 순서대로만화작업 — 겹치는 단계 정리
- 단계: 장르 → **아이디어**(재료 찾기 + 한 단락 정리, 예전 「아이디어·오마주」와 「대략 아이디어」 합침, `VIEW.idea`가 끝에 `VIEW.rough()`를 붙임) → 캐릭터 → **목표·재미 요소**(스토리라인 앞으로) → 스토리라인 → …
- 주인공 목표는 「목표·재미 요소」 한 곳에서 정한다: `syncGoal()`이 `P.fun.goal`을 주인공 카드 `goal`에 넣음(칸 입력·후보 「이 목표로」 둘 다). 주인공 카드에 이미 목표가 있으면 처음 열 때 fun.goal로 가져옴
- 스토리라인 질문(qs)·뼈대(line)는 `ctx(5)`(목표·재미 요소 포함)이고 질문에서 목표를 다시 묻지 않는다. 한 줄 요약(logline)이 비어 있으면 아이디어의 `P.hook`으로 채운다. ctx에 「한 줄 훅」도 들어감
- 클리셰 조언(adv): 아이디어에서 고른 `P.picks`를 먼저 아크에 배치(src "pick")하고 빈 곳만 새로 추천(src "new"). 카드에 「고른 재료 / 새 추천」 표시
- 「이 화를 콘티로」: `__ctFromSeq`에 `scenes:[{place,time,what,lines,art}]`를 넘기면 콘티의 `B.scenes`(컷 범위는 대사 줄 수+2 비례, 마지막 장면이 끝 컷까지)와 `B.sceneBg[a]={art,place,nm}`를 미리 채우고 `layScenes()`·`B.scenesKey=srcKey()`로 장면 배정을 확정 — 콘티 구성기에서 장면·배경을 다시 나누지 않아도 됨
- 저장본 단계 번호: 새 저장본은 `sv:2`. `sqV2(p)`가 sv 없는 옛 저장본의 step을 {2→1, 3→2, 5→3}으로 바꿈(불러오는 네 곳 모두)
- 고침: `__ctFromSeq`가 stSave의 저장 항목(객체)을 돌려줘 `e.sid`가 객체로 저장되던 것 → id 문자열만 돌려줌. 「콘티 열기」는 옛 객체 sid도 처리

## 2026-11-29 순서대로만화작업 — 오마주 작품 자세히 알아보기
- 아이디어 단계에서 오마주 작품을 적으면 「📖 이 작품 자세히 알아보기」(AI 태그 `hom`). 웹 검색이 켜져 있으면 `webPlot`으로 줄거리를 먼저 찾아 사실 기준으로 넘기고, 꺼져 있으면 AI 기억으로 쓰며 카드에 경고 표시
- 결과 `P.homInfo={for, web, src, title, info, summary(12~20문장), world, chars[{name,role,desc}], flow, fun, tech[], cliche[], borrow[], change[]}` → `homHTML()`이 펼침 카드로 보여 줌. `homOk()`는 지금 적힌 작품 이름과 같을 때만 씀
- `ctx()`에 「오마주 작품 정리(요약 400자)·빌려 올 것·바꿀 것」이 들어가 뒤 단계 AI가 모두 참고. 「사전에서 재료 찾기」도 homInfo가 있으면 그 요약을 씀
- 고침: 재료 찾기가 `webPlot`의 반환값({text,sources,none})을 글로 다뤄 웹 검색을 켠 상태에서 깨지던 문제

## 2026-11-29 구글 드라이브 연결 오류 문구
- 노트북에서 연결 안 된다는 말에 `gdAuth` 오류를 원인별로 나눔: github.io가 아닌 주소·내 컴퓨터 파일(file:)로 연 경우 / GIS 스크립트가 막힌 경우(차단 확장) / 팝업 차단(`popup_failed_to_open`) / 허용 안 누름(`access_denied`) / 그 밖의 오류는 코드를 그대로 보여 줌
- 로그인 방식은 구글 GIS 토큰 클라이언트(`initTokenClient`, 범위 drive.appdata) 그대로. 직접 accounts.google.com으로 보내는 옛 암시적 흐름은 쓰지 않음

## 2026-11-29 구글 드라이브 OAuth 클라이언트 교체
- 옛 클라이언트(프로젝트 349312731183)는 지금 계정으로 열 수 없어 사용자가 새 프로젝트 namul-workroom에 웹 클라이언트를 만듦. `GD.cid`=417231648429-…(승인된 출처: sooc200833-lang.github.io, namul-workroom.pages.dev). 테스트 모드라 로그인 계정을 테스트 사용자에 넣어야 함
- 드라이브 appDataFolder는 클라이언트(프로젝트)별이라 옛 동기화 파일은 새 연결에서 안 보임 → 데이터 있는 기기에서 먼저 연결해 올린다

## 2026-11-29 순서대로만화작업 — 전체 구조·세계관·화 이어가기 (sv3)
- 사용자 결정: 화수·아크를 미리 쪼개지 않는다. 전체 구조를 잡고, 1화를 만든 뒤 「다음 화 이어가기」로 늘린다. 아크는 다음 화 후보에 붙어 나온다. 클리셰 추천은 사전 항목에서만
- 단계: 장르 → 아이디어 → 캐릭터 → 목표·재미 요소 → **전체 구조**(`line` 칸 + `ep1` 1화 범위, AI `struct`가 세계관 설정 4~6개도 넣음) → **세계관**(`P.world.items=[{n,kind,d,when:'now'|'later',at,shown,shownEp}]`, 「세계관 넓히기」 `wexp` → `P.world.rec` 후보 중 고른 것만 추가) → **화 줄거리**(`syn`) → 대사 글 → 장소·인물·대사 → 콘티
- 빠진 단계: 연재 분량(serial)·클리셰 조언(adv)·화 배치(eps). VIEW·핸들러 코드는 남아 있지만 SQ에서 뺐다(옛 데이터 보존)
- 화 줄거리: `P.eps[0].syn`이 비어 있으면 「1화 만들기」, 있으면 지금 화 편집 + 「다음 화 이어가기(N화)」. `P.draft`(작가 메모) → `cands` 후보 2~3개 `P.cands={no, list:[{title,sum,arc,arcNew,reveal[],newch[],hook}]}` → `pickCand(i)`가 줄거리를 써서 eps에 붙이고, reveal된 세계관 항목을 shown(공개 화 번호)으로 표시. reveal은 아직 숨긴 설정 이름 중에서만 받음
- 화의 새 인물(`e.newch`) 단추 → 캐릭터 목록에 추가. 화별 클리셰 `epcl`: `sqFind(줄거리)`로 사전 후보(클리셰·연출·엔딩·소재)에 번호를 붙여 AI는 번호로만 고름 → `e.cl=[{t,n,d,how}]`
- ctx: 1화 범위(upto>4), 세계관(upto>5, 숨긴 설정은 「아직 숨김 — 공개 시점」 표시), 지금까지의 화 제목·흐름·요약(upto>6). 연재·조언 줄은 뺌
- 저장본 sv3: `sqV2`가 sv2의 step {7,8→6, 9→7, 10→8, 11→9}로 바꾸고 world 기본값을 넣음

## 2026-11-29 전체 구조 제안: 쓴 글을 지우지 않음 · 1화 범위 4칸
- 「구조 제안」(`struct`)이 작가가 쓴 칸을 덮어쓰던 것 → 빈 칸만 채우고, 쓴 칸은 `P.structRec[k]`에 「💡 제안」으로 두고 「이걸로 바꾸기 / 내 글 뒤에 덧붙이기 / 버리기」(`data-sg`,`data-how`)
- 막연함 원인: 프롬프트에 주인공 목표·작가가 쓴 구조가 빠졌음(ctx(4)). 목표·필요·장애물·걸린 것과 작가 구조 전체(빈 칸 표시)를 넣고, 막연한 말 대신 인물 이름·사건으로 쓰게 함
- 1화 범위를 4칸으로: `line.e1open`(첫 장면) `e1show`(꼭 보여 줄 것: 결핍+세계 규칙 하나) `e1event`(1화 사건) `e1end`(끝나는 순간=마지막 컷). 칸마다 예시 placeholder(`STP`). 옛 `ep1` 한 칸은 값이 있을 때만 「1화 메모」로 보임. ctx·후보는 `ep1Text()`로 묶어 씀

## 2026-11-29 캐릭터 AI 제안이 줄거리 흐름을 봄
- `ch<i>`가 ctx(3)(장르·아이디어만)이던 것 → ctx(6)(캐릭터 전원·목표·전체 구조·1화 범위·세계관) + 최근 화 3개. 다른 인물 외모를 넘겨 겹치지 않게 하고, 흔한 기본값(한쪽으로 내린 앞머리 등) 금지·머리 모양/길이/색·체형·옷·특징 하나를 구체적으로 쓰게 함

## 2026-11-29 캐릭터 외모 뽑기
- 사용자 결정: 외모는 AI가 혼자 쓰지 않고 작가가 후보를 보고 고른다. AI 캐릭터 제안(`ch<i>`)은 외모 칸을 쓰지 않음
- `LK` 부품표(머리 모양·앞머리·머리색·체형·옷·눈에 띄는 것, 캐릭터 그림 부품 FIG_SEL·FIG_CHK 응용) + 사전 CHARS 「외모」 중 눈매·소품·흔적(`lkMarks`, 실루엣은 체형과 부딪혀 뺌)
- 「🎲 외모 뽑기」(`lk<i>`, `lkRoll`: 다른 인물이 쓴 부품은 피함) / 「✨ 스토리에 맞게 외모 추천」(`lkai<i>`: ctx(6)+다른 인물 외모, 부품표 안 값만 받음, 이유 why) → `c.lookRoll` 후보 3장 → 「이 외모로」가 `c.look`(lkText)·빈 체격·`c.lookParts`를 채움
- 그림 요청문 `chGptOne`에 HAIR 줄: 적힌 머리 모양·앞머리·색 그대로, 적혀 있지 않으면 옆으로 넘긴 앞머리 기본값 금지(콘티 시트에도 적용)

## 2026-11-29 다음 화 클리셰 뽑기·비틀기
- 화 줄거리 단계 「이번 화 클리셰」(`nclHTML`): 🎲 뽑기(`nclroll`, 1~2개)·＋ 하나 더(`nclmore`) — ROWS에서 장르로 거르고, 이미 쓴 화의 클리셰(`e.ncl`)는 피함(`nclPick`). `P.ncl={no, list:[{n,g,d,on,tw[],pick,mine}]}`
- 「비틀기」(`ncltw<i>`): 앞 화·이야기 맥락으로 뒤집기·결합·전복 3안 → 하나 고르거나(`data-nclpick`) 직접 적기(`data-nclmine`, 적으면 이걸 씀). 체크(`data-nclon`)한 것만 사용
- `nclPrompt(no)`가 다음 화 후보(cands)·줄거리(pickCand) 프롬프트에 「반드시 넣고 비튼 방향대로」로 들어감. 줄거리를 만들면 화에 `ncl`(이름 목록)을 남기고 `P.ncl`은 비움

## 2026-11-29 대사는 캐릭터 이름으로 · 없는 인물 알림
- 대사 글(`script`) 프롬프트에 캐릭터 이름(역할) 목록을 넣고 「대사 앞 이름은 반드시 이 이름 그대로, 꼭 필요한 새 인물만 이름을 붙여」
- `spkUnknown(e)`: 대사 글에서 「이름:」 줄을 읽어 캐릭터 목록에 없는 말하는 사람을 찾음(나레이션·효과음·모두 등 `SPK_SKIP` 제외, 괄호 앞까지 이름). 대사 글 아래 `spkHTML` 경고 + 「＋ 이름(대사 N줄)」(`data-spkadd`) → 캐릭터 추가(그 화 newch에 같은 이름이 있으면 역할·설명을 씀). 없으면 「✓ 모두 캐릭터 목록의 인물」

## 2026-11-29 대사 글 고쳐 쓰기: 장면 단위·장면 고정
- 고쳐 쓰기(`fix`)가 대사 글 전체를 다시 받아 앞부분이 빠지던 문제 → `scSplit`으로 「[장면]」마다 나눠 번호를 붙여 보내고, AI는 고친 장면만 `{changed:[{no,text}]}`로 돌려줌. 받은 장면만 바꾸고 나머지는 원문 그대로
- 장면 고정 `e.lock`(장면 번호, 0부터): 대사 글 아래 칩(`data-sclock`) 🔒. 고정 장면은 AI가 고쳐 보내도 무시. 모두 고정이면 안내. 「대사 글 쓰기」로 새로 쓰면 lock을 비움

## 2026-11-29 그림 요청문: 원작 캐릭터 닮지 않게
- 사용자 지적: 반스 얼굴이 기존 작품 캐릭터(오비토)와 거의 같음. 컷 그림 요청문 머리말(`head`, 콘티 GPT)과 캐릭터 시트(`chGptOne`)에 「ORIGINAL characters only — 기존 애니·만화·웹툰 캐릭터를 닮게 하지 말 것, 시트·설명을 따를 것」 줄 추가

## 2026-11-29 3D 얼굴: 시트 얼굴에서 머리카락·배경 빼기
- 사용자: 반스 얼굴이 가면처럼(앞머리째) 붙음. 원인: 얼굴 상자 전체를 텍스처로 써서 앞머리·옆머리·배경·목이 3D 얼굴에 같이 붙음 + 금발이 피부 판정(K)에 들어감
- `d3FaceFeat`가 `mask`(피부 덩어리 + 그 안에 갇힌 것=눈·눈썹·입, 목 아래 자름)를 만들고, `d3FaceTexU` onload에서 원본 그림에 마스크를 씌운 canvas(`I.im`, naturalWidth/Height 붙임, 가장자리 1px 흐림)를 텍스처로 씀. 얼굴 재질은 이미 transparent+alphaTest
- 피부 판정에 `gg-bb<72` 추가(노란 금발 제외). 시험: 금발·갈색피부+흑발·흰피부+은발·연금발 모두 머리 투명, 피부·눈 유지
- 같은 날: 얼굴만 있는 표정 칸(피부 얼굴 상자 폭 ≥ 그림 폭 45%)은 `d3FaceFit`이 눈 대신 얼굴 상자 가운데·폭으로 맞춤(사용자 제안 「센터 기준」). 상반신 옛 시트는 눈 기준 그대로
- (같은 날 되돌림) 사용자: 머리카락·배경 빼기는 필요 없음 → `d3FaceFeat`의 mask·텍스처 마스크 씌우기 삭제. 남은 것: 피부 판정 `gg-bb<72`, 얼굴만 있는 칸 가운데 기준 맞춤

## 2026-11-29 콘티 2.5단계(연재 시트) 삭제
- 사용자 요청. `STEPS`·`CT_IMAGE_STEPS`에서 [2.5] 뺌(이미지 모드 뒤쪽은 `STEPS.slice(4)`), `goStep(2.5)`는 3으로. 섹션 HTML·renderSerial 코드와 예전에 넣은 연재 시트 데이터(ch.serial head/body/emo)는 그대로 두어 컷 그림에서 계속 씀. 머리·몸통 편집 안내 문구에서 「2.5단계」를 「예전에 등록한 연재 시트」로

## 2026-11-29 시트 얼굴 기본 크기·머리카락 색
- 사용자: 얼굴 맞추기 크기 190·위아래 30이 딱 맞음 → `d3FaceFit` 얼굴 상자 맞춤(ok:2)의 기본을 k×1.9, y+30으로(슬라이더 100·0이 그 값). 눈 기준 맞춤(ok:1)은 그대로. 이미 190/30으로 맞춰 둔 인물은 「원래대로」를 눌러야 겹치지 않음
- 머리카락: 3D 머리카락은 두고(뒤통수·어깨 너머 컷에서 대머리가 되지 않게) 시트 머리색으로 칠함 — `d3FaceFeat`가 얼굴 상자 위·옆에서 피부·배경·선이 아닌 색 중앙값 `hair`, 텍스처 `t.__hair` → 머리카락 재질 `M["hr"+rgb]`(hairL 복제). 시험: 금발·검은 머리·갈색 정확히

## 2026-11-30 3D 구도 도감 — 「만화 자세·구도」 첫 탭 · 콘티 「3D 구도」 — `[[MOD:comp3d-data]]` `[[MOD:comp3d]]` `[[CSS:comp3d]]`
- 사용자 요청: 구도·자세·앵글·인물 배치를 일상부터 전투까지 최대한 많이, 특히 2명 이상, **3D 기반으로** 사전과 기능에. 참고 자료(여백의 의미·배경 구성·눈높이·대화 연출 팁·촬영 거리 목록 100항목)는 분류에만 참고하고 설명은 새로 썼다
- 자료: 구도 302개(2명 이상 212) `C3_SRC` 15갈래, 새 3D 자세 155개 `POSE_X_SRC`(일상·감정·갈등·전투, POSE3에 합침, 콘티 자세 칸 「3D 자세 · ○○」). 새 소품 twin·shield·spear·gun·rifle. 선 그림·AI 자세 목록(POSE_INFO)에는 안 넣는다
- 구도 한 줄 「이름|카메라|인물|의도|사물」 — 형식은 C3_SRC 위 주석. **이름이 저장 키**(컷 `c.s3`)라 바꾸지 않는다. 자세 각도의 rt·sp·hd는 값이 모자라면 0으로 채운다(안 채우면 화면이 하얗게 빈다)
- 카메라 `c3Camera`: 거리(wide~eye·hand·foot)와 방향만 정하면 관절 자리를 모아 칸에 맞춘다. ots(어깨 너머)·pov(1인칭, 그 인물은 숨김)·r(기울임)
- 그림: 칸에 `data-scene3`(+`data-mir` 좌우 반전)가 있으면 draw3d가 장면 무대·샷 배치 대신 c3Figures/c3Camera를 쓴다. 그림 방식이 선 그림이어도 이 칸은 3D
- 도감 화면 `c3Mount`(#c3-root): 갈래·인원·검색, 24개씩, 끌어서 돌리기, 크게·좌우 반전·그림 저장·콘티에 넣기. 예전 목록은 「유명 자세·구도」 탭(`__poseRef.filter`가 그 탭을 연다)
- 콘티: 컷 편집 창 「3D 구도」 고르기·좌우 반전·「화면 글로 추천」(`c3Suggest`, AI 호출 없음). 구도·앵글 칸을 직접 바꾸면 3D 구도가 풀린다. 인물 칸 순서대로 도감 인물 자리에 들어간다(몸동작에서 자세·표정을 정했으면 그것이 우선). 그림 요청문에는 `c3Prompt`(stage3dPrompt에 합침)
- 주의: 컷 편집 창은 첫 `.filterbar` 앞에 GPT 버튼을 끼운다(insertBefore) — 편집 창 안쪽 깊은 곳의 `.filterbar`를 그보다 위에 두면 편집 창이 깨진다
- (같은 날 추가) 콘티 6단계 「🧍 3D 구도 자동 넣기」(#ct-c3auto, c3AutoApply·c3AutoPick): AI 호출 없이 인원이 같고 장면 글(C3_AUTOKEY 갈래·C3_SYN 낱말)·구도 크기에 맞는 것을 넣는다. 이미 3D 구도·올린 그림·3D 배치가 있는 컷과 insert·empty·pov는 그대로. 되돌리기 「3D 구도 자동 넣기 되돌리기」. AI 콘티 작성 자체는 3D 구도를 고르지 않는다
- 3D 구도 컷(c.s3)의 요청문·참고 그림: ctKeyPrompt에 c3Prompt, perspBlock은 「3D 배치를 따른다」 한 줄, compDesc→c3Desc, compPng→c3Png(3D 그림), 장면 러프 콘티에도 붙음. c3Prompt는 돌린 카메라(c.cam)·좌우 반전을 반영한 화면 기준 자리다

## 2026-11-30 순서대로만화작업 장면 고정 보강
- 사용자: 장면 고정이 화면에 안 보이고 고쳐 쓰기가 전체를 다시 씀. 원인: 「[장면]」으로 시작하는 줄이 2개 미만이면 버튼이 숨고 대본 전체가 한 장면
- `scSplit`: `SC_HEAD`(`**[장면 2]**`·「씬 3」·「S#4」 포함), 표시 줄이 없으면 빈 줄 단위. 고정 목록(`.sq-lockbox`)은 장면이 하나여도 대사 글 바로 아래에
- 「대사 글 쓰기」: 고정이 있으면 고정 빼고 새로 쓰기, 없으면 두 번 눌러야 전체 새로 씀. 새로 쓰기·고쳐 쓰기는 `scRewrite` — 줄거리·`ctx(8)`·인물 이름을 같이 보냄(전에는 고쳐 쓰기가 대본과 요청만 보냄)
- 직접 고치거나 장면이 늘면 `scRelock`·번호 밀기로 고정이 같은 장면을 따라간다

## 2026-11-30 컷 연출 사전 페이지 삭제 (사용자 결정: 「버리자, 쓸만한 거 쓰고」) — 다시 만들지 않는다
- 없앤 것: 섹션 `cutdict`, 페이지 목록 항목, 탭·카드·검색 화면, 참고 자료 목록(CD_SRC)
- 남긴 것(`[[MOD:cutdict]]`, 창구 `__cutDict={list,layouts,groups,get,draw}`): 자료 CUT_LAYOUT 32·CUT_DICT 69와 Rough.js 그림. 사전 참고(dictRef)·순서대로만화작업이 계속 읽는다
- 새로 쓰는 곳: 콘티 장면 메뉴 「컷 배치」에서 고르면 배치 그림이 바로 보인다. 컷 편집 창 「한 칸 연출」(`c.cdfx`) — 설명·그림을 보고 고르면 그림 요청문에 붙는다(`cdfxPrompt`, stage3dPrompt에 합침). 콘티 칸 그림은 바꾸지 않는다

## 2026-11-30 모델별 요금 표시
- AI 연결 페이지 「모델별 요금」 표(`#ai-price`, `gmPriceTable`)와 모델 고르기 항목 옆 「무료 가능 / 유료만 · 입력/출력」. 자료는 `GM_PRICE`(확인일 `GM_PRICE_AT`) — 구글 API는 요금을 알려 주지 않아 손으로 적은 값이라 바뀌면 고친다. 날짜 예정 인상은 그날부터 자동 반영
- 표시만 한다. 모델 자동 선택은 그대로(요금 원칙)
- 사용량(2026-11-30): `gmUse(모델, 응답)`이 `aiCall`·`cmp75AiFlush`의 답에서 `usageMetadata`를 `localStorage.gmUsage`(기기별, 동기화 안 함, 62일)에 쌓는다. 상단 `#ai-use`(오늘 토큰·예상 원화, 무료 키면 0원), AI 연결 「내 사용량」, 고른 모델 요금 `#ai-mprice`. 환율 `GM_KRW`=1400. 새 제미나이 호출을 만들면 `gmUse`를 부른다

## 2026-11-30 ChatGPT·Claude 직접 연결 — `[[MOD:extai]]`
- 사용자 선택: OpenRouter가 아니라 OpenAI·Anthropic 직접. 모델 값 `oa:…`·`cl:…`(`gmModel`에 같이 저장), 키 `oaKey`·`clKey`(동기화 안 함), 목록 `extModels`(각 /v1/models에서 실시간)
- `aiCall`이 고른 모델이 외부면 `extCall`로 보낸다(브라우저 fetch. Claude는 `anthropic-dangerous-direct-browser-access`). 외부 모델은 자동 선택·대체·검토용에 쓰지 않는다(요금 원칙). 웹 검색·콘티 감정 보조(`cmp75AiFlush`)는 제미나이 전용
- 요금: Claude는 `CL_PRICE`, OpenAI는 적지 않음(토큰만 센다)
- 작업별 모델(2026-11-30, 사용자 요청): 기본 모델=간단한 작업, 「이야기 모델」`aiStoryModel`(`#ai-story`)=`opts.job==='story'` 호출. 표시한 곳: 글쓰기(WSYS), 콘티 쓰기·컷 추가·다시 쓰기·다듬기·검토·흐름·대사 추천·이야기 늘리기, 그림→글, 클리셰·캐스팅 플레이, 순서대로만화작업 `struct|line|cands|pick|syn|script|fix`. 새 이야기 생성 호출에는 `job:'story'`를 붙인다. 자동 선택 없음

## 2026-11-30 콘티 2단계: 체크한 엑스트라 정면 전신 한꺼번에
- `.ct-pk` 안 `exRow`: 체크(`PPICK`)한 엑스트라만 `exFullPrompt` — 한 사람 한 칸, 이름의 「N명」은 N칸, 한 장 10칸까지(5칸까지 1줄, 넘으면 2줄), 넘으면 장을 고르게 나눔. 기존 「엑스트라만」(상반신·전신 섞은 시트)은 그대로
- 순서대로만화작업 엑스트라(2026-11-30): 대사 글의 목록에 없는 화자를 「👥 엑스트라」로 → `P.extras=[{name,look,off}]`. 대사 글·캐릭터 단계에 `exHTML`, 요청문은 콘티와 같은 `window.__exFull`. `ctx`에 이름 포함, 콘티로 넘길 때 대본에 나오는 것만 `B.props`로

## 2026-12-01 순서대로만화작업 캐릭터 폴더
- 캐릭터 단계를 「이번 화에 나올 인물 · 엑스트라 · 나중에 나올 인물」 세 폴더(`.sq-folder`, 접힘 `P.fold`)로. 나중=`cast[i].later`, 엑스트라로 옮기면 `extras[i].full`에 카드 내용을 보관
- 나중 인물은 `ctx`에 표시, 대사 글·고쳐 쓰기의 인물 목록(`castNow`)에서 빠지고, 그래도 말하면 대사 글에 알림. 콘티로 넘길 때는 대본에 이름이 있을 때만
- 엑스트라 AI 생김새(2026-12-01): `exLooks` — 「빈 생김새 AI로 채우기」(`exai`)와 줄마다 「AI 생성/다시」(`exaiN`). 대본·기존 외모를 참고, 눈 묘사 없음
- 엑스트라 시트 한 번에 따기(2026-12-01): 요청할 때 칸 배치를 `exPlan`(콘티 `B.exPlan`, 순서대로 `P.exPlan`)에 남기고, 받은 시트를 넣으면 `__ppSliceGrid`가 배경 지우기 → 줄·칸 자르기, 항목의 `arts[]`(「N명」은 N개)에 저장. 썸네일을 누르면 PNG 내려받기. 콘티로 같이 넘어감
- (2026-12-01) 생김새는 이 화 줄거리(`e.syn`)를 기준으로. 「체크한 전부 한꺼번에」(`exaiall`, 적어 둔 것이 있으면 두 번) 추가
- (2026-12-01) 엑스트라 시트는 칸마다 위 전신 + 아래 얼굴. `__ppSliceGrid(…, face)`가 두 띠로 자르고 `faces[]`에 저장, `__ppFix.setFaces(이름, {n})`으로 3D 콘티 얼굴에 연결(무리의 둘째부터 「이름 2」). 얼굴을 딴 엑스트라는 `whoOf`가 화면 글에서 찾는다. 눈을 숨기는 규칙은 그대로

## 2026-12-01 대사 글 저장 기록 · 덮어쓰기 막기
- 사용자: 고친 대사 글과 엑스트라가 사라짐(원인 미확정). 찾은 위험: 순서대로만화작업 `save`가 단계 이동만으로 `at`을 올려 다른 기기·탭의 옛 사본이 드라이브 합치기에서 이길 수 있었고, `__stale`도 보지 않았다 → 내용이 바뀔 때만 `at`, 옛 화면은 저장 안 함
- `seqVers`(작품과 따로, GD_KEYS·BK_KEYS·gdMerge 합집합): 「💾 대사 글 저장」, 직접 고침·AI 바꾸기 전후·엑스트라 바꾸기 전·불러올 때 자동 기록, 되돌리기, 파일로 받기

## 2026-12-01 AI 3D 연출: 배경·자리·자세·표정까지
- 원인: 구도 컷은 `dataset.set=c.set||'none'`이라 배경이 늘 비었고, AI는 구도 번호만 골라 인물 자세·표정이 도감 그대로였다
- 구도 컷 배경: `c.set` → 없으면 장소·글에서 자동(구도에 자체 사물이 있으면 없음)
- 「3D 구도 자동 넣기」의 AI가 `set`·자리 순서(`c.who`)·인물별 `pose`·`emo`(`c.wp`)도 목록 안에서 고른다(`c3Stage`). 📌 고정 컷·직접 고른 배경은 그대로. `job:'story'`

## 2026-12-01 콘티 칸 종류 (인물이 아닌 칸) — `window.__panel`(컷 연출 자료 모듈), `picOf`
- 사용자: 인물만 나오는 게 아닌 컷이 많아 스토리보드 같다 → 1단계 칸 종류(2단계 페이지 판짜기는 아직)
- `PANELS` 30여 종(부분·사물·공간·연출), 화면 글 정규식으로 자동 판별. `c.pic`(''=자동, 'people', 키), 컷 편집 창 「칸 그림」, 「AI로 3D 구도 넣기」 뒤에 `panelAI`가 고름(`picAi`). 3D·선 그림 모두 2D 만화 선으로 그리고 그림 요청문에 `panelPrompt`
- 새 종류는 `PANELS`에 한 줄. 키는 저장값이라 바꾸지 않는다
- (2026-12-01) 에셋 배경: `window.__bgAssets`(내 에셋 「배경」 + 기본 팩) → 콘티 `bgAsset`이 장소 낱말과 에셋 이름을 맞춰 칸 배경으로(`c.bga`: 자동/none/id). 눈높이 컷만, 부감은 「위」 그림만. 쓰는 칸은 3D 배경 세트·바닥을 끄고 인물만 겹친다. 기본 팩은 교실 5장뿐
- **(2026-12-01 사용자 결정) 콘티 배경은 무조건 3D가 기본. 기본 팩 선화 배경 자동 적용은 없앴다 — 다시 넣지 않는다.** 내 에셋은 컷에서 직접 고를 때만(`c.bga`), 원본 그림

## 2026-12-02 콘티 6단계 정리 (사용자 결정 — 아래는 다시 넣지 않는다)
- 6단계 「컷 제작·다듬기」는 **3D 인형 컷 그림판 하나**: 장면별 보기(`#ct-sv`)·GPT 배경·인물 겹쳐 보기·선 그림 전환·올린 그림 표시·「GPT로 하기」·평면 칸 그림·에셋 배경 없음. 편집 창의 2D 항목(`.ct-cdfx` 등)은 CSS로 숨김
- **시트 합성·터치 편집 삭제** — `ceOpen`은 3D 카메라·배치(`ct3dOpen`)를 연다. 8단계도 합성 그림(`compPng`)을 쓰지 않는다(올린 그림 → 3D)
- 그림 올리기·자르기·편집·빼기는 7단계 `#ct-s7art`(`renderArt7`, 편집은 `openBatchImage(컷)`). 시트 점검(`#ct-shchk`)도 7단계

## 2026-12-02 3D 콘티 컷: 글에 적힌 것이 보이게
- **가림 검사 `d3Vis`**(draw3d, 카메라를 놓은 뒤): 컷 인물 머리·몸이 화면 안에 있고 세트·무대 사물에 안 가리는지 광선으로 확인 → 카메라 돌리기(±15~60°·180°)·당기기 → 그래도 안 되거나 사용자 카메라(`c.cam`)면 가리는 **배경 세트 조각만** 숨김(블렌더 GLB 세트는 `cam.near`로 잘라 냄). 무대 사물·구도 사물은 숨기지 않고 인물은 가림으로 치지 않는다. 결과는 칸의 `data-vis`(ok·move·hide·cut·fail). 가린 머리는 이름표·말풍선 꼬리 없음. 구도 도감 장면은 실제로 가릴 때만 카메라를 옮긴다
- 복도·계단 장면 무대는 인물 가로 자리를 벽 안쪽(±1.55 / ±1.4)으로. 한 사람 컷의 옆으로 봐야 읽히는 자세는 카메라가 ±68° 옆으로, 걷기·달리기 허리 위 컷은 다리까지
- `POSE_RULES`에 책상 내리치기·주먹 쥐기·따귀·멱살·손목·밀치기·뒷걸음·움찔·계단·문 열고 들어옴·휴대폰 보기·삿대질 등 추가(새 이름은 3D 전용, 선 그림에는 안 먹는다)
- 자동 어깨 너머(`stgOtsAuto`): 행동·손발·소품 컷은 제외, 이어지는 대화는 셋 중 하나를 일반 컷으로, 말하는 사람을 모르면 번갈아. `c.ots3` 0/1은 그대로 우선
- 클로즈업·가슴 위·삽입 컷은 `D3_PART_RX`(주먹·손목·손·발·눈·휴대폰·편지·시계·컵)로 `data-part`를 정해 `d3PartCam`이 맞춰 잡는다. 휴대폰·편지는 3D 판·막대로 크게, 얼굴 없는 시계는 3D 벽시계. 2D 그림·글자 텍스처는 쓰지 않는다(사용자 결정)
- 손이 닿는 동작(손목 붙잡기·멱살 잡기·따귀)은 장면 무대에서 상대 자리가 자동이면 `d3Contact`가 손이 닿게 마주(뒷짐이면 뒤에서) 세우고 옆에서 찍는다. 「책상 내리치기」는 3D 책상 소품(desk)이 손 밑에 놓인다. 손발·소품 컷은 옆 사람을 숨기고, 주먹 컷은 `d3Fist`로 쥔 손을 그린다
- (2026-12-02) 컷 📌 고정 단추를 컷 그림판에 다시 넣음(6단계 정리 때 장면별 보기와 같이 사라졌다). `c.s3lock`은 3D 구도 넣기뿐 아니라 `applyLines`(AI 쓰기·다시 쓰기)·흐름 수정·장면 글 지우기·뼈대 다시도 건드리지 않는다
- (2026-12-02) 「💬 대사 배정 점검」을 6단계의 접힌 줄(`.ct-dckd`, `#sv-dckb`·`#sv-dck`)로 되살림

## 2026-12-02 3D 배경 제작툴 시험판 — `bg_maker.html` (사전과 별도 페이지, 아직 링크 없음)
- 참고 그림 → 제미나이가 부품 키·붙는 곳·그림 속 네모(`box` 0~1000, [위,왼,아래,오른])와 카메라·방 값을 JSON으로 → 페이지가 역투영해 3D로 배치. 3D 좌표는 AI에게 묻지 않는다
- 키·기본 모델은 같은 주소의 `gmKey`·`gmModel`(없으면 창에서 입력, 저장 안 함). 모델 자동 선택 없음. 사용량은 `gmUsage`에 더함. 설계도는 `bgMakerPlan`·JSON 파일
- 실제 제미나이 정확도는 아직 확인 전
- (2026-12-02, Codex 검토 반영) three.js에 `integrity`(버전을 바꾸면 해시도 다시 계산) · 요청은 하나만, 그림 교체·설계도 불러오기·적용 때 취소, 2분 시간 제한, 읽는 중 고쳤으면 덮기 전에 확인 · 해 조명·재질 재사용/해제 · 설계도 검사(`has`·`ok`, 부품 160개 한도) · 고치던 JSON 글은 자동 저장이 덮지 않음(`DIRTY`, 「고친 글 버리기」) · 그림은 긴 변 600~1600px로 같은 비율
- 남은 한계(정확도, 아직 안 고침): 아랫부분 가린 물건의 거리, 카메라 기울기 없음, 옆벽·상판 위 배치 어긋남, `cabinet`을 「다른 것 위」로 해도 바닥. 제미나이 `responseSchema`도 아직 안 씀
- (2026-12-02) 「임시 시험판」 표시를 달고 사이트에 올림. 3D 화면 마우스 조작: 물건 끌어 옮기기(`item.move=[x,y,z]` 미터, 참고 그림의 네모는 그대로, 상판 위 물건은 받침을 따라감) · 빈 곳 끌어 돌리기 · 휠 확대 · 「보기 처음으로」「고른 물건 제자리로」
- (2026-12-02) 배경 제작툴 부품 대량 추가: 기본 39 + 묶음 352 = 391개(16분류). `assets/bgparts/` `common.js`(도구 `BGH`, `BGH.pack(분류)`) → `indoor.js`·`town.js`·`world.js`·`build.js`. 부품 형식 `{n, where, desc, size:[w,h,d], build(k,w,h,d)}`, 좌표는 바닥 가운데 원점·앞이 +z, `k.box/cyl/sphere/torus/poly/surf/light/rand`. `bg_maker.html`의 `extra()`가 자리에 옮기고 벽에 맞춰 돌림. 새 파일을 만들면 `bg_maker.html`의 script 목록에 추가. 부품 키는 저장한 설계도에 남으므로 바꾸지 않는다
- 함께: 크기 배율 `item.s`(「크게」「작게」·Shift+휠), 방 한도 깊이 60·좌우 40·높이 30m, 부품 검색·분류, 제미나이에 분류별 목록 전달(요청 글 약 1만6천 자)
- Codex로 만들려 했으나 사용 한도가 다 되어 Claude가 직접 제작
- (2026-12-02) 배경 제작툴 야외: 실내를 끄면 `room.ground`(8종)·`room.sky`(6종)·`room.far`(6종)를 `outdoor()`가 그림. 「간단한 설명」(`#desc`, `bgMakerDesc`)만으로 장면 생성 가능, 「요청문 복사」→「API 없이 쓰기」 칸에 답 붙여 적용. 충전금 소진 안내. 기본 화면 1200×675
- (2026-12-02) 폴리곤 스타일: 자연물(`isNature`: nat_·tree_·rock_·plant_·water_·poly_ 와 tree/bush/rock)만 `mesh()`의 `lowpoly()`가 공·원기둥을 각지게 바꿈. 책상·의자 같은 인공물은 그대로(사용자 결정). `PLAN.poly`·`PLAN.rough`, 부품별 모양 번호 `item.v`(「모양 바꾸기」). `assets/bgparts/poly.js` 덩어리 부품 10개
- (2026-12-02) 자연 부품 413개 추가(`nature_trees/rocks/plants/water.js`, 에이전트 4개 제작) → 라이브러리 총 814개
- (2026-12-02) AI 폴리곤 생성(`#aigen`, `bgMakerAiGen`, 기본 켬): 자연물·없는 사물은 제미나이가 `part:'custom'` + `shapes`(짧은 배열 b/c/x/m/p, `unpack`)로 만듦. 같은 이름은 도형 생략·복사. 사용자 결정: 책상·의자처럼 분명한 물건은 라이브러리, 토큰은 적게
- 토큰 절약: 부품 목록은 키만(설명 없음), AI 생성이 켜지면 자연 부품 제외, 부품 30개 이하, 보내는 그림 긴 변 1024, 출력 한도 16000, 2.5 flash 는 thinkingBudget 0. 요청문 약 7천 자
- (2026-12-02) 배경 제작툴 「AI 없이 만들기」(`assets/bgparts/scenes.js`, `window.bgScenes`): 장면 틀 19개(미터 좌표 → box 변환), 다시 섞기, 설명 낱말 인식(장소·날씨·바닥·원경·부품 이름·개수), 흩뿌리기, 되돌리기. 요금 때문에 사용자 요청. 장면에 새 부품 키를 쓰면 존재 여부 확인
- (2026-12-02) 장면 100개(현대 학원물 1~50, 판타지·이세계 51~100): `assets/bgparts/set_a~d.js`(새 부품 237개, 에이전트 4개). 에셋 모음 「기본 3D 에셋 팩」에 `assets/pack/bg/sNNN.glb`+`thumb/` 등록(index.json의 `thumb`·`scene`), `bg_maker.html?scene=sNNN`으로 열림. GLB는 색상별로 합친 메시(위치만, 외곽선 없음)라 장면을 고치면 다시 내보내야 한다. 콘티 구성기 3D 배경과는 아직 연결 안 함
- (2026-12-02) 콘티 구성기 3D 배경에 제작툴 장면 100개 연결: `D3_PACK`(키 s001~s100, 이름·분류·앞뒤 옮김)이 `D3_GLB`에 등록되고 컷 편집의 「3D 배경」에 「현대 학원물」「판타지·이세계」 묶음으로 나온다. `d3GlbParse`는 법선 없는 파일을 각진 면으로, `d3GlbMat`는 '#rrggbb' 이름을 옅은 흑백 톤으로 바꿈. 자동 선택(`D3_SET_RX`)과 AI 배경 추천 목록(`D3_SETS`)은 그대로 둠 — 토큰 때문에 100개를 AI에게 보내지 않는다. 장면을 고쳐 GLB를 다시 내보내면 `D3_PACK`의 옮김(m)도 확인
- (2026-12-02) 에셋 모음 「기본 3D 에셋 팩」에 「지금 목록 N개 한 번에 ZIP」(`dlPack`, 분류·검색 필터를 따름). `zipArchive`가 다른 묶음에서 안 보여 기존 「지금 목록 ZIP」도 막혀 있었음 → `window.zipArchive`로 내보냄
- (2026-12-02) 에셋 모음 「기본 3D 에셋 팩」 사이트 안 3D 보기: 그림이나 「🔍 3D로 보기」를 누르면 목록 아래에 보기 창(`pvOpen`, three는 이미 불렀으면 재사용·아니면 jsDelivr 0.186.1). 제작툴 장면은 「안에서 둘러보기」(카메라 위치 고정, 끌면 고개 돌림, 휠=시야각)와 「밖에서 돌려보기」, 윤곽선 켜고 끄기. GLB 읽기는 `pvParse`(위치·색만)
- (2026-12-02) 완성 콘티 내려받기에서 첫 컷 위·마지막 컷 아래로 올린 말풍선이 그림 끝에서 잘리던 문제 수정: `fxEdgePad`(첫·마지막 컷 풍선을 미리 그려 삐져나온 만큼 맨 위·아래 여백 확대, 컷 높이의 0.65배까지), `spRender`·`buildStrip` 적용, 파트 캐시 열쇠에 'pad2'. 장면 전환 잇기 개선 기획과 고덱스 인수인계는 `docs/codex/CONTI_SCENE_TRANSITION.md`

## 콘티 장면 전환·3D 자세 (2026-12-02)

- 인수인계의 진단대로 기존 장면 전환은 설명에 머물렀다. 개선 전 규칙은 좁은 첫 컷에 장소 경고만 냈고, 내보내기 간격은 장면 경계마다 200px이었다. 이제 `TR_FX`와 `trSuggestion`이 색인의 전환 기법을 참고해 설정 숏·사이 자막·회상 표시를 제안한다. 「이대로 넣기」로 적용하고 되돌릴 수 있다. 장면 「설명」에서도 전환을 고를 수 있다.
- 800px 기준 기본 간격은 장소 이동 200px, 시간 경과 260px, 이어짐은 같은 장소 80px·장소 미상 96px·장소가 다르면 140px이다. 수동 간격·전체 배율을 적용하고, 시간 정보가 없으면 「시간이 지난 뒤」를 후보로만 띄운다. 「장면 전환 자동 보조」(`ctTrAuto`, 기본 켬)에서 끈다.
- 첫 컷과 장면 설명으로 3D 배경을 고르고 밤·비·눈 분위기를 공유한다. 기존 세트와 제작툴 배경 100개를 브라우저에서 판별하며, 직접 고른 배경·이미지를 우선한다. 제작툴 목록은 AI에 보내지 않는다.
- 콘티 글의 화면 설명에 자세를 적고 인물 칸에서 3D 자세 이름을 받는다. 3D 구도 선택은 기존 자세·방향·세부 동작을 유지하고, 화면 설명 추정은 빈 자세에만 쓴다. 이미 저장된 구도와 고정 컷은 다시 고르는 기존 동작을 따른다.
- 8단계와 내려받기의 사이 자막은 컷 앞에 배치된다. 가장자리 여백은 큰 효과와 꼬리까지 반영하며, 파트 캐시는 여백·배경이 바뀌면 다시 만든다(`pad3`).

## 2026-12-05 3D 콘티 6단계: 공유 무대 카메라 의도 · AI 자세 갱신 · 전환 컷 오류 (Claude, `docs/codex/CONTI_3D_STAGE6_DESIGN.md` 1단계)
- 공유 무대(`c3ApplyAutoShot` shareStage)에서 구도 번호를 지워도 **`c.s3i`={id,a,m,t,ots,src:'ai'}** 로 카메라 의도를 남긴다(손 카메라 `c.cam`과 별개). `stgData`는 `c.s3i`가 있고 `c.cam`이 없으면 초점(t 자리 → 인물 칸 순서 이름)·어깨 너머(ots01 = 0번 어깨 너머로 1번, 렌더용은 [보이는 사람, 앞사람])·좌우 각도(a, ±80°)·거리 배수(m, 0.7~1.6)를 쓰고, 컷 순서로 돌리는 각도(0·22·-22·36·-36)와 자동 어깨 너머는 쓰지 않는다. `fix:1`이면 가림 보정이 카메라를 돌리지 않는다(배경 조각 숨기기만)
- 두 사람 구도는 도감 안 두 인물을 잇는 선 기준의 카메라 방향을 장면 무대의 두 자리로 옮겨 각도를 계산한다(±150°, 「앞사람 등, 뒷사람 얼굴」이 등 너머로 잡힘). 계산 결과가 정면(±8° 안)이면 컷 순서로 0·14·-14·24·-24° 비낀다
- 컷 편집에서 샷·앵글을 바꾸거나 도감 구도를 직접 고르면 `c.s3i`를 지운다. 「AI로 3D 구도 넣기」는 `c.s3i`도 이미 넣은 컷으로 센다
- `c3Stage`: AI 자세(`poseAi`)·표정(`emoAi`, 새 표시)은 새 제안으로 바꾼다. 직접 고른 것은 그대로. 이어지는 자세(`C3_HOLD` 앉·기대·눕·무릎·웅크·엎드·쪼그) 위에 서 있는 자세는 덮지 않는다(`c3KeepPose`). 컷 편집 저장 때 손대지 않은 AI 자세·표정은 AI 표시를 유지. 인물 순서(초점 자리) 반영도 `c.s3i`일 때 적용
- `renumber`: 판 막대(`B.band`)가 비면 하나 만든다(전환 적용이 오류로 멈추던 원인). 수동 「장소 전환 3컷」 첫 컷은 `trBgSide:'before'`, 화면 글 장소는 「 · 때」를 뗀다. 전환 묶음(`c.trGroup`)이 있는 경계는 `trSuggestion`이 다시 제안하지 않는다
- 남은 것(기획서 2~3단계): 지속 자세를 장면 단위로 이어 가기, 역할 중심 후보, 7단계 GPT 요청문에 `c.s3i` 설명 넣기

## 2026-12-05 — 내가 만드는 3D 자세 (MOD:userposes / CSS:userposes)
- 「만화 자세·구도」 페이지 3D 구도 도감 맨 위(「＋ 새 자세 만들기」·내 자세 목록·내보내기/가져오기)와 콘티 컷 편집 「구도·인물·효과」 접이 안(`.ct-newpose`)에서 연다. 전체 화면 편집창: 3D 인형 1개(끌어서 돌리기, 정면·옆·뒤·위), 관절 슬라이더(왼팔·오른팔·왼다리·오른다리·몸통·머리·몸 전체·높이·소품), 시작점 복사(기존 자세 불러오기), 좌우 복사·바꾸기, 되돌리기, 「이어지는 자세」 체크.
- 저장: localStorage `userPoses` = 기록 묶음 `{items:{이름:{id,name,hold,P,at}},gone:{}}` (`recPut`/`recDel`). `GD_KEYS`·`REC_KEYS`·`BK_KEYS`에 `userPoses` 추가 → 드라이브 동기화(`recMerge`, 이름별로 나중에 고친 쪽)·백업에 포함.
- 시작할 때 `upLoad()`가 `POSE3`에 합치고 `POSE_X_G['내 자세']`에 넣는다 → 자세 고르기 칸(`d3PoseXOpts`의 「3D 자세 · 내 자세」), `c3Stage` 검증, AI 3D 구도 넣기의 자세 이름 목록(`Object.keys(POSE3)`)에 자동으로 나온다(따로 덧붙이지 않음). 이름이 기존 자세와 겹치면 저장·가져오기에서 막는다(기존 것이 우선). `FIG_SEL` 자세 목록에는 넣지 않았다(3D 고르기 칸에 이미 나옴).
- 이어지는 자세: `UP_HOLD[이름]=1`이면 `c3KeepPose`가 `C3_HOLD` 정규식과 같이 취급(c3KeepPose 한 줄만 고침).
- 편집창의 임시 자세 키는 `모캡·편집중`(AI 목록에서 빠지게 모캡 접두어, 닫을 때 삭제). 컷 편집의 `.ct-newpose` 클릭은 컷 칸이 클릭을 막아서 document 캡처 단계에서 받는다. 시험용 접근: `window.__userPoses`.

## 2026-12-05 — 그림에 맞춰 내 3D 구도 만들기 (MOD:userc3 / CSS:userc3)
- 「만화 자세·구도」 3D 구도 도감의 내 자세 칸 아래 「＋ 그림에 맞춰 구도 만들기」(내 구도 목록·고치기·지우기·한 줄 복사·내보내기/가져오기). 전체 화면 편집창(`.oc-ov`): 참고 그림(내 기기에서 고름, 저장·전송 안 함, 투명도 슬라이더, 그림 비율에 가까운 칸 w/n/s/t/v/p 자동) 위에 3D 화면. 인물 1~4명(자세 `POSE3`·내 자세·표정·소품·x·z·방향·높이), 카메라(거리 7종·돌림·높이·기울임·화각 0=자동·거리 배수·화면 위치 x/y·초점 @·어깨 너머 ots·1인칭 pov), 화면 끌기(카메라 돌리기 / 인물 옮기기 모드). 기존 구도에서 시작, 「한 줄」 칸에 붙여 넣어 화면 만들기.
- 저장: localStorage `userC3` = 기록 묶음 `{items:{이름:{id,name,cat,line,at}},gone:{}}`. `line`은 `C3_SRC`와 같은 「이름|카메라|인물|의도|사물」 한 줄, `cat`은 개발자가 C3_SRC에 붙일 때의 갈래 키. `GD_KEYS`·`REC_KEYS`·`BK_KEYS`에 추가. 그림은 저장하지 않는다.
- 시작할 때 `ocLoad()`가 `C3_LIST`·`C3_BY`에 갈래 `mine`(「내 구도」)로 합친다(이름이 기존 구도와 겹치면 기존 것 우선). 그래서 도감·콘티 컷 편집 「3D 구도」·AI 3D 구도 자동 넣기 후보·`c3ApplyAutoShot`/`stgData`가 그대로 읽는다. 고른 갈래는 `e.cat2`로 두고 `c3AutoPick`(규칙 점수)·`c3Suggest`가 `e.cat`과 같이 본다(그 두 줄만 고침). 이름을 바꿔 저장하면 이전 이름을 쓴 컷의 구도 연결은 끊긴다.
- 한 줄 왕복: `ocLine`(상태→한 줄)·`ocEntry`(한 줄→상태). 도감 302개 모두 왕복 시험 통과(`.0` 같은 0 높이는 생략돼 의미는 같다). 시험용 접근 `window.__userC3`.

## 2026-12-05 — 칸 모양: 사선 칸 · 겹친 칸 · 칸 밖 인물 (MOD:panels / CSS:panels)
- 컷 필드(없으면 예전 네모 칸): `c.shape={skT,skB}`(위·아래 변 기울기, 칸 높이 %, -12~12, 양수 ↗·음수 ↘; 이웃 컷이 같은 값이면 틈 일정) · `c.over={side:'l'|'r',w:25~70,ov:20~100}`(앞 컷 위로 겹치는 작은 칸, 첫 컷은 무시) · `c.pop=4~40`(인물이 칸 위 테두리를 넘는 정도, 칸 높이 %).
- 6단계 컷 편집 「칸 모양」(`shUI`/`shApply`, 저장 때 반영). 판 그림: `cutData`가 `data-shape`/`data-pop`을 넣고 `drawCv`가 그림 뒤 칸 밖을 비우고(`shMask`) 사다리꼴 테두리(`shBorder`)를 그린다. 겹친 칸은 `shBoard`가 앞 컷 캔버스 위로 끌어올리고(음수 margin) 칸 밖 인물은 `.ct-pop` 캔버스를 칸 위에 얹는다.
- 칸 밖 인물: `draw3d`에 `o.pop`(카메라를 pop×0.6% 올림)과 `o.popLayer`/`popEx`(같은 카메라로 위를 넓혀 찍되 배경·바닥·사물은 숨겨 인물만 투명 배경으로, `shPopDraw`). 판은 `.ct-pop`, 완성 콘티는 `cutImg` 래퍼가 `cv.__pop`으로 붙인다.
- 완성 콘티: `buildStrip`/`spRender`/`spPlan`이 `shF`(겹친 칸 높이)·`shGap`(겹침은 음수 간격, pop은 위 간격 ≥ 튀어나온 만큼)·`shPaint`(클립·테두리·인물 층)·`shFx`(겹친 칸 안 말풍선)를 쓴다. 모양 없는 컷은 예전과 바이트까지 같은 그림. 8단계 「최종 편집」 미리보기는 사선(흰 모서리)만 보이고 겹침·칸 밖은 완성 PNG에서만 보인다.
- `CT_LAY`: 「사선으로 쪼갠 대치」「겹친 인서트」「칸을 뚫고 나오는 인물」 추가(S의 `sh`·`ov`·`pop`), `layApply`/`layKeep`이 shape·over·pop도 다룬다. 7단계 GPT 요청문은 `stage3dPrompt`→`shPrompt` 한 줄.
- 한계: 왼·오른 변 사선은 없다. 그림(c.art)이 있는 컷은 칸 밖 인물 층이 없다(사선·겹침은 됨). 겹친 칸 안 말풍선은 작은 칸 폭 기준이라 좁다. 판에서 겹친 칸은 앞 컷 설명 글 일부를 가린다.


## 2026-12-05 5단계 「직접 전환 선택」 바로 적용 [[MOD:trdirect]]
- `backgroundTransitionRow`의 select를 고르면 `trDirectChange`가 `trReplaceBundle(scene,style,detail)`을 바로 부른다(되돌리기·기존 묶음 confirm 그대로). 「대사 다리」는 입력칸이 비면 초안만 두고 안내, 「미정」은 이미 적용된 전환이 있으면 아무 것도 안 하고 안내(되돌리기는 6단계). 카드에 상태 한 줄(`trDirectState`)과 「6단계에서 보기」 단추. `trReplaceBundle`/`insertCuts`/`renumber`는 손대지 않음.


## 2026-12-05 컷 그림판 고정·카메라 버튼 위치
- 6단계 컷 카드의 「📌 고정」(`.ct-pin3`)·「🎥」(`.ct-cam3`)를 그림 위쪽 가운데에서 **그림 오른쪽 아래 구석**으로 옮김(반투명 .72, 36px 이상, ResizeObserver로 그림 높이 따라감). 고정 안 됨은 「📌」만, 고정되면 「📌 고정됨」(검은 바탕). 기능·s3lock 저장은 그대로.

## 2026-12-05 인물 브러시 창 고침 (brush)
- 「3D 배경 깔기」가 빈 화면이던 원인: `comicOpenSketch`의 `renderBase`가 `{...overlay.cut}` 복사본을 `batch3d`에 넘기는데, `cutPlace(c)`는 `B.cuts[n-1]===c`일 때만 장면 장소를 찾아서 「자동 (장소에서)」일 때 장소가 없어 3D 세트가 빈 방이 됐다. `_pl:cutPlace(overlay.cut)`을 shot에 넣어 고침. (캔버스 CSS 배경 자체는 정상)
- `[[CSS:brushfix]]`: 그림판 얇은 테두리·옅은 격자(배경 없을 때, CSS만이라 저장 그림엔 안 들어감), 아래 「저장하고 닫기」 줄 sticky(`.ab-bar`), 창이 열린 동안 🔎 돋보기 숨김, 창 높이 제한.

## 2026-12-05 이어지는 자세를 장면 동안 인물별로 이어 가기 [[MOD:holdpose]]
- 전에는 `cutData`가 **바로 앞 컷**만 보고 앉기·기대기·무릎 꿇기를 이어받아서 손 인서트·그 사람이 안 나오는 반응 컷을 끼우면 서 있는 걸로 그려졌다(옛 블록은 `if(false && …)`로 꺼 두고 `hpApply`가 대신한다).
- `hpSceneStates(장면)`: 장면 시작(전환 묶음 뒤)부터 컷 순서로 인물별 마지막 이어지는 자세(`C3_HOLD`·`UP_HOLD`)를 기억. 화면 글에서 그 이름 뒤 조각(문장 끝·다른 이름 앞까지, 최대 24자)에 앉/기대/무릎 꿇음이 나오면 기억, `HP_LEAVE`(일어남·걸어감·나감·떠남 등)가 나오면 지움(마지막에 나온 것이 이김). 컷에 직접·AI로 넣은 `c.wp` 이어지는 자세도 기억, 달리기류(`D3_TRAVEL`)는 지움. 인서트·빈 컷·그 사람 없는 컷은 그대로 지나감. 저장 안 함, 렌더 때 계산하고 장면별 캐시(`HP_CACHE`, 컷 글·인물·`wp`가 바뀌면 키가 달라져 새로 계산).
- 적용(`hpApply`·`hpOff`): 자세가 비었거나(글 추정 포함) AI가 준 서 있는 자세(`poseAi`, 이어지는 계열 아님)면 지속 상태로 바꿈. 직접 고른 자세·AI가 준 이어지는 자세·달리기/닿는 자세(`D3_TRAVEL`·`D3_CONTACT`)는 그대로. `stgData`의 all(화면에 안 잡히는 인물)에도 같은 상태. 3D 구도 도감 컷(`c.s3`)에도 적용된다. 시험용 `window.__holdPose.at(컷번호)`.

## 2026-12-05 공유 무대 컷(c.s3i)의 카메라 의도를 GPT 요청문에 [[MOD:s3iprompt]]
- `c3iText(c)`→`{en,ko}`(없으면 null): 구도 이름·뜻(`C3_BY[id].desc`), 어깨 너머면 "over A's shoulder looking at B", 아니면 좌우 각도(a>0 오른쪽, ±8° 안은 정면), 초점 인물(`t`), 거리(`m`≤.85 가깝게, ≥1.25 멀리). 자리 번호는 `whoOf(c)` 칸 순서로 이름을 바꾼다(stgData slot과 같다). 샷 크기는 기존 `Shot:` 줄을 쓰므로 안 넣는다. 손 카메라 `c.cam`이 있으면 이름·뜻만 한 줄.
- 붙는 곳: `stage3dPrompt(c, ko)`(영어 `ctKeyPrompt`·`ctGptPrompt`, ko=1이면 한국어 — 7단계 GPT 일괄 묶음 칸 글), `ctPagePrompt`의 PANELS 줄, `compDesc`(컷 편집기 「구도:」·`shotComp` — 영어 줄 + ko 끝). 묶음 칸 글의 쓸모없던 `카메라 {}`는 s3i 컷에서 뺐다.

## 2026-12-05 3D 구도 후보: 컷 역할 [[MOD:c3role]] (roles 에이전트, 기획서 2.1·3.3절)
- `c3Role(c)`: 컷마다 역할 하나 — 공간(ls/els·장면 첫 컷)·손·소품(insert)·여운(말 없음/침묵)·반응(화면 글 「바라본다·듣는다·놀란다·굳」 또는 대사 없고 앞 화자와 다른 인물)·화자(대사 있음)·이동(걷·달리 등). 글자 규칙만, AI 호출 없음
- `c3AutoPick(c,used,8)`의 k 경로는 `c3RolePick`으로 끝낸다: 기존 숏·거리 일치 가점을 빼고 역할 가점(`c3RoleBonus`: 화자·반응=대화 갈래·어깨 너머·초점, 공간=넓은 숏·사물, 여운=여백·뒷모습 …, 「내 구도」는 역할이 맞으면 +6), 화면 글에 없는 사물·장소 이름(계단·선물·벤치·간식 … `C3R_THING`)은 -12, 대화 인원 2명 이상에서 대화 갈래가 아니고 글에 갈래 낱말도 없으면 -6. 상위 16개에서 화면이 서로 다른 것(`c3CamSig`/`c3CamDiff`: 거리·돌림·초점·어깨 너머 중 2가지 이상, 모자라면 1가지)을 점수 순서로 8개. 화자·반응 컷(2명 이상)에는 어깨 너머가 없으면 하나 바꿔 넣는다
- AI 입력 컷 줄에 `| 역할: 반응` 추가(응답 형식 그대로, SYS3에 한 문장). 규칙 경로 `c3AutoRules`는 같은 `c3AutoPick(…,8)[0]`을 쓴다
- `c3OtsFace(c)`(AI가 고른 직후): 화자·반응 컷의 어깨 너머에서 얼굴이 보이는 쪽을 화자(말하는 사람)/반응하는 사람으로 맞추도록 `c.who` 순서만 바꾼다 — 컷마다 A→B/B→A가 뒤집혀 보인다
- 시험(카페 2인 6컷, /tmp/roles): 후보 중 어깨 너머 있는 컷 0/5 → 화자·반응 컷 2/2, 엉뚱한 사물·장소 후보 10개 → 0개

## 2026-12-05 대사 연출 기법 공용 모듈 `[[MOD:dlgfx]]` (dlgdata)
- Codex가 따로 만든 `comic.html`(만화 대사 연출 노트)의 데이터·추천 규칙을 사전 본문에 옮겼다. 자작 데이터라 저작권 문제 없음. 위치: **메인 `<script>` 안, `[[/MOD:ctfx]]` 바로 뒤**(데이터 `// [[DATA:dlgfx]]`: `DLGFX_ROWS` 300행 `[번호,갈래,목표키,제목,예시,패턴,연출방법]`, `DLGFX_PROFILES` 목표 12개, `DLGFX_LABELS` 패턴 20종의 준비·드러나는 컷 이름). CSS는 `[[CSS:dlgfx]]`(`[[/CSS:ctfx]]` 뒤). 메인 스크립트 안이라 콘티 구성기(`contiRules`)·순서대로만화작업(`[[MOD:seqwork]]`)에서 `window.__dlgfx`로 쓴다. `contiRules`·`cutPrompt`(콘티 구성기)도 같은 메인 스크립트라 부를 수 있다(파일 끝의 별도 `<script>`들에서 쓸 땐 `window.__dlgfx` 확인 뒤).
- 창구 `window.__dlgfx` (AI 호출 없음, 같은 입력이면 같은 결과):
  - `list()` 300개 `{id,group,goal,title,example,pattern,direction}` / `get(id)` / `groups()` `[{name,count}]` 30갈래 / `goals()` `[{key,label,reason,priority,count}]` 12목표(key: 속마음·호흡·관계·시간·관점·단서·공개·전환·말투·갈등·유머·긴장)
  - `recommend(sceneText,{goalText,line,clue,timing,goal},n=6)` → `[{…항목, score, reasons, goalLabel}]`. comic.html `findTechniques` 규칙 그대로(시험: 예시 장면 7개에서 상위 6개·점수·이유 모두 같음). `timing`은 'auto'(기본)·'중간 컷'·'장면 끝'·'다음 장면'(bridge·page 기법 가점/감점에 쓰임), `goal`은 목표 키(빈 값이면 장면 글에서 추정)
  - `timing(entry|id, option, goalKey)` → '중간 컷'|'장면 끝'|'다음 장면' (`inferTiming`: page·bridge는 항상 다음 장면, option이 auto/빈 값이면 갈등·호흡 목표는 중간 컷, 나머지 장면 끝)
  - `promptLine(entry|id, timing, clue)` → AI 요청문에 넣을 한 줄. 예: `기법 #13 「중요한 순간의 앞뒤에만 글 넣기」(침묵) — 대사 사이에 핵심 행동만 있는 무언 컷을 둔다. 드러나는 곳: 장면 끝. 단서: …` (단서 없으면 그 문장 생략)
  - `panelPlan(entry|id, timing)` → 글자 없는 컷 골격 `[{label,role,key,newScene?}]`: 도입(공간) → 준비 컷(`key:'open'`) → silence·rhythm이면 사이 컷(반응) → 드러나는 컷(`'payoff'`, 다음 장면이면 `newScene:true`) → 중간 컷이면 마무리(반응). label은 `DLGFX_LABELS`
  - `roleOf(pattern)` 패턴 → `c3Role`과 같은 낱말: silence·rhythm·ending→여운, clue·draft→손·소품, reveal·contrast·view→반응, bridge·page·time→공간(c3Role에 「전환」이 없어 장면을 넘기는 패턴은 공간으로), 나머지(exchange·echo·voice·subtext·split·placement·tension·swerve·outcome)→화자. `patternName(pattern)` 한국어 짧은 이름(침묵·박자·되풀이…), `show(id)` 색인 페이지의 대사 연출 탭을 열고 카드로 이동
- 화면: 기존 `#ctfx` 섹션(콘티 연출 색인)에 탭 두 개 「컷 연출 색인 / 대사 연출 기법 (300)」(모듈이 `ctfx-root` 앞에 단추를 넣고 `#dlgfx-root`를 뒤에 붙인다. 새 섹션 id 없음). 검색(공백으로 여러 낱말, 번호, 이름·예시·연출·갈래·목표·패턴)·갈래 30·목표 12 거르기, 카드에 번호·갈래·목표·패턴 칩·예시·연출 방법·「요청문 한 줄 복사」. 탭은 열 때 처음 만든다.
- 시험 폴더 `/tmp/dlgdata/` (`cmp.js` 추천 비교, `t.js` 화면). 다음 에이전트는 `window.__dlgfx` 존재를 확인하고 쓴다(없으면 기존 동작).

## 2026-12-05 순서대로만화작업 대사 글에 연출 기법 `[[MOD:seqtech]]` (dlgseq)
- 위치: `[[MOD:seqwork]]` 안(`PAGE_ON.seqwork` 바로 앞), CSS `[[CSS:seqtech]]`. 「대사 글」 단계(`script`) 장면 고정 칸 아래 `.sq-techbox`에 장면마다 「연출 기법」 선택(`__dlgfx.recommend` 상위 6 + 없음 + 번호 입력)·알아차릴 시점·나중에 보여 줄 단서·「이 기법으로 다시 쓰기」(`scRewrite(e, 요청, only)`, 고정 장면 제외).
- 저장 필드: `e.tech={장면 머리글 첫 줄: {id,timing,clue}}`(같은 머리글은 `#2`…, `timing`은 'auto'|'중간 컷'|'장면 끝'|'다음 장면'). 대본 쓰기 전 미리 고른 것은 `e.techPre={줄거리 문장번호: {…}}`(줄거리 문장 단위, 전체 쓰기 뒤 같은 순서의 장면 머리글로 옮겨 `e.tech`가 됨). `scRewrite`가 머리글이 바뀌면 `dxRekey`로 따라가게 한다.
- AI 요청: `scRewrite`(고치기·장면 다시 쓰기·고정 빼고 새로 쓰기)와 전체 쓰기에 `dxPrompt`/`dxPromptAll`이 기법이 정해진 장면만 `__dlgfx.promptLine` 한 줄 + 규칙 한 줄을 덧붙인다(없으면 아무것도 안 붙임).
- 콘티로: `toconti`가 장면마다 `tech:{id,timing(자동이면 풀어서),clue}`를 `__ctFromSeq`에 넘기고, `__ctFromSeq`가 `B.scenes[i].tech`로 저장한다(기법 없으면 필드 없음). `window.__dlgfx`가 없으면 이 화면 전체가 빠지고 기존 동작.

## 2026-12-05 콘티 구성기: 장면별 대사 연출 기법 `[[MOD:dlgconti]]` (dlgconti)
- 장면 객체 새 필드 `tech:{id,timing,clue}`(flow/plan/skScenes 어디든 `sceneStore`가 주는 객체에 저장, 없으면 예전과 같음). `flowScenes`의 plan 경로가 `tech`를 넘기게 한 줄 고침. 위치: `_scCP` 감싸기 바로 뒤(`// [[MOD:dlgconti]]`~`[[/MOD:dlgconti]]`), CSS `[[CSS:dlgconti]]`.
- 6단계(컷 판) 장면 카드 「⋯」 메뉴에 「연출 기법」(`data-sc="fx"`: `__dlgfx.recommend` 상위 6 + 없음 + 번호 + 알아차릴 시점 + 단서, 저장 `fxsave`)과 「기법으로 다시 쓰기」(`fxredo`: 기법이 없으면 추천 1순위를 붙이고 기존 `redoScene` 호출). 카드에 「연출 기법」 줄 표시(`dcCardLine`).
- `cutPrompt`를 한 번 더 감싸 그 범위에 겹치는 tech 장면만 `[장면 연출 기법 — 따른다]` + `promptLine` + `panelPlan` 컷 순서(도입 → 준비 컷 → 사이 컷(무언) → 드러나는 컷)를 붙인다. 4단계 AI 쓰기·장면 다시 쓰기 모두 이 경로.
- `dcRoles()`: 드러나는 컷(장면 끝=마지막, 중간 컷=가운데, 다음 장면=다음 장면 첫 컷)에 `c.techRole=roleOf(패턴)`. 📌고정(`s3lock`) 컷은 건드리지 않음. `c3Role` 맨 앞이 `techRole`을 먼저 쓴다 → 6단계 AI 3D 요청 `| 역할:`에 반영. `applyLines`를 감싸 AI 결과가 들어오면 다시 계산, tech를 저장·삭제할 때도 계산. 한계: 컷·장면을 옮기면 다음 저장/쓰기 때까지 techRole 위치가 어긋날 수 있음.
- 단편 만화 작업(`autoComic`): 콘티 초안 요청 글에 한 줄(장면마다 기법·드러나는 컷 앞에 준비 컷) 추가, 초안을 저장할 때 장면마다 `recommend` 1순위를 `tech`(timing 자동)와 `techRole`로 붙임. 콘티 구성기에서 바꿀 수 있다.
- 시험 `/tmp/dlgconti/` (t1·t4·t5.js, 스크린샷 form.png·card.png).

## 2026-12-05 만화 연출 반영 1단계 — 역할별 샷 크기 가점 (`[[MOD:c3manga]]`, docs/manga-3d-handoff 브랜치 `CONTI_3D_MANGA_HANDOFF.md` 1단계)
- `C3_SHOTSTAT`: 만화 이미지 1,000개·4,549컷 익명 집계(역할×인원 → [n, wide, mid, close]). 원본은 브랜치의 `docs/codex/cut-reference/shot-distribution.json`
- `c3RolePick`에서 `c3RoleBonus` 다음에 `c3MangaBonus` = min(2, 2×그 샷 수÷집단 수). 인원은 `ctWho(c)`, 표본 5개 미만이면 역할 전체(*), 도감 카메라 s가 wide→wide, full/knee/waist/chest→mid, face/eye→close, 그 밖 0
- 6단계 「🧍 AI로 3D 구도 넣기」 옆 체크 「만화 연출 반영」 → localStorage `c3Manga`('1' 켬, **기본 끔** — 1차 비교 뒤 결정). 설정만으로 다시 그리거나 저장하지 않음
- 카페 2인 6컷 고정 응답 비교: 끔 = 직전 main(3adf1e3)과 후보 8개 순서까지 같음, AI 호출 수 같음(2). 켬은 4번 반응 컷 후보 8번째 하나만 바뀜(넓은 「먼 거리에서 부르기」→ 「포옹 — 어깨에 묻은 얼굴」) — 가점이 작아 최종 선택은 같았다
- (같은 날 이어서) 대립(복도)·고백(옥상) 장면까지 비교: 통계 가점은 샷 크기를 콘티가 이미 정한 컷(CU·LS 등)에서 정반대로 밀어(고백 CU → 「갸웃」 등) 오히려 나빠져서 **크기가 열린 컷(ms·two·빈칸)에서만** 쓰게 바꿈 → 세 장면 모두 켬/끔 최종 선택이 같다(효과 거의 없음, 2단계 흐름에서 쓰임새를 다시 본다)
- `C3R_THING`에 글에 없는 **동작·자세** 감점 추가(포옹·키스·주먹/싸움·무릎 꿇기·업기·춤·달리기·손잡기·붙잡기·탁자·걷기·앉기). 대화 컷의 「포옹」, 복도 대립 첫 컷의 「탁자 마주 앉기」, 옥상 여운 컷의 「걷다가 한 명이 멈춤」이 빠졌다. 「멈춤」이 /춤/에 걸리던 것처럼 낱말이 겹치지 않게 주의
- (12-06) 4,549컷 관찰로 `c3RoleBonus` 숫자 조정: 화자·반응의 어깨 너머 가점 7→3(후보 1개 넣기는 유지), 2인 화자·반응은 중간 샷(band 1) +2/+3, 1인 반응은 가까운 샷 +2, 여운은 중간 샷 +2. 대립 장면에서 어깨 너머 연속이 줄고 투숏·마주 서기가 섞였다. 옥상 고백 3번(「고개를 돌려 본다」)이 「뒤돌아선 채 대답」으로 바뀌는 어긋남은 남음(가짜 AI가 1순위만 고르는 시험 — 실제 AI는 글을 본다)
- Codex 추가 판독 지시서: `docs/codex/MANGA_CUT_EXTRA_FEATURES.md`(각도·카메라 쪽·어깨 너머·초점·시선·두 사람 배치, 일치율, 앞 컷>이 컷 흐름)

## 2026-12-06 GPT 컷 요청문: 앞뒤 컷 이어짐·컷 역할 [[MOD:gptflow]] (gpcont)
- `gptx`에 3개 등록(`[[/MOD:gptx]]` 바로 아래): `side`(`gfSideLine`) · `hold`(`gfHoldLine`) · `role`(`gfRoleLine`). 요청문 함수는 그대로.
- side: `gfSides(c)`가 `stgData`의 인물 자리(sx·sz·syaw)로 렌더와 같은 식(카메라=초점 인물 중심에서 `bx,bz` 방향 `dd`만큼, 어깨 너머는 앞사람 뒤)을 옮겨 화면 좌우(-1..1)를 계산. 화면 밖 인물은 뺀다. 2명 미만이면 줄 없음. 같은 장면 앞쪽 가장 가까운 좌우 컷(`gfPrevSides`)과 순서가 같으면 "(same sides as the previous panel)", 뒤집히면 "Camera crosses to the other side here — …". 어깨 너머는 앞사람(뒷모습)·보이는 사람 쪽. 계산 안 하는 경우: 도감 구도 `c.s3`·손 카메라 `c.cam`·손발/소품 클로즈업·옆으로 잡는 자세 1인.
- hold: `window.__holdPose.at(n)`이 앞 컷에도 있던 사람만 "X is still seated (since earlier in this scene)."(앉기·기대기·무릎·눕기 등). 이 컷에 직접 정한 이어지는 자세가 있으면 그것을 쓴다.
- role: `c3Role(c)`(대사 연출 `techRole` 우선) → 공간·화자·반응·손·소품·여운·이동 한 줄. 한국어판도.
- 시험용 `window.__gptflow`(cuts·sides·lines·key). 시험 /tmp/gpcont (세 장면 컷별 줄 lines.txt, 스크린샷과 좌우 대조 일치).

## 2026-12-06 GPT 요청문 「말풍선이 들어갈 자리」 `[[MOD:gptbub]]`
- `gptx` 이름 'bubble'. `gptBubInfo(c)`가 실제 그려질 말풍선(`fxBubbles` + `bubDrawAll`의 자동 간격 + `bubLayout` 실제 크기, 사용자가 옮긴 `c.bp`·`c.np` 반영)의 중심을 칸 크기 대비 위/가운데/아래 × 왼/가운데/오른으로 나눠 센다. 한 줄: "Leave clear space for N speech bubbles at the top-left and the bottom-right; keep faces out of that area." 나레이션 상자는 "caption box along the top/bottom edge"(칸 사이 나레이션·칸 밖에 옮긴 풍선·「글자만」 효과음·숨김 풍선은 제외, 말풍선이 구워진 컷은 ''). 대사 없으면 ''.
- 기준은 완성 콘티(최종 편집) 배치다. 6단계 미리보기 캔버스는 옛 방식(나레이션 기본 위)이라 나레이션 위치가 다르다. 얼굴 위치 보조 문구는 3D 머리 위치 계산이 없어 넣지 않았다.

## 2026-12-06 GPT 요청문에 대사 연출 기법 그림 지시·장면 흐름 `[[MOD:gptech]]` (gptech)
- 위치: `[[/MOD:dlgconti]]` 바로 뒤. `__gptx`에 'tech'·'beat' 등록(해당 없으면 ''). 장면 `tech`가 있을 때만 붙는다. 기법 번호·이름은 요청문에 쓰지 않고 그림 지시만.
- 'tech': `gtRole(n)`이 컷을 준비/사이/드러나는 컷으로 정한다(`dcRoles`와 같은 규칙: 장면 끝=마지막, 중간 컷=가운데, 다음 장면=다음 장면 첫 컷. 준비=드러나는 컷 앞 컷, 사이=silence·rhythm일 때 준비와 드러남 사이). 그 밖 컷은 ''. 패턴 20종 문구 표 `GT_PAT`(준비·드러남 영어/한국어). 단서(`tech.clue`)가 있으면 준비 컷에 "작게", 드러나는 컷에 "분명히 그려라".
- 'beat': 장면 첫 컷에만 `GT_ARC`(패턴별 분위기 흐름) + 핵심 컷 위치 한 줄("Scene mood arc: … The key panel is …").
- `ctPagePrompt`(장면 러프)는 stage3dPrompt를 거치지 않아 감싸서(`_gtPP`) 이 두 줄만 각 컷 줄 끝에 ` | …`로 붙인다. 컷 요청·7단계 묶음은 창구로 붙는다.
- 시험 `/tmp/gptech/`(t.js 컷별 표 lines.txt, t2.js 7단계 「복사」 요청문).
- (12-06) GPT 예시 3D 참고 그림에서 찾은 4가지 수정: ① `[[MOD:holdpose]]` 「하린과 민수가 … 앉아」처럼 함께 쓴 주어(과/와/랑/하고/,)는 끊지 않고, 이름 없는 「둘 다/두 사람…」은 그 컷 모두에게 ② 장면 무대 렌더: 마주 앉은 2인은 1.5m 이상 벌리고 가운데 탁자 상자를 둔다(손이 허공에서 맞닿던 것) ③ 무대 어깨 너머 카메라를 조금 더 뒤(.95/1.15)·옆(.6)에서 상대 머리를 겨누게(앞사람 어깨가 화면을 덮던 것) ④ `c3ApplyAutoShot`: 초점 없는 2인 구도(가슴·허리·무릎)는 `two`로(두 사람 사이 빈 곳이 잡히던 것), `c3OtsFace`가 초점 1인(@n) 구도도 화자=말하는 사람·반응=듣던 사람으로 자리를 맞춘다

## 2026-12-06 [[MOD:blockref]] GPT 참고 그림 「입체 블록」
- 사용자 결정: GPT 참고 그림은 원근이 살아야 하니 인물을 **입체 직육면체 블록**으로. 3D 인형은 계산(자세·자리·카메라) 엔진으로 그대로 쓰고, 그림만 블록으로 바꾼다
- 켜기: 6단계 칩 「GPT 참고 그림: 입체 블록」 → `localStorage.gptRefMode='blocks'` (`gptRefBlocks()`). 끄면 이전처럼 인형
- `draw3d`의 `o.blocks`: 사람마다 **한 색 직육면체 하나**(서면 발~머리, 앉으면 엉덩이~머리, 몸 방향으로 회전) + 눈높이 검은 띠(머리 방향). 팔·다리는 사용자 요청으로 뺐다(「걍 직육면체, 불필요한 묘사 덜고」). 인형의 소품(pm)·의자(M.bg) 상자는 남긴다. 블록일 땐 actorColors로 인형을 칠하지 않는다(의자까지 칠해졌음). insert/pov 컷은 손·소품이 핵심이라 인형 그대로
- `batch3d` preview.blocks → `panel.dataset.blocks`, 색은 `cutActorPalette`. `batchReferenceGrid` 두 호출 모두 전달
- 요청문: `__gptx.add('blockref')` 한 줄(“하린 = blue block… 블록이 아니라 실제 인물로 그려라”), 한국어판 있음
- 주의: 이 모듈에서 `{   // 주석` 뒤에 선언을 같은 줄로 붙였다가 주석이 선언을 삼킨 사고(bc is not defined). 주석은 줄 끝이나 따로
- (같은 날 추가) 사물·전경 컷: `batch3d`가 GPT 참고 그림을 만들 때 `whoOf(c)`가 비고 (insert/pov 이거나 장면글이 「사람/손님 없음·텅 빈·빈 교실…」)이면 `hideActors` — 장면 무대의 인물이 빈 카페·사물 컷에 끼어들던 문제. 사람 손이 나오는 insert/pov는 인형 그대로, 요청문의 블록 줄도 insert/pov에는 안 붙인다. 사람 없는 사물 인서트는 그림이 장소·카메라만 보여 주고 사물은 요청문 글이 맡는다(사물만 따로 세우는 건 아직 없음)
- (같은 날 추가) 사람 없는 사물 인서트(`gptNoPeople(c)==='obj'` → `dataset.objOnly`): draw3d가 장면글에서 사물을 골라 회색 단순 도형으로 세운다 — 컵·병·접시=원기둥, 휴대폰·편지·책·열쇠·상자=납작하거나 각진 직육면체, 펜·우산·칼·꽃=긴 직육면체(「세워/기대」면 세움), 모르면 정육면체. 「두 개/세 권」 수를 따른다. 탁자 높이 받침 위, 카메라는 30도쯤 내려다보게 다시 둔다. 요청문엔 `__gptx` 'objref' 줄(회색 도형은 자리·크기·카메라만, 실제 사물로 그려라)
- (같은 날 추가) 특이한 자세: 블록은 몸 축(엉덩이→머리) 방향 그대로 세운다(`makeBasis`). 의자에 앉음(인형에 M.bg 의자 상자가 있고 엉덩이≈무릎 높이) = 엉덩이~머리 한 덩어리 / 다리가 몸 축과 28° 넘게 꺾임(꿇기·쪼그림·숙이기) = 상체·하체 두 덩어리 / 그 밖 발~머리 한 덩어리. 누우면 눕힌 상자. 팔은 쭉 뻗었을 때만(곧음 >.93, 몸 축에서 .36m 넘게) 막대로 — 탁자에 손 얹기·안기는 몸 덩어리에 맡긴다. 자세 세부는 요청문(hold 등)이 맡는다
- (같은 날 추가) `c3SlotMatch(c,e)`: 구도 도감 구도를 컷에 넣을 때(장면 무대를 안 쓰는 경로, `c3ApplyAutoShot` else) 두 사람 컷이면 글의 자세 묶음(`c3PoseGroup`: lie/low/sit)이 구도 자리 자세와 맞는 쪽으로 `c.who` 순서를 바꾼다. 「민수가 쓰러져 누워 있다」에 하린이 눕던 문제. 3명 이상은 아직 안 함
- (같은 날 추가) AI 구도 넣기(`c3AutoApply`)에서도: AI가 고른 자리 순서(`x.who`)를 `c3Stage`로 넣은 뒤, 도감 구도(c.s3)면 `c3SlotMatch`를 한 번 더 돌린다 — AI가 「쓰러진 사람」을 서 있는 자리에 세워도 글 자세와 맞게 바로잡힌다. AI가 준 자세(wp.pose)는 이름을 따라가므로 그대로

## 2026-12-06 [[MOD:c3check]] AI 구도 결과 검사기
- `c3AutoApply`가 AI 고르기를 다 마친 뒤 `verify()`: 컷마다 `c3Check(c,e)` — ① 글에 없는 큰 동작(C3R_THING) ② 글 자세(눕기/꿇기·쪼그림/앉기, `c3TextGroup`)와 구도 자리 자세가 다름(도감 구도 c.s3만) ③ 바로 앞 컷과 같은 구도(같은 장면, `c3SameScene` — stgScene은 매번 새 객체라 .a로 비교)
- 걸린 컷만(최대 16) AI에게 이유를 붙여 한 번 더(앞서 고른 구도는 후보에서 뺌). 그래도 걸리면 `ruleFix`: 검사를 통과하는 다음 후보 → 없으면 그 사람 자세만 글대로(wp.pose, poseAi)
- 끝에 `c3FixSides`: 같은 장면 앞 컷(도감 구도)과 두 사람 화면 좌우가 모두 뒤집혔으면 c.s3m(좌우 반전)을 토글
- 상태 줄에 「검사에서 고친 컷: AI가 다시 고름 n · 규칙으로 바꿈 n · 좌우 맞춤 n」

## 2026-12-06 만화 연출 반영 2단계 — 카메라 가점·흐름 완화 (`[[MOD:c3manga]]`, 「만화 연출 반영」 켠 때만)
- 자료: `origin/docs/manga-camera`의 `camera-distribution.json`(판독 1,000개, 일치율 70퍼센트 이상인 앵글·어깨 너머·초점만), `observed-flows.json`(역할 2컷 순서). 시선·좌우·두 사람 배치(`gaze`·`side`·`pairPos`)는 미판정이 많고 표본이 작아 뺐다. 컷 사이 축 반전도 24쌍뿐이라 쓰지 않았다.
- 상수: `C3_CAMSTAT`(키 `역할|인원`, `*`=역할 전체; 필드별 표본 5개 미만이면 0 → 역할 전체 줄로 대체), `C3_FLOWPAIR`(`앞역할>이번역할` → 이미지 수).
- 함수: `c3CamAng(e)`(0 눈높이·1 내려다봄·2 올려다봄·3 조감·-1 기울임=통계 없음), `c3CamBonus(e, role, people)`(앵글 0.8 + 어깨 너머 0.5 + 초점 0.7, 각 값은 「그 값의 관측 수 ÷ 그 줄 최빈값 관측 수」, 합 상한 2), `c3FlowNudge(c, role)`·`c3SameSig` — 앞 컷(같은 장면)과 역할이 같고 그 연속이 관찰 60개 미만(공간→공간·여운→여운·손·소품→손·소품)이면 앞 컷과 같은 화면 구성(`c3CamSig`)인 후보에 -1.
- 연결: `c3RolePick`에서 1단계 샷 가점 바로 뒤 `if(mgOn){ c3CamBonus… }`. 1단계 샷 가점의 조건(`/^(|ms|two)$/`)은 그대로고 카메라 가점은 컷 종류와 무관하게 켠 때 모두 적용. 꺼 두면(`localStorage c3Manga!=='1'`) 어떤 코드도 돌지 않는다 — cafe·conflict·confess에서 AI에 보내는 글이 수정 전과 바이트 단위로 같음을 확인.
- AI 요청: `c3AutoApply`의 `[컷과 후보]` 뒤에 켠 때만 `[참고]` 한 줄(흔한 흐름 화자→반응→화자 등, 같은 역할이 이어지면 거리·방향을 바꾸기). 호출 횟수·응답 형식·모델 이름 변경 없음. `[다시 고르기]` 요청에는 넣지 않았다.
- 그대로 둔 것: `techRole` 우선, `C3R_THING` 감점(-12), 후보 다양성, 어깨 너머 후보 1개 보장, 고정·수동·그림 컷 보호, c3check 검사기.
- 효과는 일부러 작게: 대부분 후보가 눈높이·한 사람 초점이라 점수 차가 작다. 시험 장면 중 conflict·confess의 대사 컷에서 「화자는 일부만 — 듣는 반응」이 1순위로 올라가는 정도, 카페 장면은 후보 순서 그대로.
- (같은 날 추가) 자리 맞추기 넓힘: `c3SlotMatch`가 세 사람까지(순열 중 글 자세와 맞으면 +2, 어긋나면 -1, 같은 점수면 순서 그대로). 장면 무대(STG) 경로는 원래 이름으로 자세를 붙여서(`addC`의 ci) 자리 바꿈이 필요 없고, 문제는 글 자세를 못 읽는 것이었다 → `POSE_RULES` 맨 앞에 엎드려 절하기 / 책상에 엎드리기(책상·탁자·벤치…에 엎드) / 쓰러져 엎어지기(엎드려 있/바닥에 엎드/엎어져) 추가

## 2026-12-06 — 다른 구도 후보 [[MOD:c3alt]] (6단계)
- AI 자동(`c3AutoApply`, verify 뒤 finish에서)·규칙(`c3AutoRules`)이 컷마다 후보 8개 중 고른 것 말고 최대 3개를 `c.s3alt`(구도 id 배열, 순위 순)로 남긴다. `c3Check`를 통과하는 후보를 먼저, 모자라면 걸린 것으로 채운다(`c3AltSave`). AI 요청·응답 형식은 그대로(추가 비용 없음). `T`의 `L0`는 검사에서 걸러지기 전 원래 후보 목록.
- 컷 고치기 창의 「3D 구도」 아래에 `.ct-s3alt` 줄: 「지금」+후보 3개를 160×120 블록 그림(`batch3d` 1컷씩 순서대로, `blocks:true`)으로 보여 준다(`c3AltUI`). 그림은 컷 깊은 복사본에 `c3ApplyAutoShot`+`c3SlotMatch`+`c3OtsFace`를 적용해 그리며 진짜 컷은 건드리지 않는다. 3D가 안 켜지면 이름 버튼만 남는다.
- 후보를 누르면(`c3AltPick`) 되돌리기 항목(`c3alt`)을 쌓고 구도를 바꾸며, 눌린 자리에 이전 구도 id를 넣어 다시 돌아갈 수 있다. 📌 고정한 컷은 안내 문구만 나오고 바뀌지 않는다. 창에서 쓰던 미저장 입력은 다시 열 때 사라진다.
- 컷 고치기 저장 시 3D 구도 select 값이 바뀌거나 비워지면 `c.s3alt`를 지운다(장면 무대 컷의 `c.s3i`는 select가 비어 있어 그대로 유지).
- 새 localStorage 키 없음(`contiBoard` 안의 컷 필드).

## 2026-12-06 — 장면 흐름 먼저 정하기 [[MOD:c3flow]] (6단계 「AI로 3D 구도 넣기」)
- 구도를 고르기 전에 장면마다 샷 흐름을 규칙으로 짠다(`c3FlowPlan(scene)`, AI 호출 늘지 않음). 컷 목표 = 샷 구간(0 가까이·1 중간·2 넓게, `c3Band`와 같음)+어깨 너머 선호. 규칙: 장면 첫 컷은 넓게(소품·CU 컷이면 제외), 끝 컷은 넓게(4컷 이상 장면), 드러나는 컷(`c.techRole` 또는 `gtRole` pay)은 더 가깝게(한 명 가까이, 둘이면 어깨 너머), 두 사람 화자·반응이 이어지면 둘째부터 어깨 너머(연속은 안 씀), 같은 구간 세 번 연속이면 셋째를 바꿈. 삽입·빈·POV·📌고정 컷, 글·인물이 빈 컷은 계획에서 뺀다. 1컷 이하 장면은 계획 없음.
- `c3FlowBuild()` → `{map:{컷:목표}, sums:{장면 첫 컷:'넓게 → 둘 → …'}}`. 실행 중에만 전역 `C3_FLOWMAP`에 걸고 후보를 다 뽑으면 바로 비운다. `c3RolePick`이 후보에 `c3FlowBonus`(구간 일치 +2, 두 구간 어긋남 -1, 어깨 너머 계획이면 어깨 너머 +1, 최대 3)를 더한다. 두 사람 이상은 얼굴 클로즈업 구도가 없어 「가까이」를 가슴 위·얼굴 크기 가점(+1)으로 바꿔 본다. 기존 감점(C3R_THING -12, techRole 우선, OTS 후보 넣기, c3Manga 가점)은 그대로.
- AI 요청: 컷 줄에 `| 계획: 넓게/둘 중간/어깨 너머/가까이(반응)` + 머리말 한 줄 「[장면 흐름] … 안내일 뿐, 글이 우선」. 호출 수·응답 형식 그대로. 규칙 경로(`c3AutoRules`)도 같은 계획을 쓴다. 다시 고르기(verify) 요청 줄은 그대로.
- 저장: `B.c3flow={장면 첫 컷 번호:'auto'|'off'}`, `B.c3flowTxt={…:'한 줄 요약'}`(실행 뒤 `c3FlowSave`). 끈 장면(`'off'`)은 다음 실행에서 계획 건너뜀.
- 화면: 6단계 `#ct-c3auto` 줄에 체크박스 `#ct-c3flow` 「장면 흐름 먼저 정하기」(localStorage `c3Flow`, 기본 켬, `'0'`이면 끔), 그 아래 `#ct-c3fl-list`(`c3FlowRender`, `renderAll`에서 부른다)에 장면마다 「N장면: 넓게 → 둘 → 어깨너머 → 가까이 → 넓게」+「패턴 없이」/「흐름 다시 쓰기」 버튼(`data-c3fl`). 실행 전에는 「예정 ·」으로 계획을 미리 보여 준다. 실행 뒤 상태줄에 「장면 흐름 N장면(아래 목록)」.
- 끄면(`c3Flow='0'`) AI 요청문·고른 구도가 예전과 바이트 단위로 같다(cafe/conflict/confess × AI·규칙·만화 연출 켬 9가지 확인). 섹션 id·기존 localStorage 키 변경 없음. 이 모듈은 메인 스크립트 안(다른 스크립트의 `esc`는 안 보여서 목록은 자체 이스케이프).

## 로컬 Codex 연결·드라이브 재연결·AI 오류 안내 (2026-12-06, 검토 후 일부 적용)
- 사용자 PC에만 있던 수정(`review/local-codex-wip` 브랜치의 패치)을 검토해 적용. `http://127.0.0.1`에서 열 때만(`localCodexHost`) AI 연결 페이지에 「로컬 Codex」 상자(`#ai-local-codex`)가 뜨고 `/__local-codex/models`·`/ask`(같은 출처)로 답을 받는다. 설정 localStorage `localCodexEnabled`·`localCodexModel`(새 키, 동기화 안 함). 공개 사이트에서는 아무것도 안 함. `aiReady()`=Codex 또는 API, `aiApiReady()`=API 키만(그림 분석 등). 로컬 서버 `local-preview.mjs`는 사용자 PC 전용이라 저장소에 넣지 않는다
- AI 오류: 402(선불 잔액 소진)는 `geminiCreditError()` 안내, 429는 `Retry-After`·`retryDelay`·「retry in Ns」를 읽어(`aiRetryAfter(tx, header)`) 같은 모델로 한 번만 다시(65초 넘으면 바로 안내, 다른 모델로 넘기지 않음), `opts.onRateWait(ms)`로 기다림 표시. 자동 만화(`makeAutoComicPlan`·`ct-auto-form`)·아이디어 구성기가 `autoComicAiError`로 안내
- 드라이브: 접근 토큰을 sessionStorage `gdDriveSession`에 둬서 같은 탭 새로고침 뒤 이어 동기화(`gdSetToken`/`gdHasToken`/`gdRestoreSession`). 토큰이 없으면 페이지를 열 때 팝업을 띄우지 않고 「구글 다시 연결」 안내(`gdReconnectStatus`)
- 127.0.0.1에서만: 일괄 그림 요청 줄마다 결과 이미지 붙여넣기·끌어놓기 칸(`.batch-result-paste`)
- **적용하지 않은 것**: 아이디어 구성기 구성안에서 소재·초반·중반·후반을 「선택 사항」으로 바꾸는 수정(`picked`/`optional`, 「빼기」, `plotPrompt`/`writePrompt`의 `optionalDevices`). AI가 고른 추천이 구성안에 들어가지 않아 「랜덤 구성기로 보내기」·자동 만화 구성안에 엔딩·주인공만 남았다. 사용자 결정 기록이 없어 뺐다(이유는 `docs/review/local-codex-wip/REVIEW_RESULT.md`)
- (2026-12-06) 아이디어 구성안 「작가가 고른 것만」: 소재·초반·중반·후반은 AI가 추천만 하고 「구성안에」를 눌러 고른 것만 구성안에 들어간다(빼기 단추). `plotPrompt`·`writePrompt`의 `optionalDevices`가 켜지면 「작가 아이디어 우선, 빈 칸에 클리셰 끼워 넣지 않기」. 아이디어 구성기(`ideaRec`)에서만 켜고 자동 만화·순서대로만화작업의 글쓰기는 예전대로. 사용자가 「해도 될듯」이라고 해 PR 99에서 뺐던 부분을 다시 적용(원본 패치는 `review/local-codex-wip`)

## 2026-12-06 — [[MOD:c3vision]] AI가 그림 보고 고르기 (6단계, 기본 꺼짐)
- 체크박스 `#ct-c3vision`(「AI가 그림 보고 고르기 (요금 조금 더)」), localStorage `c3Vision`('1'이면 켬, 기본 꺼짐). 꺼져 있으면 `c3AutoApply`의 요청·결과·메시지가 예전과 똑같다(cafe·conflict·confess로 확인).
- 흐름: 글로 고르기 → 검사(`c3Check`) → 좌우 맞춤 → (켰을 때만) `c3VisionRun` → `finish`. 되돌리기는 실행 시작 때 찍은 `snap`이 덮는다(그림 확인으로 바뀐 것도 함께 되돌아감).
- `c3VisionRun(T,bid,bset)`: 컷마다 `c3AltSave`로 후보를 먼저 만들고(잠금·insert/pov/empty·구도 없는 컷 제외), A=지금, B·C=`c.s3alt` 앞 둘(`c3AltTrial`)을 `c3VisionSheet`로 8컷씩 한 판(3열×컷 수, 칸 256×192, 「n번 A」 라벨, JPEG .7)에 찍어 AI 요청 1번. 답 `[{"n","pick":"A|B|C","why"}]`. B·C는 시험본이 `c3Check`를 통과하고 적용 뒤에도 통과할 때만 `c3ApplyAutoShot`+`c3SlotMatch`+`c3OtsFace`로 적용(실패하면 A 유지), 옛 id는 s3alt의 그 자리로 들어간다(`t.vOld`, finish의 `c3AltSave` 뒤에도 보존).
- 이미지는 `aiCall`이 이미 지원하던 `opts.images=[{mime,data}]`로 보낸다(aiCall·모델 선택 코드는 손대지 않음). 오류·시간초과(90초)·그림 못 찍음이면 글로 고른 대로 두고 메시지 끝에 「그림 확인 못 함: 이유」. 정상이면 「그림 확인: n컷 바꿈」.
- 비용: 켰을 때 구도 8컷마다 AI 요청 +1(그림 한 장 ≈ 768×192·컷수 JPEG). 모델 이름은 코드에 없다 — 고른 모델을 그대로 쓴다.
- 알려진 점: 후보 B·C 시험본은 배경(set)이 A보다 덜 들어간 채 찍히기도 한다(다른 구도 후보 미리보기와 같은 동작).
- (같은 날 추가) 후보 미리보기 고침: `c3AltTrial` 복사본은 콘티 판의 컷이 아니어서(cutPlace·holdpose가 `B.cuts[n-1]===c`로 찾는다) 장면 배경과 이어지는 자세(앉기)를 잃고 빈 바탕에 서 있었다. 복사본에 `__alt=1`을 달고 `batch3d`가 `cutData` 하는 동안만 `B.cuts[n-1]`에 잠깐 끼웠다 되돌린다(동기라 안전). 「다른 구도 후보」 썸네일과 그림 확인 시트가 같이 고쳐짐
- (2026-12-06) 로컬 미리보기(127.0.0.1)에 Claude Code 연결 추가: 설정 상자 「텍스트 응답」에 「Claude Code 로그인으로 Claude 사용」(codex·claude·api 중 하나). 서버 쪽은 PC 전용 `local-preview.mjs`(저장소에 올리지 않음, 관리자 이메일 포함)의 `/__local-claude/models|ask` — `claude -p --tools ""` 로 텍스트만, API 키 환경변수는 지우고 호출, `auth status`의 이메일이 관리자와 같을 때만. 처음 한 번 PowerShell에서 `claude auth login` 필요. 모델은 sonnet·haiku·opus 별칭. 쪽 코드: `localAiFetch`·`localTextCall`·`localClaude*`, 저장 키 `localClaudeEnabled`·`localClaudeModel`
- (2026-12-06) 남은 작업 세 가지 수정: ① 「패턴 없이」(`B.c3flow`·`c3flowTxt`)를 장면 첫 컷 번호가 아니라 그 컷에 붙인 `fid`(`c3FlowKey`)로 저장해 컷을 끼워도 따라간다(예전 번호 저장은 처음 부를 때 옮김) ② 결과 검사기 「다시 고르기」 요청 줄(`line1`)에도 「계획」 ③ 「다른 구도 후보」(`c3AltPick`)가 컷 고치기 창을 다시 열 때 구도·앵글·인물·자세를 뺀 칸의 적던 값을 `edKeepFields`/`edRestoreFields`로 되돌려 넣는다
- 2026-12-06 [[MOD:localsync]] (본문 localAi 설정 IIFE 바로 뒤): 127.0.0.1에서만 localStorage.contiBoard ↔ 서버 /api/boards/current 파일 거울. 키 localMirrorHash(마지막 서버 해시), 4초 푸시(If-Match)·5초 meta 확인, 어느 쪽도 조용히 덮지 않고 #ls-banner로 고르게 함, 상태줄은 #ai-local-codex 안.

## 2026-12-06 남은 작업(3D 자세·참고 그림 절) 처리
- 손·소품 인서트 「…을 탁자에 내려놓는다」: `PT.put`(내려놓/올려놓/탁자·책상·바닥 …에 놓) → 자세 `손 내밀기`, 어깨를 돌려 손(소품)을 탁자 높이(엉덩이+5cm, 최대 .82m)까지 내리고 소품을 똑바로 세운 뒤 그 밑에 탁자 상자. `draw3d`의 `else if(PF)` 카메라 직전
- 새 자세 `허리 숙여 손 내밀기` · `허리 숙여 인사` · `허리 숙이기`(POSE3 + POSE_RULES 맨 앞). `hpPick`: 글 자세가 「허리 숙여…」면 앞 컷의 앉은 상태를 잇지 않는다. ※ 「블록이 틀린 자세」 예(허리 숙여 손 내밀기 컷)는 실제로는 하린이 앞 컷 쪼그림을 잇는 게 맞았고, 민수의 숙이기 자세가 없던 게 문제였다
- 사람 없는 사물 인서트: 놓인 곳(바닥·현관·계단 → 바닥 높이, 받침 없음 / 의자·침대·소파 위 → .45m / 그 밖 탁자), 사물 더(노트북·액자·신발·안경·모자·공·인형·총·약). 「노트북」이 책으로 잡히던 것 `노트(?!북)`
- `c3SlotMatch` 네 사람 이상(최대 8): 자세가 정해진 자리부터 같은 자세 묶음 사람을 앉히고 나머지는 원래 순서
- 또 같은 사고 3번: 한 줄에 `// 주석`을 넣고 뒤에 코드가 이어져 선언이 사라짐(cp·pick·baseY is not defined). 줄 중간 주석은 `/* */`로
- 2026-12-06 [[MOD:localsync]] 확장(127.0.0.1에서만): 10초마다 그림 거울(__ppArt.ids로 IndexedDB↔/api/art, If-None-Match, export- 접두 그림은 가져오지 않음), GD_KEYS(contiBoard·key/token/secret/auth/password 이름 제외)↔/api/kv 거울(마지막 해시는 localStorage localMirrorKv, 충돌은 #ls-banner), 3초마다 /api/jobs/next?types=export-strips를 받아 conti 모듈의 window.__ctExportStrips(spPlan·spRender 재사용)로 export-<작업>-<text|plain>-NN.png를 /api/art에 올림. 상태 한 줄에 그림·키·작업 대기 수 표시. 401이면 조용히 전부 멈춤.

## 2026-12-06 명령 창구 업그레이드 (로컬 미리보기 전용, 사전 본문만)
- 하트비트: `[[MOD:localsync]]`이 5초마다(숨은 탭 포함) `POST /api/viewer` {id(sessionStorage `localViewerId`), visible, contiShown, dirty, boardHash, worker}. dirty = 화면의 contiBoard가 마지막 동기화 문자열과 다름(at 무시).
- 파일 자동 반영: localStorage `localMirrorAuto`(기본 켬, 상태 줄 체크박스). ready·dirty 아님·`__ctCanSwitch()` 참·배너 없음·오래된 화면 아님이면 새로고침 대신 `__ctReloadBoard()`(snapUndo → load → 열려 있으면 renderAll)로 반영하고 「파일에서 불러왔어요(되돌리기 가능)」. 하나라도 안 맞으면 예전 충돌 배너 그대로.
- conti 모듈: `__ctEnsure`(판만 읽음), `__ctReloadBoard`, `__ctIsShown`, `__ctBuild(args,progress)`(「새로 하기」 버튼 재사용 → 이야기·컷 수 → writeAll → 끝날 때까지 최대 20분 → save → `__lmPush` → export면 `__ctExportStrips('both')`). `__ctExportStrips(which,onProg)`는 첫머리에서 `__ctEnsure()`, 파트마다 진행 알림, 결과 배열에 `.parts`·`.cuts`.
- build-conti는 로컬 Claude·Codex 경로만. 모델은 모델 목록에서 찾아 메모리에서만 지정(저장 안 함). 목록에 없음·opus·Gemini API 경로면 실패 처리하고 다른 모델로 대체하지 않는다(요금 원칙).
- 작업 루프(`jobCycle`)는 숨은 탭에서도 돈다. 작업 전 `jobSync`로 파일과 맞춤(dirty면 「화면에 저장 안 된 변경이 있어요」). 결과 {files, boardHash, parts, cuts}.
- 작업 화면 `?worker=1`(`WORKER`): 그림·kv는 받기만, 판은 build-conti 결과만 올림, 구글 드라이브 동기화 끔(`gdLinked`가 거짓), 충돌 배너 없음.

## 2026-12-06 로컬 작업 v2 (콘티 job)
- 작업 종류 추가(jobCycle types): conti-idea·conti-cast·conti-write·cut-rewrite·cut-set·cut-insert·cut-delete (`window.__ctJobs`, [[MOD:ctjobs]]). build-conti는 `exact`(기본 true)·`cast`·`bg`를 받는다. 결과에 changed·scenes·cast·warn이 붙는다.
- `ctWithModel(a,fn)`: 로컬 Claude·Codex만. 모델이 비면 claude는 haiku, codex는 오류. opus 거절, 다른 모델로 자동 대체·Gemini API 경로 없음.
- 메모리 깃발(저장소에 안 씀): CT_JOB(flowAuto false, sgAfterWrite 건너뜀, layScenes가 c.set 유지), CT_EXACT(evenFix 0 반환 → 컷 수 정확히; 다 쓴 뒤 남는 빈 컷은 끝에서 지움, 안 맞으면 오류), CT_CAST_LOCK(syncCast가 그 이름의 look을 덮어쓰지 않음; 작업이 정한 인물은 B.chars에 jobCast:1 표시로 다음 작업에도 고정).
- 옷 없는 인물 기본 외형: c3Figures가 lk._cloth=1(그림 전용, 저장 안 됨) → d3Fig가 옷 재질. **기존 판의 3D 그림도 옷 입은 모습으로 바뀐다.**
- 배경: d3SetKnown(D3_SETS+D3_PACK)을 c3Stage·trBackground aiFallback이 쓴다. bg:'auto'는 d3SetOf로 장면 첫 컷 c.set에(setAi 없이).
- cut-insert/cut-delete는 B.scenes·flow·stg 등 장면 열쇠도 같이 옮기고 B.target을 맞춘다.

## 2026-12-06 — 완성 콘티 → 레이어 PSD 내보내기 (`[[MOD:psd-export]]`, spRender 바로 뒤)
- `spLayout(p)`: spRender의 컷 위치·높이·간격 계산을 함수로 뺐다(컷마다 {c,x,y,w,h,P칸모양,ov겹침}). spRender도 이걸 쓴다 — 같은 콘티 PNG가 이전과 해시까지 같음을 확인.
- `cutLayerFit`·`spPlace`(흰 바탕 없는 투명 맞춤, 칸 모양으로 잘라 채우기, 겹친 칸은 층마다 clearRect), `psdWrite(W,H,층들)`(PackBits RLE, 투명하지 않은 범위만, 한글 luni + 영문 이름, 숨김, 합친 미리보기 RLE; 층 그림판은 압축 뒤 바로 비움; 비동기), `spRenderPsd(p,opt,warn,pg)`, `window.__ctExportPsd(opt,pg)`(opt: border, part 1부터), `window.__ctPsdWrite`(시험용 노출). 기존 layerPsd·layerSplit·shPaint·spPlan은 그대로.
- 층(위가 앞): 나레이션·장면 전환 자막 / 말풍선(말풍선+효과음, 이미지) / [컷 테두리(border일 때만)] / 인물 선 / 인물 색 / 배경 선 / 배경 색 / 컷 흰바탕 / 페이지 바탕 / 숨김 원본 3층(배경·인물·완성컷). 11층(테두리 켜면 12). 컷 전체를 한 층에 모은다.
- 레이어 없는 컷·비율 안 맞는 컷은 완성컷을, 3D 컷은 cutImg 결과를 「배경 색」에 넣고 warn에 적는다. 그림이 __ppArt에 없으면 최대 90초 기다린 뒤 경고.
- 작업: `__ctJobs['export-psd']`, jobCycle types에 export-psd 추가. 올릴 때 out[i].name이 있으면 아이디 `export-<job.id>-<name>`, Content-Type은 out[i].type.

## 2026-12-06 — PC에서 「ChatGPT로 그림 요청 보내기」 (`[[MOD:gpt-send-dialog]]`, sendGpt0 바로 앞)
- 문제: 폰은 navigator.share(files+text)로 사진·요청문이 앱에 바로 가는데, PC는 canShare가 거짓이거나 공유 대상에 ChatGPT가 없어 아무것도 안 넘어갔다(옛 대체 경로: 참고 그림 한 장 저장 + imgAIOpen).
- `gsPhone()`(UA·userAgentData.mobile·iPad 터치)이 참인 기기만 예전처럼 navigator.share. 그 밖(PC)이거나 공유가 AbortError 외로 실패하면 `gsDialog(text, files, note)`가 `<dialog class="gs-dlg" data-gpt-send>` 「그림 요청 보내기」 창을 연다. `shareDrawingPrompt`(요청문만)도 PC에서는 이 창(사진 없음)을 연다 — 예전처럼 곧장 ChatGPT가 열리지 않는다. sendGpt에 사진이 비었을 때도 같다.
- 창: ① 요청문 textarea(고칠 수 있음) + 「요청문 복사」(writeText → 실패하면 execCommand('copy') → 그래도 안 되면 전체 선택 + Ctrl+C 안내) ·「앱으로 공유」(navigator.share가 있을 때만) ② 「ChatGPT 열기」(`<a target=_blank>`; 요청문 인코딩 1800자 이하는 `?q=` 미리 채움, 길거나 Gemini면 주소만 열고 복사 시도) ③ 사진마다 썸네일(draggable, dragstart에서 dataTransfer.items.add(File)+DownloadURL) · 「이 사진 복사」(ClipboardItem image/png, JPEG는 canvas로 PNG 변환) · 「PNG 받기」, 「사진 모두 ZIP으로 받기」(zipArchive, `그림요청-사진.zip`). 단계마다 role=status 글(성공·실패 이유: 보안 컨텍스트 아님/권한 거부/미지원). 닫기 단추·Esc, 닫히면 열기 전 포커스로 되돌리고 blob 주소를 반납한다.
- 사진 5장 제한은 기존 cap5(남는 것은 refSheet 한 장으로 묶음)가 그대로 맡는다. `imgAIOpen`·`ctCopy`는 그대로.
- 시험 메모: 127.0.0.1은 보안 컨텍스트라 Clipboard API가 열리지만, Claude 브라우저 패널은 clipboard-write 권한이 denied라 패널 안에서는 복사 성공을 못 봤다(실패 안내·execCommand 대체는 확인). 실제 Chrome에서 사진 복사→ChatGPT 붙여넣기와 끌어다 놓기는 사용자가 한 번 확인해야 한다.

## 2026-12-06 — 7단계 GPT 요청을 세 번으로 나눔 + PC 복사 순서 + 8단계 레이어 PSD 단추 (Opus 정리)
- 사용자 결정: 한 요청문에 「완성·인물만·배경만 세 장」을 다 넣으니 길고 ChatGPT가 제대로 못 따라 했다. **요청을 세 번으로 나눈다.** 묶음 줄 단추: `① GPT로 보내기 (완성컷)`(data-batch=send, 기존 흐름: 격자+참고 시트 파일 + 요청문) · `② 인물만 요청`(ask-people) · `③ 배경만 요청`(ask-bg). batchPrompt는 이제 「컬러 완성 격자 한 장」만 요청한다.
- ②③은 `batchLayerPrompt(kind,cuts,layout)`가 만든 짧은 요청문을 #ct-batch-text에 넣고 복사만 한다(새 탭 안 염). 문구: ①에서 받은 완성 격자를 편집 — 인물만은 알파 투명 PNG, 배경만은 인물을 지우고 메운 배경. 캔버스·칸 순서·위치 그대로. 받은 그림은 기존 「인물만/배경만 격자 올리기」(batchUpload kind people/background)로 올린다 → 8단계 레이어 PSD가 쓴다.
- PC 복사 실패 원인: ChatGPT 새 탭을 먼저 열면 사전 화면이 포커스를 잃어 Chrome이 clipboard.writeText를 거절한다. 이제 **복사가 끝난 뒤** batchOpenChat(send 경로, batchBrowserSend 모두). batchCopyPrompt는 writeText 실패 시 프롬프트 상자를 열고 선택해 execCommand('copy') 대체.
- gsDialog 「ChatGPT 열기」: 사진이 있으면 `?q=` 미리 채우기를 하지 않는다(주소 요청문이 사진 없이 바로 보내질 수 있음).
- 8단계 파트 목록에 「레이어 PSD ⬇」(data-spx=psd) — `window.__ctExportPsd({part:i+1})`로 그 파트의 클립스튜디오용 PSD를 받는다(파일명 `콘티-레이어[-NN].psd`). 파트가 하나면 완성 콘티를 한 번 만든 뒤에 목록이 보인다.
- 3D 인형 옷(`_cloth`) 시도는 되돌렸다 — 사용자: 옷은 GPT 그림 때나 쓰는 것.
- (같은 날 추가) ②③을 눌러도 「아무것도 안 나온다」 — 요청문이 맨 아래 접힌 「프롬프트 보기·복사」에만 들어가 버튼 근처에 변화가 없었다. 이제 누른 묶음 바로 아래에 `.batch-ask` 칸(요청문 textarea + 「다시 복사」·「접기」 + 결과 안내)을 펼친다. 복사는 `batchCopyAsk(field)`(writeText → execCommand → 전체 선택해 둠).
- (같은 날 추가 2) 사용자 보고는 「요청문이 복사가 안 된다」였다. 원인과 처리:
  - ①을 누르면 첨부 그림을 만드는 동안 `batchBusy`로 7단계 단추가 다 잠겨 ②③을 눌러도 아무 일이 없었다(준비가 멈추면 계속 잠김). → ②③은 잠금 전에 `batchAsk()`로 따로 처리.
  - ①은 저장·첨부 준비(무거움)를 먼저 하고 복사해서, 누른 직후가 아니라고 브라우저가 거절할 수 있었다 → 프롬프트를 만들자마자 `batchCopyPrompt` 먼저.
  - Windows 크롬·엣지도 navigator.share가 있어 PC가 폰용 공유 경로로 빠졌고, 그 경로는 복사를 아예 안 했다 → 공유는 `gsPhone()`일 때만, 복사는 기기와 상관없이 항상.
  - 복사 함수 `batchCopyNow(text)`: 숨긴 칸 + execCommand('copy')와 Clipboard API를 누른 순간 함께 시도. 시험: 실제 클릭 후 Windows 클립보드(Get-Clipboard)에 ② 요청문이 들어간 것 확인.

## 2026-12-06 — 7단계 「짧은 요청문」 틀 + 요청문 글자 수 + 블록 기본 (`[[MOD:gptshort]]`, `batchPrompt` 바로 앞)
- 7단계 ①(GPT 일괄 제작) 요청문을 **컷마다 한 덩어리**(카메라·인물·동작·말풍선 자리·`layNote` 한 줄)로 줄인 새 틀. 공통 규칙(화풍·캐릭터 시트·칸 사이 여백/글자/말풍선 금지, 「3D 참고=카메라·위치 기준」, 「블록 모양이 아니라 이 동작」)은 머리에 **한 번만**. 컷당 약 200자(`GTS_CUT_MAX`), 묶음 약 2,400자(`GTS_ALL_MAX`)를 넘으면 `GTS_DROP` 순서(`beat, role, tech, extra, shape, bg, hold`)로 덜 중요한 줄부터 뺀다. gptflow·gptbub·gptech·s3iprompt·blockref·shPrompt가 하던 말은 버리지 않고 틀 안(카메라·인물·동작·말풍선·연출 메모)에 녹였다. 대사 글자는 원래도 GPT에 안 보내므로 넣지 않는다(말풍선 자리만).
- **「짧은 요청문」 칩** `#ct-gptshort`(7단계 위쪽): 켜면 새 틀, 끄면 **예전 요청문 그대로**. 저장 키 `gptShort`: `'0'`=끔, 없음/`'1'`=켬(기본 켬). 끔일 때 `batchPrompt`는 맨 앞 `if(gtsOn()) return gtsPrompt(...)`만 지나치고 옛 본문을 그대로 탄다.
- ①의 「묶음 → 요청문」 조립은 `batchRequestText(groups,currentGroups,layouts)`로 클릭 핸들러에서 뺐다(옛 조립 그대로, 짧은 모드면 공통 머리를 한 번만 두고 각 묶음에 `{noHead:true}`). ②인물만/③배경만(`batchLayerPrompt`·`batchAsk`)은 **바뀌지 않음**.
- **글자 수**: 묶음 줄마다 `요청문 1,234자`(`.gts-len`), 요약 줄에 전체 묶음 글자 수, 「프롬프트 보기·복사」 옆에도 표시. `GPT_LEN_WARN=2500` 넘으면 빨강(`.warn`). 계산은 `gtsLenSet/Queue/Run/Refresh`가 `batchPrompt`를 불러 센다(저장 없음). `#ct-batch-text` value 세터를 가로채 그 상자 글자 수도 따라간다.
- **블록 기본**: `gptRefBlocks()`는 `localStorage.gptRefMode`가 **없으면 true**(`'blocks'`→true, `'doll'`/`''`→false 그대로 존중). 새 `gptRefBlocksSet()`은 값이 `'blocks'`로 저장된 경우만 true. `blockref` gptx 줄은 7단계(ko)에서는 `gptRefBlocks()`, 6단계 영어 프롬프트에서는 `gptRefBlocksSet()`을 본다 — 6단계는 아직 인형 그림을 붙이므로 기본(저장값 없음)에서 「블록 그림」이라고 말하지 않게. insert/pov 컷은 계속 인형. 6단계 칩(`#ct-gptblk`)은 `'blocks'`/`'doll'`을 저장하고, 바꾸면 7단계 첨부 준비를 다시 예약하고 글자 수를 갱신한다. 새 `gptBlockMap(c,all)`이 `[{name,en}]`(컷의 사람↔블록 색 이름)을 돌려주고 blockref·짧은 틀이 같이 쓴다.
- 부수 분리(동작 불변): `c3Prompt`→`c3Parts(c)`(+`c3Prompt`가 같은 문자열을 다시 조립), `c3iText`가 `ks`(컷 종류) 추가 반환, `gfSides`에 깊이 `d`, 새 `gfFlow(c,s)`(`gfSideLine`이 사용). 전부 기존 출력이 한 글자도 안 바뀌게.
- 길이(같은 판, 예전→새): 기본 8컷 인형 1,863→1,260자 / 블록 2,829→1,369자. 8+8컷 인형 3,594·2,956→1,501·1,665, 블록 4,560·3,606→1,589·1,736(전체 묶음 새 3,086·3,214 vs 예전 블록 8,373). 10+10컷 인형 4,228·3,580→1,796·1,676, 블록 5,376·4,696→1,896·1,779. 컷당 최대 187자. 긴 장면 글(컷 170자)을 넣어도 10컷 묶음 2,053·2,014자로 유지(줄 덜어내기 확인).
- 시험 방법(저장소에는 안 올림): jsdom에 **옛 파일(HEAD)**과 **작업 파일(`gptShort='0'`)**을 각각 띄워 컷별 `stage3dPrompt`(ko 0/1)·`ctKeyPrompt`·`ctGptPrompt`·`gptxLines`·묶음별 `batchPrompt`·실제 ① 클릭 텍스트·「전체 묶음」 클릭 텍스트·② 텍스트·`c3Prompt`를 문자열 비교 — 판 2종×저장값 3종(doll/blocks/없음) 180건 차이 0. 없음(저장값 없음)은 ko 결과가 예전+blocks와, 영어 결과가 예전 기본과 같은지 따로 확인. 실제 브라우저(로컬 미리보기 8781)에서 칩·준비 완료 표시·글자 수·경고색·② 텍스트(289자 불변) 확인. 외부 AI 호출 없음.
- 남은 점: 짧은 틀의 효과(GPT 그림이 실제로 더 정확해지는지)는 사용자가 GPT에 넣어 보고 판단해야 한다. 옛 `ctGptPrompt` 경로(컷 하나짜리 GPT 요청)는 건드리지 않았다. `layNote`는 다른 작업이 채우는 칸이라, 값이 있으면 한 줄로 넣고 없으면 아무것도 안 넣는다.

## 2026-12-06 — 콘티 구성기 「칸 크기·겹침 추천」 (`[[MOD:panelsug]]` / `[[CSS:panelsug]]`)
- **어디**: 6단계 컷 제작의 장면 카드에 「칸 추천」 단추(`data-sc="pgsug"`). 눌러도 기존 「⋯ → 컷 배치」 화면(`sceneLayForm`)이 열릴 뿐이다 — 새 화면을 만들지 않았다. 「컷 배치」 화면 안에도 「칸 크기·겹침 추천」 단추(`pgrun`)가 있다. 「칸 추천」으로 열면 `pg-only` 클래스로 배치 틀 고르는 줄은 숨기고 추천 목록만 보이고, 같은 단추를 다시 누르면 닫힌다.
- **규칙만, AI 호출 없음**(`pgPlan(x)`): 컷 역할(`c3Role` 공간·화자·반응·손·소품·여운·이동)·샷 `c.k`·글(`scr`·`line`·`nar`)·장면 종류(`x.type`)·`c.dyn`·`c.focus`/`c.hook`로 후보를 만들고 점수 순으로 고른다. 근거는 `C3_SHOTSTAT`(공간 컷 99%가 넓은 샷, 손·소품은 전부 가까운 샷, 반응은 70%가 가까운 샷). 칸 면적 통계는 없어서 크기·겹침 숫자는 일반 만화 연출 원칙이다(숫자는 `pgPlan` 한 곳에서 고친다).
  - 장면 첫 컷이 장소·공간 소개 → 넓은 칸(`size:'wide'`, use est/mood/crowd) / 대치(`stand`) → 넓은 칸(standoff) / 고백·충격 같은 결정적 컷(웹툰은 `focus`·`hook`) → 큰 칸(만화는 한 줄 혼자 쓰는 가로 칸 impact, 웹툰 전신·로우앵글은 세로로 긴 칸 entrance) / 손·소품 인서트·짧은 반응 → 앞 컷에 겹친 작은 칸(`c.over`, 둘이면 좌우 번갈아) / 갑작스러운 등장·외침 → 3D 구도가 있으면 칸 밖 인물(`c.pop`) 아니면 사선(`c.shape`) / 4컷 이상 장면의 끝 여운 컷 → 넓은 칸.
  - **한도**: 한 장면의 큰 칸·겹침·사선·칸 밖은 4컷 미만 1개, 4~8컷 2개, 9컷 이상 3개(이미 있는 것도 센다). 판 전체로는 컷의 40%까지. 큰 칸·사선은 이웃해서 연달아 쓰지 않는다. 같은 종류도 장면당 1~2개.
  - **만화 판 부작용 반영**: 가로 칸·겹친 칸이 줄을 끊으면 앞뒤에 남은 홀수 컷이 혼자 가로 칸으로 늘어난다(`loneMap`). 그렇게 새로 늘어나는 컷도 한도에 센다(`pgLones`)·목록에 「기본 칸이지만 혼자 남아 가로 칸으로 늘어난다」로 알린다.
- **건드리지 않는 컷**(`pgBlock`): 📌 고정(`s3lock`), 그림 있는 컷(`art`·`comicArt`), 컷 배치 틀이 깐 컷(`lay`), 작가가 칸 크기·모양·겹침·칸 밖을 이미 정한 컷, 이미 추천을 적용한 컷. 적용 순간에 한 번 더 확인해서 그 사이 잠기거나 바뀐 컷은 건너뛴다.
- **화면**: 장면 N–M번 · k컷 — 추천 n곳 / 작은 미리보기(지금 | 추천대로, SVG `pgMini`) / 컷별 한 줄 이유 / 「적용」·「취소」. 「적용」을 누르기 전에는 데이터가 바뀌지 않는다.
- **되돌리기**: `sceneSnap`/`sceneUndo`(컷을 통째로 복원)를 그대로 쓴다. 되돌리면 메모도 같이 사라진다.
- **7단계에 넘기는 메모 `c.layNote`**(40자 안, 예 「넓은 칸 — 장소를 보여 주는 도입」「겹친 작은 칸 — 손·소품 인서트」「사선 칸 — 움직임·충격의 속도감」)와 확인용 `c.lnSig`(그때의 size|use|shape|over|pop). 칸 값이 바뀌면 지운다 — `save()`를 감싸 저장 때마다 `pgSweep()`이 `lnSig`와 지금 칸 값이 다른 컷의 메모를 지운다(직접 고침·AI가 다시 씀·컷 배치 틀·되돌리기 모두). **요청문(`batchPrompt`·`stage3dPrompt`)은 이 작업에서 고치지 않았다 — 메모를 요청문에 넣는 일은 그쪽 담당.**
- **`loneMap` 한 줄 수정**: 겹친 작은 칸(`ct-over`, 한 줄을 따로 씀)은 짝에서 빼되 혼자라고 가로 칸으로 늘리지 않는다(`c.n>1 && shOver(c)` → `flush()`).
- **8단계·레이어 PSD**: 따로 고친 것 없음. `spLayout`이 컷의 `size`·`over`·`shape`·`pop`을 그대로 읽어서 완성 콘티 PNG(800×8220에서 가로 칸·겹침·사선 확인)와 레이어 PSD(`8BPS`, 800×8220)에 같은 배치가 나온다.
- **시험 창구**: `window.__ctPanelSug = {plan(a,b,type), sig, block, sweep, mini}`.
- **남은 것**: ① `layNote`를 7단계 요청문에 넣는 일(다른 세션). ② 3D 구도가 없는 컷은 칸 밖 인물을 추천하지 않고 사선으로 대신한다. ③ 만화 판에서 큰 칸이 한 줄을 혼자 쓰므로 4컷 장면은 한도 2개 가운데 1개만 추천될 때가 많다. ④ 예전부터 있던 「가로 컷 · 결정적 순간」 표시는 혼자 늘어난 컷에도 붙어 오해하기 쉽다(고치지 않음).

## 2026-12-06 장면 흐름 추천 · 「만화 연출 반영」 기본 켬 (`[[MOD:c3flow]]` · `[[MOD:c3manga]]`, docs/manga-3d-handoff 2단계)
- **기본 켬**: `c3MangaOn()`이 localStorage `c3Manga`가 **없으면 켬**, 사용자가 끈 값 `'0'`만 끔(체크 상자도 같은 함수로 표시). 체크 옆에 「(만화 1,000장 통계로 구도 고르기)」 설명. 켬/끔을 직접 누르면 예전처럼 `'1'`/`'0'`이 저장된다. 끔(`'0'`)이면 AI에 보내는 글·후보·결과가 이 변경 전 main과 바이트까지 같다(cafe·복도·옥상 16컷, AI·규칙 경로, 켬·끔·장면 흐름 끔 5가지 확인).
- **추천 흐름 목록** `C3_FLOWPAT`(observed-flows.json의 images=그 순서가 나온 이미지 수, **관찰 30개 이상만**): 주고받기 화자→반응→화자 119 · 말하고 반응 화자→화자→반응 136 · 도입 공간→화자→화자 66(장면 첫 컷부터) · 연이은 반응 화자→반응→반응 40 · 침묵 끼우기 화자→여운→화자 38 · 여운으로 끝 화자→화자→여운 32(장면 끝 컷까지) · 말과 반응 화자→반응 316(2컷) · 공간에서 말로 공간→화자 147(2컷, 장면 첫 컷부터). 4컷 흐름은 자료에 없다(2·3컷만). 예로 든 「화자→반응→여운」은 16개뿐이라 뺐다.
- **저장**: `B.c3pat[장면 첫 컷의 fid]=흐름 id`(`c3FlowKey`와 같은 키). 없으면 「패턴 없이」(기본) = 예전과 똑같이. 「계획 끄기」를 누르면 그 장면의 흐름 선택도 지우고, 계획을 꺼 둔 장면에서 흐름을 고르면 계획이 다시 켜진다. 되돌리기(`c3auto`)는 `B` 전체 snap이라 장면 선택도 함께 복원된다.
- **기존 장치 위에 얹기**(두 번째 장치 없음): `c3FlowPlan`의 컷 줄 만들기를 `c3FlowSeq(sc)`로 뺐고, 고른 흐름이 있으면 `c3PatWin(pt, seq)`가 이어진 컷 번호 2~3개 자리를 한 번 정해(맞는 컷 2개 이상, 점수 같으면 앞쪽) 계획 목표(`C3_FLOWMAP`)에 `pt·pm·pr`을 단다. 컷마다 글에서 읽은 역할과 흐름이 바라는 역할의 관계 `c3PatCompat`: exact(같음) · swap(바꿔 읽어도 대사·행동과 안 어긋남: 두 사람 이상 말하는 컷·말 없는 여운 컷→반응, 대사 있는 반응 컷→화자, 대사 없는 반응 컷→여운) · skip(건너뜀). swap 컷은 계획 역할을 바꿔 목표(샷 구간·어깨 너머)를 다시 계산하고 「같은 구간 세 번」 고치기에서 뺀다. `c3RolePick`은 swap 컷의 `role`을 바꿔 읽은 역할로 쓰고, 흐름에 든 컷(exact·swap)의 역할 가점(`c3RoleBonus`)을 `C3_PATGAIN`=0.5만큼 더 크게 본다. 인물·자리·대사·컷 수는 그대로, 📌고정·삽입·빈·POV 컷은 계획 줄에 없어 안 건드린다(`c3FlowSeq`가 이미 뺀다).
- **AI 요청**: 호출 수·응답 형식 그대로. 바꿔 읽은 컷의 컷 줄 「역할」이 그 역할로 적히고(`c3RoleEff`), 기존 `[참고]` 줄 끝에 한 문장(「작가가 고른 흐름(「주고받기」 화자→반응→화자)이 있는 장면은 컷 줄의 「역할」을 그 흐름에 맞춰 두었다 — 글·대사와 다르면 글이 우선」)만 붙는다(`c3PatAsk`, 그 묶음에 흐름 컷이 있을 때만). 흐름은 「만화 연출 반영」과 「장면 흐름 먼저 정하기」를 둘 다 켠 때만 쓴다(끄면 `[참고]` 줄도 없다). 규칙 경로(`c3AutoRules`)도 같은 계획을 쓴다. 상태줄에 「고른 흐름 N장면」.
- **화면**: 6단계 `#ct-c3fl-list`(장면마다) — 「N장면: 계획 요약 [계획 끄기]」 아래 「흐름: [추천 최대 3개 — 이름 + 역할 순서] [패턴 없이]」(`c3PatRow`, 이 장면에 맞는 것만: `c3PatOffer`가 exact×3+swap×2 점수, 같으면 관찰 수 많은 것). 고른 것은 눌린 모양이고 옆에 「적용: 9·10·11번 컷 — 10번은 화자→반응 컷으로 읽는다」. 단추 `data-c3pat`/`data-pid`. 기존 장면 단추 문구는 「패턴 없이/흐름 다시 쓰기」→「계획 끄기/계획 켜기」로 바꿨다(「패턴 없이」는 새 흐름 줄의 기본 선택으로 쓰려고; 데이터·`data-c3fl`은 그대로). 「만화 연출 반영」을 끄면 흐름 줄은 안내 문구만 보인다.
- 시험(jsdom, `__T` eval 창구는 시험 복사본에만): 카페 7컷·복도 5컷·옥상 4컷, 가짜 AI가 항상 1번 후보를 고름. 고르면 후보 순서가 바뀐 예 — 복도 「주고받기」: 10번 컷(하린 대사)이 화자→반응으로 읽혀 후보 1순위 「엇갈린 깊이」→「칸막이처럼 — 두 얼굴 위아래 어긋남」; 복도 「도입」: 8번 공간 컷 「먼 거리에서 부르기」→「나란히 뒷모습」. 장면×흐름 9가지 모두 후보 순서가 바뀌고 AI 요청 수는 3으로 그대로. 실제 브라우저(8783 임시 서버)에서 단추·저장·새로고침 복원·「AI로 3D 구도 넣기」(키 없음 → 규칙 경로)까지 확인.
- 한계: 글에서 이미 그 순서로 읽히는 장면은 가점 50%만 커져 눈에 띄는 변화가 작다. 흐름은 장면당 한 번(타일링 없음) — 긴 장면 전체의 패턴은 아직 없다. `c3OtsFace`·7단계 요청문·`gfRoleLine`은 바뀐 역할을 모른다(글에서 읽은 역할 그대로).

## 2026-12-06 — 짧은 요청문 2차 수정: 실제 12컷 시험에서 컷 글과 어긋난 줄 (`[[MOD:gptshort]]`, `C3R_BACK`·`c3AutoPick`)
- 시험 콘티(12컷, 옥상 하린·민수)로 뽑은 요청문에서 나온 문제 5가지를 짧은 요청문 경로에서 고쳤다. `gptShort='0'`이면 예전 요청문은 그대로(합본 HEAD와 작업 파일을 jsdom에 각각 띄워 판 3종×저장값 3종 요청문·클릭 텍스트·② 텍스트·`c3Prompt` 60건 비교, 차이 0). `c3Role` 자체는 안 바꿨다.
- 「의도」 줄: 새 `gtsRole(c)`가 컷 글에 맞는 것만 남기고 애매하면 뺀다 — 여운은 글이 `C3R_QUIET`에 직접 맞거나 `techRole`·대사 연출(pay)일 때만(기본값 「여운」이 「돌아보는 하린」에 붙던 것), 반응의 「말하는 사람은 일부만」은 인물 2명 이상일 때만, 손·소품의 「얼굴은 필요 없다」는 인서트·익스트림 클로즈업이거나 인물이 없을 때만, 공간의 「인물은 작게」는 익스트림 롱·롱·풀숏일 때만(인물이 없으면 「공간이 읽히게.」), 뒷모습 글이면 반응·화자 줄도 뺀다.
- 뒷모습: 새 `C3R_BACK`(뒷모습·뒤통수·등을 돌/보이…). 짧은 요청문 카메라 줄은 카메라 방향이 정면인데 글이 뒷모습이고 인물이 한 명 이하면 「뒤에서(뒷모습)」로, 3D 구도 방향이 140° 이상이면 「오른쪽에서 약 160°」 대신 「뒤에서」(샷 이름이 이미 「뒷모습」이면 겹치지 않게 뺌). 원인은 규칙 3D 배치(`c3AutoPick`)가 글의 「뒷모습」을 점수에 반영하지 않아 클로즈업·정면 구도가 1순위였던 것 — 글이 뒷모습이면 카메라가 뒤(|a|≥140)인 구도 +10, 아니면 −4(그 컷만 영향. 이미 넣어 둔 구도는 다시 넣을 때 바뀐다). 시험 콘티 2번 컷의 1순위가 「얼굴 — 소식을 듣는 순간」→「돌아보기 — 이름이 불렸다」(뒤쪽 카메라)로 바뀐다.
- 칸 모양·사선·튀어나옴(`gtsShape`)과 연출 메모(`c.layNote`)는 「완성 콘티에서 작은 겹침 칸이 됨 — 이 칸은 격자 크기 그대로, 인물을 가운데에 단순하게.」처럼 나중 일임을 분명히(격자는 칸 사이 여백 없는 사각형이라 GPT가 칸 안에 작은 칸을 그리지 않게). 칸이 길어지면 이 줄이 「의도」 다음으로 먼저 빠진다(빠지면 아무 말도 없으니 충돌은 없다).
- 첨부 블록의 검은 띠: `batch3d`의 블록 그리기(`[[MOD:blockref]]`)가 눈높이에 검은 띠를 그려 보는 방향을 표시한다 → `gtsRef`에 「블록 위 검은 띠는 얼굴이 향한 쪽」(블록 모드일 때만).
- 인서트 「인물: 없음…」: 동작 글에 손(「손님」 제외)이 있으면 「인물: 손만(얼굴 없음) — …」. 12컷 요청문 길이(같은 판): 예전(끔) 2,659/1,619자(전체 묶음 4,485) → 1차 1,230/900(2,019) → 2차 1,085/879(1,831).
- (같은 날 덤) 8단계 완성 콘티 안내(`renderS8`)의 「N컷 중 GPT 완성 그림 M컷」: N을 글(scr) 있는 컷 수에서 전체 컷 수(`B.cuts.length`)로 바꿨다 — 글 없는 컷(익스트림 롱숏)이 빠져 「11컷 중 12컷」이 나오던 것. M(`c.art` 있는 컷)은 원래 전체 컷 기준이라 그대로.
- (같은 날 덤) 대사 있는 12컷(5번 민수 「야, 서하린!…」·11번 민수 「나… 너 좋아해.」·12번 하린 「…바보.」)으로 비교: 5·12번은 「화자의 얼굴과 몸짓이 또렷하게.」, 6번은 「반응하는 얼굴이 중심.」으로 맞게 나온다. 11번은 `c3Role`이 글의 「바라보며」 때문에 대사보다 먼저 「반응」으로 돌려주므로(c3Role은 그대로) `gtsRole`에서 컷에 보이는 사람(`c3Speaker`)이 직접 말하면 「화자」로 고쳐 쓴다. 길이(대사 있는 판, 묶음 1/2): 1차 수정 때 1,240/928자 → 지금 1,142/912자.

## 2026-12-08 클리셰 사전 지식 스킬(manga-cliche)
- 사전의 **지식만** Claude 스킬로 뽑았다(화면 기능·3D·그림·PSD·제미나이 호출·사용자 localStorage 데이터는 없음). 들어간 것: 클리셰 813(장르별 15파일)·소재 138·캐릭터 모티브 291·엔딩 334·에피소드 소재 220·금지 조합·표준 체인·본편 해설 10·연출 글(craft)·자세 46/구도 도감 302 이름·콘티 통계(C3_SHOTSTAT·C3_CAMSTAT·C3_FLOWPAIR·C3_FLOWPAT)·컷 역할 규칙·7단계 짧은 GPT 요청문 틀.
- 위치: 이 PC `.claude/skills/manga-cliche/`(`.claude/`는 git 제외라 저장소에 없음, 이 폴더의 Claude Code가 자동으로 읽는다). 사이트에는 내려받기·백업용 zip 하나만: `skills/manga-cliche.zip` → https://sooc200833-lang.github.io/-/skills/manga-cliche.zip (claude.ai 웹 설정 → 기능 → 스킬에서 올리면 폰 앱에서도 쓴다).
- 폴더째 저장소에 올리지 않은 이유: `.nojekyll`이 없어 GitHub Pages가 Jekyll로 빌드하는데, 스킬 안 템플릿·스크립트에 `{{ }}`가 있어 Liquid 처리로 사이트 빌드가 깨질 수 있다. zip은 그대로 나간다.
- 사전 데이터가 바뀌면 다시 뽑기: `node .claude/skills/manga-cliche/scripts/extract.mjs`(원본 HTML을 위쪽 폴더에서 찾는다) → PowerShell `Compress-Archive -Path .claude\skills\manga-cliche -DestinationPath skills\manga-cliche.zip -Force` → 커밋.
- Claude 세션 중 `.claude` 폴더 쓰기가 훅으로 막히는 세션이 있다(이번 추출 세션). 그때는 다른 곳에 만든 뒤 사용자 요청으로 복사했다.

## 2026-12-10 사이트 조종 스킬(manga-site-pilot)
- 사용자의 크롬(Claude in Chrome)에서 Claude가 콘티 구성기 1~8단계를 대신 누르고, 단계마다 「사이트 결과 + Claude 의견」을 보여 주고 확인받은 뒤 다음으로 간다. GPT 그림 단계는 ChatGPT 웹에 첨부·요청문을 직접 올리고 결과를 받아 사이트에 올린다(7단계는 격자 분할·적용 → 8단계 PSD).
- 위치: 이 PC `.claude/skills/manga-site-pilot/`(SKILL.md + reference/site-map.md·chatgpt.md). `.claude/`는 git 제외라 저장소에 없음.
- 시범 운행(로컬 8123, 시험 콘티 12컷)에서 확인: ① 요청문 993자·첨부 1장이 ChatGPT 입력창에 그대로 들어감, 받아 둔 ChatGPT 격자(1448×1086)가 724×543 4칸으로 나뉘어 9~12번 컷에 적용, 8단계 안내 「12컷 중 GPT 완성 그림 4컷」.
- 자동 조작에서만 생기는 함정(스킬에 적어 둠): ① 전에 `window.open`·`navigator.clipboard.writeText`를 막지 않으면 복사가 끝나지 않아 ① 버튼이 잠긴다 / 크롬은 자동 조작 다운로드를 탭마다 첫 1개만 받는다 → 사용자가 사이트에 「자동 다운로드 허용」을 해 줘야 PSD까지 받아진다 / 같은 주소 탭이 둘이면 storage 이벤트로 서로 새로고침된다.
- 사이트 수정 후보: `batchCopyNow`에 1~2초 시간 제한(넘으면 실패로 보고 「프롬프트 보기·복사」 펼치기).
- 40컷 실행(2026-12-10, 로컬 8765, 「[초반] 동네 제과점 3대째 후계 · 40컷」 → 41컷·대사 18컷·나레이션 9컷·시트 5장·배경 8장면·3D 구도 30컷)에서 찾은 **사이트 버그**: 콘티 파일 동기화(`/api/boards/current` PUT)가 `keepalive: s.length<60000`으로 글자 수를 보는데, 한글 콘티는 글자 수 40,545여도 UTF-8로 65,607바이트라 크롬 keepalive 한도(64KB)에 걸려 fetch가 거절된다 → 화면엔 「동기화: 켜짐」인데 파일은 옛 판 그대로. 수정 후보: `new Blob([s]).size<60000`(바이트). 같은 곳에서, 새로 연 페이지는 파일 해시가 저장해 둔 해시와 같으면 화면 판을 저장된 것으로 본다(내용 비교 없음).
- 같은 실행에서: 흐름 점검 목록은 대사·나레이션을 넣은 뒤 저절로 다시 돌지 않아 옛 경고(이미 해결된 것)가 남는다.
- 같은 날 이어서: 위 keepalive 버그를 본문에서 고침(`keepalive:new Blob([s]).size<60000`, 문법 검사 통과, **커밋 안 함**). 스킬에 「자율 모드」(알아서·끝까지면 묻지 않고 추천대로 1~8단계)와 「PC 로컬은 로컬 Claude Code(sonnet) 연결 확인」을 넣음. 7단계 시작: 41컷이 5묶음(1–9 3×3, 10–17·18–25·26–33·34–41 각 2×4), 묶음 1을 ChatGPT(대화 「3x3 만화 격자 image」)에 보냄 — 사용자가 토큰 소진으로 중단을 요청해 결과 받기·사이트 올리기·2~5묶음·8단계는 안 함.
- 2026-12-12: 스킬에 「GPT 릴레이」 추가(`.claude/skills/manga-site-pilot/scripts/`). 사이트 탭에 넣는 `site-relay.js`가 사이트의 내려받기·복사·새 창을 가로채 로컬 서버 `/api/art/export-pilot-*`(=`local/data/art/`)에 저장하고(이름이 `export-`로 시작해 사이트 그림 동기화가 IndexedDB로 끌어가지 않음), `__relay.give`가 서버 파일을 사이트 파일 칸에 넣는다. ChatGPT 탭엔 `gpt-relay.js`(숨은 파일 칸으로 받은 요청문을 붙여넣기·보내기·상태·그림/글 받기), PC는 `relay.ps1`(install/togpt/tosite/list/clean, 900KB 넘는 그림은 JPG로 줄임 — 크롬 확장의 file_upload가 큰 파일에서 실패해서). 목적: 요청문·그림을 Claude가 읽고 다시 쓰지 않게 해 토큰 절약 + 크롬 「탭마다 다운로드 1개」 제한 피하기. PC 쪽은 시험 통과, 브라우저 쪽은 크롬 연결이 끊겨 미시험.
- 스킬 1·4단계를 새 흐름(외부 AI 원고 → `#ct-manuscript-file` → `#ct-write` 원고 분석해 컷 배치 → `#ct-c3from-script`)으로 고침.
- 2026-12-12 GPT 릴레이 실제 시험(크롬): 묶음 1·2(1~17컷) GPT 그림을 사이트에 적용 — 받기·보내기 양쪽 모두 동작. 67KB 판이 PC 파일에 저장되는 것도 확인(keepalive 수정 효과). 묶음 3~5와 8단계는 아직.

## 2026-12-12 · 7단계 남은 묶음 한 번에 (ChatGPT 대화 여러 개 동시)
- 묶음 3~5(18~41컷)를 ChatGPT 대화 세 개에 동시에 보내 약 2분에 모두 받음 → 41컷 전부 그림 적용, PC 파일(`local/data/boards/current.json`)과 화면 일치 확인.
- 함정: 새 대화 입력창에 예전 초안이 남아 있음(지우고 붙여넣기). 묶음 3은 빈 흰 말풍선을 그려 와서 같은 대화에 한 번 다시 요청.
- 묶음을 순서 없이 넣으면(4·5 먼저) 8단계에서 18~25컷만 3D 인형으로 남아 「순서가 다르다」처럼 보인다 → 앞 묶음부터 넣거나 다 받은 뒤 한꺼번에 적용.
- 사이트 AI는 브라우저마다 설정이 따로: 크롬은 로컬 Codex(ChatGPT 계정), 엣지는 로컬 Claude Code(sonnet). Codex가 켜져 있으면 제미나이 API는 안 씀.
- Codex 앱용 절차서: `~/.codex/skills/manga-site-pilot/SKILL.md`(원본·도구는 `.claude/skills/manga-site-pilot/`), 저장소의 `AGENTS.md`는 이 PC 전용(`.git/info/exclude`). Codex 앱이 자기 브라우저 기능(크롬)으로 같은 릴레이를 쓴다. 아직 Codex로 실제 돌려 보지는 않음.
- 남은 일: 8단계(완성 콘티 다듬기·PSD).

## 2026-12-12 · 41컷 콘티 8단계 완료 (완성 콘티·레이어 PSD)
- 「완성 콘티 만들기」: 41컷 → 4파트(장면 경계, 세로 12000px 이하) 몇 초 만에 완료. `완성콘티.zip`(59MB, 대사있음·대사없음 각 4장, 폭 800).
- 「레이어 PSD ⬇」 4파트: 51/43/37/11MB, 각 레이어 11개. 받은 파일은 다운로드 폴더 「제과점 콘티 41컷」에 모아 둠.
- 릴레이(스킬 `scripts/site-relay.js`): 59MB zip이 서버 한도(그림 40MB, PSD 200MB)에 걸려 413 → 39MB 넘는 파일은 크롬 다운로드로 넘기게 고침.
- 확인: 말풍선이 얼굴을 크게 가리는 컷 없음. 17·31컷은 앞 컷 위 작은 겹침 칸으로 들어감. 말풍선 자리 손질은 「최종 편집」에서 사용자가 하면 됨.

## 2026-12-12 · Codex로 7단계 ②인물만·③배경만 → 레이어 PSD → 클립 스튜디오
- Codex 앱에 지시(Claude가 앱 화면을 조작). 크롬에 ChatGPT 확장(Codex 브라우저 플러그인용)이 없어 Codex는 앱 안 브라우저 사용. ①을 그린 같은 ChatGPT 대화에 ②③ 요청 → 약 25분에 41컷 모두 인물·배경 레이어(`cut.batchLayers`, 그림 82장) 저장.
- 크롬 사이트는 옛 콘티를 들고 있어 「파일과 이 화면의 콘티가 서로 달라요」 → 「파일에서 불러오기」(그림 같고 파일에만 레이어) 후 PSD 재출력: 91/80/68/19MB, 레이어 11개(인물·배경 원본 포함).
- 결과 정리: 다운로드\제과점 콘티 41컷\ (PSD 4, 완성콘티.zip, GPT 그림\완성 격자·인물만·배경만·버린 시도). PSD는 CLIP STUDIO PAINT EX로 열림 확인.
- 사용자 규칙: 「PSD로도」 요청이면 ②③까지 한 번에, ②③은 ①과 같은 대화에서(스킬 SKILL.md에 기록).
- 릴레이가 켜진 사이트 탭에서 사용자가 직접 누른 다운로드도 서버로 가로채진다(PSD 사본 등이 local/data/art에 쌓였음) → 작업이 끝나면 `relay.ps1 clean`. 사용자가 그 탭을 쓸 땐 `__relay.pass=true`.

## 2026-12-12 7단계 ②인물만·③배경만 요청문: 소품 자리 (`[[MOD:layerprops]]`, `batchLayerPrompt`)
- 문제: 41컷 PSD에서 사람 없는 사물 컷(10번 동전·쟁반)은 인물 레이어에도 배경 레이어에도 소품이 없었다(인물만=손에 든 소품만, 배경만=소품도 지움).
- 고침: 인물만은 「몸에 들거나 걸친 소품만, 놓인 물건은 지움, 사람 없는 칸은 완전 투명」, 배경만은 「놓인 물건·가구는 그대로, 사람 없는 칸은 완성 그림 그대로」. `gptNoPeople`로 사람 없는 칸을 「칸 N(원본 M번)」으로 적어 준다(격자 칸 순서는 `layout.numbers`). 그림에 몸이 보이면 사람 칸으로 다루라는 단서 포함.
- 확인: 41컷 콘티로 묶음 1(칸 4)·묶음 2(칸 1)만 사람 없는 칸 줄이 붙고, 3~5는 붙지 않는다. 함수는 한 곳(②③ 버튼)에서만 쓴다.

## 2026-12-12 「재미없다」 점검 뒤 고친 것 — 사전 참고·단편 글쓰기·단편/장편 → 콘티 (`[[MOD:dictref]]` `[[MOD:autofun]]`)
- 점검(사용자 PC 저장분 + 지금 코드 jsdom 시험): 장편 → 콘티는 대본·화자 9명(엑스트라 포함)·장면 7개·목표가 잘 넘어감. 단편 「뒤틀린 관심」은 구성안의 엉뚱한 소재·모티브(「경쟁자가 먼저 성공한 뒤」, 주인공=「반쯤 감긴 눈」)가 억지로 들어가고, 클리셰 4개를 잇는 줄거리, 12컷 중 대사 3컷, 장면 2개(교실→복도→옥상이 한 장면), 인물 이름 「나·소녀」, 콘티 이야기 칸 94자 요약.
- **사전 참고(`dictFind`/`dictCtx`)**: 기본 5개·갈래별 1~2개(`DR_QUOTA_S`, max>5일 때만 예전 `DR_QUOTA`), 커트라인 `min(top*0.4, 20)`. 찾는 글에서 `[머리말]`과 「장르:」「핵심:」 같은 칸 이름을 뺀다(`drQuery`) — 「[선택한 구성안]」이 「선택받은 자」, 「[작가 아이디어]」가 「아이가 태어나지 않음」, 「구성안」이 「액자식 구성」에 걸렸다. 멈춤말에 구성·선택·장르·초반·중반·후반·엔딩·소재·핵심·아이디어·작가·최우선·분량·재료·외모·성격 추가. 머리말에 「재료가 아니라 참고, 안 맞으면 모두 무시」. 콘티 cutPrompt·재미 요소·순서대로만화작업 화 작업의 개수 10/8/8 → 5, 클리셰 조언(adv, 14)과 아이디어 단계 `sqFind`는 그대로.
- **줄거리 요청(`plotPrompt`, 모든 줄거리 글쓰기 공통)**: 「이 이야기에만 있는 물건·행동 하나를 중심에, 예상 반응 한 번 뒤집기, 주인공 말버릇·습관 하나, 요약 말고 장면, 인물은 이름으로」 한 줄 추가.
- **단편 만화 작업**: 줄거리는 `writePrompt(...,'plot',count,true)`(구성안 클리셰는 맞을 때만) + 「[이번 분량] 사건 하나, 장면 1~2/2~3/3~4개(8·14컷 기준), 시간 건너뛰기 금지, 엔딩·주인공 모티브도 맞을 때만」. 온도 줄거리 .8·웹소설 .7(콘티 JSON은 .5 그대로). 웹소설 요청에 「구체적인 물건·행동·말버릇 살리기, 이름 그대로」. 콘티 JSON 요청에 「place는 모든 컷에」「chars name은 실제 이름(없으면 지어서)」.
- **단편 → 콘티**: 이야기 칸(`board.story`)에 웹소설을 넣는다(없으면 AI 요약). 장면은 sceneStart가 없어도 컷의 장소·시간이 바뀌면 새로 연다(`acSame`: 같은 말·포함·2글자 이상 낱말 하나라도 겹치면 같은 곳). AI 답의 `story`가 비어도 실패로 보지 않는다.
- **장편 → 콘티**: 장면 인물 칸(`who`)에서 나레이션·내레이션·해설·자막을 뺀다(사람처럼 들어갔다).
- 확인: 문법 검사 통과, jsdom 가짜 AI로 단편(sceneStart는 1번 컷만 + 장소 3곳 → 장면 3개, 이야기 칸=웹소설, 온도 .8/.7), 장편(용사 단편집 1화 복사본, 나레이션 빠짐·나머지 같음). 실제 AI 글이 재미있어졌는지는 사용자가 한 번 돌려 봐야 안다.
## AI 일러스트 작업실 (2026-12-13)

- 사전 도구의 `#illustration` 또는 콘티 컷 편집의 「일러스트 작업실로」에서 연다. 화면·요청문 조합은 `illustration_workspace.js`, 현재 콘티 연결은 본문의 `window.__illustrationConti`에 있다.
- 11개 결과물 유형과 역할별 참조를 조합한다. 현재 콘티의 컷 글·인물·배경·연출을 가져오고, 3D 또는 손그림 포즈를 선택적으로 추가한다. 캐릭터 시트·등장인물 보관 시트·에셋·파일도 참조로 쓴다.
- 요청문과 번호 붙은 첨부는 기존 그림 요청 보내기 창을 통해 ChatGPT로 전달한다. 받은 PNG·JPEG·WebP는 원본 바이트로 IndexedDB `pp.art`에 저장하고, 선택한 현재 콘티 컷 또는 에셋 모음에 연결할 수 있다.
- 입력과 참조·결과 목록은 이 브라우저의 `illustrationWorkspace`에 저장한다. 새로고침해서 컷에 다시 적용할 때는 적용 대상 컷을 다시 선택한다.
- 2차 1단계: 고정 순서 요청문과 규칙 점검을 적용했다. 시트·파노라마 규칙을 기존 생성기와 공유하고, 콘티 대사는 빼고 풍선 자리만 쓰며, 첨부는 5장까지 묶어 보낸다.
- 첫 줄 요약을 조각마다 40자 이내로 줄였다. 배경·시트·소품은 종류에 맞는 입력만 요청문에 쓰고, 생략 항목과 구도 첨부 충돌 가능성을 점검 줄에 표시한다.
- 2차 2단계: 왼쪽 「사이트 자료에서 고르기」에서 인물·시트, 콘티·장편의 참고 그림, 연출 카드, 단편·장편의 표지 정보와 기존 시트 화풍을 불러온다. 원본 자료는 읽기만 하고 표지는 빈 입력만 채운다.
- 작품에서 표지로 시작할 때는 기본 비율 2:3을 적용한다. 장면 연출 추천은 흔한 단어를 빼고 제목·어간 일치에 가점을 주며, 맞는 후보가 있는 종류를 하나씩 포함한다.
- 2차 3단계: 빈 칸 채우기·되돌리기, 후보 검증형 AI 연출 추천, 한 축만 바꾸는 변형 3안, 규칙형 고침 요청 복사를 추가했다. AI 보조는 누를 때만 연결된 모델로 짧게 호출하고 모델을 자동 교체하지 않는다.
- 화면(Claude): 작업실 전체 입력칸 규칙(`#illustration-workspace input{width:100%}`)이 체크 상자까지 늘려 휴대폰에서 인물 목록이 깨졌다 → 체크 상자는 `width:auto`. 머리글 「작업 이름」 칸은 `#illustration-workspace label{min-width:0}`에 밀려 찌그러졌다 → 선택자를 `#illustration-workspace .illustration-heading label`로 올림.
- AI 보조 호출(Claude 수정): `__illustrationConti.ask`가 `_cap`으로 출력 한도를 160~420토큰에 묶어, 생각(thinking)을 쓰는 제미나이 모델에서는 생각 토큰이 한도를 먹어 답이 잘릴 수 있었다 → `_cap`을 빼고 maxTok만 넘겨 기본 여유(생각 몫 +2500~6000)를 쓰게 함. `keepModel:true`는 유지(다른 모델로 자동 대체 안 함 — 요금 원칙). 가짜 AI로 jsdom 시험: 한 줄로 채우기(사용자 칸 보존·되돌리기), AI 연출 추천(후보에 없는 이름 버림), 변형 3안 적용, 고침 요청문 모두 통과. 실제 AI로는 아직 안 돌림.
- 드라이브 동기화(사용자 결정 2026-12-13): `illustrationWorkspace`를 `GD_KEYS`·`BK_KEYS`에 넣고 `gdMerge`의 세 갈래 목록(pinoTodo·arcForm 등과 같은 줄)에 추가 — 이 기기만 바꿨으면 이 기기 것, 다른 기기만 바꿨으면 그쪽 것. `gdApply`는 합친 결과에 없는 키를 지우므로 GD_KEYS에 넣는 키는 반드시 gdMerge에도 넣는다. 작업실 `save()`는 `window.__stale`이면 쓰지 않는다. 그림(IndexedDB)은 여전히 기기별이라 다른 기기에서는 첨부·결과가 「파일 없음」으로 보인다.
- 실제 시험(2026-12-13, PC 8765, 로컬 Codex): 12번 컷 가져오기·3D 구도 첨부 → 한 줄로 채우기 6초·연출 추천 5초·변형 3안 7초 모두 정상 → 요청문 2,322자+사진 3장을 ChatGPT에 보내 1448×1086(4:3) 그림을 받아 「받은 그림 올리기」까지 확인. 이때 찾은 문제: 로컬 AI 목록이 작업실보다 늦게 준비돼 첫 화면에서 AI 버튼이 꺼진 채 남았다 → `renderAiAvailability`가 AI 미연결이고 작업실 화면이면 2초마다 다시 확인하게 고침(Claude).
- 받은 그림 → 레이어 PSD(2026-12-13, Claude): 작업실 받은 그림마다 「레이어 PSD로 나누기」. 7단계 ②③과 같은 방식 — 그림을 받은 ChatGPT 대화에 「인물만(알파 투명)」「배경만(인물 지우고 메움)」 요청문을 보내고 받은 두 장을 올리면, 7단계와 같은 함수로 배경 색·선·원본, 인물 색·선·원본 층 PSD(또는 PNG ZIP)를 만든다. `batchExportLayers`의 층 만들기를 `gptLayerStack(original,people,background)`로 떼어 냈고(한쪽이 없으면 그쪽 층만 뺌, 7단계 결과는 같음) 작업실은 `__illustrationConti.layerFile`로 부른다. 종류별: 배경 원화는 요청 없이 바로 배경 선·색, 캐릭터·표정 시트와 소품·스티커는 인물만(소품만) 한 장만 — 원래 그림이 투명 배경이면 요청 없이 바로. 올릴 때 원래 그림과 비율이 1% 넘게 다르거나 인물만 그림에 투명한 곳이 2% 미만이면 거절한다. 올린 층 그림 id는 `illustrationWorkspace.results[].layers`(그림은 IndexedDB, 기기별).
- AI에게 맡기기(2026-12-14, Claude, 사용자 요청 「어떻게 쓰는지 모르겠다, AI 기능」): 작업실 맨 위 상자. 한 줄 요청 → `__illustrationConti.ask('auto')`(출력 900, keepModel) 한 번 → AI가 사이트 후보(그림 종류·비율·인물·장소 그림·연출 카드 30·화풍·작품·컷 번호)에서 이름 그대로 고르고 빈 칸(scene·action·mood·setting·composition·light·space, 후보에 없는 인물만 characters)을 쓴다. 후보와 다른 이름은 버린다. 요청에 「N번/컷/콘티」가 있을 때만 컷 목록을 보내고, 컷을 고르면 그 컷을 가져와 3D 구도 그림까지 붙인다. 인물은 시트 1장씩 첨부. 「맡기기 전으로」로 되돌린다(받은 그림 목록은 그대로). 실제 로컬 Codex로 13초, 표지·2:3·하윤 시트·수채 화풍을 골랐다.
- 3D 인형으로 구도 만들기(2026-12-14, Claude): 작업실 첨부 칸의 버튼 → 기존 「그림에 맞춰 구도 만들기」(`ocOpen`, [[MOD:userc3]])를 `onAttach`로 연다(칸 모양은 작업실 비율에 가장 가까운 것). 「작업실에 구도 그림으로 넣기」 → `ocRender`가 같은 3D 설정으로 1024px 폭 그림을 따로 그려 구도·3D 콘티 첨부로 넣는다. 인물마다 「이 인물 자세 자세히 고치기」 → 관절 편집기(`upOpen({start, nameHint, onSave})`)가 지금 자세에서 시작하고, 새 이름의 내 자세로 저장되면 그 인물에 바로 넣는다(기존 내 자세를 덮지 않는다). 두 창이 겹칠 때 Esc는 위 창만 닫고, 자세 창을 닫아도 화면 고정(up-lock)은 구도 창이 닫힐 때까지 둔다. 이 두 버튼은 3D 구도 도감에서 연 편집기에도 같이 보인다(넣기 버튼은 작업실에서 열 때만).

## 2026-12-14 GPT로 텍스트게임 해보기(실험) — `[[MOD:textgame]]` (메인 script 끝, seqwork 바로 뒤)
- 사용자 요청: 구상한 세계관에서 주인공이 되어 인물들과 대화하는 텍스트게임을 ChatGPT로. 장편(`#tg-open-seq`, lede 아래)·단편(`#tg-open-auto`, 작업 이어가기 아래)에 🎮 단추. AI 호출 없음 — 요청문만 만들어 복사·ChatGPT 열기·앱 공유·txt 받기
- 장편: `seqWork`/`seqWorks`에서 장르·소개(rough|idea)·목표·세계관(공개/숨은 설정 나눔, 숨은 것은 GM만 알고 조금씩 공개)·큰 흐름·최근 6화·캐릭터+엑스트라. 단편: 콘티 저장소 autoComic 프로젝트의 autoWriting(idea·plan·plot·novel 앞부분)·chars, 또는 지금 쓰는 아이디어 칸
- 연기할 인물(기본 주인공, 인물 목록 없으면 「주인공」)·진행(선택지 3개+직접 말하기 / 자유 대화). 플레이 중 「세이브」 → 요약을 창의 「이어하기」에 붙이면 요청문에 들어감. 저장 localStorage `tgSave`({'seq:id'|'auto:id': 글}, 기기별·동기화 안 함)
- 창구 `window.__textGame={build,seqList,autoList}`. jsdom 시험: 장편 샘플(숨은 설정 분리, 주인공 기본 선택, 이어하기 저장), 단편 아이디어만 있을 때 통과

## 2026-12-14 0~1단계(요금·작품 보존) — 기획서 reports/「웹툰 제작 AI 기능 기획」 기준
- Pro 자동 사용 끔(사용자 결정 2026-12-14, 11-28의 「strongModel은 Pro만」을 바꿈): `ormPickRec` 추천은 Flash·Flash-Lite 두 계열만, `strongModel()`은 늘 undefined(장면 나누기·흐름 점검도 고른 모델). Pro는 전체 목록에서 직접 고를 수만 있다
- `gmHeavy(id)`: 이름이 무거운 계열(GM_HEAVY)이거나 오늘 요금 출력이 $7.50(4세대 Hydrogen) 이상. 추천·`ormFallback`·`aiAlt`가 쓴다 → 2027-01-01부터 3.6·3.8 Flash는 추천·자동 대체에서 빠지고 3 Flash 미리보기판이 Flash 자리에 온다. `GM_OLD`(gemini-2.5-flash·2.5-pro, 구글이 다른 모델로 돌리는 옛 이름)는 추천하지 않고, 요금표에 돌려지는 모델 요금으로 넣었다
- 백업 빈틈: `BK_KEYS`에 ppProf·csIndex·csDraft·sprHead·iaImgs·iaNote·assetLib·fxStyles·contiRefs·cpDraft·ixChats·ctAutoComicDraft·playSave 추가(GD_KEYS 드라이브 동기화는 그대로). `gdArtRefs`는 콘티만이 아니라 백업하는 모든 항목에서 그림 id를 찾는다. 그림 포함 압축 백업에 캐릭터 표정 그림(IndexedDB spr)을 `pack.sprites`로 넣고 복원한다(`__ppArt.sprites()`·`putSprite(name,m,head)`, 검사 `bkSpriteOK`). 압축은 `bkPackBlob`이 그림을 조각째 이어 한 덩어리 문자열을 만들지 않는다
- 저장 실패 알림: 콘티 `save()`가 localStorage에 못 쓰면 한 번 경고창+#ct-stat(성공하면 다시 알릴 수 있게 풀림). 그림 저장소 `put`이 non-strict로 실패하면 `artWarn` 알림 한 번(9초)
- PSD 메모리: `spRenderPsd`가 층 그림판 12장을 원고 크기로 한꺼번에 만들지 않는다. 컷마다 층 조각을 PNG Blob으로 줄여 두고(`pieces`), `psdWrite`가 층마다 `make()`로 한 장씩 그려 압축하고 버린다(최대: 층 1장+합본 1장). 시험: 41컷 콘티 1파트(가짜 그림) 예전·새 방식 PSD가 21,009,862바이트로 한 바이트도 다르지 않음, 16초→20초
- 작품 파일 `[[MOD:workfile]]`: 콘티 저장소 카드 「작품 파일로 받기」 → `<이름>.webtoon`(gzip JSON: kind:'work', item=contiSaved 기록, images, 인물별 sprites·csIndex·ppProf·sprHead). 위쪽 「작품 파일 불러오기」 → 저장소에 새 콘티로(이름이 겹치면 " (가져옴)"), 같은 id의 다른 그림은 `<id>_w…`로 바꿔 넣고 보드 글 안 id도 바꾼다, 이미 있는 인물 표정·색인은 덮지 않는다. 시험(8790): 41컷 받기 5.9MB → 불러오기·충돌 id 바꿈·열기 확인
- 아직 안 한 1단계 항목: 작품·컷·인물 고정 ID, 통합 되돌리기, 완성 콘티 ZIP 순차 처리, 자동 시험 스크립트

## 2026-12-14 2단계 첫 묶음(올리기용 자르기·말풍선 글꼴·글자 크기 맞춤)
- `[[MOD:upload-slice]]` 8단계 「📤 플랫폼에 올리기용으로 자르기」: 완성 콘티 대사 있는 판(`__ctExportStrips('t')`) 파트들을 이어진 한 줄로 보고 규격 높이마다 잘라 ZIP(001.jpg…)으로 받는다. 규격 프리셋 WEBTOON 캔버스(800×1280·장당 2MB·한 화 20MB·100장)·네이버 도전만화(확인 필요, 690px·2000px·2MB)·직접 입력, 설정은 localStorage `upSpec`(BK_KEYS에 넣음). 자르는 줄은 SmartStitch(MIT) 방식(밝기 차 25 이하인 고른 줄, 위로 40%까지) + 12px 빈 띠 가운데 우선, 못 찾으면 목표 높이에서 자르고 「가로질러 자른 곳」으로 알림. 장당 용량이 넘으면 JPG 화질 0.92→0.6. 메모리에는 파트 그림 하나+남은 꼬리만. 시험(8790, 41컷): WEBTOON 29장·1.3MB 모두 컷 사이 여백에서 잘림, 도전만화 13장(높이 합이 원본과 1px 이내), 직접 입력 경고 확인
- 말풍선 글꼴: 구글 폰트의 OFL 한글 글꼴 10개(본고딕·나눔고딕·IBM 플렉스·고운돋움·나눔명조·나눔손글씨 펜·개구·주아·도현·검은고딕). 판 기본 `B.bf`(최종 편집 위쪽 「글꼴」), 풍선마다 `bs[i].ff`·`ns.ff`·`fxt[j].ff`(편집 상자 「글꼴」), 빈 값은 기기 기본 고딕. 글꼴 CSS는 누가 고를 때만 붙이고(`bubFontCss`), 완성 콘티(`spRender`)·PSD(`spRenderPsd`)는 `bubFontsReady`로 쓰는 글자의 글꼴을 받은 뒤 그린다. 파트 열쇠에 B.bf 포함
- 글자 크기 자동 맞춤(`bubLayout` → `bubLayout1` 감쌈): 대사 풍선 높이가 컷의 62%(나레이션 50%)나 컷 폭을 넘으면 글자를 0.6배까지 이분 탐색 8번으로 줄인다. 글자 크기를 직접 정한 풍선(`fs`가 있음, `af` 거짓)과 효과음은 줄이지 않는다. 그래도 넘치면 편집 화면에만 빨간 「넘침」 표시 + 편집 상자 안내. 스타일 저장·「이 모양을 장면 전체에」는 자동 크기 풍선의 fs를 옮기지 않는다(null)
- 줄바꿈: 닫는 부호(`BUB_CLOSE` …!?」 등)가 줄 첫머리에 오지 않게 앞 줄에 붙인다
- 남은 2단계: 말풍선 데이터 하나로 합치기(balParse·fxBubbles), 얼굴·해설 피하는 배치(balCands), 편집 가능한 PSD(ag-psd), 세로 편집 화면, 흐름별 배치 3안

## 2026-12-15 2단계 둘째 묶음(흐름별 배치 3안·최종 편집 보이는 컷만)
- `[[MOD:panelsug]]` 칸 추천을 세 안으로: `pgPlan(x, mode)` mode=calm 차분하게(장면당 강조 1개, 사선·칸 밖·겹친 칸 후보 뺌) · base 균형(예전 그대로) · bold 강하게(장면 한도 +1, 판 전체 55%까지, 묶음 한도 +1). `pgShow`는 세 안을 모두 계산해 같은 결과는 한 번만(지금 + 안마다 미리보기·「차분하게 · n곳」 버튼, data-sc=pgpick), 고른 안은 폼의 `__pgMode`, 「적용」은 고른 안만(`fm.__pg`). 균형에 추천이 없으면 있는 안을 먼저 보여 준다. 시험(8790, 폐급용사 61컷): 장면 43–54 차분 1·균형 2·강하게 3곳, 적용·되돌리기 확인
- 최종 편집(`fxRender`)은 IntersectionObserver로 화면 위아래 1500px 안의 컷만 그린다(`fxShow`: 덮개 fxPaint + 컷 그림). `fxPaintAll`은 그린 컷(`data-vis`)만 다시 그린다. 61컷 콘티에서 처음 4컷만 그림
- 2단계에서 미룬 것과 이유: 편집 가능한 PSD 글자 레이어(ag-psd) — 클립 스튜디오는 PSD를 열 때 글자 레이어를 그림으로 바꾸므로(Clip Studio Tips 6549) 지금 흐름엔 효과가 작다, 포토샵을 쓰게 되면 다시 본다 · 얼굴 피하는 말풍선 배치 — 완성 그림의 실제 얼굴 위치가 필요해 4단계(브라우저 얼굴 찾기)와 함께 · 말풍선 데이터 하나로 합치기(balParse·fxBubbles) — 겉으로 바뀌는 게 없고 깨질 위험이 커서 3단계 고정 ID 작업 때 함께

## 2026-12-15 3단계 첫 묶음(인물 고정 외모·직전 컷 첨부, `[[MOD:castlock]]`)
- 7단계 ① 짧은 요청문(`gtsRef` 끝, `gtsLock(cuts)`)에 묶음에 나오는 인물(`flowNames`, 등록된 인물만, 5명까지)의 「인물 고정 외모」를 한 줄씩 넣는다. 글은 `chLookEn`(2단계 인물 편집의 「생김새(영어, 그림용)」 = 캐릭터 시트를 그릴 때 쓴 글) 그대로, 120자 넘으면 쉼표에서 자른다. 시트 문장에 「시트 속 자세·각도는 따라 하지 말고 컷 글대로」를 더했다
- 직전 컷: 요청 묶음의 첫 컷 바로 앞 컷이 완성 그림(`c.art && c.comicArt===c.art`, 그림 저장소에 있음)이고 같은 장면이거나 같은 인물이 나오면(`gtsPrevCut`) 첨부 한 장(`batchReferenceImages`)의 시트 다음·배경 앞에 「직전 컷 · 원본 N번 (얼굴·옷 이어 가기, 구도는 따라 하지 말 것)」으로 붙이고, 짧은 요청문에 「첨부의 「직전 컷 · 원본 N번」과 얼굴·머리·옷·색을 이어 가세요」 한 줄. 첨부 준비 캐시는 `batchSignature`가 컷 데이터 전체를 보므로 앞 컷 그림이 바뀌면 다시 만든다
- 「짧은 요청문」을 끈 예전 요청문(`batchPrompt` 옛 본문)과 ②인물만·③배경만 요청문은 글이 바뀌지 않는다(첨부 그림에만 직전 컷이 이름표와 함께 들어감). 시험 창구 `window.__ctCastLock={list, prev, text}`
- 길이(시험 8790, 폐급용사 61컷, 인물 4명): 묶음 요청문 1,566~2,303자. 인물 4명 + 직전 컷 줄이 있는 10–18번 묶음만 덜 중요한 줄(GTS_DROP 앞쪽 beat·role) 일부가 빠진다 — 외모 줄이 더 중요하다고 보고 둠
- 컷 고정 ID는 이미 `c.batchId`(`batchEnsureCutIds`, 중복이면 새로 붙임)가 있다. 인물 고정 ID는 아래 설정집 항목 참고

## 2026-12-15 3단계 둘째 묶음: 인물 설정집 (`[[MOD:bible]]` / `[[CSS:bible]]`)
- 2단계 인물 카드마다 접이식 「📘 설정집 — 바꾸지 말 것·색·소품·옷」(`bibHTML`, renderChars의 버튼 줄 바로 위). 새 단계가 아니고, 지운 연재 시트·표정 시트를 되살리지 않는다. 외모 자체는 여전히 2단계 「✎ 고치기」의 생김새 칸이 원본
- 데이터 `ch.bible`(B.chars 안, 비면 필드 없음): `keep`(「생김새(영어, 그림용)」을 쉼표로 나눈 조각 중 📌 누른 것), `colors`{hair·eye·skin·wear·point: #rrggbb}(색 칸, ✕로 지움, 이름은 `bibColorName` 어림 — 은회색·금색·살구색 등), `props`(늘 지니는 소품), `outfits`[{n 컷 번호, t 옷}](그 컷부터 시트 옷 대신). 「7단계 첨부에 들어가는 그림」은 refImgs·batchReferenceImages와 같은 규칙으로 보여 주기만(`bibRefs`). 맨 아래 「요청문 줄」 미리보기
- 7단계 ① 짧은 요청문의 「인물 고정 외모」 줄은 이제 `bibLine(ch, cuts)`: 고정 조각(잘리지 않음, 「(꼭 그대로)」) → 나머지 조각(120자에서 자름) / 색: 머리 #… (이름) / 소품 / 그 묶음에 걸친 옷(「옷(시트 대신): …」 또는 「옷: 시트대로 → 원본 13번부터 …」). 옷 줄이 있으면 머리말에 「옷이 적힌 인물은 그 옷으로」
- 보관함(등장인물 페이지) 저장 `KIT_KEYS`에 `bible`을 더해 다른 콘티로 가져올 때 같이 온다(`kitApply`는 비어 있을 때만 채움)
- 인물 고정 ID는 아직 붙이지 않았다 — 컷·첨부·설정집이 모두 이름으로 인물을 찾고, ID를 읽는 곳이 없다. 이름 바꾸기와 함께 다룰 때 붙인다
- 시험(8790, 폐급용사 61컷): 티아 조각 2개 고정·색 2개·소품·13번부터 옷 → 1–9번 묶음엔 옷 줄 없음, 10–18번 묶음엔 「옷: 시트대로 → 원본 13번부터 …」. 다시 모두 지우면 `ch.bible`이 없어짐(저장값 확인). 375px 넘침 없음, 콘솔 오류 없음. 시험 창구 `window.__ctBible={line, chips, color, refs}`

## 2026-12-15 3단계 셋째 묶음: 컷 JSON 약속 (`[[MOD:cutjson]]`)
- 4단계 「원고 분석해 컷 배치」(`writeAll`)의 묶음 요청을 제미나이 구조화 출력(JSON 스키마 `ctCutSchema(ch)`)으로 받는다. 컷 하나 = `{n, comp, who[], scr, lines[{who, kind:말|생각|외침|속삭임, text}], nar{pos:위|아래|사이, text}, sfx[]}`. 번호 범위·개수는 스키마가 묶음 범위로 막는다
- 받은 JSON은 `ctJsonCuts`가 검사(범위 밖·중복 번호 버림)한 뒤 예전 한 줄 형식(`번호|구도|인물|화면|대사|나레이션`)으로 바꿔 **기존 `applyLines`를 그대로 탄다** — 고정 컷(s3lock)·완성 그림 컷·빠진 컷 이어 쓰기·원고에 없는 대사의 추천(c.sg) 이동이 전과 같다. 생각은 `(괄호)`로 바꿔 넣는다
- 형식이 깨지면: 끝이 잘린 JSON은 닫힌 컷만 살림(`ctJsonSalvage`, 나머지는 「빠진 컷 → 이어 쓰기」로) → JSON 대신 한 줄 형식으로 답했으면 그대로 씀 → 둘 다 아니면 「형식이 깨져 한 줄 형식으로 한 번 더 묻는 중…」으로 **한 번만** 예전 형식으로 다시 묻는다
- 생각 수준: JSON 응답은 원래 `gmThink`가 'low'로 낮추는데, 콘티 쓰기는 글쓰기라 `opts.thinkText`로 지금 수준('medium', Lite는 그대로 없음)을 유지. 출력 한도는 JSON이라 `min(4200, 300+컷수×190)`
- 더 받는 것: ① 외침·속삭임 → `c.bk`(대사 글자 `npNorm` → 'shout'|'whisper'). `fxBubbles`가 사용자가 모양을 안 정한 풍선의 기본 모양으로 씀(`fxKindSh`). 줄 번호가 아니라 글자로 잇기 때문에 추천(c.sg)으로 갔다가 나중에 들어간 대사도 따라간다 ② 효과음 → `c.sfx`(컷 화면 글·그림 요청에는 안 넣음). 최종 편집 「＋글자」 버튼이 아직 안 넣은 효과음이 있으면 「＋효과음 「쾅」」으로 바뀌고 누르면 그 글자가 들어간다(`fxSfxNext`)
- 이번에 다시 쓴 컷(`ctJsonExtra`: 요청 전 pending에 있었고 뒤에 빠진 컷)은 예전 `sfx`·`bk`를 지우고 새로 채운다 — 한 줄 형식으로 다시 쓴 컷도 지운다. 고정 컷·완성 그림 컷은 건드리지 않음
- JS 검사: 끝나면 등장인물·엑스트라(`B.props`)에 없는 이름을 「⚠ 등록 안 된 인물: 경비병(2컷) — …」으로 상태 줄에 붙인다(`ctUnknownWho`, JSON을 꺼도 나온다)
- 끄기: 4단계 「더 보기」의 「컷을 JSON 형식으로 받기」 칩. localStorage `ctWriteJson`='0'이면 예전 한 줄 형식(기본은 켬). 프롬프트도 JSON일 때만 형식 줄·규칙(`CT_JSON_FMT`/`CT_JSON_RULE`)·예시(`ctCexJson`, CEX를 JSON으로 바꾼 것)가 바뀐다
- 시험(8790, 폐급용사 61컷, 가짜 fetch): JSON 정상 → 컷·외침/속삭임 모양·효과음 버튼·「쾅」 넣기 확인 / 끝이 잘린 JSON → 54–58만 넣고 59번부터 이어 쓰기 안내 / 깨진 답 → 한 줄 형식으로 1번 더 묻고 그 컷의 효과음·모양 지움 / 칩 끄기 → 한 줄 형식 1번. 콘솔 오류 없음, 시험 주소 저장값은 시험 전 그대로 되돌림. 시험 창구 `window.__ctCutJson={parse, schema, example, extra, unknown, on}`

## 2026-12-15 3단계 넷째 묶음: 3D 샷 이름·배치 문장·요청 전 구도 검사 (`[[MOD:shotcalc]]` / `[[CSS:shotcalc]]`)
- 7단계가 참고 격자를 미리 만들 때(`batchPrepareVisible` → `batchPreparedGrid` → `batchReferenceGrid(…, prep.meas)` → `batch3d`의 `preview.meas`) 컷마다 **그린 카메라 그대로** 인물을 잰다(`d3Meas`, draw3d 안 블록을 세운 뒤·렌더 직전, `panel.dataset.measOn`일 때만). 결과는 `batchPrep.meas`(Map 컷 번호 → 배열)에만 있고 콘티가 바뀌면(`batchSignature`) 쓰지 않는다. AI 호출 없음
- 잰 값(사람마다): `fr` 보이는 범위(long 전신이 작게·full·knee·waist·chest·face·nohead 얼굴만 칸 밖·out), `x` 얼굴 화면 가로(-1~1, 좌우 뒤집기 반영), `d` 깊이, `by` 얼굴을 가린 것(다른 사람·'#set' 배경), `cam` 카메라가 몸(인형 축 .2m·블록 상자) 안, `fg` 어깨 너머 앞사람, `bg` 장면 무대에 함께 선 이 컷 밖의 사람, `byk` 가린 조각 종류(확인용). 배열의 `flat`=참고 그림 192곳 중 85% 넘게 같은 색(`d3Flat`)
- 가림은 참고 그림에 실제로 그려진 것으로 잰다: 블록 모드는 블록(blockref의 블록 조각에 `userData.who`를 붙였다), 인형 모드는 인형 면. **외곽선(LineSegments)은 빼야 한다** — 광선 판정 폭이 1m라 넣으면 거의 모든 컷이 「가림」으로 나왔다
- 짧은 요청문(`gtsOn`)만 바뀐다(`gtsPrompt`가 요청문 하나 만드는 동안 `gtsMsCur`를 잡는다):
  - 카메라 줄: 크기 샷(els·ls·fs·ms·bs·cu·ecu)은 실제 보이는 범위가 다르면 `GTS_SZ_NM` 이름으로 바꿈(예: 미디엄숏 → 풀숏(전신)). 구성 샷(투숏·대치·뒷모습·군중·프레임)은 괄호로 붙임(투숏(무릎 위)). 어깨 너머·버즈아이·인서트·시점은 그대로. 주인공 = 컷 인물 중 화면 가운데에 가장 가까운 사람(`gtsMain`)
  - 인물 줄: 좌우·앞뒤를 잰 값으로(`gtsSidesM` — 가림 검사가 카메라를 돌린 컷, 사용자 카메라 컷도 맞다). 화면 안에 들어온 무대의 다른 사람도 넣고, 화면 밖이면 뺀다. 어깨 너머는 두 사람 + 컷 인물만, 「이쪽을 봄」은 보이는 사람만. 주인공과 범위가 다른 컷 인물만 「·허리 위」처럼 붙인다(전신 크게·작게는 같게). 한 사람 컷은 화면 한쪽(±0.4 넘게)이면 「화면 왼쪽/오른쪽」. 앞 컷과 좌우 비교(`gtsFlowM`)도 잰 값으로, 되도록 이 컷 인물 둘로
  - 준비가 끝나기 전(잰 값 없음)·예전 요청문(짧은 요청문 끔)은 그대로
- 요청 전 구도 검사(`gtsChk`, 컷 인물만): 「화면 밖」「얼굴이 칸 밖」「얼굴이 X에게/배경에 가림」「카메라가 X 몸 안」, 인물이 카메라에 붙어(.8m 안) 그림이 한 색이면 「참고 그림이 거의 한 색」 하나만. 묶음 줄 아래 빨간 `.gts-chk` 한 줄(묶음 준비가 끝날 때 `gtsAfterPrep`). 막지는 않는다(보내기는 그대로)
- 시험(8790, 폐급용사 61컷, 블록 모드): 61컷 모두 잼. 요청문이 바뀐 컷 21개(예: 12번 미디엄숏 → 풀숏(전신)·뒤에 선 로웰·티아 추가, 9번 클로즈업에서 화면 밖인 강한얼 뺌, 50번 바스트숏 → 미디엄숏(허리 위)), 컷 최대 200자 유지. 경고는 2개 — 16번(ECU, 블록이 화면을 덮어 보라색 한 색), 29번(어깨 너머인데 티아가 로웰 블록 뒤에 가림) — 둘 다 참고 그림으로 확인. 인형 모드에서는 19번이 「가델에게 가림」(카메라가 가델 인형에 2cm로 붙음). 시험 창구 `window.__shotcalc={ref(n) → {url, meas}, meas(n), check(c), now()}`
- 남은 점: ECU(아주 가까운 얼굴) 컷은 블록 모드에서 참고 그림이 블록 한 색이 된다(예전부터) — 인형으로 돌리는 건 따로 정할 일. 7단계 첫 묶음 줄의 「격자·시트 준비 완료」 글이 비는 것도 예전부터(줄을 다시 그림)

## 2026-12-15 3단계 다섯째 묶음: 받은 그림 확인 (`[[MOD:artcheck]]` / `[[CSS:artcheck]]`)
- 7단계 「🖼 컷 그림 올리기·편집」의 그림 있는 컷마다 「🔎 그림 확인」 버튼. **사용자가 누른 컷 하나만** AI가 그림을 보고 틀린 곳 목록을 준다. 점수·총평·자동 다시 그리기 없음(사용자가 지운 「콘티 점검」과 다르다). 모듈은 `renderKey` 바로 앞(메인 스크립트 안, `renderArt7`이 부른다)
- 볼 것(`A7_KIND`): 글자 · 말풍선 · 손 · 인원 · 옷 · 머리 · 얼굴 · 기타. 구조화 출력 `A7_SCHEMA` `{people, issues:[{kind, who, text}]}`(최대 6개). 그림은 긴 변 768px JPEG .82, `aiAsk(..., 1000, {schema, temperature:.2, images})` 한 번, 90초 시간초과. 모델은 AI 연결에서 고른 기본 모델 그대로(`job` 없음, 요금 원칙)
- 인원은 AI가 센 수(`people`)를 JS가 견준다(`a7Read`): 7단계 묶음 준비가 끝나 3D 참고 그림을 잰 값(`__shotcalc.meas`)이 있으면 그 화면 안 사람(무대의 다른 사람 포함) 수와 많아도·적어도 경고, 없으면 `whoOf` 인물 수보다 적을 때만. 사람 없는 컷(`gptNoPeople`)은 0명, crowd·insert·pov와 「군중·사람들·손님들…」 글은 인원 검사 안 함. AI가 낸 kind 「인원」 줄은 버린다
- 결과 `c.artChk={a:확인한 그림 id, p, e, nm, w:[{k,t}], at}` — `c.art`가 바뀌면 안 보인다(다시 확인 버튼만). `batchSignature`에서 `artChk`를 뺐다(확인할 때마다 참고 격자를 다시 준비하지 않게)
- 틀린 곳이 있으면 「📋 고침 요청문 복사」(`a7FixText`: 구도·인물 자리·배경은 그대로, kind마다 일러스트 작업실 「같은 대화용 고침 요청」 말투의 고칠 말, 옷·머리·얼굴·인원이면 설정집 `bibLine` 외모) + 「⬇ 이 컷 그림 받기」(컷N.png). 고쳐 받은 그림은 그 줄 「바꾸기」로 올린다
- 시험(8790, 폐급용사 3번 컷에 가짜 그림, 가짜 fetch): 요청 1번·그림 1장·스키마 kind 8개·thinkingLevel low, 결과 4줄(인원 「콘티 1명(강한얼), 그림 3명」·글자·옷·손), 빈 답이면 「틀린 곳을 찾지 못했다 (그림 속 인물 1명)」, 500 오류면 상태줄에만 알리고 앞 결과 유지, 그림이 없으면 「그림이 없다」, 새로고침 뒤에도 결과 유지, 묶음 준비 뒤 잰 값으로 「그림 2명」도 경고, 확인 뒤에도 잰 값 유지. 콘솔 오류 없음. 시험 창구 `window.__artCheck={want, read, fix, ask}`

## 2026-12-15 3단계 여섯째 묶음: 장면 기억 (`[[MOD:scenemem]]` / `[[CSS:scenemem]]`)
- 5단계 장면 카드(「시간·빛」 아래)에 접이식 「🧠 장면 기억 — 소품·이어지는 상태」(`scmHTML`, 모듈은 `renderBg` 바로 앞). AI 호출 없음
- 소품 후보(`scmCand`): 그 장면 컷 글(scr·gptVisualDirection)에서 `SCM_WORDS` 낱말이 두 컷 이상(인서트 컷은 한 번에 2) 나오면. 한 글자 낱말(잔·검·공·약…)은 을/를/이/가/으로/로/만이 붙을 때만(「검은」「잔뜩」「검도」 안 걸림), 「술잔」이 있으면 「잔」은 뺌, 장면마다 8개까지. 후보는 처음 나온 컷부터만 요청문에 넣는다(「술잔(원본 7번부터)」, 그 묶음이 7번 앞이면 안 넣음). ✕로 빼고(off) ↺로 되살림, 직접 넣은 소품(add)은 장면 내내
- 이어지는 상태: 「장면 내내」 또는 「원본 N번부터」 + 글(80자). 컷은 번호가 아니라 `batchId`로 저장해 컷을 끼워도 따라간다
- 저장: 장면 첫 컷의 `c.scMem={add, off, st:[{id, t}]}`. 장면 안의 scMem을 모두 합쳐 읽고, 고치면 장면 첫 컷 하나로 모은다(장면을 다시 나눠도 컷과 함께 움직임). `B.sceneBg`에 넣지 않은 까닭: 그 장면 항목이 생기면 같은 이름·장소 장면의 배경 물려받기(`sbgFind`)가 끊긴다. `batchSignature`에서 `scMem`을 뺐다(참고 격자 다시 준비 안 함). 장면 첫 컷을 지우면 그 장면 기억도 사라진다
- 7단계 ① 짧은 요청문 머리(`gtsRef`, 인물 고정 외모 다음): `gtsMem(cuts)` — 묶음이 걸친 장면마다(최대 6) 「장면 기억(같은 장면 안에서 이어 그릴 것): - 「장면명」(원본 a–b번) 소품 …(원본 N번부터) — 나오는 칸마다 같은 모양·색 / 상태 / 원본 N번부터 상태」(줄당 200자). 묶음 마지막 컷보다 뒤에서 시작하는 소품·상태는 뺀다. 짧은 요청문을 끈 예전 요청문·②③은 그대로
- 시험(8790, 폐급용사 61컷): 후보 장면1 안경(6번~)·술잔(7번~), 장면2 지도·술잔(35번~)·양피지(35번~), 장면3 없음, 장면4 양피지. 1–6번 묶음엔 술잔·10번 상태 안 들어감, 10–18번엔 들어감, 19–27번은 장면 두 줄. 요청문 1,591~2,348자. 고친 뒤에도 7단계 참고 격자 준비 유지, 375px 넘침 없음, 콘솔 오류 없음. 시험 창구 `window.__sceneMem={get, cand, props, line, text}`
- 계획서의 「이미 드러낸 정보」(장면끼리 무엇을 숨기고 보여 줄지)는 글콘티 쪽 일이라 이번에 넣지 않았다

## 2026-12-15 4단계 첫 묶음: 그림 속 글자·말풍선 찾기 (`[[MOD:textfind]]` / `[[CSS:textfind]]`, 새 파일 `comic-text-worker.js`)
- 3단계 남은 것 정리: 「영역별 지시」는 넷째 묶음(잰 값으로 인물마다 좌우·앞뒤·보이는 범위)과 예전부터 있던 말풍선 자리 줄로 이미 들어가 있고, 「첨부 순서」는 첫 묶음(시트 다음 직전 컷, 첨부 한 장)으로 됐다. 「관절 기준 자동 프레이밍」은 넣지 않았다 — 넷째 묶음에서 3D 그림을 기준으로 샷 이름을 고치기로 했고, 카메라를 고치려면 `c.cam`(손으로 잡은 카메라)을 써야 하는데 그러면 무대 자동 배치·도감 구도 쪽 동작이 바뀐다. 경고 컷은 61컷 중 2개뿐이었다
- 7단계 「🖼 컷 그림 올리기·편집」 맨 위 「🔤 그림 속 글자·말풍선 찾기」: 그림 있는 컷 중 아직 안 찾은 컷만 차례로(다 찾았으면 「다시 찾기」로 전부), 누르는 동안 「⏹ 찾기 멈추기」. AI 요금 없음 — 기기 안 브라우저 AI
- 모델: ogkalu/comic-text-and-bubble-detector(Apache-2.0) `detector-v4-s_int8.onnx` 11.1MB, `https://huggingface.co/.../resolve/main/` 에서 처음 누를 때만 받아 Cache Storage `ct-models-v1`에 둔다. `comic-text-worker.js`(Web Worker, onnxruntime-web 1.23.2 wasm, logLevel error): 입력 images [N,3,640,640] RGB 0~1(늘려 맞춤, mean/std 없음) + orig_target_sizes [N,2] int64 (가로, 세로) / 출력 labels(0 말풍선, 1 말풍선 속 글자, 2 바깥 글자)·boxes(원본 픽셀 x1,y1,x2,y2)·scores. 점수 .25 이상을 0~1 좌표로 돌려준다. 첫 실행 약 9초(받기 포함), 다음부터 그림당 1초 남짓
- 쪽 처리(`tfLight`·`tfRead`): 문턱 말풍선 .45·속 글자 .35·바깥 글자 .3. 말풍선 상자 안쪽(가운데 60%)이 밝지 않으면(밝은 픽셀 50% 미만) 안에 글자가 있을 때만 「글자」(간판·검은 상자), 없으면 버린다(합성 그림의 갈색 몸통을 .64 말풍선으로 본 것). 찾은 말풍선 안 글자는 그 말풍선에 묶고, 글자끼리 겹치거나 안에 들면 하나로. 자리는 9칸(왼쪽 위·위·…·가운데)
- 결과 `c.txtChk={a:찾은 그림 id, r:가로÷세로, w:[{k:'말풍선'|'글자', t:자리, b}], at}` — `c.art`가 바뀌면 안 보인다. `batchSignature`에서 뺐다. 줄마다 「🔤 말풍선 1개(왼쪽 위) · 글자 1곳(오른쪽 아래) — 기기 안에서 찾음」, 썸네일에 상자(파랑 말풍선·빨강 글자, object-fit contain 비율로 자리 계산)
- 「그림 확인」(artcheck)과 합침: `a7ChkHTML`은 AI 확인 결과와 글자 찾기 결과를 한 칸에, 둘 중 하나라도 고칠 곳이 있으면 「📋 고침 요청문 복사」·「⬇ 이 컷 그림 받기」. `a7FixText`는 같은 종류 줄에 「· 자리: 오른쪽 아래」를 붙이고, AI가 못 본 종류는 새 줄로
- 시험(8790, 합성 그림 3장): 말풍선+간판 그림 → 「말풍선 1개(왼쪽 위) · 글자 1곳(오른쪽 아래)」, 깨끗한 그림 → 「없음」, 영문 글줄 → 글자 1곳(왼쪽 아래). 크게 기울인 효과음 「쾅!!」은 점수 .26이라 못 찾음(실제 GPT 그림으로는 아직 못 봄). 멈추기, 새로고침 뒤 결과 유지, 375px 넘침 없음. 시험 창구 `window.__textFind={read, detect, scan, sum}`

## 2026-12-15 4단계 둘째 묶음: 얼굴 피해 말풍선 놓기 (`[[MOD:facebub]]` / `[[CSS:facebub]]`, 새 파일 `anime-face-worker.js`)
- 8단계 「최종 편집」 막대의 「🙂 얼굴 찾아 말풍선 비키기」: 그림 있는 컷 중 아직 안 찾은 컷만(다 찾았으면 「얼굴 다시 찾기」), 누르는 동안 「⏹ 얼굴 찾기 멈추기」. 찾은 뒤 「얼굴 피하기」 체크(끄면 `B.fbOff=1`, 원래 자동 자리로). AI 요금 없음 — 기기 안 브라우저 AI
- 모델: deepghs/anime_face_detection(MIT) `face_detect_v1.4_n/model.onnx` 12.1MB(YOLOv8, 라벨 face, threshold.json .278 → 점수 .3 이상). 처음 누를 때만 받아 Cache Storage `ct-models-v1`(글자 찾기와 같은 곳). `anime-face-worker.js`: 입력 images [1,3,640,640] RGB 0~1, 긴 변을 640에 맞추고 회색(114) 여백 / 출력 output0 [1,5,8400] = 가운데 x·y, 폭·높이(640 기준 픽셀), 점수 → IoU .45로 겹친 것 빼고 12개까지, 그림 0~1 상자로. 첫 실행 약 7초(받기 포함), 그림당 0.5초 남짓
- 결과 `c.faceChk={a:찾은 그림 id, r:가로÷세로, f:[[x1,y1,x2,y2,점수]], at}` — `c.art`가 바뀌면 안 쓴다. `batchSignature`에서 뺐다
- 자리 고르기: `fxBubbles`가 자동 자리(c.bp 없음) 대사 풍선에 `b.fa`(칸 0~1 얼굴 상자, `fbCut`이 cutImg의 꽉 채움 두 번 — cutRatio 칸 → fxRatio 칸 — 을 따라 바꿈)와 원래 자리 `b.x0·b.y0`를 붙이고, `bubDrawAll`이 이어진 풍선이 아닌 것에 `fbAvoid`를 부른다. 얼굴 덮음 = 얼굴 상자(좌우 8%·위아래 5% 넓힘) 안 7×7 점 중 풍선 모양(타원 풍선은 타원) 안에 든 몫 + 꼬리 선 5점 중 얼굴 안 몫×0.6. 지금 자리가 .03 미만이면 그대로, 아니면 칸 안 17×17 격자에서 「얼굴×8 + 다른 풍선 겹침×6 + 원래 자리에서 거리(가로 1.2·세로 1.6) + 아래로 갈수록 .4 + 읽는 순서 어김 1.5」가 가장 작은 곳, 얼굴 덮음이 원래의 60% 이하일 때만 옮긴다. 같은 풍선을 다시 그려도 원래 자리에서 다시 고르므로 결과가 같다
- 손으로 옮긴 풍선·꼬리 끝을 직접 정한 풍선·이어진 풍선(앞 풍선을 따라감)·나레이션·효과음은 그대로. 편집 화면·완성 콘티·PSD·7단계 요청문의 말풍선 자리(gptBubInfo)가 모두 같은 함수를 지나서 같은 자리다
- 시험(8790, 합성 애니 얼굴 그림 3장을 「폐급용사」 12·15·18번 컷에): 얼굴 5개 모두 찾음(.82~.83). 12번(두 사람, 왼쪽 얼굴을 덮던 풍선)과 18번(긴 대사)은 두 얼굴 사이 아래로, 15번(클로즈업)은 꼬리가 얼굴에 닿지 않게 조금 오른쪽으로 — 「얼굴 피하기」 끄면 0개, 켜면 3개. 완성 콘티 「대사 있음」 그림(가로 800)도 편집 화면과 같은 자리. 375px 넘침 없음. 처음 판(네모로 겹침 계산)은 18번에서 풍선이 턱에 걸쳐 타원·점 계산으로 바꿨다. 실제 GPT 그림으로는 아직 못 봄. 시험 창구 `window.__faceBub={detect, cut, avoid, scan, moved}`

## 2026-12-15 4단계 셋째 묶음: 사진에서 자세 따기 (`[[MOD:photopose]]` / `[[CSS:photopose]]`, `[[MOD:userposes]]` 바로 뒤)
- 「새 자세 만들기」 창(`upOpen`) 시작점 줄의 「📷 사진에서 자세 따기」 → 사진 고르기(`.up-photo`) → 사진 속 사람 관절을 찾아 지금 인형에 입힌다(되돌리기 가능, 이름이 비었으면 「사진 자세」). 사진 썸네일에 뼈대 선, 여러 명이면 「1번 사람·2번 사람」(처음엔 가장 큰 사람), 맞춤 오차 표시. 저장은 원래대로 「저장」(userPoses). AI 요금 없음, 사진은 기기 밖으로 안 나간다
- 엔진: MediaPipe Tasks Vision(Apache-2.0) `@mediapipe/tasks-vision@1.4.0`을 jsdelivr에서 `import()`(모듈 156KB + wasm 14.7MB, 브라우저 캐시) + `pose_landmarker_full/float16/1` 9.4MB(storage.googleapis.com, CORS 됨, Cache Storage `ct-models-v1`). heavy 모델은 CORS가 막혀 못 쓴다. CPU, IMAGE 모드, numPoses 4, 문턱 .4, 사진은 긴 변 1280으로 줄여서. 처음 약 3초(받기 포함), 한 장 수백 ms. 콘솔에 MediaPipe가 「INFO: Created TensorFlow Lite XNNPACK delegate」를 error로 찍는다(무해)
- 바꾸는 식(`ppFromWorld`): `assets/3d/mocap/mocap_convert.js`의 poseOf를 옮김(Kalidokit은 안 씀 — 인형 회전식에 맞춘 이 풀이가 이미 있어서). worldLandmarks(미터, 엉덩이 가운데 원점, x 사진 오른쪽·y 아래·z 사진 안쪽) → (x, -y, -z)가 인형 좌표(x 인물 왼쪽·y 위·z 앞), 엉덩이 좌우로 정면 돌리기 → 골반 틀(엉덩이 좌우 + 엉덩이→어깨)·가슴 틀(어깨 좌우 + 같은 위)·머리 틀(귀 좌우 + 입→눈)로 rt·sp(±70)·hd(±50) → 팔(11·13·15 / 12·14·16)·다리(23·25·27 / 24·26·28)는 변환기와 같은 수치 풀이·시작점·범위 → dy는 다리 길이 비율 .87로. 척추 점이 없어 상체 숙임은 몸 전체 기울기(rt)로 들어간다. rt가 합 8° 이하면 0
- 안 보이는 팔(팔꿈치·손목 보임 .3 미만)·다리(무릎·발목 .5 미만)는 지금 자세 그대로(메시지에 「다리는 … 그대로 뒀다」). 앉음(dy < -.15, 두 넓적다리 앞뒤 < -55, |rt 앞뒤| < 30) → 소품 의자 + 이어지는 자세(사진이 켠 것만 `S.ppHeld`로 기억했다가 다음 사진이 안 앉았으면 끈다). 손가락은 인형에 관절이 없어 hand_landmarker는 안 넣었다
- 시험(8790, 위키미디어 공용 사진을 메모리로만): 전사 자세 II(CC BY 2.0) → 두 팔 벌림 90·91, 다리 벌리고 앞 무릎 굽힘, dy -.22, 오차 .04. 윗몸만 자른 사진 → 다리 그대로. 사람 없는 그림 → 「찾지 못했다」. 탱고 사진 2명 → 사람 고르기 단추, 뒤에 앉은 사람만 잡힌 사진 → 의자·이어지는 자세 켜짐, 다음 사진에서 꺼짐. 앱의 3D 인형 그림은 사람으로 못 잡는다(되돌려 맞춰 보기 시험 불가). 375px 넘침 없음. 시험 창구 `window.__photoPose={fromWorld, load, run, state}`

## 2026-12-15 4단계 넷째 묶음: 브라우저 AI로 인물 오리기
- 7단계 「레이어 분리(실험)」 창에 「브라우저 AI로 인물 오리기」 단추. 사각형·점 없이 이 컷의 애니 인물을 모두 한 번에 오려 분홍 마스크로 넣는다(되돌리기 가능). 그 뒤는 지금 흐름 그대로 — 지우개로 남기지 않을 인물·소품을 지우고 「선·색 분리」 → PSD·PNG ZIP. AI 요금 없음
- 모델: skytnt/anime-seg(Apache-2.0) IS-Net 「isnetis」를 8비트로 줄인 onnx-community/anime-seg-ONNX `onnx/model_quantized.onnx`(44.2MB, 원본 176MB). 새 파일 `anime-seg-worker.js`(onnxruntime-web 1.23.2 wasm, 처음만 받고 Cache Storage `ct-models-v1`). 전처리·후처리는 skytnt app.py와 같다: RGB 0~1(평균·표준편차 없음), 긴 변 1024로 줄여 검은 바탕 가운데, 출력 [1,1,1024,1024] 0~1 → 그림 비율 그대로 0~255 알파로 돌려준다
- 본문 `[[MOD:animeseg]]`는 `openLayerEditor` 안 `cutOutPeople()`(locatePeople 앞). 알파를 컷 크기로 부드럽게 늘린 뒤 128에서 잘라 maskCtx에 넣는다(saveContour의 계단 없이). 여러 컷 격자면 고른 칸(area())만. 창 닫으면 워커 종료(segAll/cancelSegAll). 클릭으로 고르는 MobileSAM → SlimSAM 바꾸기는 안 했다(지금 것이 잘 돌아서)
- 시험(8790, 저장소의 assets/conti-examples/hide-face.webp 윗줄 1024×480을 12번 컷 그림으로 잠시): 첫 실행 받기 14초 + 열기 1초 + 계산 9.5초, 두 번째부터 약 11초. 두 인물만 47%로 깔끔하게(머리카락 끝·교복 포함, 말풍선·뒤쪽 작은 사람들은 배경). 선·색 분리 → 배경만 보기에서 인물 자리가 비고 PSD·ZIP 단추 켜짐. 사람 없는 배경 그림(pack/thumb/s003) → 0% → 「찾지 못했어요」. 1024×1536 여러 칸 그림 전체는 13초. 375px 넘침 없음. 실제 ChatGPT 컷 그림으로는 아직 안 해 봤다

## 2026-12-15 4단계 다섯째 묶음: 작은 컷 그림 2배 확대
- 7단계 「컷 그림 올리기·편집」에 「🔍 작은 그림 2배 확대」(폭 800px 미만인 컷 그림만, 실행 중엔 「⏹ 확대 멈추기」)와 컷마다 「🔍 2배 확대」(폭 1100px 미만이면)·「↩ 확대 전으로」. 격자 그림을 칸으로 나누면 한 칸이 원본의 1/2~1/3이라 완성 콘티 폭 800보다 작아지는 문제용. AI 요금 없음
- waifu2x(MIT, nagadomi/nunif의 unlimited:waifu2x)를 새 파일 `waifu2x-worker.js`로 옮겼다 — 조각(256) 나눠 돌리고 이음매 섞기(seam blending)는 nunif runner.js·seam_blending.js 그대로, 가장자리 채우기·섞기 필터는 nunif 도우미 ONNX(replication_pad, create_seam_blending_filter). 한 색뿐인 조각은 건너뜀. 모델 swin_unet/art noise0_scale2x 16.7MB를 deepghs/waifu2x_onnx 거울(20250502 폴더, 판 333b95cc로 고정)에서 받는다(unlimited.waifu2x.net은 CORS로 막힘). 처음만 받고 Cache Storage `ct-models-v1`. WebGPU가 있으면 WebGPU(결과는 wasm과 같음, 최대 1 차이), 안 되면 wasm
- 본문 `[[MOD:upscale]]`(facebub 뒤): upBar·upBtn을 renderArt7이 그린다. 결과 PNG → `__ppArt.fromFile`(폭 1100 상한, JPEG .86)로 새 그림 id. 원래 그림은 지우지 않고 `c.artUp={from:처음 그림 id, to, w:[처음 폭,높이], at}`(두 번 키워도 from은 처음 것) → 「↩ 확대 전으로」. 같은 그림을 키운 것이라 0~1 좌표인 txtChk·faceChk·artChk는 새 id로 넘긴다(되돌릴 때도). batchSignature에서 artUp을 뺐다. 시험 창구 `window.__upscale={run, one, scan, cut, back, job}`
- 시험(8790, 저장소 예시 그림을 JPEG .86으로 줄여 12·15번 컷에 잠시): 340×510 → 680×1020(처음 받기 5초 + 열기 9초 + 계산 15초), 다시 누르면 1100×1650, 되돌리면 처음 그림·글자 찾기 결과 그대로. 900폭은 「모두 확대」에서 건너뛰고, 컷 하나 확대는 1100으로. 멈추기 됨. 속도(이 PC, WebGPU): 256 조각 하나 swin 2.4초·cunet 1.1초 / wasm은 swin 6초·cunet 4.4초 — 그림이 조금 더 깔끔한 swin을 골랐다(보통 확대보다 선이 또렷). 375px 넘침 없음. 실제 ChatGPT 격자 그림으로는 아직 안 해 봤다

## 2026-12-15 — 4단계 여섯째 묶음: 밑색 채우기 (+ 7단계 PSD 층 순서 바로잡음)
- 에셋 모음 카드 「🎨 밑색」, 위쪽 「🎨 선화에 밑색 칠하기」(파일 → 에셋 「기타」로 넣고 바로 연다). 창 「🎨 밑색 칠하기」: 색 고르고 선화 안을 누르면 선 밖으로 안 넘치게 칠한다(네이버 웹툰 AI 페인터 흐름). 모델 없음, AI 요금 없음
- 계산은 `flat-fill-worker.js`(직접 쓴 trapped-ball: 선과의 거리 지도 → 「틈 막기」 반지름 공이 지나가는 곳만 채운 뒤 공만큼 넓히고 선 밑 2px까지). FlatMagic은 생각만 빌림(백엔드 GPL이라 코드 안 씀). 「빈 곳 모두 나누기」: 안 칠한 곳을 구역마다 다른 옅은 색으로, 선·자투리는 가까운 구역 색 → 구역을 눌러 색만 바꾼다(같은 색이던 선 밑 픽셀도 같이 바뀜)
- 「선 인식」: 자동(잉크 밝기 가운데값으로 200~245) / 진한 선만 200 / 연한 선까지 235 / 아주 연한 선까지 248. 「틈 막기」 0·1·2(기본)·3·5px. 지우기·💧 색 따기·되돌리기 10번·선화 보기 끄기·실제 크기 보기. 팔레트: 지금 콘티 인물 설정집 색(`ch.bible.colors`)·기본 12색·색 고르기
- 결과: 「✓ 저장」→ 에셋 `x.flat`(IndexedDB art, id `에셋id+'f'`), 카드 「· 밑색」 표시와 내려받기·ZIP에 밑색. 「PSD 받기」(밑색 층 위에 선화 층), 「밑색 PNG」(투명), 「합친 PNG」. 선화 층은 흰 종이만 투명으로 빼고 선 색은 남긴다. 800만 픽셀까지. 저장 안 하고 닫으면 한 번 더 눌러야 닫힘
- 다른 곳에서 쓰는 창구: `window.__flatFill.open(src, {name, flat, onSave(dataUrl)→Promise})` → `{close, tap(x,y), auto(), flat, lines, ready}`. 일러스트 작업실(illustration_workspace.js)에는 아직 안 붙였다
- **PSD 층 순서**: 파일의 첫 층 기록이 맨 아래다(GIMP psd-load가 기록을 차례로 맨 위에 꽂음, Rust psd 크레이트 「index 0 is the bottom layer」, 8단계 `psdWrite`도 이렇게 씀). 7단계 `layerPsd`는 반대로(위→아래) 써서 포토샵에서 배경 색 층이 맨 위로 올라갈 수 있었다 → 아래→위로 고침(호출하는 곳은 모두 layers[0]이 맨 아래라 그대로)
- 시험(8790): 그린 시험 선화(8px 끊긴 허리선) — 얼굴·몸·머리 한 번씩 눌러 넘침 없음, 끊긴 틈 막힘, 6구역 나누기·다시 칠하기·지우기·저장·다시 열기 됨. 실제 연한 스케치 선화 1086×1448: 처음 기준 200에서는 선이 안 잡혀 3구역 → 자동 기준을 넣어 59구역, 「아주 연한 선까지」+5px면 배경·인물이 갈리고 184구역(0.35초), 배경 한 번 누르기로 인물 둘레만 남기고 칠함(0.36초). 375px 넘침 없음. 받은 PSD의 첫 기록이 밑색인 것 확인. 포토샵·클립 스튜디오에서 직접 열어 보지는 않았다

## 2026-12-15 — 4단계 일곱째 묶음: 그림 속 글자 지우기 (4단계 끝)
- 7단계 「컷 그림 올리기·편집」: 컷마다 「🧽 글자 지우기」(창), 찾은 글자·말풍선이 있으면 위쪽 「🧽 찾은 글자·말풍선 모두 지우기 (N컷)」. 기기 안 AI(LaMa)가 지울 곳을 주변 그림으로 메운다. AI 요금 없음
- 모델: Carve/LaMa-ONNX `lama_fp32.onnx`(Apache-2.0) 208MB, 판 c3c0c9e로 고정. lama-manga(MIT)는 safetensors뿐이라(ONNX 없음) 못 씀. 입력 image[1,3,512,512] 0~1 · mask[1,1,512,512] 1=메울 곳, 출력 0~255(Carve 데모 app.py 그대로). `lama-worker.js`: WebGPU가 있으면 WebGPU(실패·NaN이면 wasm으로), 받기 진행률 표시, Cache Storage `ct-models-v1`. 처음엔(캐시에 없으면) 「한 번 더 누르면 시작」으로 한 번 막는다(208MB)
- 속도(이 PC): 512 조각 하나 WebGPU 17초·wasm 27초, 모델 열기 10~14초, 처음 받기 포함 첫 그림 106초. 푸리에 층을 행렬곱으로 바꾼 내보내기라 무겁다(opset18 진짜 FFT판 lama.onnx는 더 느리다고 카드에 적힘)
- `[[MOD:erase]]`(flatfill 뒤): erBoxes(txtChk 자리를 말풍선 7%·글자 12%+4px 넓혀 마스크) → erPlan(마스크 덩어리, 한 조각 384px 안이면 묶음, 둘레 1.6배·최소 512 정사각 조각, 그림 밖이면 그림 크기까지) → erInpaint(조각마다 512로 줄여 메우고 마스크 2px 넓힘, 원래 크기로 되돌려 마스크 자리만 1.5px 흐림으로 덮음, 차례로). 창: 붓·지우개·굵기·칠한 곳 비우기·찾은 자리 다시 칠하기·되돌리기 5번, 여러 번 지울 수 있음
- 저장: `__ppArt.fromFile`로 새 id, `c.artErase={from:처음 그림, to, chk:지우기 전 txtChk, at}` → 「↩ 지우기 전으로」(txtChk까지 되돌림). faceChk는 새 id로, artChk는 글자·말풍선 항목만 빼고 넘김. 저장 뒤 새 그림을 기기 안에서 다시 찾아 txtChk(남은 글자 확인). batchSignature에서 artErase를 뺐다. 확대(artUp)와 겹쳐도 되돌리기는 차례로(지우기 전으로 → 확대 전으로). 창구 `window.__erase={inpaint, plan, boxes, all, open, back, kill, job}`
- 시험(8790, 저장소 예시 bubble-bridge·bubble-guide를 12·15번 컷에 잠시): 말풍선이 깨끗이 지워지고 하늘·구름·철망·복도가 이어짐. 붓으로 칠한 건물도 메움. 되돌리기·다시 지우기·저장(다시 찾기 「없음」)·「모두 지우기」(15번 말풍선 2개)·지우기 전으로·375px 모두 됨. 말풍선이 칸 테두리에 붙어 있으면 그 테두리 선도 같이 지워진다(컷 그림엔 보통 테두리가 없다). 큰 인물 위 말풍선 자리는 옷 결이 조금 흐리게 이어짐. 실제 ChatGPT 컷 그림으로는 아직 안 해 봤다
- 기획 보고서 「레이어 편집기」에 넣자던 것은 7단계 컷 줄로 옮겼다(찾기 결과·확대와 한곳에서). 이것으로 4단계(무료 브라우저 AI) 일곱 묶음 끝

## 2026-12-16 — 4단계 묶음 고침 (Codex 검토 12건)
- 1. 확대의 upRun·upCut이 8단계 업로드용 ZIP 분할 함수를 덮어썼다. 확대 모듈의 선언과 호출부를 x2 계열로 바꿨다.
- 2. IndexedDB 쓰기에 실패해도 확대·지우기·밑색이 저장된 것으로 표시됐다. 엄격 저장으로 트랜잭션 완료를 확인한 뒤 컷·에셋을 바꾸고, 실패하면 한국어로 알린다.
- 3. 확대의 upBar가 사용자 자세 도구를 덮어썼다. 확대 표시줄·버튼 호출을 renderArt7의 x2Bar·x2Btn으로 바꿨다.
- 4. 지우기 창이나 일괄 작업의 오래된 결과가 새 컷 그림을 덮을 수 있었다. 시작할 때 그림 ID를 잡고, 확대·지우기의 저장 전후에 보드·컷·ID를 확인한다.
- 5. 가져온 만화를 확대하면 인쇄 대사 위에 말풍선이 겹치고 화면비가 달라졌다. 확대본으로 comicArt를 옮기고 되돌릴 때 원본 ID를 복원한다. 지우기는 편집 전 만화를 참조할 수 있게 comicArt를 원본에 두고, 편집본에 원래 화면비를 이어 준다. 인쇄 대사를 지운 자리에 편집 가능한 말풍선을 표시할 수 있다.
- 6. 밑색 실행 취소가 큰 그림 전체를 여러 장 보관했다. 바뀐 영역의 사각형만 최대 64 MiB(최소 한 단계) 보관하고, 워커의 탐색·확장에 재사용하는 Int32Array 큐를 쓴다.
- 7. 지우기 버튼을 연속으로 누르면 모델을 중복으로 열 수 있었다. 모달과 일괄 작업 모두 첫 await 전에 잠그고, LaMa 워커는 초기화 Promise를 공유한다.
- 8. 확대 중지를 눌러도 그림 로드나 비트맵 생성 뒤에 작업이 이어졌다. 비동기 단계마다 중지를 확인하고 진행 중인 저장 트랜잭션도 취소한다.
- 9. 밑색 초기화가 같은 요청 ID를 덮어썼다. 새 ID로 요청하고 이전 초기화는 거절하며 60초 응답 제한을 둔다.
- 10. 밑색을 읽는 중 닫거나 워커 시작이 실패하면 다시 열 수 없었다. 모달 표시 전에 닫기·취소를 등록하고 실패 시 창·워커·열기 잠금을 해제한다.
- 11. 지우기를 되돌려도 원본의 글자·말풍선 검사 경고가 사라졌다. 최초 지우기 전 artChk를 복사해 보관하고 원본과 함께 되돌린다.
- 12. 경계의 검출 상자는 왼쪽·위 시작점만 잘라 마스크가 넓어졌다. 양 끝점을 모두 제한한 뒤 너비와 높이를 계산한다.

| 확대 모듈의 이전 이름 | 바꾼 이름 |
| --- | --- |
| UP_MIN | X2_MIN |
| UP_MAX | X2_MAX |
| upW | x2W |
| upWait | x2Wait |
| upSeq | x2Seq |
| upReady | x2Ready |
| upJob | x2Job |
| upMsg | x2Msg |
| upStatus | x2Status |
| upArm | x2Arm |
| upWorker | x2Worker |
| upKill | x2Kill |
| upRun | x2Run |
| upCarry | x2Carry |
| upOne | x2One |
| upBar | x2Bar |
| upBtn | x2Btn |
| upScan | x2Scan |
| upCut | x2Cut |
| upBack | x2Back |

- 검토는 Codex(읽기 전용), 고침도 Codex, Claude가 검토·시험. 12-15에 올린 「2배 확대」(e0a0602)부터 공개 사이트에서 8단계 「✂ 잘라서 ZIP 받기」가 createImageBitmap 오류로 멈추고 3D 「내 자세」 줄이 안 보였다(같은 이름 함수가 뒤에서 덮어씀 — 메인 스크립트는 한 범위라 이름이 겹치면 조용히 깨진다. 새 모듈은 고유 접두사를 쓴다).
- 미리보기 시험(8790): ZIP 받기 46장 정상, 「3D 구도 도감」에 「내 자세」 줄 보임. 확대 — 저장 실패를 흉내 내면 「그림을 저장하지 못했다」·그림 안 바뀜, 정상 확대 400→800px(16초), 가져온 만화 표시가 따라가고 되돌리면 원래대로, 「모두 확대」 바로 멈추면 저장 없음, 도중에 컷 그림을 바꾸면 「컷 그림이 바뀌었다」. 밑색 — 여는 중 닫아도 다시 열림, 선 인식 두 번 바꾼 뒤 칠하기·되돌리기 됨. 지우기 — 가장자리 상자가 그림 밖으로 안 넓어짐, 「모두 지우기」 두 번 눌러 시작(모델 받기 포함 134초) 말풍선 2개 깨끗이, artChk의 글자 항목은 빠졌다가 「지우기 전으로」에서 돌아옴.

## 2026-12-16 — 5단계 첫 묶음: 콘티 표 내보내기·들여오기
- 콘티 구성기 단계 탭 바로 아래(`#ct-table`, `[[MOD:ctable]]` / `[[CSS:ctable]]`). 컷이 있으면 어느 단계에서나 「📋 콘티 표 내보내기(CSV)」·「📥 콘티 표 들여오기」. 기기 안에서 처리한다.
- 컷 ID(batchId, batchEnsureCutIds)·컷 번호(n)·장면·장소는 확인용. 컷 글(scr)·대사·화자(line 한 칸)·나레이션(nar)·인물(who, 쉼표 구분 3명까지, ?는 이름 없는 인물)·GPT 방향(gptVisualDirection)을 고친다. UTF-8 BOM·CRLF, 따옴표·쉼표·줄바꿈 지원.
- UTF-8이 아니면 euc-kr(CP949)로 읽는다. ID가 없을 때만 번호로 찾는다. 못 찾은 행과 빠진 컷을 알리고 중복 컷은 거절한다. 컷 추가·삭제 없이 앞뒤 빈칸을 뺀 변경값만 미리 보고 적용·취소. 적용하면 save·renderAll·renderSteps. 마지막 적용 한 번만 메모리에서 되돌린다.
- 7단계 batchSignature에는 GPT 방향을 넣지 않는다(Codex가 넣었던 것을 Claude가 되돌림: 보내기 직전에 「GPT용 장면 설명 수정」으로 자주 고치는 글이라 넣으면 준비한 3D 참고 그림이 무효가 되고 「콘티가 변경되었습니다」가 뜬다. 요청문은 보낼 때 새로 만든다). renderBatch에서 마지막 표로 바뀐 컷만 batchGroups·addRow로 맨 위에 보여 준다. 기존 묶음과 같으면 표시만 붙인다. 기존 GPT 요청·결과 격자 올리기를 그대로 쓴다.
- 시험 훅 window.__ctable = {toCsv(판), parse(글 또는 바이트), diff(판,행들), apply(차이), undo(차이)}. 임시 Node·jsdom 시험으로 한글·BOM·쉼표·따옴표·여러 줄 왕복, CP949 읽기, ID·번호 대조, 누락·불일치, 취소·적용·저장·되돌리기, GPT 방향 변경 감지와 1·3번만 묶기 확인. 인라인 문법 검사 통과.
- Codex가 만들고 Claude가 검토·시험. Claude가 고친 것: batchSignature의 GPT 방향(위), 미리보기 「전 → 후」가 긴 글에서 같아 보이던 것(바뀐 곳 근처 36자를 보여 주는 around).
- 미리보기 시험(8790, 폐급용사 61컷): 내보내기 「콘티표-폐급용사.csv」(BOM·62행), 3번 컷 글(따옴표·쉼표)·5번 대사(두 줄) 고쳐 들여오기 → 「변경 2칸」 미리보기 → 적용 「바뀐 컷: 3·5번」 → 7단계 맨 위 「표에서 바뀐 컷 · 3, 5번 컷 · 2컷 · 2×1」 → 되돌리기로 원래 글 그대로. 375px에서 가로 넘침 없음. 새로고침 뒤 처음 화면(프로젝트 고르기)에서는 숨는다.
- 아직 안 한 것: 저장소 별도 버튼, 새로고침 뒤 되돌리기·변경 목록 유지. 실제 엑셀로 저장한 파일·GPT 전송은 시험하지 않았다.

## 2026-12-16 — 5단계 둘째 묶음: AI 사용 기록·공모전 모드
- 한국저작권위원회 안내(2025-06-30)는 사람의 기여를 등록 대상으로 본다. AI 그림의 선택·배열에 창작성이 있으면 편집저작물로 등록할 수 있다. 2023년 네이버·카카오 공모전에서는 생성형 AI 작품을 받지 않아, 컷별 AI 사용과 사람 작업을 확인할 기록을 둔다.
- `[[MOD:ailog]]`의 `alAsk`는 콘티에서 시작한 기존 `aiAsk → aiCall` 중 Gemini 응답을 받은 요청의 실제 모델명과 작업 이름만 남긴다. 반영된 콘티 초안은 해당 컷에 표시한다. 요청문·응답·키는 담지 않는다. 그림·영상 요청문 준비와 결과 격자 적용(`saveBatchArt`), 6·7단계 컷 그림 올리기, 확대·글자 지우기·기기 안 인물 분리, 컷 글·말풍선·크기·그림 자르기/편집을 기록한다. 사람 편집은 컷과 편집 종류별로 10분에 한 건만 남긴다.
- `B.aiLog`의 `entries`는 `{at, st, k, tool, what, cuts}`이고 최신 1,000건을 둔다. 이전 기록은 `older`에 종류별 건수로 합친다. `cuts`에는 기존 컷 ID(`batchId`)로 글 상태·그림 출처·편집 요약을 잇는다. `batchSignature`에서 기록을 제외한다. `save → stTouch → stSave`로 콘티 저장소에 반영되고, 판 전체를 저장하는 `.webtoon`과 함께 이동한다. 저장 키와 외부 호출은 추가하지 않았다.
- `#ct-table` 옆 「🧾 AI 사용 기록」에서 컷별 표와 합계를 보고, UTF-8 BOM·CRLF CSV 한 파일로 표와 원기록을 받는다. 지우기는 확인 후 실행한다. 기존 만화 그림·완성 격자·편집 메타데이터로 기록 전 작업을 추정한다. 확인할 수 없는 그림 출처는 미확인으로 표시한다. `B.contest`를 켜면 2·5·7·9단계에 경고를 띄우고 표의 AI 그림 행과 8단계의 AI 그림 컷 수를 보여 준다.
- 인라인 문법 검사와 `rg` 선언 중복 검사, CRLF 검사, 임시 Node·jsdom 시험을 실행했다. 가짜 Gemini 응답·그림 적용/올리기·편집 중복 제한·CSV·7단계 서명·경고·저장소와 `.webtoon` 왕복·기록 상한·삭제를 확인했다.
- 외부에서 한 작업 기록, 기록 삭제 취소, 기존 AI 모델의 실제 실행 시험은 이번에 다루지 않았다. 375px용 줄바꿈과 표 너비 제한을 적용했다. Chrome 실측은 실행 환경에서 시작하지 못했다.
- Codex가 만들고 Claude가 검토·시험. Claude가 고친 것: CSV 시각을 UTC(ISO)에서 이 기기 시각 「YYYY-MM-DD HH:MM:SS」로.
- 미리보기 시험(8790, 폐급용사 61컷, 애니매틱과 합친 판): 처음 열면 「61컷 중 그림 AI 결과 10컷」(기록 전 추정). 콘티 표로 3번 컷 글을 고쳐 들여오기 → 「사람 편집 · 컷 글 · 3」, 표의 글 칸 「사람이 고침」. 7단계 12번 컷에 그림 올리기 → 「직접 올린 그림」. 공모전 모드 켜기 → 2·5·7·9단계 경고 줄, AI 그림 10컷 강조, 8단계 「공모전 모드 · 그림 AI 결과 10컷」. CSV 「AI-사용-기록.csv」. 새로고침 뒤에도 기록·공모전 모드 유지. 375px 가로 넘침 없음(표는 칸 안에서 스크롤). Gemini 글 요청 기록은 jsdom 시험만(실제 호출 안 함).

## 2026-12-16 — 5단계 셋째 묶음: 브라우저 애니매틱
- 콘티 구성기 9단계 「Grok 애니메이션」 상단의 「🎞 애니매틱」에서 전체 에피소드 또는 클립을 고른다. 9단계 Grok 영상·격자 칸이 가로 16:9라 같은 비율이 기본이다. 세로 9:16도 선택할 수 있다. 이전·다음 컷, 일시정지, 0.75×·1×·1.5×, 컷 번호 표시를 지원한다.
- `animClips()`의 컷 순서와 클립당 15초로 배분한 시간을 재사용한다. 전체 재생에는 글이 비어 클립에서 빠진 컷도 원래 위치에 넣고 `cutSec()` 시간을 쓴다. `MOVE(c)`에 따라 완만한 확대·팬·틸트·흔들림·드리프트를 적용하며 컷 경계에서는 바로 전환한다.
- `cutImg()`로 `window.__ppArt.get(c.art)`에 있는 로컬 그림이나 완성 콘티용 대체 그림을 준비한다. 3D 엔진이 로드돼 있으면 재사용하고, 준비되지 않았으면 기존 선 그림 렌더러를 쓴다. 완성 콘티의 말풍선 위치와 테두리 효과는 옮기지 않고, 대사와 나레이션을 화면 하단 고정 자막으로 표시한다.
- 컷 그림은 재생 전에 순차로 준비하고 긴 에피소드에서는 그림 해상도를 낮춰 메모리를 제한한다. 재생은 `requestAnimationFrame`으로 그린다. 새 저장 키, 라이브러리, AI 호출을 추가하지 않았다.
- 「영상 받기」는 선택한 범위를 무음 1× 속도로 실시간 녹화한다. 캔버스는 가로 1280×720 또는 세로 720×1280이며 캡처는 초당 최대 30프레임이다. 지원되는 MP4를 우선 사용하고 WebM으로 대체한다. 중간에 녹화를 멈추면 그때까지의 영상을 `애니매틱-<제목>.mp4|webm`으로 받는다. 기존 `dlFile()`이 다운로드 임시 URL을 해제한다.
- 인라인 스크립트 문법 검사 출력 없음. `rg`로 신규 최상위 이름 `amAnimatic` 선언 1개, CRLF 유지 확인. `window.__animatic` 훅과 jsdom으로 전체·클립 시간표, 컷 경계, 모션 선택, 빈 콘티·그림만 있는 콘티, 9단계 컨트롤을 확인했다. 실제 캔버스 렌더링, 브라우저 녹화·다운로드, 375px 화면은 jsdom에서 확인하지 않았다.
- Codex가 만들고 Claude가 검토·시험. Claude가 고친 것: ① 그림 없는 컷의 대체 그림(`cutImg`)에 붙던 아래 「[n] 컷 글」 띠가 자막과 겹쳐서 `localOnly`(애니매틱)일 때는 띠를 그리지 않는다 ② 크롬은 그냥 `video/mp4`로 녹화하면 VP9가 들어가 윈도·아이폰 기본 재생기가 못 열 수 있어 H.264(`avc1.4D401F` → `avc1.640028`)를 먼저 고른다.
- 미리보기 시험(8790, 폐급용사 61컷): 전체 61컷·17클립·255초 계획, 재생·컷 번호·자막 화면 확인. 클립 1(4컷·15초) 녹화 → 「애니매틱-폐급용사.mp4」 video/mp4;codecs=avc1.4d0029 약 4.1MB. 375px 가로 넘침 없음.

## 2026-12-16 — 5단계 넷째 묶음: 대사 번역·다시 식자

- 8단계 「완성 콘티」의 최종 편집 버튼 아래에 「보기」와 「대사 번역·다시 식자」를 넣었다(`[[MOD:translate]]`, `[[CSS:translate]]`). 영어·일본어·중국어 간체·중국어 번체·스페인어·인도네시아어·태국어를 지원한다. 전체 콘티 또는 장면을 골라 번역하고 검토 표에서 컷 하나를 다시 번역하거나 항목별로 고친다. 긴 원문은 셀 안에서 줄을 바꾸고 좁은 화면에서는 도구가 다음 줄로 내려간다.
- 판에는 `B.tlView`(빈 값은 한국어 원문)와 `B.tlGloss[언어][원래 이름]`을 저장한다. 컷에는 `c.tl[언어][항목 키] = {src, who, text}`를 둔다. 항목 키는 말풍선 `b0…`, 나레이션 `n`, 효과음·글자 `t0…`, 장면 전환 자막 `caption`이다. 원문이나 화자가 달라지면 「원문이 바뀜」으로 표시하고 그림에는 한국어를 쓴다. 세 저장 키는 `batchSignature`에서 제외한다. 기존 판 전체 JSON 저장을 따라 콘티 저장소와 작품 파일에 들어간다.
- `tlTranslate`는 화면에 얹는 글만 모아 최대 40개씩 나눈다. 한 묶음의 원문이 4,000자를 넘기기 전에 다음 묶음으로 넘기며, 한 항목이 그보다 길면 그 항목을 따로 보낸다. 시작 전에 예상 요청 수와 원문 글자 수를 보여 준다. `chLine`의 인물 말투·관계와 편집 가능한 이름 용어집을 보내고, JSON 스키마의 요청 ID로 번역을 맞춘다. 새 이름 표기는 첫 응답부터 저장해 다음 묶음에 넘긴다. 효과음도 독자가 고른 언어로 읽을 수 있게 옮긴다. 그림에 글자가 인쇄된 가져온 컷은 수를 표시하고 글자를 지울 때까지 건너뛴다.
- `alAsk`로 사용자가 고른 기본 모델을 쓴다. `job`이나 모델명을 지정하지 않고 `keepModel:true`로 자동 모델 대체를 막는다. 별도 재호출은 없으며 실패 전에 처리한 묶음은 저장한다. Gemini 응답은 「대사 번역」, 검토 표의 직접 수정은 「대사 번역 편집」으로 작업 기록에 남는다.
- `fxBubbles`와 `drawTransitionCaption`이 유효한 번역문을 그린다. 기존 위치·모양·수동 글자 크기를 읽고, 자동 크기는 기존 `bubLayout`에서 맞춘다. 영·스·인니·태국어는 `Intl.Segmenter`의 단어 경계, 일·중은 글자 경계를 쓰며 닫는 부호는 앞 줄에 붙인다. 일·중·태국어의 Noto Sans JP/SC/TC/Thai는 해당 보기에서 실제 번역을 그릴 때 받는다. `bubFontsReady`를 완성 콘티와 PSD의 크기 계산 전에 기다린다.
- 최종 편집 화면·완성 콘티 PNG/ZIP·레이어 PSD·올리기용 ZIP은 현재 보기를 따르고, 번역 보기에서는 파일명에 언어 코드를 붙인다. 7단계 `gptBubInfo` 그림 요청과 기존 애니메이션 자막은 기존 원문 경로를 쓴다. 그림에 인쇄된 글자 지우기는 기존 도구에서 한다.
- 검증: 인라인 스크립트 구문 검사 출력 없음. `rg`로 새 최상위 선언 `tlTranslate` 한 건을 확인하고 HTML의 CRLF를 유지했다. 임시 jsdom 시험에서 가짜 Gemini 응답의 기본 모델·장면/컷 선택·40+1 분할·ID 매핑·용어집·AI/사람 기록·원문 변경 감지·인쇄 컷 제외·저장·7단계 서명과 요청문·영/일/태/중 줄바꿈·글꼴 로드 요청을 확인했다. 수정 전후 한국어 원문 4컷의 항목과 캔버스 그리기 명령이 일치했다. 실제 AI 번역 품질, 실브라우저 375px 화면, 실제 글꼴 다운로드와 PNG/PSD/ZIP 파일 생성은 확인하지 않았다.
- Codex가 만들고 Claude가 검토·시험. Claude가 고친 것: 전역 `table{min-width:520px}` 때문에 375px에서 검토 표가 553px로 넘쳐 `#ct-tl .tl-review`에 `min-width:0`, 번역 칸 글꼴을 페이지 글꼴로(`font:inherit`).
- 미리보기 시험(8790, 폐급용사 61컷, 가짜 Gemini 응답): 영어 전체 번역 확인 창 「영어 번역 · 1회 요청 · 원문 약 1,031자」 → 28/28개 저장, 요청에 인물 말투(cast)·이름·용어집·JSON 스키마가 들어감. 용어집 자동 채움, AI 사용 기록 「대사 번역」 28컷. 보기 영어 → 완성 콘티 파트 1 「콘티-대사있음-01-en.png」, 긴 대사가 단어 단위로 줄바꿈되고 풍선이 커짐. 일본어 한 컷 번역 → 「…-01-ja.png」, Noto Sans JP 로드, 「。」「！」가 앞 줄에 붙음. 한국어 원문을 바꾸면 「원문이 바뀜」+이전 번역 표시, 「원문이 바뀐 것만」 필터 동작. 직접 고친 번역은 「저장됨」+기록 「사람 편집 · 대사 번역 편집」. 새로고침 뒤에도 보기·번역·용어집 유지. 375px 넘침 없음(고친 뒤). 실제 Gemini 번역 품질은 확인 안 함.

## 2026-12-16 — 5단계 마지막: 선택형 그림 API는 만들지 않음 (사용자 결정)
- 조사(Claude 하위 에이전트, 공식 문서·커뮤니티, 키 없는 요청만 시험. 요약은 저장소 밖 `reports/GPT 그림 API 조사 2026-12-16.md`): OpenAI 그림 API는 브라우저 직접 호출(CORS)이 지금 되지만 공식 지원은 아니다. 기획서의 값싼 `gpt-image-2`(저품질 장당 약 $0.005~0.006)는 2027-02-10 종료이고, 대체로 권하는 2.6 계열은 최신·더 비쌈(제3자 추산 장당 약 $0.02~0.025). 무료 등급 불가·$5 선충전·신분증 조직 인증이 필요할 수 있고, 인물 일관성이 약하며 API 검열이 ChatGPT보다 엄격하다는 보고가 있다. Gemini `gemini-3.1-flash-lite-image`는 장당 $0.0336, 무료 등급 없음, 여러 참고 그림에 약함.
- 사용자 결정(2026-12-16): 지금은 만들지 않는다. 그림은 계속 요청문 복사 → ChatGPT 웹(구독)·Grok 방식. 나중에 다시 꺼내면 Gemini만, 기본 꺼짐, 컷당 버튼 한 번에 한 장, 사용량으로 요금 표시, 모델 이름은 코드에 박지 않는다(「요금 원칙」).
- 이로써 기획서(`reports/웹툰 제작 AI 기능 기획.md`) 0~5단계 작업이 끝났다.

## 2026-12-16 — 1단계 남은 일: 통합 되돌리기

- 콘티 구성기 상태 줄 아래와 8단계 최종 편집 도구 막대에서 「↶ 되돌리기」와 「↷ 다시 하기」를 사용한다. 최종 편집을 열면 그쪽에만 버튼 쌍이 보인다. 다음 작업 이름과 양쪽 기록 수를 표시한다. #conti에서 Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl/Cmd+Y를 쓸 수 있고, 입력칸은 브라우저 기본 동작을 따른다. AI 요청·7단계 일괄 작업·완성 콘티 출력 중에는 버튼과 단축키로 실행할 수 없다.
- [[MOD:undo]]의 udHistory가 save()로 저장된 판을 직전 상태와 비교한다. 바뀐 판 속성과 컷의 전후 값만 보관하고, batchId로 컷을 찾아 순서·추가·삭제를 복원한다. batchId가 없거나 중복이면 위치로 비교한다. 번호만 밀린 컷은 번호만 담는다. 같은 입력칸에서 이어 쓴 내용과 한 동작에서 1초 안에 이어진 같은 종류의 저장은 합친다. AI 콘티 쓰기는 여러 차례 저장해도 한 묶음으로 기록한다.
- aiLog와 저장 시각(at)은 작업 내역 보존을 위해 되돌리지 않는다. 화면 단계, 저장소 연결, 출력 완료 표시, 흐름 비교용 이전 값, 옛 다듬기 사본도 기록에서 뺀다. artChk·txtChk·faceChk는 그림 분석 결과라 컷의 그림과 글이 그대로일 때만 유지하고, 렌더링 임시 값은 다시 계산한다. scMem은 사용자가 편집한 장면 소품·상태라 기록한다. artUp·artErase는 원본 그림을 찾는 정보라 함께 기록한다. batchSignature는 기존 비교 방식으로 동작한다.
- setUndo·snapUndo·fxPush는 작업 이름을 붙이고, fxUndo와 콘티 표 적용은 통합 기록에 연결했다. 현재 본문에는 prePolish·unpolishBtn 경로가 없다. 최근 작업부터 거꾸로 복원하므로 예전 장면·컷 복원에서 필요했던 후속 편집 덮어쓰기 검사가 필요 없다. 즐겨찾기 휴지통과 미저장 그림 도구 안의 획 되돌리기는 기존 동작을 따른다.
- 기록은 페이지 메모리에 최대 100개, 패치 직렬화 기준 약 20 MiB까지 둔다. 초과하면 오래된 것부터 버리고, 새 편집을 하면 다시 하기 목록을 비운다. 프로젝트 전환·작업 파일 불러오기·Drive가 저장된 판을 바꿨을 때 기록을 비운다. 그림 데이터는 IndexedDB에 두고, 기록이 가리키는 그림 ID의 삭제를 막는다. 그림이 이미 없으면 복원할 수 있는 내용을 적용하고 안내한다.
- 시험용 window.__undo에는 undo(), redo(), list(), clear()가 있다. 인라인 문법 검사 출력 없음. rg에서 새 상위 이름 udHistory 선언 1개, HTML 단독 LF 0개를 확인했다. jsdom 긴 글 60컷 판은 UTF-8 JSON 522,205 B, 시험 작업 8개 패치는 산정치 50,072 B였다. 컷 글·8단계 풍선 드래그·컷 추가/삭제/이동·가짜 그림 ID 적용·snapUndo 작업을 모두 되돌리고 다시 해 처음/마지막 내용이 일치했다. batchSignature, AI 로그 보존, 그림 삭제 방지와 누락 안내, 입력 묶기, 단축키, 작업 중 차단, 저장소·파일·Drive 교체 시 초기화, 기록 한도도 통과했다.
- 실서비스 AI, 실제 Google Drive 통신, 실제 IndexedDB 그림 저장은 호출하지 않았다. 이번 작업의 기록은 기기 간 동기화나 새로고침 후 복구를 지원하지 않는다.
- Codex가 만들고 Claude가 검토·시험. Claude가 고친 것: Codex 판은 다른 콘티 열기(`stLoad`)와 파일·동기화에서 판 받기(`__ctReloadBoard`) 때 기록을 비우기만 해서, 예전 `snapUndo`의 「열기 전 판으로 되돌리기」「파일에서 불러오기 전으로 되돌리기」 안전장치가 사라졌다. `udHistory.keep(label, snap)`로 받기 전 판 통째를 특별 항목 하나로 남긴다(조건은 예전과 같다: 판에 글이 있고, 다른 콘티를 열 때는 고르기 화면이 아닐 때). 이 항목을 되돌리면 그 판(sid 포함)으로 돌아가고 기록은 새로 시작한다. 다시 하기는 없다. `protects`·합치기도 이 항목을 안다.
- 미리보기 시험(8790, 폐급용사 61컷): 컷 편집에서 3번 컷 대사를 세 번 고치고 「저장」 → 「컷 글 고침 · 3번 컷」 한 칸. 글 칸 밖에서 Ctrl+Z → 원래 대사, Ctrl+Shift+Z → 다시. 「뒤에 컷 추가」 → 「컷 추가 · 4번 컷」, 10번 컷 지우기 → 「컷 삭제 · 10번 컷」, 둘 다 되돌리면 61컷 전체가 처음과 같음(시각·검사 캐시 빼고). 저장소의 다른 콘티 열기 → 「「돌발 시식 대참사」 열기 전 판」 → 되돌리기로 폐급용사 61컷·sid 복귀. 8단계 최종 편집에서 글자 크기(전체) 바꾸기 → 8단계 막대 「말풍선 글자 크기 변경」 → 되돌리기로 원래 값, 위쪽 막대는 그동안 숨음. 375px 넘침 없음. 말풍선 끌어 옮기기는 jsdom 시험만.

## 2026-12-16 — GPT(OpenAI) 글 API 손보기
- `OA_PRICE`에 2026-12-16 조사에서 확인한 Standard 요금을 추가했다. 단위는 100만 토큰당 USD, 순서는 입력 / 캐시 입력 / 출력이다. 모델 선택 목록의 요금 표시와 사용량 추산에 쓴다.
  - gpt-6-luna 0.10 / 0.01 / 0.50
  - gpt-6.1-terra 1 / 0.05 / 5
  - gpt-6.2-sol 2 / 0.10 / 10
  - gpt-6.3-astra 8 / 0.40 / 40
  - gpt-6-astra 10 / 1 / 50
  - gpt-5.6-luna 0.20 / 0.02 / 1.20
  - gpt-5.4-mini 0.75 / 0.075 / 4.50
- `gmUse`는 OpenAI 응답의 `cache_write_tokens`에 일반 입력 단가의 1.25배를 적용한다. 캐시 읽기는 캐시 입력 단가로 계산한다.
- `extCall`에서 OpenAI 404 및 모델 없음·종료 오류에 「AI 연결」 → 「모델 목록 새로 받기」 → 모델 다시 고르기를 안내한다. 모델은 사용자가 고른다. `extLoad`는 기존 비텍스트 모델 필터에 `live`도 추가했다.
- 짧은 요청(700토큰 이하) 또는 `thinkText`를 켜지 않은 JSON 요청은 `reasoning_effort: 'low'`로 보낸다. 이 설정을 거절한 모델에는 한 번 빼고 재시도하고, 페이지를 새로 열 때까지 거절을 기억한다.
- `keepModel`을 켜도 외부 API의 출력 한도 축소·429·5xx 재시도와 Gemini의 일시적 요청 한도·서버 붐빔 재시도가 같은 모델에서 동작한다. Gemini 이야기 모델이 사라진 경우에도 `keepModel`을 적용한다.
- `alAsk`의 기록 콜백을 `alOnModel`로 바꿨다. 성공한 GPT·Claude 글 요청도 실제 호출한 모델 ID(`oa:`·`cl:` 포함)로 남긴다.
- OpenAI 객체 스키마는 `json_schema`(`strict:false`)로 보내고 스키마 관련 400을 받으면 `json_object`로 한 번 재시도한다. 번역·컷 JSON·그림 점검 스키마는 객체형 JSON Schema다.
- 인라인 스크립트 문법 검사 출력 없음. CRLF 확인. jsdom 가짜 fetch 10개 시험 묶음 통과(요청 본문, 스키마와 생각 설정 재시도, 모델 오류와 필터, GPT 요금 표시·캐시 쓰기, 같은 모델 재시도, GPT·Claude 사용 기록). 실제 API 키를 쓰지 않아 실서비스 오류 문구·스키마 수락·청구액은 확인하지 않았다.
- Codex가 고치고 Claude가 검토·시험. 미리보기 시험(8790, 가짜 OpenAI 응답, 가짜 키): 모델 목록에서 gpt-live-1.1·gpt-realtime-2·임베딩이 빠지고 「gpt-6-luna · 유료만 · 100만 토큰당 입력 140원 / 출력 700원」처럼 요금이 보임. gpt-6-luna로 4번 컷 대사 번역 → 요청에 reasoning_effort:low·response_format json_schema, 「1/1개 번역 저장」, AI 사용 기록에 「oa:gpt-6-luna · 대사 번역」. 없는 모델(404 model_not_found) → 「모델을 쓸 수 없다. 「AI 연결」에서 「모델 목록 새로 받기」…」 안내, 다른 모델 호출 없음. 이 안내는 `aiIsErr`가 오류로 알아본다(답으로 쓰이지 않음). 실제 키 호출은 안 함.

## 2026-12-16 — 1단계 남은 일: 완성 콘티 ZIP 순차 처리
- zsArchive는 Blob/File을 한 파일씩 4 MiB로 나눠 읽고 조각 사이에 이벤트 루프에 제어를 돌려준다. zsCrcUpdate는 archiveCrc의 표를 재사용한다. ZIP 본문에는 원본 Blob을 넣고 Uint8Array도 받는다. 기존 zipArchive와 window.zipArchive는 그대로 둔다.
- spZip은 파트 File을 넘기고 완료 수/전체 수를 표시한다. upSlice는 upEncode의 Blob을 보관하고 upRun에서 순차 ZIP을 만든다. total·maxSize·big은 그대로 bl.size 기준이다.
- 이미 File 또는 layerPng의 Blob이 있는 그림요청 사진(zipAll), Grok 사진(grokCopyAllPhotos), 컷 인물·배경, 컷 레이어, 일러스트 레이어 ZIP도 전환했다. 에셋 모음 dlZip·기본 3D 팩 dlPack은 fetch 응답을 바로 바이트 배열로 받으므로 기존 동기 ZIP을 유지했다.
- psdWrite는 채널 길이를 기록한 뒤 층마다 압축 채널 네 개를 순서대로 Blob 하나에 담고 배열 참조를 해제한다.
- Node 24 시험에서 빈 ZIP·빈 파일·1바이트·한글 경로·Blob/File/Uint8Array 혼합·난수 5/11/20 MiB를 포함한 5건 모두 기존 ZIP과 바이트 일치. 중앙 디렉터리와 로컬 헤더를 직접 읽어 파일 내용과 CRC-32를 확인하고 진행 콜백도 파일당 1회 확인했다. 고정 픽셀 가짜 캔버스(빈 층·숨김 층 포함) PSD 3건도 변경 전과 바이트 일치. 인라인 문법·rg 이름 중복·HTML CRLF·git diff --check 통과.
- 실제 브라우저 다운로드와 휴대폰 최대 메모리는 확인하지 않았다. Blob 자체의 저장 공간은 여전히 필요하다.
- Codex가 고치고 Claude가 검토·시험. 미리보기 시험(8790, 폐급용사 61컷 4파트): 「완성 콘티 만들기」 → 「완성콘티.zip」 22.2MB, 8장(대사있음/·대사없음/ 폴더) 모두 CRC 맞고 PNG, 파트별 단일 받기 8장과 바이트 일치. 「잘라서 ZIP 받기」 → 「올리기용-WEBTOON-800px.zip」 46장 JPG 모두 CRC 맞음, 안내 「46장 · 합계 3.7MB · 가장 큰 장 0.15MB」 그대로. 파트 4 「레이어 PSD ⬇」 → 8BPS 800×6100, 층 11개, 층 기록·채널 길이 합이 맞음. 시험 데이터는 원래대로 돌림

## 2026-12-16 — 1단계 남은 일: 인물 고정 ID·이름 바꾸기

- `ciEnsureIds`가 `B.chars`에 판 안에서 유일한 7자리 무작위 ID를 붙인다. 기존 ID는 유지하고 이미 중복된 ID는 첫 인물이 유지한다. 현재 판 `load`와 저장소 `stLoad`에서 옛 판을 한 번 보정한다. 작품 파일 `workImport`, 만화·순서대로만화작업 가져오기와 새 판 저장, 동기화 `__ctReloadBoard`, 보관함 `castAddList`와 새 인물 `ciAddChar`도 보정 경로를 거친다. CSV는 현재 컷만 편집하며 저장 시 같은 검사를 거친다. 판 복제는 기존 ID를 유지한다. 저장량은 인물당 대략 15바이트 늘고 별도 색인은 없다.
- 검색은 기존 이름 기준이다. `ciById`는 편집 대상, `ciByName`은 정확한 이름 검색에 쓴다. `ciCharsForSignature`는 7단계 `batchSignature`와 영상 참고 캐시 `grokRefKey`에서 인물 ID를 제외한다. 번역은 원문·화자, 그림·글자·얼굴 검수는 그림 ID, 묶음과 CSV는 컷 `batchId`를 기준으로 삼는다.
- `ciRenamePlan`은 빈 이름과 판 안의 중복 이름을 거절하며, 「✎ 고치기」에 컷·화자·대사·번역과 복사할 자료를 표시한다. `ciRename`의 저장 한 번이 통합 되돌리기에 「인물 이름 바꾸기 · 이전 → 새 이름」으로 들어간다. 이름, 구조화된 참조, 검수 결과와 함께 편집한 인물 카드 값이 복원된다. 기존 AI 사용 원장과 저장 시각은 각자의 기존 용도를 따른다. 보드 밖으로 복사한 자료는 되돌린 뒤에도 남을 수 있다.
- 컷·대사 → `who`, `cast`, `speaker`, `wp` 키, `comp.ppl[].nm`, 인물 객체의 이름·화자, `line`과 가져온 대사의 화자 접두사, `B.dlg` 화자, `jaNames` 키를 바꾼다. `c.tl[언어][슬롯].who`, `B.tlGloss[언어]` 키도 바꾸고 기존 번역 이름 표기와 원문 스냅샷을 보존한다. 본문을 바꿔 실제 원문이 달라진 번역은 기존 규칙대로 변경 표시가 뜬다.
- 시트·첨부·설정집 → `sheetArts`의 인물 키, 첨부·참고의 인물 소유 표기, `imageActorColors[].name`과 `imagePoseLegend[].name`을 바꾼다. 그림 ID, 얼굴 사진의 소유 목록, 전신·연재 시트, 설정집은 같은 인물 객체를 따라간다. 손그림 초안의 IndexedDB 레이어는 기존 키를 계속 사용하도록 컷에 연결한다. `sheetArts`의 공용 분류 키(라인업·엑스트라·동물·사물)는 분류 이름이다.
- 장면·검수·영상 → `scenes`, `skScenes`, `flow.scenes`의 인물과 일치하는 흐름 서명, `flow.items`·`flowPrev`·`flowIgn`의 일치하는 컷 서명, `scenePr.panels[].faces` 키, 그림 검수 `artChk.nm`과 검수의 화자 표기(글자 지우기 전 검수 포함), `grokVoices`·`grokAiVoices` 키, 유효한 `grokAiTones.source`, 편집한 영상 요청문의 화자 표기를 갱신한다. `removed`에는 이전 이름을 기록해 이야기에 남은 이름 때문에 자동 추가되지 않게 한다. 구조화된 맵에 새 이름 값이 이미 있으면 그 값을 유지한다.
- 본문 → 기본값이 꺼진 「이야기·컷 글 속 이름도 바꾸기」를 켜면 이야기, 컷 글·대사·나레이션, 수동 풍선과 자막, 장면·검수·영상 메모, 인물 카드·설정집의 문장 속 이름도 바뀐다. 낱말 경계와 일부 한국어 조사를 인식하며 긴 낱말의 일부는 건드리지 않는다. 저장된 AI 사용 원장과 생성·가져오기 당시의 원본 아카이브, 이미 내보낸 그림·영상에 포함된 글은 당시 기록이다. 7단계 저장 격자는 컷 ID·번호·격자 크기로 이뤄지며 인물 요청문과 첨부 목록은 현재 판에서 다시 만든다.
- 공유 자료 → `ppProf`, `csIndex`, `sprHead`, IndexedDB `spr`, `mangaCast`의 기존 자료는 보존하고 빈 대상에만 복사한다. 등장인물 보관 기록은 새 기록 ID로 복사하고 별칭은 원본 기록에 둔다. 새 이름으로 이미 연결되는 등장인물 기록이 있으면 기존 생김새 편집 규칙을 적용한다. `csDraft`, 놀이 구성과 다른 콘티는 각자 편집 중인 별도 자료다.
- 검증 → 인라인 스크립트 문법 검사 출력 없음, 새 `ci` 최상위 선언 중복 없음, HTML 단독 LF 0개, `git diff --check` 출력 없음. jsdom 3인물·4컷 판에서 ID 재로드·저장소·중복 보정, 묶음/영상 캐시 서명과 번역 비교, 편집기 미리보기와 거절, 참조 갱신, 선택적 본문 치환, 통합 되돌리기 1건과 다시 하기, 공유 자료 복사 및 대상 그림 보호, 손그림 레이어 키, 보관함·직접 추가·CSV 왕복·작품 파일·동기화 재로드 경로를 확인했다. 보드 비교에서 저장 시각만 제외했다. IndexedDB는 시험 대역을 사용했다. 실제 브라우저의 화면·그림 편집·IndexedDB와 원격 Drive 동기화는 확인하지 않았다.
- Codex가 만들고 Claude가 검토·시험. 미리보기 시험(8790, 폐급용사 61컷 인물 6명): 열 때 인물마다 ID가 붙고 새로고침해도 그대로. 「✎ 고치기」에서 가델(중복)·빈 이름은 「이 콘티에 이미 있는 이름이에요.」·「인물 이름을 적어 주세요.」로 막히고 판은 그대로. 티아 → 티아나 미리 보기 「인물·화자 7컷, 대사 4줄, 설정·참조 포함」(본문 체크 시 「글 16곳」 추가) → 저장 뒤 판 안의 정확히 「티아」인 값 10곳이 모두 「티아나」, 대사 줄 앞 이름 4줄, 이야기 본문은 그대로. 되돌리기 1번에 판이 저장 시각만 빼고 키 순서까지 처음과 같음, 다시 하기도 됨. 본문 체크 → 이야기 속 8곳·컷 글 8곳이 바뀌고 이야기 칸도 함께 바뀜. 새 이름이 저장소 판에도 들어감. 375px 넘침 없음. 얼굴 그림 복사는 이 인물에 얼굴 그림이 없어 브라우저에서 시험하지 못함(Codex 가짜 IndexedDB 시험만)

## 2026-12-16 — 남은 일: AI 없이 만화 불러오기 (한국어 글자 읽기)

[[MOD:localread]]

- 「AI 없이 불러오기」는 `comicScan`의 페이지 진행·임시 저장·건너뛰기를 쓰고 `comicProgress.local`로 이어서 분석할 모드를 기억한다. 멈추면 두 워커를 닫고, 완료하지 못한 페이지는 처음부터 읽는다. OCR·탐지 모델과 런타임을 받는 네트워크 연결이 첫 실행에 필요하다. API 키와 외부 추론 호출 없이 기기에서 처리한다. 저장한 컷은 `alAdd('device', …)`로 AI 사용 기록에 남긴다. 대사는 검토 카드에서 `화자: 대사`로 적는다.
- `lrPanels`는 이어 붙인 원고 전체를 폭 최대 400px로 줄여 256행씩 RGB를 읽는다. 가로 여백 → 세로 여백 → 가로 여백 순으로 재귀 분할한다. 3.5% 정도의 다른 픽셀과 얇은 가장자리를 허용하며, 색 차는 행 19·열 24, 최소 여백은 페이지 폭의 1.2%(최소 3px), 최소 컷은 5.5%(최소 8px)다. 세로로 서서히 변하는 여백도 처리한다. 분할이 없으면 원고 전체를 한 컷으로 두고 카드에 안내한다. 맞닿거나 겹친 컷, 그림 자체가 긴 평탄한 색 띠로 된 원고는 수동 자르기가 필요할 수 있다.
- `lrFindText`는 기존 `comic-text-worker.js`(ogkalu/comic-text-and-bubble-detector, Apache-2.0, 11.1MB)를 사용한다. 길쭉한 컷은 짧은 변의 약 1.45배 길이로 나누고 약 28% 이상 겹친 창에서 나온 상자들을 합친다. 말풍선 속 글자 탐지 문턱은 .35, 바깥 글자는 .55와 문장 형태를 함께 확인한다. 분리된 띠의 상자 바깥 12% 이상을 확인할 수 있고 그 영역에 배경과 다른 픽셀이 3.5% 이하이면 글자 전용으로 보고 인접 컷에 붙인다. 효과음·내레이션 구별은 글자 수, 공백, 문장부호를 쓰는 추정이다.
- `korean-ocr-worker.js`는 PaddleOCR `korean_PP-OCRv5_mobile_rec`의 monkt ONNX 변환본(Apache-2.0, [고정 판](https://huggingface.co/monkt/paddleocr-onnx/tree/7b02d0a30a07ba2b92ad1ff5a8941ae2c633de65/languages/korean))을 사용한다. `rec.onnx` 13,401,252바이트와 `dict.txt` 11,945자. 탐지 모델과 합해 약 25MB이며 `ct-models-v1`에 보관한다. onnxruntime-web 1.23.2(jsDelivr), WASM 한 스레드. 원본 크기에서 잘라 밝기 반전과 행 투영으로 줄을 나누고, 높이 48로 맞춰 CTC를 해석한다. 신뢰도 .60 미만이나 글자·숫자가 없는 결과와 세로쓰기는 카드 메모에 표시한다. 말줄임표와 띄어쓰기를 자동 복원하는 기능은 지원하지 않는다.
- 합성 픽셀 검사: 흰색·검은색·색 그라데이션 여백, 2×2 좌우 읽기 순서, 엇갈린 L자, JPEG 잡음, 얇은 테두리, 여백 없는 컷, 20,000px 페이지, 여백 속 말풍선, 1·2·3줄, 반전 글자, 풍선 테두리, 세로쓰기, CTC 반복·blank·공백. jsdom 가짜 워커 검사: 대사·내레이션·판독 안내, 키 확인과 API 요청 0회, 일시정지·초안 복원·건너뛰기, 모델 실패, 기존 Gemini 요청 인자 일치. 실제 브라우저에서의 모델 다운로드·추론 품질과 375px 화면 렌더링은 아직 확인하지 않았다.

- Codex가 만들고 Claude가 검토·시험. Claude가 고친 것: ① 글자 찾기를 컷마다 하지 않고 **페이지 전체를 겹치는 창으로 먼저** 훑는다(`lrFindText`를 페이지에 한 번). 컷마다 좁게 자르면 떠 있는 말풍선·검은 바탕 내레이션의 줄이 조각났다. 찾은 글자는 가운데가 들어가는 컷, 없으면 가장 가까운 컷에 붙이고 `textBoxes`가 자르기 범위를 넓힌다 ② 컷 나누기 전에 찾은 말풍선 자리를 지운다(`lrErase`: 가로 여백용은 좌우 색, 세로 여백용은 위아래 색 — 한 벌로 하면 세로 여백 옆 말풍선이 여백을 덮어 2열이 붙는다) ③ 여백은 양 끝이 컷 바깥 여백과 이어져야 한다(`connected`). 없으면 밝은 창틀·단색 배경을 여백으로 착각했다 ④ 말풍선 안 글자만 대사, 나머지는 내레이션 ⑤ 진행 문구가 첫 페이지 값으로 되돌아가던 것(`entry.status`).
- 미리보기 시험(8790, 실제 모델): `assets/conti-examples` 46장 컷 나누기 43장 정확(틀린 것: 여백 없이 선으로만 나뉜 `match`·`scene-hop`, 주먹이 테두리를 뚫은 `frame-break` → 한 컷으로 두고 자르기 안내). 세로 웹툰 4,679px(떠 있는 말풍선, 2열, 검은 바탕 내레이션, 흰 테두리 말풍선) 7컷·글자 전부 정확, 약 9초. 오른쪽→왼쪽 2·1·3열 쪽 순서 정확. 첫 실행은 모델 받기 포함 첫 쪽까지 약 29초, 그 뒤 한 쪽 2~3초. 일시정지 0.1초, 새로고침 뒤 복원·이어서 분석, 화자 적고 새 콘티 저장(그림·대사·AI 사용 기록), 375px 넘침 없음. 말줄임표(…)와 쉼표 뒤 띄어쓰기는 자주 빠진다. 손글씨체 식자와 저화질 스캔, 실제 폰에서는 시험하지 않았다.

[[/MOD:localread]]

## 2026-12-16 — 남은 일: 앱 설치·오프라인 (PWA)

- 사전 본문 [[MOD:pwa]] / [[CSS:pwa]]의 pwBoot·pwRegister, 루트 sw.js·manifest.webmanifest, assets/app/ PNG 4종. 즐겨찾기 동기화 바로 위에서 설치한다. iframe은 새 탭 링크, 독립 실행은 숨김. 아이폰·아이패드는 사파리와 저장소가 달라 이전 안내를 먼저 표시한다.
- 사전 URL만 scope로 지정하고 HTTPS 로드 뒤 유휴 시간에 등록한다(updateViaCache none). 루프백은 ?pwa=1로만 등록한다. 로비와 storyboard_touch.html 자체는 오프라인 대상이 아니므로 설치 앱이나 사전 직링크로 연다.
- pwNetwork는 매번 no-cache로 재검증한다. 네트워크 실패·헤더 10초 초과·5xx에서만 저장본으로 연다. pwSave가 200 HTML의 시작·끝 태그를 확인한 뒤 저장본에만 data-pw-saved 시각을 넣는다. 같은 워커에서 늦게 끝난 앞 요청은 이후 저장한 판을 덮지 않는다. 부분 응답 자체는 온라인에 그대로 전달한다.
- 설치 때 본문과 illustration_workspace.js, 워커 8개를 개별 시도한다. 같은 출처 JS·assets는 사용 시 네트워크 우선, 판 고정 jsDelivr와 구글 폰트는 캐시 우선(CSS는 뒤에서 갱신). opaque·8 MiB 초과는 저장하지 않고 런타임 최대 64건, 용량 오류는 무시한다. dict-app- 접두사만 정리한다. AI·로그인·Drive·모델 다운로드·Range·GET 이외는 통과하며 ct-models-v1은 건드리지 않는다.
- 해제하려면 온라인에서 사전 주소 뒤에 ?nosw=1을 붙인다. 일반 주소로 다시 열면 등록된다. 긴급 배포는 본문 등록도 끄고 같은 sw.js를 fetch 처리 없이 install에서 self.skipWaiting(), activate에서 event.waitUntil로 dict-app- 캐시만 삭제 후 self.registration.unregister()하는 파일로 교체한다. 업데이트 후 열린 탭은 닫고 다시 연다.
- 저장본은 사용자 데이터 스냅샷을 담지 않는다. 현재 기기의 저장소를 읽으며 기존 storage 이벤트의 __stale·새로고침과 gdSync의 __dataNewer 차단을 유지한다. 저장본에서 dataMigrate가 더 큰 mangaDataVer를 보면 __stale도 켜고, gdDownload 뒤에도 탭이 낡았거나 current.dataVer가 높으면 병합·업로드 전에 중단한다. 동일 버전의 동시 편집과 __stale을 확인하지 않는 개별 저장 경로는 기존 한계가 있다. 형식 변경 시 DATA_VER을 올릴 것.
- 인라인 문법·node --check sw.js·git diff --check 무출력, rg 이름 중복 없음, CRLF·manifest·PNG 치수 확인. 외부 임시 Node VM에서 온라인 갱신·응답 순서 역전·오프라인·5xx·시간 초과·부분/빈 본문·우회·캐시 정리·용량 오류·해제·설치 파일 누락 통과. jsdom으로 등록 조건·iframe·iOS·독립 실행·설치 이벤트·안내 닫기 확인. 실제 브라우저 설치·오프라인 재실행·Pages 재검증·실제 Drive 동기화는 미검증.
- Codex가 만들고 Claude가 검토·시험. Claude가 고친 것: ① 10초 시간 초과는 **저장본이 있을 때만** 요청을 끊는다(없으면 느려도 기다린다). 옵션을 못 받는 브라우저는 평범한 `fetch(req)`로 다시 연다 ② `assets/**`는 no-cache로 매번 묻지 않고 브라우저 캐시를 그대로 쓴다. 쓰면서 담는 파일은 3 MiB까지 ③ 구글 글꼴 CSS `<link>`에 `crossorigin`을 붙여 저장되게 하고, 한글 글꼴 조각은 `dict-app-v1-fonts`(300개)로 나눴다(한 칸 64개를 글꼴이 다 차지했다) ④ 아이콘 PNG 4개가 속이 깨져 있어 새로 그렸다(종이색 바탕, 집중선 컷·말풍선, 4~13KB) ⑤ 저장 목록에 `korean-ocr-worker.js`·`depth-worker.js` 추가.
- 미리보기 시험(8790, `?pwa=1`): 범위는 사전 주소 하나, 새로 고친 본문이 바로 보이고 저장본도 갱신, **시험 서버를 끄고** 열면 저장본이 글꼴까지 열리고 아래에 「저장된 판」 안내, 모델 저장소 `ct-models-v1` 유지, `?nosw=1`로 등록·캐시 모두 삭제, `?pwa=1` 없는 로컬 주소는 등록 안 함, iframe은 「새 탭에서 열어 설치」, 375px 넘침 없음. 실제 「설치」 누르기, 아이폰 홈 화면, 공개 주소에서의 오프라인은 올린 뒤에만 볼 수 있다. 로비(`index.html`·`storyboard_touch.html`)는 오프라인 대상이 아니다. **워커 파일을 새로 만들면 `sw.js`의 `pwFiles`에도 넣을 것.**
- 기기 안 AI와 오프라인(Claude): 서비스 워커 범위가 사전 페이지 하나라서 별도 워커 파일의 요청은 잡히지 않아, 저장된 판으로 열면 AI 기능이 모두 시작하지 못했다 → pwBoot에서 저장된 판이거나 오프라인일 때만 window.Worker를 blob 워커(importScripts)로 감싸 페이지의 서비스 워커를 거치게 했다. 온라인 동작은 그대로다. 모델은 ct-models-v1, ONNX 실행기는 브라우저 HTTP 캐시에 남아 있어야 하므로 **한 번이라도 온라인에서 써 본 기능만** 오프라인에서 된다(캐시가 비워지면 다시 받아야 한다).

## 2026-12-16 — 남은 일: 깊이 지도 (컷 그림 「초점 흐림」)
- 7단계 renderArt7의 그림 있는 컷에만 dzBtn·dzOpen. 삭제한 「시트 합성·터치 편집」에는 의도적으로 연결하지 않았다.
- [[MOD:depth]] depth-worker.js에서 Hugging Face onnx-community/depth-anything-v2-small(Depth Anything V2 Small, Apache-2.0, 판 4472b73, model_quantized.onnx INT8 27,258,801바이트)을 ONNX Runtime Web 1.23.2 WASM으로 실행. 모델은 ct-models-v1에 캐시하고 그림별 깊이 지도는 메모리에 최근 4개만 둔다. 창을 닫으면 워커 종료.
- 중앙부 깊이 85백분위로 시작하고 누른 곳은 5×5 중앙값으로 맞춘다. 거리·범위·세기, 원래 그림 보기, 현재 그림 txtChk 상자가 있을 때만 글자 보호. dzDepth는 이중선형 보간과 밝기 경계 보정, dzBlur는 초점과 보호 영역의 가중치를 빼고 색과 가중치를 각각 3회 상자 흐림한 뒤 나눠 세 단계를 섞는다. 미리보기 긴 변 700px 이하, 저장 때 원본 크기. 계산 중 알파와 선명한 픽셀은 보존하지만 기존 __ppArt.fromFile 저장은 폭 1100 이하 JPEG .86이라 투명도와 무손실 보존은 안 된다.
- c.artBlur={from,to,set:{dist,range,power,text},at} (글자 지운 만화 비율 유지가 필요하면 comicRatio도 기록). 다시 열면 from과 설정으로 시작하고 원본이 없으면 현재 그림 사용. dzBack은 원본 복원. x2Carry, 인쇄 만화 표시, 기기 안 AI 사용 기록, 실행 취소의 그림 참조·작업명에 연결. batchSignature에서 제외. gdArtRefs는 중첩된 id도 수집한다.
- Node 합성 그림 시험에서 초점 픽셀·알파 동일, 피사체 색 누출 없음, 단계별 단조 변화, 글자 보호, 폭 500/1000 대응 픽셀 74/75 확인. jsdom(워커·캔버스·그림 저장·화면 다시 그리기 대역)으로 탭, 저장·검사 승계·인쇄 만화, 원본 재편집, 복원·실행 취소, 서명, 판 전환, 오류, 원본 없음, 취소 시험 통과. 실제 모델 다운로드·추론, 실화면 품질·속도, 375px 넘침과 키보드 초점은 브라우저 확인이 남았다.
- 검토하며 고친 것(Claude): Codex 첫 판은 「글자 찾기」를 먼저 돌린 컷에서만 말풍선을 지켜 대부분의 컷에서 대사가 흐려졌다 → 창 안에서 tfDetect로 자동으로 찾는다(findText, 결과는 깊이 지도와 함께 메모리에만 두고 c.txtChk에는 안 넣는다). 말풍선은 네모가 아니라 모양대로 지킨다(depth-worker.js dzBubble: 풍선 바탕색 채우기 → 글자 구멍 메우기 → 테두리만큼 넓히기, 바탕이 새면 네모로).
- 실제 모델 시험(8790 미리보기, 예시 그림 6컷): 첫 컷 약 16초(모델 받기 10초 포함), 다음부터 7~10초(거리 재기 + 글자 찾기), 다시 열면 1.6초. 배경만 흐려지고 인물 둘레 색 번짐 없음, 말풍선 꼬리·테두리까지 또렷. 먼 곳을 누르면 인물이 흐려진다. 저장·원본에서 다시 시작·흐림 전으로·되돌리기·AI 사용 기록·375px 확인. 사선으로 찍은 벽·책상은 거리에 따라 일부만 흐려지고, 휴대폰 실기 속도는 확인하지 못했다.

## 2026-12-16 — 콘티 구성기 1~9단계 접기와 7단계 한 번에 다듬기
- [[MOD:tidy]] / [[CSS:tidy]]. 프로젝트 선택 옆에 ↶·↷와 횟수(제목과 접근성 이름에 전체 설명), 도구를 둠. 도구 안에 콘티 표·AI 사용 기록·목표/재미 고치기·다른 페이지로 가는 하단 링크 두 개. CSV 미리보기·오류 때 자동으로 연다. 기기에 없는 그림은 장수만 보이고 이유는 펼쳐 읽는다.
- 1단계는 원고·가져오기·파일·옵션 중심. 목표/재미는 처음에 닫고 프롬프트는 더 보기. 2단계는 시트 짜기·GPT·인물 추가·그림 고르기·카드와 점검 결과를 남기고 찾기·점검·전송 설정·전체 프롬프트·보관함을 접음. 설정집은 인물 카드 더 보기. 엑스트라는 체크·모아서 보내기·시트 따기만 앞에 둠. 3단계는 소개만 한 문장으로. 4단계는 컷 배치·이어서 쓰기·판형을 남기고 3D·장면·대사 추천과 저장 도구는 기존 더 보기로.
- 5단계는 배경 짜기·GPT와 장면별 제목·그림·그리기·올리기. 설정 고치기는 장소나 설정이 비어 있으면 처음부터 열림. 장면 잇기는 경계마다 한 줄. 전송 설정·에셋·경계 검토·파노라마·일괄 추천은 더 보기.
- 6단계는 3D 구도 넣기와 끊김 개수·모두 고치기. 옵션·컷 추가·대사 점검과 흐름 목록은 접음. 장면 ⋯에 설명·칸 추천을 넣고 결과는 밖에 둠. 이 작업트리에는 컷 ⋮가 없어서 기존 컷 도구를 감싼 ⋮를 만들었다. 고정한 핀과 🎥는 그림 위, 끊김 표시는 ⋮와 한 줄이며 열면 종전 버튼이 있다. 12월 2일 삭제한 기능은 되살리지 않음.
- 7단계는 GPT 묶음 → 컷 그림 → 더 보기. 묶음별 인물·배경·장면 설명, 전체 전송·짧은 요청문·점검·복사·주요 컷·이전 단계 버튼을 접음. 누락된 시트는 밖에서 안내. 그림 있는 컷은 바꾸기·자르기와 검사 결과, 나머지 도구와 복원은 줄별 더 보기. 그림 없는 컷은 한 묶음으로 닫음.
- tdPolish는 한 번 확인한 뒤 tfScan → erAll → x2Scan을 기다린다. cutPrintedComic 제외, 기기 안에서만 처리. tdRun으로 중복 실행을 막고 tdPaint·tdProgress가 진행·중단을 표시. 한 컷 실패 시 다음 컷 진행, 판이 바뀌면 중단. tdLast에 판별 결과를 임시로 남긴다. 이 실행만 erGate 재확인 생략. 말풍선 안 대사도 지워지므로 확인창에서 안내. 컷별로 확대 전 → 지우기 전 순으로 복원.
- 8단계는 최종 편집·완성·파트별 PSD·플랫폼 자르기. 보기 언어·번역·파트별 제작(번호·범위별로 각각)·레이어·기존 클립과 자막은 더 보기. 번역판은 밖에 언어 표시. 편집 초기화 3개도 접음. 9단계는 재생 범위·이전/재생/다음·영상 받기, 클립별 GPT·격자 올리기·프롬프트 복사. 화면·속도·번호, 영상·음악·목소리·전체 전송·여러 장 올리기와 클립별 나머지는 각 더 보기.
- tdMore·tdBind·tdKeep·tdRestore와 위임한 toggle로 다시 그려도 열린 상태 유지. 단계별 상태는 Map과 localStorage의 tdOpen(JSON, 드라이브 동기화 제외), 판별 컷·장면·묶음은 메모리에서만 유지. tdShow는 이동·초점·자동 클릭 전에 상위 details를 펼친다.
- 작업트리 밖 scratch의 test.cjs로 HEAD와 수정본에 같은 가짜 그림 5장 사용. 단계 탭 포함, 닫힌 details 내부와 숨긴 항목 제외. button/input/select/textarea/a/summary 기준이며 숨은 파일 입력의 겉 라벨은 별도 집계하지 않음. 12컷 3장면 1~9단계 43→20, 59→29, 21→17, 29→18, 59→26, 129→48, 72→36, 26→19, 53→30. 별도 41컷 5장면은 43→20, 59→29, 21→17, 29→18, 79→32, 280→110, 87→45, 34→23, 88→45. 원래 측정한 사용자 판과는 다름. 두 시험판 모두 기존 항목의 태그·id·data·라벨별 개수 일치(↶·↷, 인물 카드와 4단계 더 보기 문구 변경 반영).
- jsdom에서 접힘 복원·tdShow·장면 설명·핀·시트 누락·번역 표시·이미지 구성기 시트 이동 확인. 가짜 워커·캔버스·저장소로 정상·글자 없음·중단·찾기/지우기/확대 각각 한 컷 실패·인쇄 만화 제외·판 전환·복원 확인. 인라인 문법과 git diff --check 통과. 이 작업트리는 처음부터 tfLight 포함 전체 CRLF(LF 단독 0줄). 실제 모델·그림 품질·외부 전송·단편/장편 전체 인계는 미시험. 헤드리스 Chrome 실행 실패로 375px 실제 배치·키보드 초점은 확인하지 못함.
- 검토 뒤 고친 것: 컷의 ⋮ 더 보기가 컷마다 빈 줄을 만들어 캡션 줄 위에 겹쳐 놓았다. 다듬기 중 모델을 받거나 여는 1~2분 동안 그 안내를 진행 줄에 같이 보인다(tdNote). 어두운 테마에서 안 읽히던 「그림이 이 기기에 없음」 글자색을 고쳤다.
- 브라우저 시험(41컷, 그림 10장): 처음 보이는 버튼·입력이 1단계 42→21, 2단계 74→39, 3단계 35→34, 4단계 28→19, 5단계 114→50, 6단계 322→117, 7단계 137→65, 8단계 32→24, 9단계 95→54. 실제 모델로 「한 번에 다듬기」 3컷(글자 찾기 → 지우기 1컷 → 확대 필요 없음) 약 2분 반, 컷별 되돌리기 확인. 375px에서 1~9단계 가로 넘침 없음.

## 2026-12-16 한 화 연출 설계 [[MOD:epdir]] [[CSS:epdir]]
- 4단계 #ct-s4sum 바로 위 #ct-dir 하나. 접으면 절정·공개 수·끝맺음, 열면 긴장선과 첫 컷·마지막 질문·장면별 편집·단서 4개까지. 6단계는 절정·공개 글자만 표시. 꺼 두면 설계는 남고 적용과 자동 생성은 멈춘다.
- 판에 B.dir={v:1,key:srcKey(),by:'ai'|'rule',off,first,last:{kind,q},peak,beats:[{s,t,emo,hold,holdHow,show,at,quiet,pace,ed}],seeds:[{t,a,b}]} 저장. 장면 범위·종류·요약·대사 기법 비교용 sceneKey와 직접 고친 첫 줄·끝 줄·단서를 보존하는 firstEd/lastEd/seedEd 추가. udHistory가 시간으로 보고 빼던 at은 dir 안에서만 보관한다. fresh의 새 판에는 복사하지 않는다. 저장소는 판 전체 JSON, 백업·드라이브도 기존 판 저장 경로를 쓴다. CSV 변경 없음.
- 참조는 batchEnsureCutIds가 중복까지 정리하는 batchId. 장면은 첫 컷 id. ydResolve가 읽을 때 살아 있는 첫 컷부터 다음 첫 컷 전까지 계산한다. 첫 컷이 사라진 장면은 건너뛰고 공개 위치가 사라지거나 장면 밖이면 끝 컷, 절정이 없어지면 긴장이 가장 높은 장면의 공개 위치를 쓴다. 뒤집힌 단서는 제외한다. layScenes가 빈 컷 속성을 지울 때 객체별로 id를 보존한다. 같은 설계로 쓰면 다시 깔지 않아 만화 evenFix가 미리 확인한 컷 수를 바꾸지 않는다.
- writeAll 검토 뒤 첫 묶음 직전에 ydPlan. 이어 쓰기·같은 원고와 장면은 생략. 직접 만들기는 글이 없는 판에서만 기존 장면 나누기의 reviewPrompt/parseScenes/tileScenes/layScenes를 사용한다. planScenes는 기존 글을 지울 수 있어 작성된 판은 현재 장면과 cutRow를 읽는다. ctWriteAsk 한 번(1800, story, thinkText, keepModel). ydParse는 잘린 답에서 닫힌 장면을 살리고 빈 곳은 ydRule로 채운다. 설계 실패 시 기본 설계로 진행. AI 연결이 없으면 「원고 분석해 컷 배치」는 전처럼 안내만 하고, 기본 설계는 「설계 만들기」를 눌렀을 때만 만든다. 판·원고·장면이 바뀐 동안 도착한 설계는 버린다.
- ydBlock → cutPrompt(redoScene 포함, 약 1200자), ydGap → fxGap0/gapOf(수동값·전환 우선), pgPlan 강조 점수와 한도, c3FlowPlan 공개·조용한 컷, __gptx의 dir(한·영 60자, 긴 요청의 손그림·지정 장면도 별도 연결). 짧은 요청에서 글이 넘치면 기존 extra 생략 순서를 따른다. flowRules의 공개 점검은 최대 5개, manual로 모두 고치기 제외. 낱말 비교라서, 감출 것·단서에 적힌 낱말이 한 컷에 모두 있을 때만 알린다(일부만 맞아도 알리게 했더니 「새벽 시계의 이상」이 1번 컷의 「새벽」에 걸렸다). 장면 다시 쓰기는 기존 한 번에 24컷 제한을 확인창에 반영한다.
- 시험 창구 window.__ctDir={rule,parse,schema,resolve,block,gap,marks}. jsdom 임시 시험으로 HEAD와 12컷 4장면의 설계 없음·끄기 결과 일치(cutPrompt, gtsPrompt, 긴 batchPrompt, 컷별 fxGap/gapOf, pgPlan, c3FlowPlan, flowRules). 가짜 요청에서 검토→설계만 만들고 멈춤, 전체 쓰기 설계 1회, 같은 원고 재작성·이어 쓰기 0회, 설계 요청 실패 뒤 12컷 작성, 키 없음 「설계 만들기」의 기본 설계 확인. 범위 밖 번호·복수 절정·역순 단서·잘린 JSON·오류 글, 컷 추가/이동/삭제, 편집 유지·실행 취소/다시 실행(공개 컷만 변경 포함), 판 전환, 숨김 목록·다시 쓰기 1회 삽입, 칸 추천·3D·간격·표시·GPT 두 형식과 예시 길이, HTML 이스케이프, 저장소 JSON·fresh 확인. 빈 판·한 장면·만화·웹툰·이미지 구성기 모의 판 시험. 인라인 문법과 git diff --check 통과. 이 작업트리는 원본부터 단독 LF 0개로 CRLF 유지.
- 설계 요청문(ydPrompt)은 칸마다 뜻·값의 범위·예를 적는다. hold는 「그 장면의 show를 at 컷 전까지 감춰 둘 이름」이다. 컷을 쓸 때 넣는 글(ydBlock)은 1196자를 넘으면 뒤쪽 장면의 감출 것부터 뺀다. 칸 간격은 절정 앞 260, 공개 앞은 그 장면 긴장에 따라 220·180·120, 절정 다음 180.
- 브라우저 시험(41컷 8장면 판): 요청문을 실제 AI(Codex)에 보내 받은 설계로 카드·긴장선·편집·저장·되돌리기·끄기/켜기·단서 빼기·6단계 표시를 확인. 800px, 휴대폰 375px(1~9단계 가로 넘침 없음), 어두운 테마 확인. 이 설계로 AI가 컷을 다시 쓴 결과의 품질, 제미나이의 실제 답, 드라이브 동기화·백업 복원은 확인하지 않았다.

## 2026-12-16 랜덤·아이디어 구성기 결과 지우기 ([[MOD:wsclear]])
- 사용자 요청: 만든 줄거리·웹소설·컷별 글이 다시 열 때마다 떠서 불편하다. 글마다 「지우기」, 둘 이상이면 맨 위 「결과 모두 지우기」(wsDrop). 지운 자리에 「되돌리기」가 나오고 다음 글을 쓰거나 새로고침하면 사라진다.
- sfChain·idwChain에서 빼고 남은 글이 없으면 키를 지운다(wsKeep). 지운 글이 콘티 구성기의 「다른 글쓰기 결과 가져오기」(contiSrc)에 남아 있으면 그것도 지운다. 글 보관함(mangaTexts)의 글은 지우지 않는다(보관함에 삭제가 따로 있다).
- 바꾸는 중에 앞 글을 지워도 나중에 온 결과만 남고 지운 글은 살아나지 않는다. 바꾸다 실패한 칸은 앞 글과 함께 지운다.
- 아이디어 구성기 「구성안 지우기」(id-drop): ideaRec.plan·put과 window.__idPlan을 비워 다음 글쓰기는 아이디어만으로 한다. 「AI로 잇기」「연관짓기」 결과에도 「지우기」(aiResult의 canDrop).
- 확인: jsdom(지우기·되돌리기·새로고침·늦은 답·보관함 유지·구성안), 브라우저 800px·375px. 실제 제미나이 응답으로는 시험하지 않았다.

## 2026-12-16 단편 만화 작업을 두 단계로 ([[MOD:onework]], [[CSS:onework]])
- 사용자 요청: 구성안이 토큰만 먹는 것 같고 무슨 기능인지 모르겠다 → 이 페이지에서 **구성안·웹소설·자동 장면 잇기를 뺐다. 다시 넣지 않는다.** 구성안은 아이디어 구성기, 장면 잇기는 콘티 구성기 5단계에 그대로 있다. 예전 흐름은 AI 6번·보낸 글자 약 14,800자(구성안 17%, 웹소설 11%, 장면 잇기 47%)였고 지금은 2번이다.
- 화면: 아이디어 → 이야기 → 콘티 세 칸(details.ow-card). 아직 없는 칸은 숨기고 지금 할 칸만 편다. 눈에 띄는 단추(.ow-go)는 다음에 할 일 하나뿐. 「콘티까지 만들기」(ct-auto-comic)는 이야기가 없거나 아이디어가 바뀌었을 때만 이야기부터 쓴다. 두 단계로 돌 때 「여기까지만」은 이야기까지만 쓰고 멈춘다.
- 글을 고쳐도 뒤의 글을 지우지 않는다. 만든 때의 지문(from, made)과 비교해 「바뀌었어요」만 알린다(owStale). 이야기를 다시 쓰면 앞 글은 「이전 글로」 한 번(prev). 직접 고친 이야기를 새 아이디어로 덮을 때만 confirm.
- 저장: ctAutoComicDraft={v:2,idea,count,story,raw,from,prev,sid,made:{story,count},undo}. 옛 {idea,count}도 읽는다. 콘티 본문은 contiSaved에만 있고 여기에는 sid만 둔다. 「비우기」는 undo에 한 벌 남긴다.
- 콘티 요청(owBoardPrompt, owSchema): 장면과 한 화 연출 설계 칸을 먼저, 컷을 나중에 쓰게 한다. 설계 칸 설명은 ydPrompt와 같은 ydFields(). shot 값 목록을 알려 주고 ws·wide·mcu 같은 다른 이름도 알아듣는다(owShot). who는 화면에 보이는 사람만. 컷 수가 달라도 4~24컷이면 받고 알린다. 끊긴 JSON은 저장하지 않는다.
- owToBoard: scenes가 없거나 범위가 이상하면 장소·시간이 바뀌는 곳에서 나눈다. 등장인물 페이지에 있는 이름은 그 설정을 쓴다. board.dir은 owWith로 판을 잠깐 바꿔 끼워 ydRule/ydParse를 그대로 쓴다(동기 함수만). 쓸 만한 값이 없으면 dir을 넣지 않는다.
- autoWriting={v:2,idea,plan:'',plot,novel:''}. v:2는 이야기 칸의 글이 곧 줄거리라 ctAutoSources가 줄거리를 다시 보내지 않는다. 옛 단편은 예전대로 읽는다. flowScenes는 장면 이름(name)이 있으면 넘긴다.
- ideaRec의 session 인자는 이제 쓰는 곳이 없다(아이디어 구성기만 남음).
- 확인: jsdom(끝까지·여기까지만·고치기·다시 쓰기·새로고침·비우기·실패·11/13컷·옛 형식·이상한 범위·끊긴 답·콘티 구성기 1~9단계·판 섞임), 브라우저 800px·375px·어두운 테마. 요청문은 Codex로 단편 두 편(12컷·8컷)을 만들어 세 번 고쳤다: 한 컷은 멈춘 한 순간, 내레이션에 인물 이름·화면 동작 설명 금지(이름을 나중에 밝히는 이야기가 첫 컷에서 들통남), 절정 컷에는 그 대사만. 컷을 나누라고 시키면 내레이션이 늘고 절정에 대사가 몰려서 뺐다. 실제 제미나이 응답으로는 시험하지 않았다.

## 2026-12-16 PC 사본 GPT(Codex 로그인) 연결 고치기
- Codex 앱 업데이트를 따라 실행할 때마다 최신 실행 파일을 찾는다. 설치 파일을 못 찾았을 때와 구독 사용 한도에 닿았을 때 안내를 나눴다.
- 로컬 Codex는 저장한 모델을 우선하고, 새로 고를 때는 요금표에서 입력+출력 요금이 가장 낮은 모델을 쓴다. 요금을 아는 모델이 없으면 직접 고른다. 구독 호출은 캐시 입력을 포함해 집계하고 0원으로 표시한다.
- 확인은 Node와 인라인 스크립트 문법 검사, diff 검사, 가짜 모델 목록·토큰 알림·한도 오류·실행 파일 탐색으로 했다.
- 사용자: 제미나이는 앞으로 쓰기 어려울 것 같다(2026-12-16). 시험은 PC 사본의 GPT(Codex 로그인)로 한다. 이 연결은 127.0.0.1에서만 된다. 공개 사이트에서 GPT를 쓰려면 OpenAI API 키가 필요하다. 웹 검색·그림 분석은 아직 제미나이 API 전용이다.
- 모델 목록이 늦게 도착하면 단편 만화 작업의 단추가 잠긴 채 남았다 → refreshAiControls가 owPaint도 부른다. 컷이 많은 콘티를 위해 ask 제한 시간을 5분으로 늘렸다(모델 목록은 2분 그대로).
- 단편 콘티의 대사가 「이름: 문장」처럼 괄호째 와서 콘티 구성기가 말하는 사람을 못 찾았다 → 요청문 예시를 「지우: 안녕.」 꼴로 바꾸고 owLine이 바깥 괄호·따옴표를 벗긴다. 콘티 구성기의 콘티 쓰기는 lines를 따로 받아서 해당 없음.
- 실측(2026-12-16, 같은 12컷 콘티 요청, 보이는 모델 9개 모두 답함): 한 번에 13,505~16,504토큰. 이 가운데 약 8,000~11,600은 Codex가 매번 붙이는 기본 지시문이고 대부분 캐시다. 그래서 부담은 모델 단가와 호출 횟수가 정한다. 콘티 나누기는 가벼운 모델도 되지만 이야기 글은 Luna 둘이 앞뒤가 헷갈렸고 6.1 Terra가 단가에 견줘 가장 나았다(이야기 1편씩만 비교).
- 확인: 실제 Codex 로그인으로 단편 12컷(44초)·20컷(72초), 콘티 구성기 「원고 분석해 컷 배치」 20컷(6번 호출), 사용량 표. 한도 초과 안내와 Codex 미설치 안내는 가짜 응답으로만 확인했다.

## 2026-12-16 배경 탐색기 v0.5 (개발 브랜치)
독립 페이지 background-finder/에 OpenFreeMap, 고도·건물 시야 추정, 사진 방향 분석과 선택형 CLIP 추가. 실제 검증·한계는 background-finder/DEVELOPMENT.md 참조. 운영 배포 전.
한국 검색 보정. 장면별 권역과 수계명, 교량 위치 및 평행 구간 판정, 실제 사진 로딩을 검증했다. 세부 결과는 background-finder/DEVELOPMENT.md 마지막 절 참조.
일본 검색 권역과 능선·철길 시야 판정 보완. 한국 공개 사진 부족 시 지명·좌표와 외부 지도 연결. background-finder/ROADVIEW.md와 DEVELOPMENT.md 참고.
전 세계 도시·마을 지명 검색 및 장면별 6권역 표본 비교, 상하 시야각 판정 추가. 검증 기록은 background-finder/DEVELOPMENT.md 참고.
2026-12-16 배경 탐색기 Google 스트리트 뷰 전용 화면. 설정은 background-finder/ROADVIEW.md 참고. 운영 키는 저장소에 포함하지 않음.

## 2026-12-25 · 3D 점토 머리, 시트 얼굴 씌우기 삭제, 인물 색
- 3D 머리를 `assets/3d/head/clay_head.glb`(12,000면, 451KB, 표정 키 12개, 회색 점토)로 바꿨다. 만든 곳은 `blender_trial/shape/site_head.py`. 예전 `mannequin.glb`는 되돌릴 때를 위해 남겼다(`D3_HEAD_URL`). 이 머리는 머리카락 없이 쓴다(`bald`, 사용자: 머리카락·채색 필요 없음). 모자·후드·헬멧·안경은 그대로.
- **삭제(다시 넣지 않는다, 사용자 요청)**: 캐릭터 시트 얼굴을 3D 머리에 씌우기(d3FaceTex 등)와 「3D 얼굴 맞추기」「얼굴 맞추기」 화면. 시트 그림과 저장값 `ch.serial.ff`·`ffoff`는 지우지 않고 읽지만 않는다.
- 인물 색은 `PC_COLS`(12색) 한 표에서 나온다: 저장 색(`B.imageActorColors`, 예전 값 유지) → 3D에 칠하는 또렷한 색 → 한글 이름 → GPT 요청문 이름. `d3Tint`가 윗옷·아래옷·얼굴을 그 색의 진하기로 칠하고 GPT 입체 블록도 같은 색을 쓴다. 2단계 인물 카드 「3D 색」에서 바꾸며, 다른 인물이 쓰는 색이면 서로 바뀐다. 색 지정이 없는 구도 도감에서 둘 이상이면 순서대로 칠한다.
- 피부 재질만 부드러운 그늘(`soft`)이다. 옷·배경은 전처럼 3단 그늘.
