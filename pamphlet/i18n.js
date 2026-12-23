(() => {
  window.PAMPHLET_I18N = {
    ko: {
      pageTitle: '동(冬)상이몽: 같은 겨울, 다른 시선',
      nav: {
        'sec-preface': '서문',
        'sec-map': '전시 지도',
        'sec-artists': '참여 작가',
        'sec-programs': '체험형 프로그램',
        'sec-partner': '협력',
        'sec-info': '관람 안내',
        'sec-credits': '크레딧',
      },
      slideTitles: [
        '표지',
        '전시 서문',
        '전시회 지도',
        '강선아 작가',
        '권한솔 작가',
        '박태현 작가',
        '박혜신 작가',
        '체험형 프로그램',
        '협력사 | 아로마무드',
        '협력사 | 아로마무드',
        '관람 안내',
        '크레딧',
      ],
      ui: {
        swipeHint: '넘겨보기 →',
        scrollCue: '아래로 ↓',
        prefaceScrollCue: '아래로 스크롤 ↓',
        tocHeading: '목차',
        mapPrompt: '지도의 구역을 눌러 상세 안내를 확인해 보세요',
        mapClose: '닫기 ✕',
        solutionOpen: '주요 서비스 보기',
        partnerLink: '공식 홈페이지',
        solutionSub: '향으로 완성하는 브랜드의 가치',
      },
      svgMap: {
        scent: ['잔향(殘香)'],
        sound: ['공명(共鳴)'],
        warmth: ['온기(溫氣)'],
        myscent: ['나의 겨울은', '무슨 향일까?'],
        artistwinter: ['작가의 겨울'],
      },
      mapZones: {
        scent: {
          index: '01',
          title: '잔향 (殘香) : 겨울의 향기',
          artists: '참여 작가 | 강선아 · 박혜신',
          desc: '아로마무드와 함께 작품의 이미지와 감정을 공간 향으로 풀어낸 구역입니다. 〈눈 오는 풍경〉, 〈나무 그림자〉, 〈둥지(겨울)〉를 향기로 만나보세요.',
        },
        sound: {
          index: '02',
          title: '공명 (共鳴) : 겨울의 소리',
          artists: '참여 작가 | 강선아 · 권한솔 · 박태현 · 박혜신',
          desc: '작가들이 자신의 눈으로 담아낸 겨울 풍경과 이야기를 소리로 확장해 감상하는 구역입니다.',
        },
        warmth: {
          index: '03',
          title: '온기 (溫氣) : 겨울의 손길',
          artists: '참여 작가 | 강선아 · 권한솔 · 박태현 · 박혜신',
          desc: '네 작가가 바라본 겨울의 표정과 온기를 촉감과 손길로 가까이 경험하는 구역입니다.',
        },
        artistwinter: {
          index: '04',
          title: '작가의 겨울',
          artists: '참여 작가 | 강선아 · 권한솔 · 박태현 · 박혜신',
          desc: '같은 겨울을 살아도 서로 다르게 기억하고 느끼는 네 작가만의 겨울 이야기를 들여다보는 공간입니다.',
        },
        myscent: {
          index: '04',
          title: '나의 겨울은 무슨 향일까?',
          artists: '아로마무드 체험',
          desc: '겨울 향기 찾기 검사를 통해 내가 생각하는 겨울의 향을 알아보고, 시향 카드에 직접 향기를 담아보는 공간입니다.',
        },
      },
      html: {
        prefaceBody: `
          <p>고개를 숙이고 걷는 게 익숙해진 요즘, 우리는 계절이 바뀌는 신호도 못 본 채 지나치곤 합니다. 그사이 찾아온 겨울은 누군가에게는 설레는 계절이며, 또 누군가에게는 아쉬운 계절입니다.</p>
          <p class="emph">《동(冬)상이몽: 같은 겨울, 다른 시선》은 같은 계절을 살아도 사람마다 겨울을 다르게 기억하고 다르게 느낀다는 생각에서 시작했습니다.</p>
          <p>강선아, 권한솔, 박태현, 박혜신, 네 작가에게도 자신만의 겨울을 갖고 있습니다. 이번 전시에서는 <em class="emph-inline">작가들이 자신의 눈으로 담아낸 겨울 풍경과 이야기를 향기, 소리, 촉감으로도 느껴 볼 수 있습니다.</em> 눈으로만 보던 전시에서 여러 감각으로 작품을 느끼는 새로운 전시를 만나 보세요.</p>
          <p>작가들의 겨울에서 시작한 전시는 마지막에 ‘나의 겨울’로 이어집니다. 오래 간직해 온 나만의 겨울 추억을 떠올려 보세요.<br />오늘, <em class="emph-inline">이곳에서 보내는 시간이 또 하나의 새로운 겨울로 남기 바랍니다.</em></p>
        `,
        mapTitle: '전시회 지도',
        zoneList: `
          <li><span class="zone-index" aria-hidden="true">01</span><div class="zone-info"><p class="zone-name">잔향 (殘香) : 겨울의 향기</p><p class="zone-artists">강선아 · 박혜신</p></div></li>
          <li><span class="zone-index" aria-hidden="true">02</span><div class="zone-info"><p class="zone-name">공명 (共鳴) : 겨울의 소리</p><p class="zone-artists">강선아 · 권한솔 · 박태현 · 박혜신</p></div></li>
          <li><span class="zone-index" aria-hidden="true">03</span><div class="zone-info"><p class="zone-name">온기 (溫氣) : 겨울의 손길</p><p class="zone-artists">강선아 · 권한솔 · 박태현 · 박혜신</p></div></li>
          <li><span class="zone-index" aria-hidden="true">04</span><div class="zone-info"><p class="zone-name">나만의 겨울</p><p class="zone-artists">작가의 겨울 | 나의 겨울은 무슨 향일까?</p></div></li>
        `,
        artists: [
          {
            name: '강선아 작가',
            quote: '“행복한 추억을 순수한 상상력으로<br />기록하는 작가”',
            bio: `
              <p>강선아 작가는 일상 속 즐거웠던 순간을 그립니다.</p>
              <p>행복했던 기억들은 작가의 관찰력과 상상력을 만나 생생한 표정과 몸짓으로 다시 태어납니다.</p>
              <p>특히 작가에게 겨울은 크리스마스와 설날처럼 설레는 날이 가득해 가장 좋아하는 계절입니다.</p>
              <p>이번 전시에서는 작가가 마주한 겨울 풍경과 솔직하고 순수한 마음을 담은 작품들을 만나볼 수 있습니다.</p>
            `,
          },
          {
            name: '권한솔 작가',
            quote: '“소소한 일상의 순간을<br />색과 소리로 담아내는 작가”',
            bio: `
              <p>권한솔 작가는 그림 속 대상에 소리를 담아내어 색채와 소리가 함께 만드는 즐거움을 전합니다.</p>
              <p>또한, 일상 가까이에 있는 소재를 그림으로 표현합니다. 실제로 작품에 고양이들이 자주 등장하는 이유는 작가가 실제로 일곱 마리의 반려묘와 함께 지내고 있기 때문입니다.</p>
              <p>이번 전시에서는 작가가 그림에 담아낸 대상이 겨울이라는 계절에서 어떤 소리와 어떻게 새로운 감각으로 확장되는지 경험할 수 있습니다.</p>
            `,
          },
          {
            name: '박태현 작가',
            quote: '“테이프로 자신의 세상을<br />표현해가는 작가”',
            bio: `
              <p>박태현 작가 작품은 테이프를 뜯고 붙이는 반복 속에서 시작합니다.</p>
              <p>작가는 손에 묻지 않고 깔끔하게 붙일 수 있는 테이프를 잘라 그림과 인형을 만듭니다. 좋아하는 로봇, 만화 속 친구들, 여행 등 주변을 관찰하며 떠오른 생각을 자유롭게 이어 붙입니다.</p>
              <p>테이프를 겹겹이 쌓아 새로운 색과 입체 모양을 만들며 작가의 즐거운 세계를 보여줍니다.</p>
            `,
          },
          {
            name: '박혜신 작가',
            quote: '“자연과 사람의 아름다움을<br />자신만의 색으로 담아내는 작가”',
            bio: `
              <p>박혜신 작가는 눈 내리는 풍경, 붉게 물든 노을처럼 작가의 마음을 사로잡은 순간을 그림으로 표현합니다.</p>
              <p>가족과 함께하는 시간과 아름다운 자연은 작가에게 행복을 주며, 이러한 기쁨과 애정이 그림의 소재가 됩니다.</p>
              <p>특히 뛰어난 색채 감각을 바탕으로 풍경 속 다양한 색을 자신만의 색으로 표현합니다.</p>
              <p>이번 전시에서 작가만의 시선으로 그려낸 겨울로 편안함과 따뜻함을 느껴볼 수 있습니다.</p>
            `,
          },
        ],
        programsTitle: '체험형 프로그램',
        programTabs: [
          '나의 겨울은 어떤 향일까?',
          '겨울 보물 찾기',
          '크리스마스 소원 트리',
          '미디어 아트',
        ],
        programPanels: [
          `
            <div class="program-head"><h3 class="program-title">나의 겨울은 어떤 향일까?</h3><span class="program-badge">아로마무드 체험</span></div>
            <p class="program-lead">겨울 향기 찾기 검사로 내가 생각하는 겨울의 향을 알아 보세요.</p>
            <p class="program-text">시향에는 ‘잔향(殘香)’ 전시에서 활용된 향 세 가지와 아로마무드의 새로운 향 ‘언모티브’를 체험할 수 있습니다. 겨울 향기 찾기 검사를 통해 나만의 겨울 향을 찾아 보세요!</p>
            <ol class="program-steps">
              <li>1. 웹사이트로 접속해 테스트하기</li>
              <li>2. 결과에 맞는 시향 카드 찾기</li>
              <li>3. 유형에 맞는 향기 설명을 읽어보고 시향 카드에 뿌려보기</li>
            </ol>
          `,
          `
            <div class="program-head"><h3 class="program-title">겨울 보물 찾기</h3><span class="program-badge">60명 선착순 증정</span></div>
            <p class="program-text">보물찾기 뽑기통의 종이를 한 장 뽑아 보세요.<br />종이에 있는 스티커와 <em class="text-emph">똑같은 스티커를 찾아 사진으로 찍고, 스태프에게 보여 주면 전시에 참여한 작가님들의 엽서를 드립니다!</em></p>
          `,
          `
            <div class="program-head"><h3 class="program-title">크리스마스 소원 트리</h3><span class="program-badge">A2OB X 이음</span></div>
            <p class="program-text">2027년, 꼭 이루고 싶은 소원이 있나요? 소원 종이에 <em class="text-emph">소원을 적고, 박태현 작가처럼 테이프로 종이를 꾸며 트리에 걸어보세요!</em><br />나의 소중한 소원이 이뤄질 수 있습니다.</p>
            <p class="program-note">* 마스킹테이프는 제품기획팀 A2OB 제작품으로 굿즈 팝업스토어에서 구매 가능합니다</p>
          `,
          `
            <div class="program-head"><h3 class="program-title">미디어 아트</h3><span class="program-badge">아이트래킹</span></div>
            <p class="program-text">권한솔 작가의 &lt;크리스마스 요정&gt; 작품이 움직입니다.<br />카메라를 정면으로 바라보면 내 눈의 깜빡임을 인식해서 눈을 감을 때마다 작품 속 고양이들도 함께 눈을 감아요. 온몸으로 작품을 느껴보세요!</p>
          `,
        ],
        partnerKicker: '협력',
        partnerCopy: `
          <p>향으로 공간의 이야기를 전하고, 브랜드의 가치를 완성합니다. 아로마무드랩은 향 기획과 조향부터 제품 개발·제조까지 함께하는 향 전문 기업입니다.</p>
          <p>공간의 특성과 브랜드의 개성을 담은 맞춤형 향을 개발하고, 향수·디퓨저·생활용품 등 다양한 제품으로 선보입니다. 또한 지역의 이야기와 예술 작품을 향으로 풀어내며, 전시·체험·팝업을 통해 일상에서 향을 만나는 기회를 넓혀 가고 있습니다.</p>
          <p>이번 전시에서는 작품의 이미지와 감정을 담은 공간 향으로 겨울의 풍경을 더욱 깊이 경험할 수 있도록 함께합니다.</p>
        `,
        solutionItems: [
          '향 개발<small>(맞춤 조향)</small>',
          '제품 기획<small>(탈취제·방향제·향수·굿즈·공간향)</small>',
          '브랜딩·패키지 디자인<small>(토탈 기획 + 원스톱 턴키)</small>',
          '제조·충전·포장<small>(소량 생산 지원)</small>',
          '공간향·어메니티<small>(기획/기관 맞춤 솔루션)</small>',
        ],
        scentTitle: '겨울의 향을 담은 아로마무드',
        scentBody: `
          <p class="scent-intro">이번 전시에서 아로마무드는 ‘잔향(殘香)’ 공간 향을 맡았습니다.<br />작품마다 떠오르는 이미지를 향으로 표현하여 전해 주셨습니다.</p>
          <p class="scent-intro">박혜신 작가의 〈눈 오는 풍경〉은 따뜻한 앰버 우디로,<br />〈나무 그림자〉는 서늘하고 곧게 뻗은 드라이 우디로 담았습니다.<br />강선아 작가의 〈둥지(겨울)〉는 보송하고 포근한 우디 파우더리로,</p>
          <p class="scent-closing">입구에서 받은 시향지에서 겨울의 포근함과 맑은 공기를 직접 맡아 보세요.</p>
        `,
        creditIntro: '본 전시는 [소셜 WE 아트브릿지+ 전시기획매개자 양성과정]의 일환으로,<br />발달장애 예술가 에이전시 ‘디스에이블드’, ESG 플랫폼 ‘언더스탠드에비뉴’와 함께합니다.',
        creditLabels: {
          hosts: '주최',
          planning: '전시 기획',
          collab: '협력',
          music: '음악 · 음향',
          interactive: '인터랙티브 시스템',
        },
        creditTeamName: '이음',
        creditMembers: '고민서 · 김하연 · 서아린 · 최원석 · 황정연',
        creditPartnerText: '제품기획팀 A2OB',
        creditMusic: '서준혁, 최원석',
        creditInteractive: '최원석',
        info: {
          title: '관람 안내',
          labels: {
            period: '기간',
            hours: '관람 시간',
            admission: '관람료',
            venue: 'VENUE · 오시는 길',
          },
          values: {
            period: '2026. 12. 23 (수) — 12. 28 (월)',
            hours: '10:00 — 18:00',
            admission: '무료',
            venue: '언더스탠드에비뉴 아트스탠드',
          },
          address: '서울 성동구 왕십리로 63',
          mapBtn: '네이버 지도',
          copyBtn: '주소 복사',
          copiedBtn: '복사 완료 ✓',
        },
      },
    },

    en: {
      pageTitle: 'Dong(冬)-Sang-I-Mong: The Same Winter, Different Perspectives',
      nav: {
        'sec-preface': 'Preface',
        'sec-map': 'Map',
        'sec-artists': 'Artists',
        'sec-programs': 'Programs',
        'sec-partner': 'Partner',
        'sec-info': 'Visit',
        'sec-credits': 'Credits',
      },
      slideTitles: [
        'Cover',
        'Preface',
        'Exhibition Map',
        'Kang Sun-ah',
        'Kwon Han-sol',
        'Park Tae-hyun',
        'Park Hye-shin',
        'Interactive Programs',
        'Partner | Aroma Mood',
        'Capturing the Scents',
        'Visitor Info',
        'Credits',
      ],
      ui: {
        swipeHint: 'Swipe →',
        scrollCue: 'Scroll ↓',
        prefaceScrollCue: 'Scroll down ↓',
        tocHeading: 'Contents',
        mapPrompt: 'Tap a zone on the map for details',
        mapClose: 'Close ✕',
        solutionOpen: 'View Services',
        partnerLink: 'Official Website',
        solutionSub: 'Bringing Brand Values to Life Through Fragrance',
      },
      svgMap: {
        scent: ['Lingering Scent'],
        sound: ['Resonance'],
        warmth: ['Warmth'],
        myscent: ['My Winter', 'Scent?'],
        artistwinter: ["Artist's Winter"],
      },
      mapZones: {
        scent: {
          index: '01',
          title: 'Lingering Scent (殘香): The Scent of Winter',
          artists: 'Artists | Kang Sun-ah · Park Hye-shin',
          desc: 'A zone translating the imagery and emotions of winter artworks into spatial fragrances with Aroma Mood.',
        },
        sound: {
          index: '02',
          title: 'Resonance (共鳴): The Sound of Winter',
          artists: 'Artists | Kang Sun-ah · Kwon Han-sol · Park Tae-hyun · Park Hye-shin',
          desc: 'Experience the winter landscapes and stories captured by the artists expanded through sound.',
        },
        warmth: {
          index: '03',
          title: 'Warmth (溫氣): The Touch of Winter',
          artists: 'Artists | Kang Sun-ah · Kwon Han-sol · Park Tae-hyun · Park Hye-shin',
          desc: 'Feel the textures and warmth of winter as seen through the four artists’ perspectives.',
        },
        artistwinter: {
          index: '04',
          title: "The Artist's Winter",
          artists: 'Artists | Kang Sun-ah · Kwon Han-sol · Park Tae-hyun · Park Hye-shin',
          desc: 'Step into the unique winter memories and personal stories cherished by each of the four artists.',
        },
        myscent: {
          index: '04',
          title: 'What Does Your Winter Smell Like?',
          artists: 'Aroma Mood Experience',
          desc: 'Take the Winter Scent Discovery Test to find the scent that matches your winter and spray it onto your scent card.',
        },
      },
      html: {
        prefaceBody: `
          <p>These days, we are so accustomed to walking with our heads down that we often fail to notice even the signs of changing seasons. We pass through our days without realizing that the winter that has arrived may be a season of excitement for some, yet a season of longing for others.</p>
          <p class="emph">《Dong(冬)-Sang-I-Mong: The Same Winter, Different Perspectives》 began with the idea that even when we experience the same season, each of us remembers and feels winter differently.</p>
          <p>Artists Kang Sun-ah, Kwon Han-sol, Park Tae-hyun, and Park Hye-shin each have their own unique winter. In this exhibition, <em class="emph-inline">you can experience the winter landscapes and stories captured through each artist's individual perspective not only through sight, but also through scent, sound, and touch.</em> Discover a new kind of exhibition where you can experience artworks through multiple senses, beyond simply looking at them.</p>
          <p>The exhibition begins with the artists' winters and continues into your own. Take a moment to recall the memories of winter that you have cherished for so long.<br /><em class="emph-inline">We hope the time you spend here today becomes another new winter memory of your own.</em></p>
        `,
        mapTitle: 'Exhibition Map',
        zoneList: `
          <li><span class="zone-index" aria-hidden="true">01</span><div class="zone-info"><p class="zone-name">Lingering Scent (殘香): The Scent of Winter</p><p class="zone-artists">Kang Sun-ah · Park Hye-shin</p></div></li>
          <li><span class="zone-index" aria-hidden="true">02</span><div class="zone-info"><p class="zone-name">Resonance (共鳴): The Sound of Winter</p><p class="zone-artists">Kang Sun-ah · Kwon Han-sol · Park Tae-hyun · Park Hye-shin</p></div></li>
          <li><span class="zone-index" aria-hidden="true">03</span><div class="zone-info"><p class="zone-name">Warmth (溫氣): The Touch of Winter</p><p class="zone-artists">Kang Sun-ah · Kwon Han-sol · Park Tae-hyun · Park Hye-shin</p></div></li>
          <li><span class="zone-index" aria-hidden="true">04</span><div class="zone-info"><p class="zone-name">My Own Winter</p><p class="zone-artists">The Artist's Winter | What Does Your Winter Smell Like?</p></div></li>
        `,
        artists: [
          {
            name: 'Kang Sun-ah',
            quote: '“An artist who captures happy memories<br />through pure imagination.”',
            bio: `
              <p>Kang Sun-ah paints joyful moments discovered in everyday life.</p>
              <p>Happy memories are brought to life once again through the artist's imagination, becoming vivid expressions and forms.</p>
              <p>Winter is especially her favorite season, filled with exciting days such as Christmas and Lunar New Year.</p>
              <p>In this exhibition, you can encounter artworks filled with the winter scenery the artist has experienced and the sincere emotions she has cherished.</p>
            `,
          },
          {
            name: 'Kwon Han-sol',
            quote: '“An artist who captures small moments of<br />everyday life through colors and sounds.”',
            bio: `
              <p>Kwon Han-sol brings the sounds of the subjects in his paintings to life, creating colorful works filled with sound and imagination.</p>
              <p>Cats frequently appear in his artwork because he actually lives with seven beloved cats.</p>
              <p>In this exhibition, you can explore how the subjects depicted in his paintings transform through the sounds and sensations of winter.</p>
            `,
          },
          {
            name: 'Park Tae-hyun',
            quote: '“An artist who expresses<br />his world through tape.”',
            bio: `
              <p>Park Tae-hyun's artistic process begins with repeatedly layering and attaching tape.</p>
              <p>Without getting anything on his hands, he carefully cuts and attaches tape to create pictures and shapes. He freely explores his imagination by observing the world around him, including his favorite robots, comic books, friends, and travel destinations.</p>
              <p>By layering tape, he creates new colors and three-dimensional forms, inviting viewers into his joyful world.</p>
            `,
          },
          {
            name: 'Park Hye-shin',
            quote: '“An artist who captures the beauty of nature<br />and people through her own colors.”',
            bio: `
              <p>Park Hye-shin portrays moments that captivate her heart, such as falling snow and sunsets glowing in shades of red.</p>
              <p>The time she spends with her family and the beauty of nature become the subjects of her paintings, bringing her happiness and inspiration.</p>
              <p>In particular, she expresses the diverse colors found in landscapes through her own distinctive palette and exceptional sense of color.</p>
              <p>In this exhibition, you can experience the comfort and warmth of winter as seen through the artist's unique perspective.</p>
            `,
          },
        ],
        programsTitle: 'Interactive Programs',
        programTabs: [
          'What Does Your Winter Smell Like?',
          'Winter Treasure Hunt',
          'Christmas Wish Tree',
          'Media Art',
        ],
        programPanels: [
          `
            <div class="program-head"><h3 class="program-title">What Does Your Winter Smell Like?</h3><span class="program-badge">Aroma Mood Experience</span></div>
            <p class="program-lead">Discover the scent of winter you imagine through our Winter Scent Discovery Test.</p>
            <p class="program-text">You can experience three fragrances from the Lingering Scent section, along with Aroma Mood's new scent, ‘Unmotive’. Find the fragrance that best represents your own winter!</p>
            <ol class="program-steps">
              <li>1. Visit the website and take the test.</li>
              <li>2. Find the scent card that matches your result.</li>
              <li>3. Read the fragrance description and spray it onto your scent card!</li>
            </ol>
          `,
          `
            <div class="program-head"><h3 class="program-title">Winter Treasure Hunt</h3><span class="program-badge">Free for the First 60 Visitors!</span></div>
            <p class="program-text">Take a sheet of paper from the treasure hunt station.<br /><em class="text-emph">Find the sticker that matches the one on your paper, take a photo, and show it to the staff. Visitors who complete the activity will receive a postcard featuring the exhibition artists' artworks!</em></p>
          `,
          `
            <div class="program-head"><h3 class="program-title">Christmas Wish Tree</h3><span class="program-badge">A2OB X Ieum</span></div>
            <p class="program-text">Do you have a wish you hope will come true in 2027? <em class="text-emph">Write your wish on a wish card, decorate it with tape just like artist Park Tae-hyun, and hang it on the tree!</em><br />May your precious wish come true.</p>
            <p class="program-note">* The masking tape used in this activity is a product from A2OB.</p>
          `,
          `
            <div class="program-head"><h3 class="program-title">Media Art</h3><span class="program-badge">Eye Tracking</span></div>
            <p class="program-text">Artist Kwon Han-sol's artwork, &lt;Christmas Garden&gt;, comes to life!<br />Look directly at the camera and blink—every time you blink, the characters in the artwork blink along with you. Experience the artwork through your eyes and enjoy the warmth of the scene!</p>
          `,
        ],
        partnerKicker: 'Collaboration',
        partnerCopy: `
          <p><strong class="partner-lead-strong">We tell the stories of spaces through fragrance and bring brand values to life.</strong> Aroma Mood is a fragrance specialist company that works across the entire process, from fragrance planning and blending to product development and manufacturing.</p>
          <p>We develop customized fragrances that reflect the characteristics of spaces and the unique identity of brands, offering a variety of products including perfumes, diffusers, and lifestyle goods. We also broaden opportunities to experience fragrance in everyday life by bringing local stories and artistic works into our scents through exhibitions, experiences, and collaborations.</p>
          <p>For this exhibition, we have created spatial fragrances inspired by the imagery and emotions of the artworks, allowing visitors to experience the winter landscape on a deeper level.</p>
        `,
        solutionItems: [
          'Scent Design<small>(Custom Blending)</small>',
          'Product Development<small>(Deodorizers · Diffusers · Perfumes · Goods · Spatial Scents)</small>',
          'Branding &amp; Package Design<small>(Total Planning + One-Stop Turnkey)</small>',
          'Manufacturing · Filling · Packaging<small>(Small-Batch Production Support)</small>',
          'Space Scent &amp; Amenities<small>(Tailored Corporate &amp; Institutional Solutions)</small>',
        ],
        scentTitle: 'Aroma Mood: Capturing the Scents of Winter',
        scentBody: `
          <p class="scent-intro">For this exhibition, Aroma Mood has created fragrances for the ‘Lingering Scent (殘香)’ section.<br />The images evoked by each artwork have been expressed through fragrance and brought to life.</p>
          <p class="scent-intro">Park Hye-shin's 〈Snowy Landscape〉 is represented by a warm amber woody scent, and 〈Tree Shadow〉 by a cool, crisp dry woody scent reminiscent of rough bark and gently spreading birch branches.<br />Kang Sun-ah's 〈Winter Nest〉 is represented by a soft and cozy woody powdery scent.</p>
          <p class="scent-closing">Take a moment at the entrance to smell the fragrance strips provided and experience the coziness of winter and the freshness of crisp air.</p>
        `,
        creditIntro: 'This exhibition is presented as the culmination of the [Social WE Art Bridge + Exhibition Planning &amp; Mediation Training Program],<br />in collaboration with THISABLED, an agency representing artists with developmental disabilities, and Under Stand Avenue, an ESG platform.',
        creditLabels: {
          hosts: 'Organized by',
          planning: 'Planning',
          collab: 'In Collaboration With',
          music: 'Music &amp; Sound',
          interactive: 'Interactive System',
        },
        creditTeamName: '',
        creditMembers: 'Ko Min-seo · Kim Ha-yeon · Seo Ah-rin · Choi Won-seok · Hwang Jeong-yeon',
        creditPartnerText: 'A2OB',
        creditMusic: 'Seo Jun-hyeok, Choi Won-seok',
        creditInteractive: 'Choi Won-seok',
        info: {
          title: 'Visitor Information',
          labels: {
            period: 'Period',
            hours: 'Hours',
            admission: 'Admission',
            venue: 'VENUE · LOCATION',
          },
          values: {
            period: 'Dec 23 (Wed) — Dec 28 (Mon), 2026',
            hours: '10:00 — 18:00',
            admission: 'Free',
            venue: 'Under Stand Avenue, Art Stand',
          },
          address: '63 Wangsimni-ro, Seongdong-gu, Seoul',
          mapBtn: 'Naver Map',
          copyBtn: 'Copy Address',
          copiedBtn: 'Copied ✓',
        },
      },
    },
  };
})();
