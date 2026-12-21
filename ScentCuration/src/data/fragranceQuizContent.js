/** @typedef {import('../types').Question} Question */
/** @typedef {import('../types').Perfume} Perfume */
/** @typedef {import('../types').TypeCode} TypeCode */

// <동상이몽> 전시 향 취향 테스트 문구, 8개 질문 및 4개 향 프로필
// 축 구성:
// - Axis 1 (Q1~Q4): A(따듯한 온기) ↔ B(서늘하고 맑은 공기)
// - Axis 2 (Q5~Q8): X(바깥 풍경·빛과 여운) ↔ Y(안온한 쉼·머무름)
//   AX: 눈 오는 풍경 (따듯한 온기 × 풍경과 여운)
//   AY: 둥지 (따듯한 온기 × 안온한 쉼)
//   BX: 나무 그림자 (서늘한 공기 × 풍경과 여운)
//   BY: 언모티브 21 (서늘한 공기 × 안온한 쉼)
const copy = {
  intro: {
    eyebrow: 'FIND YOUR SIGNATURE SCENT',
    titleLine1: '나의',
    titleLine2: '겨울은',
    titleEmphasis: '무슨 향일까?',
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
    axisSummary: '',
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
    imageAlt: '전시 작품 및 향기 이미지',
  },
  questions: [
    { axis: 1, text: '겨울을 떠올릴 때, 더 먼저 마음을 끄는 공기의 온도는 어느 쪽인가요?', left: '따듯한 온기', right: '서늘한 공기' },
    { axis: 1, text: '찬 바람이 부는 날, 공간에 남기고 싶은 향의 인상은 어떤 느낌인가요?', left: '포근하게 데워주는 향', right: '맑고 상쾌한 향' },
    { axis: 1, text: '겨울 하루의 끝에서 나에게 더 위로가 되는 감각은 무엇인가요?', left: '부드러운 온기', right: '투명한 청량감' },
    { axis: 1, text: '지금의 나를 가장 잘 닮은 겨울의 분위기는 어느 쪽에 가깝나요?', left: '온기가 스미는 겨울', right: '공기가 맑은 겨울' },
    { axis: 2, text: '겨울날 가장 오래 기억에 남는 순간은 어느 장면에 가까운가요?', left: '빛과 풍경이 머무는 거리', right: '고요히 쉬어가는 시간' },
    { axis: 2, text: '향기를 맡을 때, 어떤 공간을 떠올리는 쪽이 더 편안한가요?', left: '눈이나 숲이 펼쳐진 바깥', right: '나를 감싸는 아늑한 안쪽' },
    { axis: 2, text: '전시의 여운을 이어간다면, 어떤 리듬의 시간이 더 어울리나요?', left: '천천히 거니는 산책', right: '나른하게 머무는 오후' },
    { axis: 2, text: '오늘의 겨울을 한 문장으로 남긴다면 어느 쪽에 더 끌리나요?', left: '스며드는 빛과 여운', right: '포근한 쉼과 여백' },
  ],
}

/** @type {Record<TypeCode, Perfume>} */
const perfumes = {
  AX: {
    code: 'AX',
    name: '눈 오는 풍경',
    koreanName: '눈 오는 풍경',
    artist: '박혜신',
    family: '',
    notes: [],
    description: '찬 겨울에서도 피어나는 따듯함, 겨울밤의 온기',
    image: './public/perfumes/snowy-landscape.jpg',
  },
  AY: {
    code: 'AY',
    name: '둥지(겨울)',
    koreanName: '둥지(겨울)',
    artist: '강선아',
    family: '',
    notes: [],
    description: '포근하게 품어주는 겨울, 나를 감싸주는 포근함',
    image: './public/perfumes/nest.jpg',
  },
  BX: {
    code: 'BX',
    name: '나무 그림자',
    koreanName: '나무 그림자',
    artist: '박혜신',
    family: '',
    notes: [],
    description: '서늘한 공기 사이로 스며드는 빛, 숲의 맑은 공기',
    image: './public/perfumes/tree-shadow.jpg',
  },
  BY: {
    code: 'BY',
    name: '언모티브 21',
    koreanName: '언모티브 21',
    artist: '아로마무드',
    artistLabel: '아로마무드',
    family: '',
    notes: [],
    description: '차가운 겨울 속 잠시의 쉼, 나른한 오후의 여백',
    image: './public/perfumes/unmotive-21.jpg',
  },
}

// The page reads this object directly so edits take effect after refresh.
window.fragranceQuizContent = { copy, perfumes }
