/** @typedef {import('../types').Question} Question */
/** @typedef {import('../types').Perfume} Perfume */
/** @typedef {import('../types').TypeCode} TypeCode */

// PLACEHOLDER: 여기의 문구와 질문, 향수 정보를 직접 수정해 사이트 내용을 바꾸세요.
const copy = {
  intro: {
    eyebrow: 'FIND YOUR SIGNATURE SCENT',
    titleLine1: '어떤 향이',
    titleLine2: '당신을',
    titleEmphasis: '닮았나요?',
    descriptionLine1: '8개의 질문으로 알아보는 나만의 향기 취향.',
    descriptionLine2: '지금, 당신의 감각에 가장 가까운 향을 만나보세요.',
    startButton: '테스트 시작하기',
    testSummary: '2 AXES · 4 TYPES',
    duration: '약 2분 소요',
  },
  question: {
    eyebrow: 'FIND YOUR SIGNATURE SCENT',
    numberLabel: 'QUESTION',
    total: 8,
    neutral: '어느 쪽도 좋아요',
    previous: '이전',
    next: '다음',
    showResults: '결과 보기',
    scaleAriaLabel: '선호도 선택',
    stepAriaLabel: '전체 질문 수',
  },
  result: {
    eyebrow: 'YOUR PERSONAL SCENT PROFILE',
    titleLine1: '당신의 취향은',
    titleEmphasis: '이런 향을 닮았어요.',
    descriptionLine1: '당신의 감각을 따라 발견한',
    descriptionLine2: '하나의 향을 소개합니다.',
    spectrumTitle: 'YOUR SCENT SPECTRUM',
    axisSummary: 'A/B × X/Y',
    restart: '다시 테스트하기',
    returnNotice: '2분 후 처음 화면으로 자동 이동합니다.',
    returnAfterSeconds: 120,
    timerAriaLabel: '자동 이동까지 남은 시간',
    typeLabel: 'YOUR TYPE',
  },
  fragrance: {
    matchLabel: 'YOUR MATCH',
    brandLabel: 'AROMA:MOOD',
    noteLabels: ['향의 인상', '분위기', '추천 공간'],
    imageAlt: '아로마무드 디퓨저 제품 이미지',
  },
  // PLACEHOLDER: 공식 상품명에서 연상한 임시 성향 문구입니다. 실제 향료 노트 정보가 확인되면 교체하세요.
  questions: [
    { axis: 1, text: '은은하고 포근한 화이트 머스크처럼 차분한 분위기의 향을 좋아한다.', left: '차분하고 은은한', right: '개성이 또렷한' },
    { axis: 1, text: '공간에 향이 살며시 배어드는 느낌보다 처음부터 존재감이 느껴지는 향이 좋다.', left: '가까이 머무는 향', right: '공간을 채우는 향' },
    { axis: 1, text: '향으로 편안하고 익숙한 무드를 만들고 싶다.', left: '편안한 무드', right: '인상적인 무드' },
    { axis: 1, text: '향은 나를 조용히 감싸주기보다 취향을 분명하게 보여주면 좋겠다.', left: '부드러운 여운', right: '분명한 존재감' },
    { axis: 2, text: '에메랄드빛 바다의 산뜻함보다 화이트 머스크와 정원의 포근함에 끌린다.', left: '포근하고 부드러운', right: '맑고 시원한' },
    { axis: 2, text: '초록 잎과 바다의 청량함보다 머스크와 꽃이 주는 따뜻함을 선호한다.', left: '머스크와 꽃', right: '그린과 아쿠아' },
    { axis: 2, text: '열린 창으로 들어오는 바람보다 포근하게 감싸는 향이 좋다.', left: '따뜻하고 포근한', right: '가볍고 산뜻한' },
    { axis: 2, text: '싱그러운 초록빛이나 바다의 맑음보다 부드러운 향의 온기를 더하고 싶다.', left: '부드러운 온기', right: '초록빛 청량함' },
  ],
}

// PLACEHOLDER: 공식 사이트에서 확인한 상품명과 제품 사진을 연결했습니다.
// 향 설명과 인상은 공식 노트 정보가 없어 상품명에서 연상한 임시 카피입니다.
/** @type {Record<TypeCode, Perfume>} */
const perfumes = {
  AX: { code: 'AX', name: 'White musk', koreanName: '화이트 머스크', family: 'SOFT · MUSK', notes: ['부드러운 머스크', '깨끗하고 포근함', '침실 · 휴식 공간'], description: '화이트 머스크라는 이름에서 떠오르는 깨끗하고 포근한 인상을 담았습니다. 공간을 차분하게 채우고 싶을 때 어울리는 임시 향 소개입니다.', image: './public/perfumes/white-musk.jpg' },
  AY: { code: 'AY', name: 'Emerald de ocean', koreanName: '에메랄드 드 오션', family: 'AQUATIC · FRESH', notes: ['맑은 바다의 이미지', '시원하고 투명함', '거실 · 욕실'], description: '에메랄드빛 바다를 연상시키는 맑고 시원한 무드로 구성한 임시 소개입니다. 탁 트이고 산뜻한 공간을 원할 때 어울립니다.', image: './public/perfumes/emerald-de-ocean.jpg' },
  BX: { code: 'BX', name: 'Secret garden', koreanName: '시크릿 가든', family: 'FLORAL · GARDEN', notes: ['꽃과 잎의 이미지', '부드럽고 화사함', '침실 · 현관'], description: '비밀 정원의 꽃과 잎을 떠올리는 부드럽고 화사한 무드로 쓴 임시 소개입니다. 공간에 은은한 생기를 더하고 싶을 때 어울립니다.', image: './public/perfumes/secret-garden.jpg' },
  BY: { code: 'BY', name: 'Green chypretic', koreanName: '그린 시프레틱', family: 'GREEN · CHYPRE', notes: ['초록 잎의 이미지', '싱그럽고 깊이 있는 무드', '서재 · 거실'], description: '그린과 시프레라는 이름에서 연상한 싱그럽고 깊이 있는 임시 소개입니다. 차분하면서도 개성 있는 공간을 표현하고 싶을 때 어울립니다.', image: './public/perfumes/green-chypretic.jpg' },
}

// The page reads this object directly so edits take effect after refresh.
window.fragranceQuizContent = { copy, perfumes };
