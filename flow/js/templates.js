// Starter workflows. Nodes are [key, type, x, y, data]; links are "from.port>to.port".
function build(name, nodes, links) {
  return {
    version: 1, name,
    nodes: nodes.map(([id, type, x, y, data]) => ({ id, type, x, y, data: data || {} })),
    edges: links.map((l, i) => { const [a, b] = l.split('>'); const [fn, fp] = a.split('.'); const [tn, tp] = b.split('.'); return { id: `e${i}`, from: { node: fn, port: fp }, to: { node: tn, port: tp } }; }),
  };
}

const LOOK = 'Photorealistic live-action film still, shot on a full-frame cinema camera, 35mm lens, natural skin texture, soft motivated light, subtle film grain. No illustration, no CGI look.';

const TONE = 'Regrade @Image 1 to match @Image 2, so every frame of the set looks shot on the same camera, lens and film stock. Keep @Image 1\'s exact composition, framing, camera angle, subject identity, pose, expression, props and background layout; do not add, remove or move anything. Take only the look from @Image 2: color grade, white balance, contrast, black levels, film grain, softness and surface texture. Never copy its people, objects or composition. If @Image 1 has black letterbox or pillarbox bars, remove them and extend the scene naturally to every edge of the frame. Realistic skin with visible pores, never waxy or airbrushed. No watermark, no added text, no border.';

