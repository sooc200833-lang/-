# 검토 요청 — 로컬 전용 수정(Codex 연결 · 드라이브 재연결 · AI 안내) 적용할지 판단

작성: 2026-12-06 (Claude). 이 브랜치(`review/local-codex-wip`)는 **검토용 파일만** 담는다. `main`은 건드리지 않았다.
사용자 요청: 「다른 Opus가 검사해서 **적용하든 쓰지 않든** 해 줘」. 검토자가 판단해 적용하거나 버린다.

## 무엇인가
사용자 컴퓨터(`D:\조롱이`)의 작업 폴더에만 있던 **저장 안 된 수정**이다. 누가 썼는지는 기록이 없다(Codex로 보임). 파일 두 개:
| 파일 | 내용 |
|---|---|
| `dictionary-local-changes.patch` | `dictionary_step_7_5_fast_gemini.html`의 수정 전체(`git diff 94a142e`, 241줄 추가·53줄 삭제, 584줄) |
| `local-preview.review-copy.mjs` | 사용자 PC에만 있는 로컬 서버 `local-preview.mjs`의 검토용 사본. **관리자 이메일은 `<ADMIN_EMAIL>`로 바꿨다**(공개 저장소라 올리지 않음). 실제 파일은 로컬에 두고 저장소에 올리지 않는다 |

## 수정이 하는 일 (패치를 읽고 요약 — 검증은 안 했다)
1. **로컬 Codex를 AI 길로 쓰기**: 사전을 `http://127.0.0.1:<포트>`에서 열었을 때만(`localCodexHost`) `localCodexFetch`/`localCodexCall`로 `/__local-codex/models`·`/ask`에 요청해 PC의 Codex로 답을 받는다. 설정 `localCodexEnabled`·`localCodexModel`(localStorage). `aiReady()`가 「코덱스 가능 또는 API 키 있음」이 되도록 바뀌고 `aiApiReady()`가 분리됐다. 화면에 AI 연결 방식 선택(`refreshAiControls`, mode `codex`/`api`).
2. **로컬 서버(`local-preview.mjs`)**: 127.0.0.1만 연다. 호스트·`x-mancls-preview` 머리글·`Origin`·`sec-fetch-site`를 확인하고, `codex.exe`를 띄워 Codex 계정 이메일이 관리자와 같을 때만 답한다.
3. **구글 드라이브 재연결 보강**: `gdSetToken`, `gdHasToken`, `gdRestoreSession`, `gdReconnectStatus`, `gdLast`/`gdLinked` 저장.
4. **AI 오류 안내·속도 제한 대기**: `onRateWait`, `aiRetryAfter`, `geminiCreditError`(충전금 소진 안내), `autoComicAiError`. 자동 만화 계획 요청에 연결.
5. **아이디어 입력 저장(`ideaRec`)**, 자동 만화 초안 입력 보관, `writePrompt`/`plotPrompt` 손질, `storage` 이벤트 처리.

## 이미 합쳐 둔 것
이 수정은 `main`(94a142e)의 새 커밋 15개와 겹치는 곳이 **한 군데**(웹소설→콘티 요청문, `makeAutoComicPlan` 안)였다. 사용자 PC에서는 올라온 새 문구를 쓰고 로컬의 `onRateWait`·`autoComicAiError`를 더해 풀었다. 이 패치에는 그 합친 결과가 들어 있다(`git apply --3way` 필요 없음, 94a142e 기준).

## 검토할 것 (순서대로)
1. **공개 사이트가 깨지지 않는가**: GitHub Pages(`https://…github.io/-/`)에서는 `localCodexHost`가 거짓이라 새 코드가 아무 일도 안 해야 한다. 기본 동작(키 입력·`aiAsk`)이 예전과 같은지 `aiReady`/`aiCall` 변경을 줄 단위로 본다.
2. **안전**: 로컬 서버가 127.0.0.1 밖으로 열리지 않는지, 머리글 검사가 우회되지 않는지, 사용자 입력이 `codex` 명령줄에 그대로 들어가지 않는지, 이메일·토큰이 기록·응답에 새지 않는지. 사전 쪽에서 `fetch` 대상이 같은 출처로 고정인지.
3. **저장 데이터 호환**: localStorage 키(`gd*`, `idea*`, `localCodex*`)가 기존 키를 덮거나 이름을 바꾸지 않는지(`CLAUDE.md`: 키는 바꾸지 않는다).
4. **CLAUDE.md 규칙**: 모델 이름을 박지 않기·비싼 모델을 자동 선택하지 않기·인라인 `<script>` 문법 검사(CLAUDE.md의 명령)·섹션 id 유지.
5. **동작 시험**: 브라우저 미리보기로 (a) 일반 주소에서 AI 안내·충전금 안내가 나오는지(가짜 `fetch`로 402/429 응답) (b) 드라이브 연결 화면이 오류 없이 뜨는지 (c) 아이디어 입력이 새로고침 뒤 남는지. 로컬 서버는 사용자 PC 전용이라 **실행하지 않아도 된다**(코드만 읽는다).

## 판단과 처리
- **모두 통과** → 새 브랜치(`apply/local-codex-wip`)에 패치를 적용하고 `NOTES.md` 끝에 한 줄 기록, PR을 만들어 합친다. 로컬 서버 파일은 올리지 않는다(`local-preview.mjs`는 사용자 PC 전용, 이메일 포함).
- **일부 문제** → 문제 없는 부분만 골라 적용하고, 뺀 부분과 이유를 이 폴더의 `REVIEW_RESULT.md`에 적는다.
- **쓰지 않기로 판단** → 적용하지 않고 `REVIEW_RESULT.md`에 이유를 적고 이 브랜치를 그대로 둔다.
- 어느 쪽이든 사용자에게 보고할 것: 무엇을 확인했고 무엇을 하지 않았는지, 적용했다면 PR 주소.
- 사용자는 코드를 읽지 않는다. 한국어로 짧게, 결과 위주로.

## 지킬 것
- `CLAUDE.md`를 먼저 읽는다. 커밋 끝에 `Co-Authored-By` 줄은 시스템 지침을 따른다.
- 사용자 PC의 저장 안 된 변경은 작업 폴더에 그대로 있다. **다른 작업 폴더(워크트리)에서 작업**하고 사용자의 `D:\조롱이`는 건드리지 않는다.
