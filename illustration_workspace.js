/* [[MOD:illustration-workspace]] */
(function () {
  'use strict';
  const root = document.getElementById('illustration-workspace');
  if (!root) return;
  const bridge = window.__illustrationConti;
  const key = 'illustrationWorkspace';
  const transparent = '알파 투명 PNG. 투명이 불가능하면 순백 #FFFFFF로 두고 질감·그림자·그라데이션 없이 출력한다.';
  const sectionFields = {
    characters: ['인물', ['characters']],
    action: ['장면·행동·분위기', ['scene','action','mood']],
    composition: ['구도·여백', ['composition','space']],
    setting: ['장소', ['setting']],
    light: ['조명·색', ['light']]
  };
  const sheetSections = ['characters'];
  const fillFields = {action:'행동·포즈·표정',composition:'카메라·구도·원근',setting:'장소·시대·날씨',light:'조명·팔레트',mood:'분위기·서사'};
  const variantAxes = {camera:['카메라','composition'],light:['빛','light'],emotion:['감정','action']};
  const fixes = {
    bubbles:['말풍선이 들어감','흰 말풍선과 테두리·꼬리를 지우고 그 자리는 배경만 자연스럽게 이어 주세요.'],
    text:['글자가 들어감','요청하지 않은 글자·효과음·라벨·워터마크를 지우고 그 아래 그림을 복원해 주세요.'],
    cells:['칸 수·배치가 다름','원래 요청의 칸 수, 행·열과 읽는 순서에 맞춰 주세요.'],
    ratio:['화면 비율이 다름','원래 요청의 화면 비율에 맞춰 주세요.'],
    character:['인물이 다름','첨부 시트의 얼굴·머리·의상·식별 특징을 원래 인물에 복원해 주세요.'],
    background:['배경이 남거나 투명하지 않음','인물과 소품은 보존하고 배경·바닥 그림자만 지워 알파 투명 PNG로 주세요.'],
    original:['기존 작품 인물과 닮음','닮은 얼굴·헤어·의상 특징을 독창적인 디자인으로 바꿔 주세요.'],
    depth:['원근이 평평함','원래 샷과 인물 배치를 지키면서 소실점과 겹침으로 전경·중경·후경의 깊이를 살려 주세요.']
  };
  const presets = {
    '완성 일러스트': {ratio:'3:4', finish:'완성 채색'},
    '웹툰 컷': {ratio:'4:3', webtoon:true},
    '표지': {ratio:'2:3', cover:true},
    '배경 원화': {ratio:'3:1', sections:['setting','light'], fixedRatio:true, noText:true, layout:() => bridge.backgroundRules()},
    '캐릭터 시트': {ratio:'3:2', sections:sheetSections, sheet:true, noText:true, alpha:true, layout:() => bridge.characterRules()},
    '표정 시트': {ratio:'3:2', sections:sheetSections, sheet:true, noText:true, alpha:true, layout:() => window.__ppFix.sheetPrompt('', '3x2', true)},
    '러프 콘티': {ratio:'4:3', finish:'연필 러프. 시선, 실루엣, 인물 배치와 공간의 깊이를 우선한다.'},
    '선화': {ratio:'4:3', finish:'흑백 선화. 닫힌 윤곽과 굵기 차이로 앞뒤를 구분하고 채색은 생략한다.'},
    '소품·스티커': {ratio:'1:1', sections:['action','light'], alpha:true, constraint:'독립된 소품 하나만 중앙에 배치한다. 바닥과 그림자는 그리지 않는다.'},
    '부분 수정': {ratio:'원본 유지', edit:true},
    '변형안': {ratio:'원본 유지', edit:true, multiple:true}
  };
  const roles = {
    base: ['편집 원본', '이 그림을 직접 편집하고 유지 조건을 지킨다.'],
    character: ['캐릭터·의상', '얼굴, 체형, 머리, 의상, 식별 특징을 참고한다.'],
    layout: ['구도·3D 콘티', '카메라, 화면 배치, 원근, 가려짐을 참고한다.'],
    pose: ['포즈·표정', '자세, 손 위치, 표정과 시선만 참고한다.'],
    sketch: ['러프·선화', '그림의 실루엣, 비례, 주요 선과 배치를 참고한다.'],
    background: ['장소·배경', '장소 구조, 문·창·가구의 위치와 재질을 참고한다.'],
    style: ['화풍·재질', '선, 채색, 질감과 표현 방식만 참고한다.'],
    color: ['색·조명', '팔레트, 광원 방향과 명암 대비만 참고한다.']
  };
  const groups = [
    ['장면과 인물', [
      ['scene','그리고 싶은 순간','비가 그친 골목에서 문 안쪽 소리를 듣고 멈춘 순간'],
      ['characters','캐릭터와 복장','한 인물당 한 줄. 예: 서윤 / 짙은 검정 코트 / 왼쪽 눈 아래 점'],
      ['action','행동·포즈·표정','발 위치, 손의 접촉점, 시선, 감정'],
      ['setting','장소·시대·날씨','장소 구조, 계절, 시간대, 소품'],
      ['mood','분위기·서사','보여 줄 단서, 숨길 정보, 대사의 감정']
    ]],
    ['화면 연출과 화풍', [
      ['composition','카메라·구도·원근','화면 좌우, 샷 크기, 앵글, 소실점, 가려짐'],
      ['space','여백·시선·만화 효과','제목 자리, 말풍선 자리, 집중선, 컷 간격'],
      ['style','화풍·매체·선·채색','펜선, 셀 채색, 수채, 스크린톤, 픽셀아트'],
      ['light','조명·팔레트','광원, 방향, 대비, 포인트 컬러'],
      ['finish','재질·묘사 밀도','천의 주름, 종이 결, 얼굴과 손에 디테일 집중']
    ]],
    ['수정과 출력 지시', [
      ['keep','꼭 유지할 것','캐릭터 외형, 카메라, 원본의 배경'],
      ['change','바꿀 것·변형 축','오른쪽 손에 든 컵만 종이봉투로 교체'],
      ['priority','가장 중요한 조건','첨부 1의 외형과 첨부 2의 구도를 최우선'],
      ['avoid','제외할 것','추가 인물, 로고, 테두리 등'],
      ['lettering','그림 안에 넣을 정확한 문구','대사를 제외한 간판, 제목 등'],
      ['sequence','컷·격자·여러 결과 구성','2행 3열 또는 각 컷 번호와 장면을 지정'],
      ['delivery','배경·출력 추가 조건','투명 배경, 인물만, 1080 × 1350 희망 등']
    ]]
  ];

  const fields = groups.flatMap(([, entries]) => entries);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const options = (choices, selected) => choices.map(([id, name]) =>
    '<option value="'+esc(id)+'"'+(id === selected ? ' selected' : '')+'>'+esc(name)+'</option>').join('');
  function read(storageKey, fallback) {
    try { return JSON.parse(localStorage.getItem(storageKey)) ?? fallback; }
    catch { return fallback; }
  }
  const saved = read(key, {});
  let draft = {mode:'완성 일러스트', ratio:'3:4', title:'', fields:{}, refs:[], results:[], ...saved};
  if (!Object.hasOwn(presets,draft.mode)) draft.mode = '완성 일러스트';
  let source = null;
  let catalogRefs = [];
  let catalogPeople = [];
  let catalogWorks = [];
  const checkedPeople = new Set();
  let busy = false;
  let promptEdited = false;
  let aiDirections = {scene:'',ids:[]};
  let variantChoices = null;
  let layerTarget = null;
  let autoUndo = null;
  let layerNote = null;
  const layerOpen = new Set();
  const layerHead = '방금 만든(또는 첨부한) 이 그림을 바탕으로 편집해 주세요. 새로 그리지 말고 그 그림을 고치세요.\n';
  const layerKeep = '캔버스 크기, 카메라, 위치, 크기는 원래 그림과 똑같이 유지하세요. 테두리, 글자, 말풍선 없이 한 장으로 반환하세요.';
  const ratios = ['1:1','2:3','3:4','4:5','9:16','3:2','4:3','16:9','2:1','3:1','원본 유지','자유'];
  const styles = [
    ...(bridge.sheetStyles?.() || []),
    ['웹툰 셀 채색','정돈된 펜선, 두 단계 셀 그림자, 단순한 색면'],
    ['연필 러프','거친 연필선, 큰 명암 덩어리, 실루엣 중심'],
    ['흑백 만화','굵고 가는 펜선, 흰색 여백, 해칭과 스크린톤'],
    ['수채 삽화','얇은 수채층, 물 번짐과 종이 결, 부드러운 경계'],
    ['과슈','불투명한 색면, 무광 안료와 마른 붓 결'],
    ['판화','제한된 잉크 색, 깎아낸 듯한 선, 거친 인쇄 결'],
    ['픽셀아트','제한 팔레트, 계단형 윤곽, 안티앨리어싱 없는 픽셀 경계'],
    ['반실사','자연스러운 인체 비례, 부드러운 명암 전이, 절제된 붓 결']
  ];
  root.innerHTML = `
    <header class="illustration-heading">
      <h2>AI 일러스트 작업실</h2>
      <label>작업 이름<input id="il-title" maxlength="100" placeholder="예: 비가 그친 골목"></label>
      <button type="button" class="chip" data-il="reset">새 작업</button>
    </header>
    <div class="illustration-columns">
      <div class="illustration-brief">
        <section class="illustration-auto" aria-labelledby="il-auto-title">
          <h3 id="il-auto-title">AI에게 맡기기</h3>
          <p class="small">처음이면 여기부터. 무엇을 그릴지 한 줄만 쓰고 누르면 AI가 그림 종류·인물·배경·연출·첨부를 골라 아래 칸과 요청문을 채워요. 확인한 뒤 「그림 요청 보내기」만 누르면 돼요.</p>
          <textarea id="il-auto-text" rows="2" aria-label="그릴 그림 한 줄" placeholder="예: 하윤이 비 오는 제과점 앞에서 우산을 접는 장면 / 12번 컷을 완성 그림으로 / 톡, 톡 표지"></textarea>
          <div class="illustration-actions"><button type="button" class="chip ct-go" data-il="ai-auto">AI에게 맡기기</button>
          <button type="button" class="chip" data-il="undo-auto" hidden>맡기기 전으로</button></div>
          <p class="small" data-ai-connection hidden>AI 연결에서 사용할 모델을 설정하세요.</p>
          <p class="small" id="il-auto-status" role="status"></p>
        </section>
        <div class="illustration-pair">
          <label>그림 종류<select id="il-mode">${options(Object.keys(presets).map(name => [name, name]), draft.mode)}</select></label>
          <label>화면 비율<select id="il-ratio">${options(ratios.map(name => [name, name]), draft.ratio)}</select></label>
        </div>
        <div class="illustration-actions">
          <select id="il-cut" aria-label="콘티 컷"></select><button type="button" class="chip" data-il="cut">컷 가져오기</button>
          <button type="button" class="chip" data-il="layout" hidden>3D·포즈 그림 추가</button>
        </div>
        <p id="il-source" class="small"></p>
        <details id="il-site"><summary>사이트 자료에서 고르기</summary>
          <div class="illustration-site">
            <fieldset><legend>인물</legend>
              <label>이름 검색<input id="il-people-query" type="search" placeholder="등장인물 보관함·현재 콘티"></label>
              <div id="il-people" class="il-person-list"></div>
              <label class="il-choice"><input id="il-with-sheets" type="checkbox" checked>고른 인물의 시트도 첨부</label>
              <button type="button" class="chip" data-il="people">고른 인물 넣기</button>
            </fieldset>
            <fieldset><legend>보관된 참고 그림</legend>
              <div class="illustration-actions"><select id="il-library" aria-label="저장된 참고 그림"></select>
              <button type="button" class="chip" data-il="library">첨부에 추가</button></div>
            </fieldset>
            <fieldset><legend>연출 카드</legend>
              <label>자세·구도·만화 효과·대사 연출 검색<input id="il-direction-query" type="search" placeholder="예: 로우앵글, 말풍선, 침묵"></label>
              <div class="illustration-actions"><select id="il-direction" aria-label="연출 카드"></select>
              <button type="button" class="chip" data-il="direction">연출 넣기</button>
              <button type="button" class="chip" data-il="ai-directions">AI 연출 추천</button></div>
              <p class="small" data-ai-connection hidden>AI 연결에서 사용할 모델을 설정하세요.</p>
              <p id="il-direction-preview" class="small"></p>
            </fieldset>
            <fieldset><legend>작품에서 표지 시작</legend>
              <div class="illustration-actions"><select id="il-work" aria-label="단편·장편 작품"></select>
              <button type="button" class="chip" data-il="work">표지 빈 칸 채우기</button></div>
            </fieldset>
            <fieldset><legend>화풍</legend>
              <div class="illustration-actions"><select id="il-style" aria-label="화풍 프리셋">${options([['','화풍 프리셋'],...styles.map(([name,description]) => [description,name])],'')}</select>
              <button type="button" class="chip" data-il="style">화풍 지시 추가</button></div>
            </fieldset>
            <p id="il-site-status" class="small" role="status"></p>
          </div>
        </details>
        ${groups.map(([name, entries], index) => `<details data-brief-group="${index}" ${index === 0 ? 'open' : ''}><summary>${name}</summary>
          ${index === 0 ? '<div class="illustration-actions"><button type="button" class="chip" data-il="ai-fill">한 줄로 채우기</button><button type="button" class="chip" data-il="undo-fill" hidden>채우기 되돌리기</button></div><p class="small" data-ai-connection hidden>AI 연결에서 사용할 모델을 설정하세요.</p><p class="small" id="il-fill-status" role="status"></p>' : ''}
          <div class="illustration-fields">${entries.map(([id, label, example]) =>
            `<label>${label}<textarea rows="${id === 'scene' ? 3 : 2}" data-field="${id}" placeholder="${esc(example)}"></textarea></label>`).join('')}</div>
        </details>`).join('')}
      </div>
      <div class="illustration-output">
        <h3>첨부할 참고 그림</h3>
        <div class="illustration-actions"><select id="il-upload-role" aria-label="추가할 이미지의 역할">${options(Object.entries(roles).map(([id, [name]]) => [id, name]), 'style')}</select>
          <button type="button" class="chip" data-il="reference-file">그림 파일 추가</button>
          <input type="file" id="il-reference-file" accept="image/png,image/jpeg,image/webp" multiple hidden>
          <button type="button" class="chip" data-il="compose3d">3D 인형으로 구도 만들기</button></div>
        <p class="small">3D 인형을 놓고 끌어서 자리·방향·카메라를 맞추고, 「이 인물 자세 자세히 고치기」로 팔·다리·머리 관절을 고친 뒤 「작업실에 구도 그림으로 넣기」를 누르면 구도 그림으로 첨부돼요.</p>
        <div id="il-references"></div>
        <label class="illustration-prompt">그림 요청문<textarea id="il-prompt" rows="12" spellcheck="false"></textarea></label>
        <p id="il-prompt-check" class="small" role="status"></p>
        <div class="illustration-actions">
          <button type="button" class="chip" data-il="regenerate" hidden>입력 내용으로 다시 조합</button>
          <button type="button" class="chip" data-il="copy">복사</button>
          <button type="button" class="chip ct-go" data-il="send">그림 요청 보내기</button>
        </div>
        <p id="il-status" class="small" role="status" aria-live="polite"></p>
        <details><summary>변형 3안</summary>
          <div class="illustration-actions"><select id="il-variant-axis" aria-label="바꿀 요소">${options(Object.entries(variantAxes).map(([id,[name]])=>[id,name]),'camera')}</select>
          <button type="button" class="chip" data-il="ai-variants">변형 3안 만들기</button></div>
          <p class="small" data-ai-connection hidden>AI 연결에서 사용할 모델을 설정하세요.</p>
          <p class="small" id="il-variant-status" role="status"></p>
          <ol id="il-variants" hidden></ol>
        </details>
      </div>
    </div>
    <div class="illustration-results">
      <h3>받은 일러스트</h3>
      <details><summary>같은 대화용 고침 요청</summary>
        <div class="illustration-site">
          <fieldset><legend>그림에서 틀린 것</legend>${Object.entries(fixes).map(([id,[name]]) =>
            '<label class="il-choice"><input type="checkbox" data-fix="'+id+'">'+name+'</label>').join('')}</fieldset>
          <label>고침 요청문<textarea id="il-fix-prompt" readonly rows="4"></textarea></label>
          <div><button type="button" class="chip" data-il="copy-fix">고침 요청문 복사</button></div>
          <p class="small" id="il-fix-status" role="status"></p>
        </div>
      </details>
      <button type="button" class="chip" data-il="result-file">받은 그림 올리기</button>
      <input type="file" id="il-result-file" accept="image/png,image/jpeg,image/webp" multiple hidden>
      <input type="file" id="il-layer-file" accept="image/png,image/jpeg,image/webp" hidden>
      <div id="il-results"></div>
    </div>`;

  const $ = selector => root.querySelector(selector);
  const art = () => window.__ppArt;
  const message = text => {
    $('#il-status').textContent = text;
  };
  const siteMessage = text => { $('#il-site-status').textContent = text; };
  const uid = () => 'il-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  function save() {
    if (window.__stale) return;
    try { localStorage.setItem(key, JSON.stringify(draft)); }
    catch { message('이 브라우저에 작업을 저장하지 못했어요. 그림과 요청문을 따로 보관하세요.'); }
  }
  const field = id => (draft.fields[id] || '').trim();
  const cleanLines = text => String(text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const mood = () => field('mood').split(/(?:^|\n)대사의 감정만 참고\s*:/)[0].trim();
  const inImageText = () => presets[draft.mode].noText ? '' : field('lettering');
  const includesSection = (preset, name) => !preset.sections || preset.sections.includes(name);
  function summaryPart(text) {
    const first = cleanLines(text)[0] || '';
    const snippet = first.replace(/^(?:background|location|setting|장소|배경)(?:\s*\([^)]*\))*\s*[:：]\s*/i, '')
      .split(/\s+\/\s+/)[0].trim().replace(/[.!?。]+$/, '');
    const chars = Array.from(snippet);
    return chars.length > 40 ? chars.slice(0,39).join('').trimEnd()+'…' : snippet;
  }
  function compactPerspective(text) {
    return text.replace(/^PERSPECTIVE & DEPTH[^\r\n]*(?:\r?\n[ \t]*-[^\r\n]*)*/gm, block => {
      const lines = cleanLines(block);
      return lines.length <= 3 ? lines.join('\n') :
        [lines[0], lines[1], lines.slice(2).map(line => line.replace(/^-\s*/, '')).join(' ')].join('\n');
    });
  }
  function makePrompt() {
    const preset = presets[draft.mode];
    const use = name => includesSection(preset, name);
    const characters = use('characters') ? cleanLines(field('characters')) : [];
    const scene = use('action') ? field('scene') : '';
    const action = use('action') ? field('action') : '';
    const atmosphere = use('action') ? mood() : '';
    const setting = use('setting') ? field('setting') : '';
    const space = use('composition') ? field('space') : '';
    const subject = characters.map(summaryPart).filter(Boolean).join(', ');
    const summary = [summaryPart(subject), summaryPart(scene || action || (use('action') ? draft.title : '')),
      summaryPart(setting), summaryPart(atmosphere)].filter(Boolean);
    const lines = ['그릴 그림: '+draft.mode+(summary.length ? ' · '+summary.join(' / ') : '')+'.'];
    const section = (title, ...values) => {
      const content = values.flatMap(cleanLines);
      if (content.length) lines.push('['+title+']', ...content);
    };
    const note = (id, label) => field(id) ? label+': '+field(id) : '';
    section('첨부 사용법과 우선순위',
      ...draft.refs.map((ref, i) => {
        const [name, rule] = roles[ref.role];
        return '참조-'+String(i+1).padStart(2,'0')+' ('+name+') → '+ref.name+' / '+rule;
      }),
      draft.refs.length ? '겹치면 우선순위: 편집 원본 > 캐릭터 > 구도 > 포즈 > 러프·선화 > 배경 > 화풍 > 색.' : '',
      draft.refs.length > 5 ? '참고 그림 묶음 안에서도 각 그림 위의 참조 번호를 기준으로 사용한다.' : '',
      note('priority','최우선 조건'));
    if (use('characters')) section('인물 고정 요소', ...characters,
      'ORIGINAL characters only. 기존 만화·애니메이션·웹툰 인물과 닮지 않게 그린다.');
    section('장면·행동·표정', scene, action, atmosphere);
    const composition = use('composition') ? compactPerspective(field('composition')) : '';
    section('카메라·구도·원근', composition, space,
      preset.webtoon && !/말풍선/.test(composition+' '+space) ?
        '후편집용 말풍선이 필요하면 빈 자리 1개를 화면 위쪽에 확보하고 얼굴을 피한다.' : '',
      preset.cover && !/제목[^\n]*\d+\s*%/.test(space+' '+composition) ?
        '제목용으로 화면 상단 20%를 비우고 인물과 겹치지 않게 한다.' :
        preset.cover ? '제목 여백과 인물이 겹치지 않게 한다.' : '');
    section('장소·조명·색', setting, use('light') ? field('light') : '');
    section('화풍·마감', field('style'), preset.finish || '', field('finish'));
    const lettering = inImageText();
    section('반드시 / 피할 것',
      note('keep','반드시 유지'), note('change','바꿀 부분'), note('avoid','피할 것'), preset.constraint || '',
      preset.edit ? '편집 원본에서 바꿀 요소 한 가지만 수정하고, 그 밖의 구성·인물·조명 등은 원본 그대로 유지한다.' : '',
      lettering ? '그림 속 글자는 다음 문구만 그대로 넣는다: '+lettering : '그림 속 글자·효과음·라벨을 넣지 않는다.',
      '대사 글자, 말풍선, 컷 테두리, 워터마크를 넣지 않는다.');
    section('출력', '화면 비율: '+(preset.fixedRatio ? preset.ratio : draft.ratio || preset.ratio),
      preset.multiple ? '변형 여러 장. 각 변형을 별도 이미지로 출력한다.' : '이미지 한 장.',
      preset.layout ? preset.layout() : '',
      preset.alpha ? transparent : '', field('sequence'), field('delivery'));
    return cleanLines(lines.join('\n')).join('\n');
  }
  function checkPrompt(prompt) {
    const preset = presets[draft.mode];
    const warnings = [];
    const omitted = Object.entries(sectionFields)
      .filter(([name, [, ids]]) => !includesSection(preset, name) && ids.some(id => id === 'mood' ? mood() : field(id)))
      .map(([, [label]]) => label);
    if (omitted.length) warnings.push('이 종류에서는 요청문에 안 넣는 칸: '+omitted.join(', ')+'.');
    if ((preset.sheet || preset.fixedRatio) && draft.refs.some(ref => ref.role === 'layout')) {
      warnings.push('구도·3D 콘티 첨부가 이 종류의 기본 구도와 충돌할 수 있어요.');
    }
    if (draft.refs.length >= 6) warnings.push('첨부 6장 이상은 5장으로 묶어 보내요.');
    if (!draft.refs.length && Array.from(prompt).length > 1800) warnings.push('첨부 없이 1800자 초과. 요청문을 복사해 붙여 넣으세요.');
    else if (!draft.refs.length && encodeURIComponent(prompt.toWellFormed?.() ?? prompt).length > 1800) warnings.push('주소 길이 한도를 넘겨 복사로 전달해요.');
    if (preset.sheet && !field('characters')) warnings.push('시트에 그릴 인물의 생김새를 적어 주세요.');
    if (preset.edit && !draft.refs.some(ref => ref.role === 'base')) warnings.push('편집 원본을 첨부해 주세요.');
    if (preset.edit && !field('change')) warnings.push('바꿀 요소 한 가지를 적어 주세요.');
    const wantsText = /(?:제목|간판|문구|글자|텍스트|레터링)[^\n.]{0,25}(?:넣|써|쓰|적|표시|인쇄|새겨)|(?:넣|써|쓰|적|표시|인쇄|새겨)[^\n.]{0,16}(?:문구|글자|텍스트|레터링)/;
    const activeFields = Object.entries(sectionFields).filter(([name]) => includesSection(preset,name)).flatMap(([, [, ids]]) => ids);
    const needsLettering = !preset.noText && [...activeFields,'style','finish','keep','change','sequence','delivery']
      .some(id => cleanLines(field(id)).some(line => wantsText.test(line) && !/금지|넣지|쓰지|적지|빼|제외|비워|여백/.test(line)));
    if (!field('lettering') && needsLettering) warnings.push('그림 속 글자 지시가 있어요. 정확한 문구를 글자 칸에 적어 주세요.');
    if (preset.noText && field('lettering')) warnings.push('이 그림 종류는 글자 없이 출력해요.');
    return warnings.length ? '점검 · '+warnings.join(' ') : '점검 · 확인할 항목 없음';
  }
  function renderPrompt() {
    if (!promptEdited) $('#il-prompt').value = makePrompt();
    $('#il-prompt-check').textContent = checkPrompt($('#il-prompt').value);
    $('#il-ratio').disabled = Boolean(presets[draft.mode].fixedRatio);
    if (presets[draft.mode].fixedRatio) $('#il-ratio').value = presets[draft.mode].ratio;
    $('[data-il=regenerate]').hidden = !promptEdited;
    $('[data-il=undo-fill]').hidden = !draft.fillUndo?.some(item => draft.fields[item.id] === item.value);
    renderVariants();
  }
  function renderVariants() {
    const axis = $('#il-variant-axis');
    const excluded = Object.entries(variantAxes).filter(([, [, category]]) =>
      !includesSection(presets[draft.mode],category)).map(([id]) => id);
    for (const option of axis.options) option.disabled = excluded.includes(option.value);
    if (axis.selectedOptions[0]?.disabled) axis.value = [...axis.options].find(option => !option.disabled)?.value || '';
    const list = $('#il-variants');
    const active = variantChoices && variantChoices.base === $('#il-prompt').value.trim() &&
      variantChoices.axis === $('#il-variant-axis').value;
    list.hidden = !active;
    list.innerHTML = active ? variantChoices.values.map((entry,index) => '<li>'+esc(entry)+
      ' <button class="chip" type="button" data-il="use-variant" data-index="'+index+'">이 안 적용</button></li>').join('') : '';
  }
  let aiRecheck = 0;
  function renderAiAvailability() {
    const ready = Boolean(bridge.aiReady?.());
    root.querySelectorAll('[data-ai-connection]').forEach(note => { note.hidden = ready; });
    root.querySelectorAll('[data-il^="ai-"]').forEach(button => { button.disabled = !ready || busy; });
    clearTimeout(aiRecheck);
    if (!ready && location.hash === '#illustration') aiRecheck = setTimeout(renderAiAvailability, 2000);
  }
  function renderFix() {
    const ids = [...root.querySelectorAll('[data-fix]:checked')].map(input => input.dataset.fix);
    const reuse = [
      !ids.includes('depth') && '카메라 구도',
      !ids.includes('cells') && '칸 배치',
      !ids.some(id => id === 'original' || id === 'character') && '인물 디자인'
    ].filter(Boolean);
    const lines = ids.map(id => fixes[id][1]);
    $('#il-fix-prompt').value = lines.length ? ['방금 만든 그림에서 아래 항목만 고쳐 주세요.',...lines,
      reuse.length ? reuse.join('·')+'과 그 밖의 요소는 기존 그림 그대로 유지해 주세요.' : '그 밖의 요소는 기존 그림 그대로 유지해 주세요.'].join('\n') : '';
    $('#il-fix-status').textContent = '';
  }
  function loadInputs() {
    $('#il-title').value = draft.title;
    $('#il-mode').value = draft.mode;
    $('#il-ratio').value = draft.ratio;
    root.querySelectorAll('[data-field]').forEach(input => { input.value = draft.fields[input.dataset.field] || ''; });
    renderPrompt();
    renderDirections();
  }
  const personKey = name => name.trim().normalize('NFC').toLocaleLowerCase('ko');
  const oneLine = value => typeof value === 'string' ? value.replace(/\s+/g,' ').trim() : '';
  const limit = (text, max) => text.length > max ? text.slice(0,max-1).trimEnd()+'…' : text;
  function personLine(person) {
    return [oneLine(person.name),oneLine(person.look)].filter(Boolean).join(' / ');
  }
  function renderPeople() {
    const q = personKey($('#il-people-query').value);
    const people = catalogPeople.filter(person => !q || personKey(person.name).includes(q));
    $('#il-people').innerHTML = people.length ? people.map(person =>
      '<label class="il-choice"><input type="checkbox" data-person="'+esc(person.key)+'"'+(checkedPeople.has(person.key)?' checked':'')+'><span>'+
      esc(person.name)+' <span class="small">'+esc(person.sources.join(' · ')+(person.refs.length ? ' · 시트 '+person.refs.length+'장' : ''))+'</span></span></label>'
    ).join('') : '<p class="small">일치하는 인물이 없어요.</p>';
  }
  const commonDirectionWords = new Set('순간 장면 모습 하는 있는 되는 없는 것 것을 것이 같은 이런 그런 어떤 여기 저기 이를 그때 이때 이제 때마다 곳에서'.split(' '));
  function directionWords(text) {
    return [...new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])].filter(word =>
      word.length >= 2 && !commonDirectionWords.has(word) &&
      !/^(?:순간|장면|모습)(?:에|에서|을|이|의|은|도|만|마다|이면|이라면)$/.test(word));
  }
  const directions = [
    ...(typeof POSE_REF === 'undefined' ? [] : POSE_REF).map(card => ({
      id:'pose/'+card.id, name:card.name, kind:'자세·구도', field:'composition',
      text:card.tip || card.desc, search:[card.kind,card.pose,card.desc,card.use,card.ex]
    })),
    ...(window.__cutDict?.list || []).map(card => ({
      id:'cut/'+card.id, name:card.name, kind:'한 칸 연출', field:'space',
      text:card.fx, search:[card.aka,card.when,...(card.ex || [])]
    })),
    ...(window.__dlgfx?.list() || []).map(card => ({
      id:'dialogue/'+card.id, name:card.title, kind:'대사 연출', field:'space',
      text:window.__dlgfx.promptLine(card.id), search:[card.goal,card.direction,card.example]
    }))
  ].map(card => {
    const line = limit(card.id.startsWith('dialogue/') && card.text ?
      oneLine(card.text) : card.name+' · '+oneLine(card.text),160);
    return {...card,line,titleWords:directionWords(card.name),bodyWords:directionWords([line,...card.search].join(' '))};
  });
  function directionMatch(word, candidates) {
    if (candidates.includes(word)) return 5;
    if (!/^[가-힣]{2,}$/.test(word)) return 0;
    if (word.length >= 3 && candidates.some(candidate => candidate.startsWith(word.slice(0,3)))) return 3;
    return candidates.some(candidate => candidate.startsWith(word.slice(0,2))) ? 1 : 0;
  }
  function rankDirections(scene) {
    const words = directionWords(scene);
    return directions.map(card => ({
      card,score:words.reduce((score,word) => score+
        Math.max(3*directionMatch(word,card.titleWords),directionMatch(word,card.bodyWords)),0)
    })).filter(item => item.score).sort((a,b) => b.score-a.score).map(item => item.card);
  }
  function recommendDirections(scene) {
    const ranked = rankDirections(scene);
    const bestByKind = new Map();
    for (const card of ranked) if (!bestByKind.has(card.kind)) bestByKind.set(card.kind,card.id);
    const picked = new Set(bestByKind.values());
    for (const card of ranked) {
      if (picked.size >= 5) break;
      picked.add(card.id);
    }
    return ranked.filter(card => picked.has(card.id));
  }
  function renderDirections() {
    const select = $('#il-direction');
    const query = oneLine($('#il-direction-query').value).toLowerCase();
    const scene = field('scene').toLowerCase();
    const words = [...new Set(query.split(/[^\p{L}\p{N}]+/u).filter(Boolean))];
    const hits = words.length ? directions.map(card => {
      const title = (card.kind+' '+card.name).toLowerCase();
      const body = [card.line,...card.search].join(' ').toLowerCase();
      const matches = words.filter(word => title.includes(word) || body.includes(word));
      const score = matches.reduce((sum,word) => sum+(title.includes(word)?4:1)*word.length,0);
      return {card,score:matches.length !== words.length ? 0 : score};
    }).filter(item => item.score).sort((a,b) => b.score-a.score).map(item => item.card) : [];
    const aiCards = aiDirections.scene === field('scene') ? aiDirections.ids.map(id => directions.find(card => card.id === id)).filter(Boolean) : [];
    const shown = (query ? hits : scene ? recommendDirections(scene) : directions).filter(card => !aiCards.includes(card));
    const selected = select.value;
    select.innerHTML = options([['',shown.length || aiCards.length ? '연출 카드 선택' : '일치하는 연출 없음']],selected)+
      (aiCards.length ? '<optgroup label="AI 추천">'+options(aiCards.map(card => [card.id,card.kind+' · '+card.name]),selected)+'</optgroup>' : '')+
      options(shown.map(card => [card.id,card.kind+' · '+card.name]),selected);
    showDirection();
  }
  function showDirection() {
    const card = directions.find(item => item.id === $('#il-direction').value);
    $('#il-direction-preview').textContent = card?.line || '';
  }
  function refreshPeople(sheets, profiles, stored) {
    const all = new Map();
    function add(person, origin, id) {
      const name = oneLine(person.name);
      if (!name) return;
      const key = personKey(name);
      const entry = all.get(key) || {name,key,look:'',refs:[],sources:[]};
      const refs = [{id,name:name+' 시트 ('+origin+')',role:'character'},
        ...Object.entries(sheets[name] || {}).map(([kind,sheetId]) => ({id:sheetId,name:name+' 시트 ('+kind+')',role:'character'}))];
      entry.look ||= oneLine(person.look) || oneLine(profiles[name]?.look);
      entry.sources.push(origin);
      for (const ref of refs) if (art()?.has(ref.id) && !entry.refs.some(existing => existing.id === ref.id)) entry.refs.push(ref);
      all.set(key,entry);
    }
    for (const person of bridge.people?.() || []) add(person,'현재 콘티',person.sheetArt);
    for (const person of stored) add({...person,look:person.kit?.sheet?.lookEn||person.kit?.sheet?.look||person.looktxt},'보관함',person.kit?.sheetArt);
    catalogPeople = [...all.values()];
    renderPeople();
  }
  function longRefs(project) {
    if (!project) return [];
    const prefix = oneLine(project.name) || '장편 작업';
    return [
      ...(project.cast || []).filter(person => person.art).map(person => ({id:person.art,name:prefix+' · '+(person.name||'인물'),role:'character'})),
      ...(project.extras || []).flatMap(person => (person.arts || []).flatMap((id,i) => id ? [{id,name:prefix+' · '+(person.name||'엑스트라')+' '+(i+1),role:'character'}] : [])),
      ...(project.eps || []).flatMap((episode,i) => (episode.scenes || []).filter(scene => scene.art).map(scene =>
        ({id:scene.art,name:prefix+' · '+(episode.title||i+1+'화')+' · '+(scene.place||'장면 배경'),role:'background'})))
    ];
  }
  function refreshWorks(current) {
    const projects = current && !current.gone ? [current] : [];
    const known = new Set(projects.map(project => project.id));
    for (const project of Object.values(read('seqWorks',{}))) {
      if (!project?.gone && project?.id && !known.has(project.id)) { projects.push(project); known.add(project.id); }
    }
    catalogWorks = (bridge.shortWorks?.() || []).map(work => ({...work,key:'short/'+work.id,kind:'단편'}));
    for (const project of projects) {
      const people = (project.cast || []).filter(person => person.name);
      const lead = people.find(person => /주인공|protagonist/i.test(person.role || '')) || people[0];
      catalogWorks.push({key:'long/'+(project.id||'current'),kind:'장편',name:project.name,
        logline:project.line?.logline||project.logline||project.idea||'',lead});
    }
    const select = $('#il-work');
    select.innerHTML = options([['',catalogWorks.length ? '단편·장편 작품 선택' : '저장된 단편·장편 없음'],
      ...catalogWorks.map(work => [work.key,work.kind+' · '+(work.name||'제목 없음')])],select.value);
  }
  function refreshCatalog() {
    const cutSelect = $('#il-cut');
    cutSelect.innerHTML = options([['','현재 콘티에서 컷 선택'],...bridge.list().map(c => [String(c.n),c.n+'번 · '+c.text.slice(0,55)])], cutSelect.value);
    const sheets = read('csIndex', {});
    const people = window.__castList?.() || [];
    const current = read('seqWork',null);
    refreshPeople(sheets,read('ppProf',{}),people);
    refreshWorks(current);
    renderDirections();
    catalogRefs = [];
    for (const [person, kinds] of Object.entries(sheets)) {
      for (const [kind,id] of Object.entries(kinds || {})) catalogRefs.push({id, name:person+' 시트 ('+kind+')', role:'character'});
    }
    for (const person of people) {
      if (person.kit?.sheetArt) catalogRefs.push({id:person.kit.sheetArt,name:person.name+' 캐릭터 시트',role:'character'});
    }
    for (const person of catalogPeople) catalogRefs.push(...person.refs);
    for (const item of (read('assetLib', {}).items || [])) {
      const id = [item.orig,item.cut,item.line].find(id => art()?.has(id));
      if (id) catalogRefs.push({id,name:item.name,role:item.kind === '배경' ? 'background' : 'style'});
    }
    catalogRefs.push(...(bridge.backgrounds?.() || []), ...longRefs(current));
    catalogRefs = catalogRefs.filter((ref,index,list) => art()?.has(ref.id) && list.findIndex(r => r.id === ref.id) === index);
    const library = $('#il-library');
    library.innerHTML = options([['', catalogRefs.length ? '시트·에셋에서 선택' : '저장된 시트·에셋 없음'],...catalogRefs.map(ref => [ref.id,ref.name])], library.value);
  }
  function renderImages() {
    $('#il-references').innerHTML = draft.refs.map((ref, i) => {
      const url = art()?.get(ref.id);
      return `<div class="illustration-ref">${url ? '<img alt="" src="'+esc(url)+'">' : '<span class="small">파일 없음</span>'}
        <div><span>${i+1}. ${esc(ref.name)}</span><select aria-label="${i+1}번 첨부 역할" data-role="${i}">${options(Object.entries(roles).map(([id,[name]]) => [id,name]),ref.role)}</select></div>
        <button class="chip" type="button" data-il="remove" data-index="${i}">빼기</button></div>`;
    }).join('');
    $('#il-results').innerHTML = draft.results.map(result => {
      const url = art()?.get(result.id);
      return `<figure class="illustration-result" data-result="${esc(result.id)}">${url ? '<img src="'+esc(url)+'" alt="'+esc(result.name)+'">' : '<p>파일을 찾을 수 없어요.</p>'}
        <figcaption>${esc(result.name)}</figcaption><div class="illustration-actions">
        ${url ? '<a class="chip" download="'+esc(result.file)+'" href="'+esc(url)+'">내려받기</a>' : ''}
        ${url ? '<button class="chip" data-il="use-ref" type="button">편집 원본으로</button><button class="chip" data-il="asset" type="button">에셋에 넣기</button>' : ''}
        ${url && source ? '<button class="chip" data-il="apply" type="button">현재 선택 컷에 적용</button>' : ''}
        <button class="chip" data-il="hide-result" type="button">목록에서 빼기</button>
        </div>${url ? layerSection(result) : ''}${result.prompt ? '<details><summary>그림을 받을 때의 요청문</summary><pre>'+esc(result.prompt)+'</pre></details>' : ''}</figure>`;
    }).join('');
    $('#il-source').textContent = source ? '현재 적용할 콘티 · '+source.cut.n+'번 컷' : '';
    $('[data-il=layout]').hidden = !source;
  }
  // 받은 그림 → 7단계처럼 GPT에 인물만(투명)·배경만을 다시 요청해 올리면 사이트가 선·색 층으로 나눠 PSD를 만든다
  function layerPlan(kind) {
    if (kind === '배경 원화') return {people:false, background:false, direct:true};
    if (presets[kind]?.sheet || kind === '소품·스티커') return {people:true, background:false};
    return {people:true, background:true};
  }
  function layerName(kind, part) {
    return part === 'background' ? '배경만' : kind === '소품·스티커' ? '소품만' : '인물만';
  }
  function layerAsk(kind, part) {
    if (part === 'background') return layerHead+'인물과 인물이 손에 들거나 몸에 걸친 소품만 지우고, 가려져 있던 공간을 주변 배경과 자연스럽게 이어지게 메운 컬러 배경으로 만드세요. 탁자·진열대·바닥 등에 놓인 물건과 가구는 그대로 남기세요. 사람의 흔적·그림자 윤곽·글자를 남기지 말고 원근·색·조명은 바꾸지 마세요.\n'+layerKeep;
    const subject = kind === '소품·스티커' ? '중앙의 소품' : '인물(손·발처럼 몸 일부만 보여도 포함)과 인물이 손에 들거나 몸에 걸친 소품';
    return layerHead+subject+'만 남기고, 배경·바닥·하늘·가구와 그 위에 놓인 물건은 모두 지운 알파 투명 PNG로 만드세요. 흰색이나 체크무늬로 채우지 말고 실제 투명으로 저장하세요. 자세·표정·옷·색은 바꾸지 마세요.\n'+layerKeep;
  }
  function layerSection(result) {
    const plan = layerPlan(result.kind), got = result.layers || {};
    const parts = ['people','background'].filter(part => plan[part]);
    const rows = parts.map(part => {
      const url = got[part] && art()?.get(got[part]), name = layerName(result.kind, part);
      return `<div class="il-layer-row">${url ? '<img alt="'+name+' 그림" src="'+esc(url)+'">' : ''}<b>${name}</b>
        <span class="small">${url ? '올림' : '아직 없음'}</span>
        <button class="chip" type="button" data-il="layer-copy" data-part="${part}">요청문 복사</button>
        <button class="chip" type="button" data-il="layer-up" data-part="${part}">${name} 그림 올리기</button>
        <textarea readonly rows="3" aria-label="${name} 요청문">${esc(layerAsk(result.kind, part))}</textarea></div>`;
    }).join('');
    const ready = plan.direct || !plan.background || parts.every(part => got[part] && art()?.has(got[part]));
    const note = plan.direct ? '인물이 없는 배경 그림이라 요청 없이 바로 배경 선·색으로 나눠요.'
      : !plan.background ? '원래 그림이 투명 배경이면 요청 없이 바로 나눌 수 있어요. 배경이 칠해져 있으면 아래 요청문으로 투명 PNG를 받아 올리세요.'
      : '이 그림을 받은 ChatGPT 대화에 아래 요청문을 하나씩 보내고, 받은 그림을 올리세요. 다른 대화라면 이 그림을 함께 첨부하세요.';
    const summary = plan.direct ? '' : ' · '+parts.map(part => layerName(result.kind, part)+(got[part] ? ' ✓' : ' –')).join(' · ');
    return `<details class="il-layers"${layerOpen.has(result.id) ? ' open' : ''}><summary>레이어 PSD로 나누기${summary}</summary>
      <p class="small">${note}</p>${rows}
      <div class="illustration-actions"><button class="chip" type="button" data-il="layer-psd" data-format="psd"${ready ? '' : ' disabled'}>PSD 받기</button>
      <button class="chip" type="button" data-il="layer-psd" data-format="zip"${ready ? '' : ' disabled'}>PNG ZIP 받기</button></div>
      <p class="small" role="status">${layerNote?.id === result.id ? esc(layerNote.text) : ''}</p></details>`;
  }
  function imageInfo(url) {
    return new Promise((resolve, reject) => {
      if (!url) return reject(Error('원래 그림 파일을 찾을 수 없어요.'));
      const image = new Image();
      image.onerror = () => reject(Error('그림을 열 수 없어요.'));
      image.onload = () => {
        const w = image.naturalWidth, h = image.naturalHeight, k = Math.min(1, 256/Math.max(w,h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w*k)); canvas.height = Math.max(1, Math.round(h*k));
        const g = canvas.getContext('2d');
        g.drawImage(image, 0, 0, canvas.width, canvas.height);
        const data = g.getImageData(0, 0, canvas.width, canvas.height).data;
        let clear = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] < 250) clear++;
        resolve({w, h, clear:clear/(data.length/4)});
      };
      image.src = url;
    });
  }
  async function storeImage(url) {
    const id = uid();
    await art().ready();
    await art().put(id, url, true);
    return id;
  }
  async function importCut(n) {
    if (!n) throw Error('가져올 컷을 선택하세요.');
    const selected = await bridge.get(n);
    const refs = [];
    for (const ref of selected.refs) {
      if (refs.some(item => art().get(item.id) === ref.u)) continue;
      const match = draft.refs.find(item => art().get(item.id) === ref.u);
      refs.push(match || {id:await storeImage(ref.u), name:ref.name, role:ref.role, fromCut:true});
    }
    source = selected;
    draft.mode = '웹툰 컷';
    draft.ratio = selected.ratio;
    const replacedFields = ['scene','composition','characters','setting','mood'];
    for (const id of replacedFields) draft.fields[id] = selected[id];
    if (draft.fillUndo) draft.fillUndo = draft.fillUndo.filter(item => !replacedFields.includes(item.id));
    draft.refs = draft.refs.filter(ref => !ref.fromCut && !refs.includes(ref)).concat(refs);
    $('#il-cut').value = String(n);
    save();
    loadInputs();
    renderImages();
    message(n+'번 컷을 가져왔어요. '+(promptEdited?'직접 편집한 요청문은 유지했어요.':'필요하면 3D·포즈 그림도 추가하세요.'));
  }
  function readImage(file) {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error('PNG, JPEG 또는 WebP 그림을 골라 주세요.');
    return new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(Error('파일을 읽지 못했어요.'));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(Error('파일을 그림으로 열 수 없어요.'));
        image.onload = () => resolve(reader.result);
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  function addReference(ref) {
    if (draft.refs.some(item => item.id === ref.id)) throw Error('이미 추가한 그림이에요.');
    draft.refs.push(ref);
  }
  async function work(action, report = message) {
    if (busy) return;
    busy = true;
    root.setAttribute('aria-busy','true');
    const controls = [...root.querySelectorAll('button,input,select,textarea')].filter(node => !node.disabled);
    controls.forEach(node => { node.disabled = true; });
    try { await action(); }
    catch (error) { report(error.message || '작업을 마치지 못했어요.'); }
    finally {
      controls.forEach(node => { node.disabled = false; });
      root.removeAttribute('aria-busy');
      busy = false;
      $('#il-ratio').disabled = Boolean(presets[draft.mode].fixedRatio);
      renderAiAvailability();
    }
  }
  function requirePrompt() {
    if (!draft.refs.length && !Object.values(draft.fields).some(value => value.trim())) throw Error('그릴 장면이나 참고 그림을 먼저 넣으세요.');
    if (draft.mode === '부분 수정' && (!draft.fields.change?.trim() || !draft.refs.some(ref => ref.role === 'base'))) {
      throw Error('부분 수정은 편집 원본과 바꿀 내용을 넣어 주세요.');
    }
  }
  function fillSlots() {
    const preset = presets[draft.mode];
    return Object.keys(fillFields).filter(id => !field(id) &&
      Object.entries(sectionFields).some(([name,[,ids]]) => includesSection(preset,name) && ids.includes(id)));
  }
  async function fillFromScene(report) {
    const scene = field('scene');
    if (!scene) return report('그리고 싶은 순간을 먼저 적어 주세요.');
    const slots = fillSlots();
    if (!slots.length) return report('이 그림 종류에서 채울 빈 칸이 없어요.');
    const preset = presets[draft.mode];
    const skipped = new Set(Object.entries(sectionFields).filter(([name]) => !includesSection(preset,name)).flatMap(([, [, ids]]) => ids));
    const input = Object.fromEntries(fields.filter(([id]) => id !== 'mood' && field(id) && !skipped.has(id))
      .map(([id]) => [id,limit(field(id),id === 'scene' ? 650 : 240)]));
    if (!skipped.has('mood') && mood()) input.mood = limit(mood(),240);
    const references = (window.__dictFind?.(scene,5) || []).slice(0,5).map(({e}) =>
      ({name:limit(oneLine(e?.n),45),note:limit(oneLine(e?.d),90)})).filter(entry => entry.name);
    report('빈 칸에 넣을 내용을 만드는 중…');
    const response = await bridge.ask('fill',{kind:draft.mode,input,references,fields:Object.fromEntries(slots.map(id => [id,fillFields[id]]))});
    const changes = fillSlots().filter(id => slots.includes(id)).flatMap(id => {
      const value = limit(oneLine(response[id]),90);
      return value ? [{id,value,previous:draft.fields[id]}] : [];
    });
    if (!changes.length) return report('채울 수 있는 제안이 없어요. 장면을 조금 더 구체적으로 적어 보세요.');
    for (const {id,value} of changes) draft.fields[id] = value;
    draft.fillUndo = changes;
    save(); loadInputs();
    report(changes.map(({id}) => fillFields[id]).join('·')+' 칸을 채웠어요.'+(promptEdited?' 직접 편집한 요청문은 유지했어요.':''));
  }
  // [AI에게 맡기기] 한 줄 요청 → AI가 사이트 후보(종류·인물·배경·연출·화풍·작품·컷)에서 고르고 빈 칸을 쓴다. 고른 이름은 후보와 똑같을 때만 쓴다
  async function autoPlan(report) {
    const request = oneLine($('#il-auto-text').value);
    if (!request) return report('무엇을 그릴지 한 줄로 적어 주세요.');
    const kinds = Object.keys(presets).filter(name => !presets[name].edit);
    const cuts = bridge.list();
    const cutList = /\d+\s*번|컷|콘티/.test(request) ? cuts.slice(0,120).map(c => c.n+'. '+limit(oneLine(c.text),40)) : [];
    const ranked = rankDirections(request);
    const candidates = ranked.filter((card,i) => ranked.findIndex(item => item.name === card.name) === i).slice(0,30);
    const places = catalogRefs.filter(ref => ref.role === 'background').slice(0,40);
    report('AI가 그림 계획을 짜는 중…');
    const plan = await bridge.ask('auto',{request:limit(request,400),kinds,ratios:ratios.filter(name => name !== '원본 유지'),
      people:catalogPeople.slice(0,40).map(person => person.name),places:places.map(ref => ref.name),cuts:cutList,
      works:catalogWorks.slice(0,20).map(entry => oneLine(entry.name)).filter(Boolean),
      directions:candidates.map(card => card.name),styles:styles.map(([name]) => name)});
    const text = value => typeof value === 'string' ? oneLine(value) : '';
    const list = value => (Array.isArray(value) ? value : []).map(text).filter(Boolean);
    const planFields = plan.fields && typeof plan.fields === 'object' ? plan.fields : {};
    autoUndo = {draft:JSON.parse(JSON.stringify({...draft,results:[]})),source,promptEdited};
    const kind = kinds.includes(text(plan.kind)) ? text(plan.kind) : '완성 일러스트';
    draft = {mode:kind,ratio:presets[kind].ratio,title:'',fields:{},refs:[],results:draft.results};
    source = null; promptEdited = false; variantChoices = null; aiDirections = {scene:'',ids:[]};
    $('#il-cut').value = '';
    const done = [];
    const cutNumber = Number(plan.cut);
    if (cutList.length && cutNumber && cuts.some(c => c.n === cutNumber)) {
      await importCut(cutNumber);
      let composed = false;
      try {
        const url = await bridge.layout(source);
        if (!draft.refs.some(ref => art().get(ref.id) === url)) {
          addReference({id:await storeImage(url),name:source.cut.n+'번 컷 구도',role:'layout',fromCut:true});
          composed = true;
        }
      } catch {}
      if (composed) message(cutNumber+'번 컷과 3D 구도 그림을 가져왔어요.');
      done.push(cutNumber+'번 컷'+(composed ? '·3D 구도' : ''));
    } else if (!presets[kind].fixedRatio && ratios.includes(text(plan.ratio)) && text(plan.ratio) !== '원본 유지') draft.ratio = text(plan.ratio);
    const preset = presets[draft.mode];
    const entry = !source && catalogWorks.find(item => oneLine(item.name) && oneLine(item.name) === text(plan.work));
    if (entry) {
      draft.title = limit(oneLine(entry.name),100);
      if (includesSection(preset,'action') && entry.logline) draft.fields.scene = limit(oneLine(entry.logline),260);
      if (includesSection(preset,'characters') && entry.lead && !field('characters')) draft.fields.characters = personLine(entry.lead);
      done.push('작품 '+oneLine(entry.name));
    }
    if (includesSection(preset,'characters')) {
      const lines = cleanLines(field('characters'));
      const known = new Set(lines.map(line => personKey(line.split(/\s*[/｜|:]\s*/)[0].replace(/^[-•]\s*/,''))));
      const chosen = catalogPeople.filter(person => list(plan.people).some(name => personKey(name) === person.key)).slice(0,4);
      let sheets = 0;
      for (const person of chosen) {
        if (!known.has(person.key)) { lines.push(personLine(person)); known.add(person.key); }
        const ref = person.refs[0];
        if (ref && !draft.refs.some(item => item.id === ref.id)) { addReference({...ref}); sheets++; }
      }
      for (const line of cleanLines(planFields.characters).slice(0,4)) {
        const name = personKey(line.split(/\s*[/｜|:]\s*/)[0].replace(/^[-•]\s*/,''));
        if (name && !known.has(name)) { lines.push(limit(oneLine(line),160)); known.add(name); }
      }
      if (lines.length) draft.fields.characters = lines.join('\n');
      if (chosen.length) done.push('인물 '+chosen.map(person => person.name).join('·')+(sheets ? '(시트 '+sheets+'장)' : ''));
    }
    const place = !source && includesSection(preset,'setting') && places.find(ref => ref.name === list(plan.places)[0]);
    if (place && !draft.refs.some(ref => ref.id === place.id)) { addReference({...place}); done.push('배경 그림'); }
    const written = ['scene','action','mood','setting','composition','light','space'].filter(id =>
      !field(id) && text(planFields[id]) && Object.entries(sectionFields).some(([name,[,ids]]) => ids.includes(id) && includesSection(preset,name)));
    for (const id of written) draft.fields[id] = limit(text(planFields[id]),120);
    let added = 0;
    for (const name of list(plan.directions).slice(0,3)) {
      const card = candidates.find(item => item.name === name);
      if (!card || !includesSection(preset,'composition')) continue;
      const lines = cleanLines(field(card.field));
      if (!lines.includes(card.line)) { draft.fields[card.field] = [...lines,card.line].join('\n'); added++; }
    }
    if (added) done.push('연출 '+added+'개');
    const style = styles.find(([name]) => name === text(plan.style));
    if (style) { draft.fields.style = [field('style'),style[1]].filter(Boolean).join('\n'); done.push('화풍 '+style[0]); }
    if (!draft.title) draft.title = limit(text(plan.title) || request,100);
    save(); loadInputs(); renderImages();
    $('[data-il=undo-auto]').hidden = false;
    const note = text(plan.note);
    report(['종류 '+draft.mode,'비율 '+(preset.fixedRatio ? preset.ratio : draft.ratio),...done].join(' · ')+
      '. 아래 칸과 요청문을 확인하고 「그림 요청 보내기」를 누르세요.'+(note ? ' AI 설명: '+limit(note,140) : ''));
  }
  async function askDirections(report) {
    const scene = field('scene');
    if (!scene) return report('그리고 싶은 순간을 먼저 적어 주세요.');
    const ranked = rankDirections(scene);
    const candidates = ranked.filter((card,i) => ranked.findIndex(item => item.name === card.name) === i).slice(0,30);
    if (!candidates.length) return report('장면과 맞는 후보가 없어요. 동작이나 장소를 조금 더 구체적으로 적어 보세요.');
    report('연출 후보를 고르는 중…');
    const response = await bridge.ask('directions',{scene:limit(scene,750),names:candidates.map(card => card.name)});
    const names = Array.isArray(response.names) ? response.names : [];
    const ids = [...new Set(names.map(name => candidates.find(card => card.name === oneLine(name))?.id).filter(Boolean))].slice(0,3);
    aiDirections = {scene,ids};
    renderDirections();
    report(ids.length ? 'AI가 고른 카드 '+ids.length+'개를 목록 맨 위에 표시했어요.' : '후보 목록과 일치하는 카드가 없어요.');
  }
  async function askVariants(report) {
    if (!promptEdited) requirePrompt();
    const base = $('#il-prompt').value.trim();
    const axis = $('#il-variant-axis').value;
    if (!base || !axis) return report('요청문과 바꿀 요소를 먼저 골라 주세요.');
    report('선택한 요소의 변형을 만드는 중…');
    const response = await bridge.ask('variants',{axis:variantAxes[axis][0],prompt:base});
    const values = [...new Set((Array.isArray(response.variants) ? response.variants : [])
      .map(value => limit(oneLine(value),105)).filter(Boolean))].slice(0,3);
    if (values.length !== 3) throw Error('서로 다른 변형 3안을 받지 못했어요. 다시 눌러 주세요.');
    variantChoices = {base,axis,values};
    renderVariants();
    report('한 안을 적용하면 선택한 요소의 수정 지시가 요청문 끝에 붙어요.');
  }
  root.addEventListener('input', event => {
    const input = event.target;
    if (input.id === 'il-people-query') return renderPeople();
    if (input.id === 'il-direction-query') return renderDirections();
    if (input.id === 'il-prompt') {
      promptEdited = true; draft.customPrompt = input.value; save(); renderPrompt(); return;
    }
    if (input.id === 'il-title') draft.title = input.value;
    else if (input.dataset.field) {
      draft.fields[input.dataset.field] = input.value;
      if (draft.fillUndo) draft.fillUndo = draft.fillUndo.filter(item => item.id !== input.dataset.field);
    }
    else return;
    save();
    renderPrompt();
    if (input.dataset.field === 'scene' && !$('#il-direction-query').value.trim()) renderDirections();
  });
  root.addEventListener('change', event => {
    const input = event.target;
    if (input.dataset.person != null) {
      if (input.checked) checkedPeople.add(input.dataset.person);
      else checkedPeople.delete(input.dataset.person);
      return;
    }
    if (input.id === 'il-direction') return showDirection();
    if (input.id === 'il-variant-axis') return renderVariants();
    if (input.dataset.fix != null) return renderFix();
    if (input.id === 'il-layer-file') {
      const file = input.files[0], target = layerTarget;
      input.value = ''; layerTarget = null;
      if (!file || !target) return;
      const report = text => { layerNote = {id:target.id, text}; renderImages(); };
      return work(async () => {
        const result = draft.results.find(item => item.id === target.id);
        if (!result) throw Error('그림을 목록에서 찾을 수 없어요.');
        const url = await readImage(file);
        const [info, base] = await Promise.all([imageInfo(url), imageInfo(art()?.get(result.id))]);
        if (Math.abs((info.w/info.h)/(base.w/base.h)-1) > .01) throw Error('원래 그림과 가로세로 비율이 달라요. 같은 비율로 다시 받아 주세요.');
        if (target.part === 'people' && info.clear < .02) throw Error(layerName(result.kind,'people')+' 그림에 투명한 곳이 없어요. 배경을 지운 투명 PNG로 다시 받아 주세요.');
        const old = result.layers?.[target.part];
        result.layers = {...result.layers, [target.part]:await storeImage(url)};
        if (old && old !== result.id) try { art().remove(old).catch(() => {}); } catch {}
        save();
        report(layerName(result.kind, target.part)+' 그림을 올렸어요.');
      }, report);
    }
    if (input.id === 'il-mode') {
      draft.mode = input.value; draft.ratio = presets[draft.mode].ratio; $('#il-ratio').value = draft.ratio;
    } else if (input.id === 'il-ratio') draft.ratio = input.value;
    else if (input.dataset.role != null) draft.refs[Number(input.dataset.role)].role = input.value;
    else if (input.matches('#il-reference-file,#il-result-file')) {
      const files = [...input.files];
      input.value = '';
      if (!files.length) return;
      const isResult = input.id === 'il-result-file';
      return work(async () => {
        let count = 0;
        const errors = [];
        for (const file of files) {
          try {
            const id = await storeImage(await readImage(file));
            if (isResult) draft.results.unshift({id, name:draft.title.trim() || file.name, file:file.name, kind:draft.mode, prompt:$('#il-prompt').value});
            else addReference({id,name:file.name,role:$('#il-upload-role').value});
            count++;
          } catch (error) { errors.push(file.name+' · '+error.message); }
        }
        message([count ? count+'장 저장했어요.' : '',...errors].filter(Boolean).join(' '));
        save(); renderImages(); renderPrompt();
      });
    } else return;
    save(); renderPrompt();
  });
  root.addEventListener('click', event => {
    const button = event.target.closest('button[data-il]');
    if (!button || busy) return;
    const action = button.dataset.il;
    if (action.endsWith('-file')) return $('#il-'+action).click();
    const assist = {
      'ai-auto':[autoPlan,'#il-auto-status'],
      'ai-fill':[fillFromScene,'#il-fill-status'],
      'ai-directions':[askDirections,'#il-site-status'],
      'ai-variants':[askVariants,'#il-variant-status']
    }[action];
    if (assist) {
      if (!bridge.aiReady?.()) return renderAiAvailability();
      const [run, selector] = assist;
      const report = text => { $(selector).textContent = text; };
      return work(() => run(report),report);
    }
    if (action === 'compose3d') {
      const opened = bridge.compose3d?.({ratio:draft.ratio, onAttach:(url, info) => work(async () => {
        const count = draft.refs.filter(ref => ref.role === 'layout').length;
        addReference({id:await storeImage(url), name:(oneLine(info?.name) || '3D 구도')+(count ? ' '+(count+1) : ''), role:'layout'});
        save(); renderImages(); renderPrompt();
        message('3D 구도 그림을 첨부했어요. 요청문에는 「구도·3D 콘티」로 들어가요.');
      })});
      if (!opened) message('3D 편집 창을 열지 못했어요. 열려 있는 3D 창을 닫고 다시 누르세요.');
      return;
    }
    if (action === 'undo-auto') {
      if (!autoUndo) return;
      draft = {...autoUndo.draft,results:draft.results};
      source = autoUndo.source; promptEdited = autoUndo.promptEdited; autoUndo = null;
      if (promptEdited && typeof draft.customPrompt === 'string') $('#il-prompt').value = draft.customPrompt;
      $('#il-cut').value = source ? String(source.cut.n) : '';
      save(); loadInputs(); renderImages();
      button.hidden = true;
      $('#il-auto-status').textContent = '맡기기 전 입력으로 되돌렸어요.';
      return;
    }
    if (action === 'undo-fill') {
      for (const {id,value,previous} of draft.fillUndo || []) {
        if (draft.fields[id] !== value) continue;
        if (previous == null) delete draft.fields[id];
        else draft.fields[id] = previous;
      }
      delete draft.fillUndo;
      save(); loadInputs();
      $('#il-fill-status').textContent = '자동으로 채운 내용을 되돌렸어요. 이후 직접 수정한 입력은 유지했어요.';
      return;
    }
    if (action === 'use-variant') {
      const box = $('#il-prompt');
      const choice = variantChoices?.values[Number(button.dataset.index)];
      if (!choice || variantChoices.base !== box.value.trim() || variantChoices.axis !== $('#il-variant-axis').value) return;
      const axis = variantAxes[variantChoices.axis][0];
      const prompt = variantChoices.base+'\n[선택한 변형 · '+axis+']\n'+axis+'만 다음과 같이 바꾼다: '+choice+'\n해당 요소의 지시만 이 내용으로 대체하고 다른 조건은 유지한다.';
      variantChoices = null;
      promptEdited = true;
      box.value = draft.customPrompt = prompt;
      save(); renderPrompt();
      $('#il-variant-status').textContent = '고른 변형을 요청문에 적용했어요.';
      return;
    }
    if (action === 'copy-fix') {
      const box = $('#il-fix-prompt'), status = $('#il-fix-status');
      if (!box.value) { status.textContent = '그림에서 고칠 항목을 체크하세요.'; return; }
      return work(async () => {
        try {
          await navigator.clipboard.writeText(box.value);
          status.textContent = '복사했어요. 그림을 받은 ChatGPT 대화에 붙여 넣으세요.';
        } catch {
          box.disabled = false; box.focus(); box.select();
          status.textContent = '자동 복사가 막혔어요. 선택한 고침 요청을 Ctrl+C로 복사하세요.';
        }
      });
    }
    const result = draft.results.find(item => item.id === button.closest('[data-result]')?.dataset.result);
    if (action === 'layer-up') {
      layerTarget = {id:result.id, part:button.dataset.part};
      layerOpen.add(result.id);
      return $('#il-layer-file').click();
    }
    if (action === 'layer-copy') {
      const box = button.closest('.il-layer-row').querySelector('textarea');
      const status = button.closest('.il-layers').querySelector('[role=status]');
      const note = text => { status.textContent = text; layerNote = {id:result.id, text}; };
      layerOpen.add(result.id);
      Promise.resolve().then(() => navigator.clipboard.writeText(box.value)).then(
        () => note(layerName(result.kind, button.dataset.part)+' 요청문을 복사했어요. 그림을 받은 ChatGPT 대화에 붙여 넣으세요.'),
        () => { box.focus(); box.select(); note('자동 복사가 막혔어요. 선택된 요청문을 Ctrl+C로 복사하세요.'); });
      return;
    }
    const layerReport = text => { layerNote = {id:result?.id, text}; renderImages(); };
    return work(async () => {
      if (action === 'cut') return importCut(Number($('#il-cut').value));
      if (action === 'reset') {
        if (!window.confirm('현재 입력과 첨부 목록을 비우고 새 작업을 시작할까요? 받은 그림은 목록에 남아요.')) return;
        draft = {mode:'완성 일러스트',ratio:'3:4',title:'',fields:{},refs:[],results:draft.results};
        source = null; promptEdited = false; variantChoices = null; aiDirections = {scene:'',ids:[]};
        $('#il-cut').value = ''; loadInputs();
        message('새 작업을 열었어요.');
      } else if (action === 'people') {
        const people = catalogPeople.filter(person => checkedPeople.has(person.key));
        if (!people.length) return siteMessage('넣을 인물을 체크하세요.');
        const lines = cleanLines(field('characters'));
        const known = new Set(lines.map(line => personKey(line.split(/\s*[/｜|:]\s*/)[0].replace(/^[-•]\s*/,''))));
        const refIds = new Set(draft.refs.map(ref => ref.id));
        let added = 0;
        let attached = 0;
        for (const person of people) {
          if (!known.has(person.key)) { lines.push(personLine(person)); known.add(person.key); added++; }
          if ($('#il-with-sheets').checked) for (const ref of person.refs) {
            if (refIds.has(ref.id)) continue;
            addReference({...ref}); refIds.add(ref.id); attached++;
          }
        }
        if (added) draft.fields.characters = lines.join('\n');
        checkedPeople.clear();
        renderPeople();
        loadInputs();
        siteMessage(added||attached ? '인물 '+added+'명, 시트 '+attached+'장 추가했어요.' : '고른 인물과 시트가 이미 들어 있어요.');
      } else if (action === 'direction') {
        const card = directions.find(item => item.id === $('#il-direction').value);
        if (!card) return siteMessage('추가할 연출 카드를 고르세요.');
        const lines = cleanLines(field(card.field));
        if (lines.includes(card.line)) return siteMessage('이미 넣은 연출이에요.');
        draft.fields[card.field] = [field(card.field),card.line].filter(Boolean).join('\n');
        loadInputs();
        siteMessage((card.field === 'composition' ? '카메라·구도·원근' : '여백·시선·만화 효과')+'에 추가했어요.');
      } else if (action === 'work') {
        const entry = catalogWorks.find(work => work.key === $('#il-work').value);
        if (!entry) return siteMessage('표지로 시작할 작품을 골라 주세요.');
        if (!draft.title.trim()) draft.title = limit(oneLine(entry.name),100);
        if (!field('scene')) draft.fields.scene = limit(oneLine(entry.logline),260);
        if (!field('characters') && entry.lead) draft.fields.characters = personLine(entry.lead);
        draft.mode = '표지';
        draft.ratio = presets[draft.mode].ratio;
        loadInputs();
        siteMessage('표지 종류를 골랐어요. 작품 정보는 비어 있던 칸에만 넣었어요.');
      } else if (action === 'style') {
        const value = $('#il-style').value;
        if (!value) return siteMessage('추가할 화풍을 선택하세요.');
        const lines = (draft.fields.style || '').split('\n').filter(Boolean);
        if (!lines.includes(value)) lines.push(value);
        draft.fields.style = lines.join('\n'); loadInputs();
        siteMessage('화풍 지시를 추가했어요.');
      } else if (action === 'hide-result') {
        if (!window.confirm('이 그림을 작업실 결과 목록에서 뺄까요?')) return;
        draft.results = draft.results.filter(item => item !== result);
      } else if (action === 'layout') {
        if (!source) throw Error('콘티 컷을 먼저 가져오세요.');
        const url = await bridge.layout(source);
        if (draft.refs.some(ref => art().get(ref.id) === url)) throw Error('이미 추가한 구도 그림이에요.');
        addReference({id:await storeImage(url),name:source.cut.n+'번 컷 구도',role:'layout',fromCut:true});
        message('콘티 구도 그림을 첨부했어요.');
      } else if (action === 'library') {
        const ref = catalogRefs.find(item => item.id === $('#il-library').value);
        if (!ref) return siteMessage('목록에서 그림을 골라 주세요.');
        if (draft.refs.some(item => item.id === ref.id)) return siteMessage('이미 첨부한 그림이에요.');
        addReference({...ref});
        siteMessage(ref.name+'을(를) 첨부했어요.');
      } else if (action === 'remove') draft.refs.splice(Number(button.dataset.index),1);
      else if (action === 'use-ref') {
        const existing = draft.refs.find(ref => ref.id === result.id);
        if (existing) existing.role = 'base';
        else addReference({id:result.id,name:result.name,role:'base'});
        draft.mode = '부분 수정'; draft.ratio = '원본 유지'; loadInputs();
        message('편집 원본을 추가했어요. ‘수정과 출력 지시’에서 바꿀 부분을 적으세요.');
        $('[data-brief-group="2"]').open = true;
      } else if (action === 'apply') {
        if (!source) throw Error('적용할 콘티 컷을 먼저 가져오세요.');
        if (source.cut.art === result.id) return message('이미 이 그림이 적용돼 있어요.');
        if (source.cut.art && !window.confirm(source.cut.n+'번 컷의 그림을 바꿀까요?')) return;
        if (!bridge.apply(source,result.id)) throw Error('콘티가 바뀌었어요. 적용할 컷을 다시 가져오세요.');
        return message(source.cut.n+'번 컷에 그림을 넣었어요.');
      } else if (action === 'asset') {
        const library = read('assetLib',{v:1,items:[]});
        if (library.items.some(item => item.orig === result.id)) return message('이미 에셋 모음에 있어요.');
        library.items.unshift({id:uid(),name:result.name,kind:result.kind === '배경 원화'?'배경':'기타',at:Date.now(),orig:result.id});
        localStorage.setItem('assetLib',JSON.stringify(library));
        refreshCatalog();
        return message('에셋 모음에 넣었어요.');
      } else if (action === 'layer-psd') {
        layerOpen.add(result.id);
        const plan = layerPlan(result.kind), got = result.layers || {};
        const ids = {original:result.id, people:got.people, background:got.background};
        if (plan.direct) { ids.people = null; ids.background = result.id; }
        else if (!plan.background) {
          ids.background = null;
          if (!ids.people) {
            if ((await imageInfo(art()?.get(result.id))).clear < .02) throw Error('원래 그림에 투명한 배경이 없어요. '+layerName(result.kind,'people')+' 요청문으로 투명 PNG를 받아 올려 주세요.');
            ids.people = result.id;
          }
        } else if (!ids.people || !ids.background) throw Error('인물만·배경만 그림을 모두 올려 주세요.');
        const psd = button.dataset.format === 'psd';
        const count = await bridge.layerFile({...ids, format:button.dataset.format, name:result.name});
        layerNote = {id:result.id, text:psd ? 'PSD 파일을 내려받았어요. 선·색 층 '+count+'개와 숨긴 원본 층이 들어 있어요.' : 'PNG ZIP 파일을 내려받았어요. 선·색 그림 '+count+'장과 원본 그림이 들어 있어요.'};
      } else if (action === 'regenerate') {
        if (!window.confirm('직접 편집한 요청문을 입력 항목으로 다시 조합할까요?')) return;
        promptEdited = false; delete draft.customPrompt;
      } else if (action === 'copy' || action === 'send') {
        if (!promptEdited) requirePrompt();
        const prompt = $('#il-prompt').value.trim();
        if (!prompt) throw Error('보낼 요청문을 먼저 적으세요.');
        if (action === 'copy') {
          try { await navigator.clipboard.writeText(prompt); return message('요청문을 복사했어요.'); }
          catch {
            const box = $('#il-prompt');
            box.disabled = false; box.focus(); box.select();
            return message('자동 복사를 사용할 수 없어요. 선택한 요청문을 Ctrl+C로 복사하세요.');
          }
        }
        const refs = draft.refs.map(ref => ({...ref,u:art().get(ref.id)}));
        if (refs.some(ref => !ref.u)) throw Error('파일이 없는 첨부를 빼거나 다시 추가하세요.');
        await bridge.send(prompt,refs);
        return message('그림 요청 보내기 창을 열었어요.');
      }
      save(); renderImages(); renderPrompt();
    }, action === 'layer-psd' ? layerReport : message);
  });
  function openWorkspace() {
    renderAiAvailability();
    refreshCatalog();
    renderImages();
    art()?.ready().then(() => { refreshCatalog(); renderImages(); }).catch(() => {});
  }
  window.PAGE_ON = window.PAGE_ON || {};
  window.PAGE_ON.illustration = openWorkspace;
  window.__illustrationOpen = (n, button) => {
    if (busy) return;
    if (button) button.setAttribute('aria-disabled','true');
    window.location.hash = 'illustration';
    work(() => importCut(n)).finally(() => button?.removeAttribute('aria-disabled'));
  };
  if (typeof draft.customPrompt === 'string') {
    promptEdited = true;
    $('#il-prompt').value = draft.customPrompt;
  }
  loadInputs();
  openWorkspace();
})();