export const TEMPLATES = [
  {
    id: 'i2v', title: '시작 이미지 → 영상', hint: '가장 기본: 스틸을 만들고 그 스틸로 영상 생성',
    doc: () => build('시작 이미지 → 영상', [
      ['look', 'text', 0, 0, { label: '룩 (공통 화풍)', ask: '실사 영화 같은 화풍. 35mm, 자연스러운 피부, 은은한 필름 그레인', text: LOOK }],
      ['still', 'text', 0, 400, { label: '스틸 묘사', ask: '비 오는 밤 횡단보도에 선 30대 여성, 젖은 아스팔트에 네온 반사, 미디엄 샷', text: 'A woman in her 30s stands at a rain-soaked crosswalk at night, neon signs reflected on the wet asphalt, medium shot, eye level.' }],
      ['img', 'image', 380, 0, { label: '시작 이미지', model: 'nano_banana_pro', aspect: '16:9' }],
      ['move', 'text', 380, 760, { label: '움직임 묘사', ask: '카메라 쪽으로 고개를 돌리고 걸어오기 시작. 천천히 달리 인', text: 'She turns her head toward the camera and starts walking forward. Slow dolly in. Rain keeps falling.' }],
      ['vid', 'video', 800, 0, { label: '샷 1', model: 'seedance_2_5', aspect: '16:9', duration: '5', params: { mode: 'omni_reference' } }],
      ['note', 'note', 380, -260, { text: '스틸이 마음에 들 때까지 이미지 생성만 다시 돌리고,\n마음에 들면 메뉴(⋯)에서 "결과 잠금"을 건 뒤 영상을 실행하세요.' }],
    ], ['look.out>img.prompt', 'still.out>img.prompt', 'img.out>vid.start', 'move.out>vid.prompt', 'look.out>still.ctx', 'still.out>move.ctx']),
  },
  {
    id: 'character', title: '캐릭터 레퍼런스 멀티샷', hint: '캐릭터 시트 한 장을 여러 샷의 레퍼런스로',
    doc: () => build('캐릭터 레퍼런스 멀티샷', [
      ['look', 'text', 0, 0, { label: '룩 (공통 화풍)', ask: '실사 영화 같은 화풍. 35mm, 자연스러운 피부, 은은한 필름 그레인', text: LOOK }],
      ['who', 'text', 0, 400, { label: '캐릭터 설명', text: 'Korean man, late 20s, short black hair, grey wool coat over a black turtleneck, calm expression.' }],
      ['sheet', 'image', 380, 0, { label: '캐릭터 시트', model: 'nano_banana_pro', aspect: '16:9', prompt: 'Character reference sheet on a plain light-grey background: front view, three-quarter view and profile of the same person, consistent face and outfit, even studio lighting.' }],
      ['s1', 'text', 800, -700, { label: '샷 1 묘사', text: 'Wide shot. He walks out of a subway exit into morning light, crowd passing around him.' }],
      ['s2', 'text', 800, 60, { label: '샷 2 묘사', text: 'Close-up. He stops and looks up at something off-screen, wind moving his hair.' }],
      ['s3', 'text', 800, 820, { label: '샷 3 묘사', text: 'Over-the-shoulder shot. He faces a tall glass building, camera slowly cranes up.' }],
      ['v1', 'video', 1180, -700, { label: '샷 1', model: 'seedance_2_5', duration: '5', params: { mode: 'omni_reference' } }],
      ['v2', 'video', 1180, 60, { label: '샷 2', model: 'seedance_2_5', duration: '5', params: { mode: 'omni_reference' } }],
      ['v3', 'video', 1180, 820, { label: '샷 3', model: 'seedance_2_5', duration: '5', params: { mode: 'omni_reference' } }],
      ['board', 'board', 1620, 60, { title: '시퀀스 A' }],
    ], ['look.out>sheet.prompt', 'who.out>sheet.prompt', 'sheet.out>v1.refs', 'sheet.out>v2.refs', 'sheet.out>v3.refs',
      'look.out>v1.prompt', 's1.out>v1.prompt', 'look.out>v2.prompt', 's2.out>v2.prompt', 'look.out>v3.prompt', 's3.out>v3.prompt',
      'v1.out>board.shots', 'v2.out>board.shots', 'v3.out>board.shots']),
  },
  {
    id: 'chain', title: '샷 이어 붙이기', hint: '앞 샷의 마지막 프레임을 다음 샷의 시작 이미지로',
    doc: () => build('샷 이어 붙이기', [
      ['p0', 'text', 0, 0, { label: '첫 스틸 묘사', text: `${LOOK}\nA cyclist waits at a red light on an empty city street at dawn, side view.` }],
      ['img', 'image', 380, 0, { label: '시작 이미지', model: 'nano_banana_pro', aspect: '16:9' }],
      ['p1', 'text', 380, 640, { label: '샷 1 움직임', text: 'The light turns green and the cyclist pushes off. Camera tracks alongside.' }],
      ['v1', 'video', 800, 0, { label: '샷 1', model: 'seedance_2_5', duration: '5', params: { mode: 'omni_reference' } }],
      ['f1', 'frame', 1220, 0, { label: '샷 1 마지막 프레임', at: 'last' }],
      ['p2', 'text', 1220, 460, { label: '샷 2 움직임', text: 'The cyclist speeds up and turns the corner. Camera keeps tracking, then lets the rider leave the frame.' }],
      ['v2', 'video', 1560, 0, { label: '샷 2', model: 'seedance_2_5', duration: '5', params: { mode: 'omni_reference' } }],
      ['board', 'board', 1980, 0, { title: '이어지는 시퀀스' }],
    ], ['p0.out>img.prompt', 'img.out>v1.start', 'p1.out>v1.prompt', 'v1.out>f1.video', 'f1.out>v2.start', 'p2.out>v2.prompt', 'v1.out>board.shots', 'v2.out>board.shots']),
  },
  {
    id: 'tone', title: '톤 일괄 통일', hint: '따로 뽑은 스틸·콘티 여러 장을 스타일 한 장의 톤·질감으로 맞추기',
    doc: () => {
      const N = 4, nodes = [], links = [];
      nodes.push(['style', 'media', 0, -560, { label: '스타일 레퍼런스', kind: 'image' }]);
      nodes.push(['how', 'text', 420, -560, { label: '통일 지시 (모든 장 공통)', ask: '원본(@Image 1)의 구도·인물·소품은 그대로, 스타일(@Image 2)의 색·대비·질감만. 검은 띠는 없애고 화면 채우기', text: TONE }]);
      for (let i = 1; i <= N; i++) {
        const y = (i - 1) * 520, n = String(i).padStart(2, '0');
        nodes.push([`src${i}`, 'media', 0, y, { label: `원본 ${n}`, kind: 'image' }]);
        nodes.push([`out${i}`, 'image', 420, y, { label: `톤 통일 ${n}`, model: 'seedream_5_5', aspect: '16:9', count: 1, params: { resolution: '2k' }, order: { refs: [`src${i}`, 'style'] } }]);
        links.push(`src${i}.out>out${i}.refs`, `style.out>out${i}.refs`, `how.out>out${i}.prompt`, `out${i}.out>board.shots`);
      }
      nodes.push(['board', 'board', 860, 0, { title: '톤 통일 결과' }]);
      nodes.push(['note', 'note', 860, -560, { text: '원본 노드를 복제(원본+톤 통일 한 쌍)해서 장수를 늘리세요.\n원본이 @Image 1, 스타일이 @Image 2 순서여야 합니다.\n결과를 보드에서 나란히 보고, 어긋난 장만 다시 실행하세요.' }]);
      return build('톤 일괄 통일', nodes, links);
    },
  },
  {
    id: 'compare', title: '모델 비교', hint: '같은 시작 이미지·프롬프트를 여러 영상 모델에',
    doc: () => build('모델 비교', [
      ['img', 'media', 0, 0, { label: '시작 이미지', kind: 'image' }],
      ['p', 'text', 0, 420, { label: '움직임 묘사', text: 'Slow push-in. The subject breathes, blinks and shifts weight naturally. Photorealistic live-action footage.' }],
      ['a', 'video', 420, -760, { label: 'Seedance 2.5', model: 'seedance_2_5', duration: '5', params: { mode: 'omni_reference' } }],
      ['b', 'video', 420, 0, { label: 'Cinema Studio 3.0', model: 'cinematic_studio_3_0', duration: '5' }],
      ['c', 'video', 420, 700, { label: 'MiniMax H3', model: 'minimax_h3', duration: '5' }],
      ['board', 'board', 860, 0, { title: '모델 비교' }],
    ], ['img.out>a.start', 'img.out>b.start', 'img.out>c.start', 'p.out>a.prompt', 'p.out>b.prompt', 'p.out>c.prompt', 'a.out>board.shots', 'b.out>board.shots', 'c.out>board.shots']),
  },
];
