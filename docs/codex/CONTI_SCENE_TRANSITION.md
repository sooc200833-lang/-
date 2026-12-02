# 고덱스(Codex) 인수인계 — 콘티 구성기 「장면 전환 잇기」 개선

작성: 2026-12-02 (Claude). 이 문서만 읽고 이어서 일할 수 있게 적었다. 코드 줄 번호는 자주 바뀌니 **함수 이름으로 검색**한다(`grep -n "함수이름" dictionary_step_7_5_fast_gemini.html`).
사용자는 코드를 읽지 않는다. 설명은 한국어로 짧게, 결과 위주로 한다.

## Codex에게 줄 첫 문장 (복사해서 쓴다)
> `D:\조롱이\docs\codex\CONTI_SCENE_TRANSITION.md`를 읽고 「4. 기획안」의 A~E를 순서대로 구현해 줘. 먼저 `CLAUDE.md`와 이 문서의 「5. 지킬 것」을 읽는다. 커밋·push는 내가 말할 때만 한다.

## 0. 이미 끝난 것 (다시 하지 않는다)
- **완성 콘티 내려받기에서 첫 컷 위(도입) 말풍선·여백이 잘리던 문제 — 고쳤다.** `fxEdgePad()`(새 함수)가 첫·마지막 컷의 풍선을 미리 그려 보고 삐져나온 만큼 그림 맨 위·맨 아래 여백을 늘린다. `spRender`(파트로 나눠 만들기)와 `buildStrip`(한 장 잇기)에 적용, 캐시 열쇠에 `'pad2'`를 넣어 예전 결과를 버린다. 확인법은 「6. 시험 방법」 3번.
  - 아직 안 한 것: 컷과 컷 **사이**에서 풍선이 이웃 컷 그림 위로 겹치는 것은 일부러 그대로다(편집 화면과 같은 그림).

## 1. 먼저 읽을 것
| 무엇 | 어디 |
|---|---|
| 작업 규칙 | `CLAUDE.md` (사전 본문만 고침 · 문법 검사 · 커밋은 요청 때만 · 모델 이름 박지 않기) |
| 작업 기록 | `NOTES.md` — 통째로 읽지 말고 검색: `완성 콘티 파트로 나눠 만들기`(442행쯤), `컷 간격 전체`(476행쯤), `장면 고정`(633·666행쯤), `3D 배경`, `D3_PACK`(맨 끝쪽) |
| 연출 색인 데이터 | `dictionary_step_7_5_fast_gemini.html`의 `// [[DATA:ctfx]]`, `CONTI_FX_GROUPS`, `CONTI_FX` — 「전환」 그룹 5개: `establish`(설정 숏) `scene-hop`(장면 건너뛰기) `match`(매치컷) `cross`(교차 편집) `bridge`(대사 다리). 각 항목에 `seq`(컷 명세 목록)가 있다. 형식 설명은 데이터 위 주석 |
| 연출 색인 화면 | `[[MOD:ctfx]]`, `CF_GDESC`('전환' 그룹 설명), `ctfx-root` |
| 장면 정보 | `B.scenes`(계획) · `B.flow.scenes`(AI가 나눈 장면) → `flowScenes()`, `sceneList()`, `sceneOfCut(n)`, `bandsFromScenes()`. 장면 객체: `{a,b,place,who,sum,role,tr,sig,ed,lay}` |
| 넘어오는 방식 | `FLOW_TR=['시작','장소 이동','시간 경과','회상','회상 끝','시점 바뀜','교차 편집','이어짐']` (`flowParseScenes`가 AI 답에서 채움) |
| 흐름 점검 | `flowRules()`(AI 없이 4가지: 장소·인물·시선·리듬), `flowPrompt()`/`flowCheck()`(AI), `flowApplyAI()`/`flowFixAll()`(고치기), `flowDecorate()`(컷 위 「⚠ 끊김」 표시), `FLOW_KIND`, `FLOW_WIDE` |
| 컷 넣기 | `insertCuts(specs,opts)` / `window.__ctInsertCuts` — spec: `{k,ang,scr,line,who,wp,focus,flash,silent,hook,dyn,nar,narPos,gap,size,use,s3}` (색인 `seq`와 같은 모양) · `aiAddCuts()`+`ADDQ`(「장면 전환」 AI 컷 추가) |
| 간격(웹툰) | `GAPPX={0:8,1:60,2:140,3:260}`, `fxGap0(c,prev)`(장면이 바뀌면 200, 아니면 60), `fxGap`(`B.gk` 배율), `pageMap`/`pageDecorate`(웹툰 쪽 간격 해석), 컷 편집의 「앞 컷과 간격」 `.ct-gap` |
| 나레이션 | `narSet(c,{nar,pos})`, `NAR_POS`, 컷 `c.nar`·`c.narPos`(top/bottom/between) — 「사이 자막」은 앞 컷과의 사이에 놓인다 |
| 3D 배경 | `d3SetOf(o)`(컷마다 장소글로 자동 판별), `D3_SET_RX`, `D3_SETS`, `D3_PACK`(제작툴 배경 100개 `s001~s100`), `d3Mood`(밤·비·눈), 컷 편집 `.ct-set`, 컷 `c.set` |
| 완성 콘티 내려받기 | `spPlan`/`spRender`/`spRun`/`spZip`, `buildStrip`, `fxEdgePad`, `bubDrawAll`/`bubLayout` |

