# 검토 결과 (2026-12-06, 독립 검토)

**판단: 일부 적용** — PR https://github.com/sooc200833-lang/-/pull/99 (`apply/local-codex-wip`)

## 적용한 것
- 로컬 Codex 연결(127.0.0.1에서만), AI 402·429 안내와 대기, 드라이브 토큰 유지·재연결 안내, 127.0.0.1 전용 일괄 그림 붙여넣기 칸, 아이디어 구성기·자동 만화의 오류 안내
- 손본 곳 한 군데: 키가 없을 때 공개 사이트 문구는 예전 그대로(「Codex」를 말하지 않음)

## 뺀 것과 이유
- 아이디어 구성안의 소재·초반·중반·후반을 「선택 사항」으로 바꾸는 수정(`picked`/`optional`, 「빼기」 버튼, `plotPrompt`·`writePrompt`의 `optionalDevices`)
- 브라우저 시험(가짜 AI 응답)에서 AI가 고른 추천이 구성안에 들어가지 않고 **엔딩·주인공만** 남았다. 「랜덤 구성기로 보내기」는 엔딩만, 자동 만화 구성안도 소재·클리셰 없이 만들어진다. NOTES.md의 구성안 설명(갈래별 첫 추천을 잇는다)과 다르고 사용자 결정 기록이 없다
- 원하면 그 부분만 `dictionary-local-changes.patch`에서 다시 꺼내 적용할 수 있다(해당 hunk: plotPrompt, ideaRec 안 picked 관련, ideaWriteBar, writePrompt)

## 확인한 것
- 패치가 94a142e에 깨끗이 적용됨. 이후 main이 fc538ce로 움직여 병합(충돌은 NOTES.md 끝 한 곳, 둘 다 유지). 인라인 스크립트 문법 검사 통과
- 공개 주소(127.0.0.1이 아닌 곳)에서 Codex 상자 숨김·`aiReady` 기존과 같음, 402 안내, 429 한 번 재시도 후 안내, 드라이브 「구글 다시 연결」 안내, 콘솔 오류 없음
- 새 localStorage 키 `localCodexEnabled`·`localCodexModel`, sessionStorage `gdDriveSession`만 추가. 기존 키 이름 변경·덮어쓰기 없음. 모델 이름 박지 않음(Codex 모델 목록은 로컬 서버가 줌, 제미나이 요금과 무관)
- 로컬 서버(코드만 읽음): 127.0.0.1만 열기, Host 정확히 비교(DNS 리바인딩 막음), 사용자 머리글 필수라 다른 사이트에서 호출 불가, 입력은 명령줄이 아닌 stdin JSON, 이메일은 응답·기록에 안 나감. 저장소에 넣지 않음

## 못 한 것
- 실제 구글 로그인·드라이브 동기화, 실제 Codex 호출(로컬 서버 실행 안 함), 실제 제미나이 호출