## 2. 현재 동작 진단 (코드를 읽고 판단한 것 — 시험은 안 했다. 시작 전에 3번 항목으로 먼저 확인)
1. **`장면.tr`(넘어오는 방식)은 화면 표시에만 쓰인다.** `grep -n "x\.tr"`로 보면 장면 막대의 `title`, 장면 머리글의 `cut` 클래스와 `<em>` 라벨뿐이다. 장소 이동·시간 경과·회상 같은 값이 컷 구성·간격·나레이션·3D 배경에 **영향을 주지 않는다.**
2. **연출 색인 「전환」 5가지는 설명 글일 뿐 자동으로 쓰이지 않는다.** 색인 화면에서 사람이 「콘티에 넣기」로 넣어야 한다. 장면 경계에서 어떤 기법을 쓸지 고르는 코드가 없다.
3. **`flowRules`의 장면 전환 점검은 「장면 첫 컷이 넓은 컷(FLOW_WIDE)이 아니면 ⚠」 한 줄뿐이다.** 고치는 법이 글(`fix`)이고, 실제 컷 명세(`seq`)를 만들어 주지 않아 사용자가 AI 고치기(`flowApplyAI`, 토큰 소비)를 거쳐야 한다.
4. **간격이 `장면이 바뀌면 200`으로 고정**이다(`fxGap0`). 시간 경과(길게)·이어짐(짧게)·회상(테두리로 구분) 같은 차이가 없다. `c.gap`을 컷마다 손으로 정해야 한다.
5. **장면 안 배경 연속성을 보장하는 곳이 없어 보인다(확인 필요).** `d3SetOf(o)`는 컷마다 `place`/`scr`/`ptx` 글로 정한다. 장면 첫 컷은 장소를 말하고 이후 컷은 안 말하면 다른 세트(또는 없음)가 나올 수 있다. `D.bgOn`/`c.bga`(에셋 그림 배경)와의 관계도 같이 본다.
6. 나레이션 「사이 자막」(시간·장소 알림)은 `flowPrompt`가 「끊김이 아니다」로 인정하지만, **자동으로 만들어 넣어 주지는 않는다.**

## 3. 먼저 확인할 것 (30분 안쪽, 가설 검증)
- 시험 판을 만들어 장면 3개(장소 이동 · 시간 경과 · 회상)를 `B.flow.scenes`에 직접 넣고 6단계 화면에서 위 1~5가 맞는지 본다. 틀린 가설은 이 문서에서 고친다.
- `flowRules()`만(AI 없이) 호출했을 때 어떤 ⚠가 나오는지 목록으로 적어 둔다(개선 전 기준선).

## 4. 기획안 (AI 호출 없이 먼저, 토큰은 아낀다)
**목표:** 장면이 바뀌는 곳마다 「어디서 어떻게 넘어왔는지」가 독자에게 읽히게 한다. 사람이 연출 색인을 열어 고르지 않아도 기본값이 알맞게 깔리고, 마음에 안 들면 한 번에 바꾸거나 끈다.

### A. 전환 종류 → 연출 기법 표 (데이터)
`FLOW_TR` 값마다 기본 기법을 정한다(코드 상수 하나 `TR_FX`). 예:
| 넘어오는 방식 | 기본 기법(색인 id) | 간격(웹툰) | 첫 컷 | 사이 자막 |
|---|---|---|---|---|
| 시작 | `establish` | 보통 | 넓은 컷(ELS/LS) | 장소·시간 |
| 장소 이동 | `establish` (앞 장면이 문·뒷모습으로 닫히면 `scene-hop`) | 넓게(200) | 넓은 컷 | 장소 |
| 시간 경과 | 같은 장소면 빈 컷+조명 변화(`scene-hop`) | 아주 넓게 | 넓은 컷 | 「그날 밤」 같은 시간 글 |
| 회상 / 회상 끝 | 색인 「회상 들어가고 나오기」(`frame-back`) | 보통 | 회상 테두리(`c.flash`) | — |
| 시점 바뀜 | `match` 또는 새 인물 어깨 너머 | 보통 | 인물 컷 | 인물 이름 |
| 교차 편집 | `cross` | 좁게 | 번갈아 | — |
| 이어짐 | 없음(앞 장면과 한 호흡) | 좁게(60→8~60) | 그대로 | — |
색인 항목 id는 `CONTI_FX`에 실제로 있는지 `grep`으로 확인하고 없으면 가까운 것으로 바꾼다. 값은 사용자가 고칠 수 있게 한 곳(상수)에 모은다.

### B. 「규칙 점검」이 제안을 컷 명세로 돌려주기
- `flowRules()`의 장면 전환 결과에 `suggest:{fx:'establish', specs:[...]}`를 붙인다. `specs`는 색인 `seq`처럼 `insertCuts`가 받는 모양(`k`, `scr`, `who`, `silent`, `nar`, `narPos:'between'` …)이고, `scr`의 장소·시간 글은 **장면의 `place`·`sum`** 에서 채운다(AI 호출 없음).
- 컷 위 ⚠ 칸(`flowDecorate`/`flowOpen`)에 **「이대로 넣기」** 단추를 더한다 → `insertCuts(specs,{at:...})`. 이미 같은 컷이 있으면(장면 첫 컷이 이미 `els/ls/empty`) 제안하지 않는다.
- AI 점검(`flowCheck`)은 그대로 둔다. 규칙으로 못 거른 것만 AI가 본다.

### C. 간격과 사이 자막 기본값
- `fxGap0`에서 `sceneOfCut`의 `tr`를 보고 장면 시작 컷의 기본 간격을 A표대로 돌려준다(`c.gap`·`c.gpx`로 정한 값이 있으면 그대로 우선).
- 시간 경과·장소 이동의 첫 컷에 **사이 자막 후보**를 채운다(이미 `c.nar`가 있으면 건드리지 않음). `pageMap`/`pageDecorate`의 웹툰 간격 해석과 어긋나지 않게 같이 본다.

### D. 장면 단위 3D 배경·분위기 고정
- 장면 안에서 `c.set`이 비어 있는 컷은 **장면 첫 컷에서 판별한 세트**(`d3SetOf`)를 같이 쓴다. 첫 컷이 판별 실패면 `장면.place`로 한 번 더 판별한다. 컷이 직접 고른 `c.set`/`c.bga`는 우선.
- 분위기(`d3Mood` 밤·비·눈)도 장면 단위로 물려받는다(장면 `place`/`sum`에 낱말이 있으면 그 장면 전체).
- **하지 말 것:** AI에게 배경 키 100개를 보내지 않는다(토큰). 제작툴 배경 `D3_PACK`은 직접 고르기 전용이다. 「자동」을 새 장면까지 넓히는 일은 별개 작업(`D3_SET_RX`에 `D3_PACK` 이름·`bgScenes` 낱말 추가)이며 사용자가 따로 말할 때 한다.

### E. 안전장치
- 모든 자동 넣기는 **되돌리기**가 된다(`insertCuts`의 기존 되돌리기·`ct-undo` 사용 방식을 따른다).
- 설정 하나로 끈다(`localStorage` `ctTrAuto`, 기본 켬, 기존 `ctFlowAuto` 옆에). 끄면 예전 동작 그대로.
- 저장 데이터 호환: `B.flow`, `B.scenes`, 컷 필드(`gap`,`gpx`,`set`,`nar`)의 **이름·뜻을 바꾸지 않는다.** 새 필드는 접두어 `tr`로 추가하고 없어도 동작해야 한다.

### 완료 기준(사용자 눈에 보이는 것)
1. 장면 3개짜리 시험 판에서 「⚠ 장소」 칸에 「이대로 넣기」가 보이고, 누르면 알맞은 위치에 설정 숏 컷이 들어가며 되돌릴 수 있다.
2. 시간 경과 장면 앞 간격이 장소 이동보다 넓고, 이어짐은 좁다(8단계 완성 콘티 그림에서 확인).
3. 같은 장면 안 컷들이 같은 3D 배경 세트를 쓴다(장소를 안 쓴 컷 포함). 직접 고른 컷은 그대로.
4. AI 키 없이 1~3이 동작하고 `aiAsk` 호출 수는 늘지 않는다(개발자 콘솔에서 `fetch`를 세어 확인).
5. 인라인 `<script>` 문법 검사 통과, 콘솔 오류 없음.

## 5. 지킬 것 (CLAUDE.md + 이번 세션에서 사용자가 정한 것)
- 고치는 파일은 `dictionary_step_7_5_fast_gemini.html`(+ 기록 `NOTES.md` 끝에 날짜와 덧붙이기). 로비·실험 페이지·사본은 건드리지 않는다.
- 섹션 id·localStorage 키는 바꾸지 않는다. 데이터 배열 위치와 `[[MOD:...]]` 표지를 유지한다.
- **콘티 6단계는 3D 전용이다.** 선그림·시트 합성 편집을 되살리지 않는다(사용자 결정).
- 모델 이름을 코드에 박지 않는다. 비싼 최신 모델을 추천·기본값·자동 선택하지 않는다(`NOTES.md` 「요금 원칙」).
- **토큰을 적게 쓴다**(사용자 요청). 규칙 기반을 먼저, AI는 필요한 곳에만. 요청 글에 목록을 길게 싣지 않는다.
- 작업 전 `git pull`(다른 대화가 올린 변경을 덮어쓴 적이 있다). 커밋·push는 사용자가 「올려줘」라고 할 때만, 변경 파일만 `git add`(`assets/3d/` 등 다른 작업 파일은 올리지 않는다).
- 이 PC는 메모리가 8GB라 jsdom 시험이 죽을 수 있다 → 브라우저 미리보기로 시험한다.
- 문법 검사(본문을 고칠 때마다):
```sh
node -e "const h=require('fs').readFileSync(process.argv[1],'utf8');[...h.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].forEach((m,i)=>{try{new (require('vm').Script)(m[1])}catch(e){console.log(i,e.message);process.exitCode=1}})" dictionary_step_7_5_fast_gemini.html
```
- 한 번에 큰 치환을 하지 않는다. 앵커(바꿀 글)가 파일에 **정확히 한 번** 있는지 확인하고 고친다. 큰 파일(3MB)이라 통째로 읽지 않는다.

## 6. 시험 방법 (브라우저 미리보기)
1. 서버: `.claude/launch.json`의 `dictionary`(포트 8123)를 `preview_start`로 켠다(없거나 경로가 옛것이면 `node serve.js D:/조롱이 8123` 같은 정적 서버).
2. 판 만들기: `http://localhost:8123/dictionary_step_7_5_fast_gemini.html#conti` → 「새로 하기」를 누른 뒤 콘솔에서
   `window.__ctInsertCuts([{k:'ms',scr:'교실에서 소녀가 말한다',line:'A: 안녕'},{k:'ls',scr:'다음 날 아침 운동장'}])` (필요하면 `.ct-stb`로 6단계 열기).
   장면 정보는 `localStorage.contiBoard`의 `flow.scenes`를 고쳐 다시 불러오면 만들 수 있다(저장 후 새로고침).
3. 완성 콘티 내려받기 확인(말풍선 잘림): 컷의 `bp`(풍선 자리 %)를 `[{x:20,y:-45}]`처럼 컷 위로 올려 저장 → 새로고침 → 8단계 「완성 콘티 만들기」. 내려받기를 가로채려면 콘솔에서
   `const caps=[]; const oc=URL.createObjectURL.bind(URL); URL.createObjectURL=b=>{ if(b&&b.size>5000) caps.push(b); return oc(b); }; HTMLAnchorElement.prototype.click=function(){ if(this.download) return; return Element.prototype.click.call(this); };`
   를 먼저 실행하고, 뒤에 `caps`의 PNG를 이미지로 띄워 첫 컷 위 풍선이 통째로 보이는지 본다.
4. 시험이 끝나면 `localStorage.removeItem('contiBoard')`로 시험 판을 지운다.

## 7. 열린 질문 (사용자에게 물을 것)
- 「이어짐」 장면 사이 간격을 얼마나 좁게 할지(웹툰에서 한 호흡으로 읽히는 정도).
- 시간 경과 자막 문구를 AI 없이 만들 때 쓸 기본 문구 목록(예: 「그날 밤」「다음 날」「몇 년 뒤」)을 사용자가 정할지.
- 3D 배경 자동 판별(`D3_SET_RX`)에 제작툴 배경 100개를 포함할지(토큰은 늘지 않지만 판별이 바뀐다).
