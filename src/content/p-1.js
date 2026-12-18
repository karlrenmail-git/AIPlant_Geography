(function () {
  GEO.registerUnit({
    id: 'p-1',
    book: '小学入门',
    order: 110,
    title: '第一单元 认识方向与地图入门',
    icon: '🧭',
    color: '#ff9800',
    lessons: [
      {
        id: 'p-1-1',
        title: '东南西北与八个方向',
        icon: '🧭',
        intro: '如果你在游乐园里和小伙伴走散了，怎么在电话里说清楚“我在摩天轮的哪一边”？先来解锁方向魔法吧！',
        anims: [
          { id: 'compass', step: 'compass', caption: '转动方向盘，牢记八个方向的位置' }
        ],
        cards: [
          {
            id: 'p-1-1-k1',
            title: '四个基本方向：东、南、西、北',
            text: '东、南、西、北是最基本的四个方向。东和西是一对相反的方向，南和北也是一对相反的方向。按照顺时针顺序转一圈，依次是东、南、西、北。',
            anim: { id: 'compass', step: 'compass' },
            tip: '记忆口诀：东西相对，南北相对；顺时针转是“东南西北”。'
          },
          {
            id: 'p-1-1-k2',
            title: '八个方向大家庭',
            text: '在东、南、西、北两两之间，还有四个斜方向：东和北之间是东北，东和南之间是东南，西和北之间是西北，西和南之间是西南。这八个方向合起来，能把周围任何位置说得清清楚楚。',
            anim: { id: 'compass', step: 'compass' },
            tip: '小窍门：斜方向总是把“东”或“西”放在前面说，比如东北、西南，不说“北东”。'
          },
          {
            id: 'p-1-1-k3',
            title: '方向是相对的',
            text: '描述位置时要先看“以谁为标准”。如果图书馆在教学楼的东面，那么反过来，教学楼就在图书馆的西面。面对不同方向站立时，你的前后左右对应的方向也会跟着转动。',
            tip: '小口诀：面朝北，背朝南，左西右东记心间！'
          }
        ],
        questions: [
          {
            k: 'p-1-1-k1',
            type: 'choice',
            q: '小明站在操场正中央，他面向北方站好，这时他的背后是什么方向？',
            options: ['东方', '南方', '西方', '东北方'],
            answer: 1,
            explain: '南和北是一对相反的方向，面朝北时，背后就是南方。'
          },
          {
            k: 'p-1-1-k1',
            type: 'order',
            q: '请按顺时针方向，把四个基本方向依次排好（从北开始）',
            items: ['北', '东', '南', '西'],
            explain: '沿着钟表指针转动的方向（顺时针），依次是北、东、南、西。'
          },
          {
            k: 'p-1-1-k1',
            type: 'fill',
            q: '东和___相对，南和___相对，它们是四个最基本的方向。',
            answers: ['西', '北'],
            pool: ['东', '南', '西', '北'],
            explain: '四个基本方向中，东与西相对，南与北相对。'
          },
          {
            k: 'p-1-1-k2',
            type: 'choice',
            q: '看下面的方向标，问号“？”处应该填哪个方向？',
            svg: '<svg viewBox="0 0 260 190"><rect width="260" height="190" rx="14" fill="#fff8eb"/><circle cx="130" cy="95" r="56" fill="#fff" stroke="#ff9800" stroke-width="2" stroke-dasharray="5,4"/><line x1="130" y1="30" x2="130" y2="160" stroke="#ff9800" stroke-width="2.5"/><line x1="65" y1="95" x2="195" y2="95" stroke="#ff9800" stroke-width="2.5"/><line x1="88" y1="53" x2="172" y2="137" stroke="#ffb74d" stroke-width="2"/><line x1="172" y1="53" x2="88" y2="137" stroke="#ffb74d" stroke-width="2"/><text x="130" y="22" text-anchor="middle" font-size="14" font-weight="bold" fill="#d84315">北</text><text x="130" y="178" text-anchor="middle" font-size="14" font-weight="bold" fill="#5d4037">南</text><text x="50" y="100" text-anchor="middle" font-size="14" font-weight="bold" fill="#5d4037">西</text><text x="210" y="100" text-anchor="middle" font-size="14" font-weight="bold" fill="#5d4037">东</text><circle cx="176" cy="49" r="14" fill="#ff7043"/><text x="176" y="54" text-anchor="middle" font-size="14" font-weight="bold" fill="#fff">?</text></svg>',
            options: ['西北', '东北', '东南', '西南'],
            answer: 1,
            explain: '问号位于东和北之间，所以是东北方向。'
          },
          {
            k: 'p-1-1-k2',
            type: 'match',
            q: '把每组方向和它们之间的斜方向连起来',
            pairs: [
              ['东和北之间', '东北'],
              ['东和南之间', '东南'],
              ['西和北之间', '西北'],
              ['西和南之间', '西南']
            ],
            explain: '斜方向由相邻的两个基本方向组合而成，且“东、西”写在前面。'
          },
          {
            k: 'p-1-1-k2',
            type: 'tf',
            q: '判断：西和南之间的方向通常叫做“南西”。',
            answer: false,
            explain: '习惯上总是把“东”或“西”放在前面，所以西和南之间叫做“西南”。'
          },
          {
            k: 'p-1-1-k2',
            type: 'sort',
            q: '把下面的方向分成“基本方向”和“斜方向”两类',
            buckets: ['基本方向', '斜方向'],
            items: [
              ['东', 0],
              ['东北', 1],
              ['南', 0],
              ['西南', 1],
              ['西', 0],
              ['西北', 1]
            ],
            explain: '东、南、西、北是四个基本方向；东北、东南、西北、西南是四个斜方向。'
          },
          {
            k: 'p-1-1-k3',
            type: 'choice',
            q: '小芳面向东方做早操，伸开双臂，这时她的左手边指向什么方向？',
            options: ['北方', '南方', '西方', '东方'],
            answer: 0,
            explain: '面向东方时，背后是西方，左手边是北方，右手边是南方。',
            hard: true
          },
          {
            k: 'p-1-1-k3',
            type: 'fill',
            q: '如果公园在小红家的东南方向，那么小红家就在公园的___方向。',
            answers: ['西北'],
            pool: ['东北', '西南', '西北', '东南'],
            explain: '东南与西北是一对相反的方向，互换观察点后方向正好相反。'
          },
          {
            k: 'p-1-1-k3',
            type: 'tf',
            q: '判断：不管你面向哪个方向站立，只要知道前面是哪边，就能推出后面、左边和右边分别是哪边。',
            answer: true,
            explain: '因为东、南、西、北的顺时针顺序永远不变，知道一个方向就能推算出其余方向。'
          }
        ],
        explain: [
          {
            k: 'p-1-1-k1',
            q: '如果你站在广场中央面向北方，怎样向同学介绍东、南、西、北四个方向？',
            points: ['前面是北，后面是南', '左手边是西，右手边是东', '顺时针转一圈依次是北、东、南、西']
          },
          {
            k: 'p-1-1-k3',
            q: '为什么说“动物园在学校东北面”和“学校在动物园西南面”说的是同一件事？',
            points: ['东北和西南是相反的方向', '两句话只是站的位置（参照标准）换了一下']
          }
        ]
      },
      {
        id: 'p-1-2',
        title: '大自然的天然指南针',
        icon: '☀️',
        intro: '去郊外秋游时手机没电了，也没有路牌，别慌！太阳、影子、星星和大树都会悄悄告诉你方向。',
        anims: [
          { id: 'compass', step: 'sun', caption: '观察太阳东升西落，学会用太阳辨方向' },
          { id: 'compass', step: 'shadow', caption: '拖动时间滑块，看看阳光下影子的变化' }
        ],
        cards: [
          {
            id: 'p-1-2-k1',
            title: '太阳是最准时的向导',
            text: '每天早晨，太阳从东方升起；傍晚，太阳从西方落下。在我国大部分地区，中午太阳高挂在正南方的天空。早晨面向太阳站立，前面是东，后面是西，左面是北，右面是南。',
            anim: { id: 'compass', step: 'sun' },
            tip: '儿歌：早晨起来，面向太阳，前面是东，后面是西，左面是北，右面是南。'
          },
          {
            id: 'p-1-2-k2',
            title: '影子和太阳“对着干”',
            text: '阳光照在物体上会产生影子，影子总是倒向太阳的反方向。在我国，早晨太阳在东，影子朝西；中午太阳在南，影子朝北且最短；傍晚太阳在西，影子朝东。',
            anim: { id: 'compass', step: 'shadow' },
            tip: '记住“太阳在哪边，影子跑对面”，中午影子最短、指向北方。'
          },
          {
            id: 'p-1-2-k3',
            title: '指南针与北极星',
            text: '指南针是我国古代四大发明之一，它里面的小磁针能自由转动，静止时一端总是指向北方（标有N，常涂成红色），另一端指向南方（标有S）。晴朗的夜晚，在北方天空找到高挂不动的北极星，面向它就是正北方。',
            anim: { id: 'compass', step: 'compass' },
            tip: '指南针上的 N 代表北（North），S 代表南（South）。'
          },
          {
            id: 'p-1-2-k4',
            title: '大树与积雪的小秘密',
            text: '在北半球的山林里，南面晒到的阳光更多，所以独棵大树南面的枝叶通常长得更茂密，树桩年轮南面更宽疏、北面更紧密；冬天山沟里，晒太阳多的一侧积雪化得更快。',
            tip: '植物爱晒太阳：在我国，南面阳光多，枝叶密、年轮宽。'
          }
        ],
        questions: [
          {
            k: 'p-1-2-k1',
            type: 'choice',
            q: '傍晚放学时，小亮面对红彤彤的夕阳走回家，这时他的左手边是什么方向？',
            options: ['东方', '西方', '南方', '北方'],
            answer: 2,
            explain: '傍晚太阳在西方，面对西方时，背后是东，左手边是南，右手边是北。'
          },
          {
            k: 'p-1-2-k1',
            type: 'fill',
            q: '每天早晨太阳从___方升起，在我国中午时太阳高挂在___方，傍晚从___方落下。',
            answers: ['东', '南', '西'],
            pool: ['东', '南', '西', '北'],
            explain: '太阳东升西落，在我国（北半球）正午时太阳位于正南方向。'
          },
          {
            k: 'p-1-2-k1',
            type: 'tf',
            q: '判断：早晨面向太阳，你的右边是北方。',
            answer: false,
            explain: '早晨面向东方时，左边是北方，右边是南方。'
          },
          {
            k: 'p-1-2-k2',
            type: 'choice',
            q: '看下面大树影子的示意图，此时大约是一天中的什么时候？',
            svg: '<svg viewBox="0 0 280 150"><rect width="280" height="150" rx="14" fill="#e8f5e9"/><rect y="110" width="280" height="40" fill="#c8e6c9"/><circle cx="235" cy="40" r="18" fill="#ffb300"/><text x="235" y="72" text-anchor="middle" font-size="12" fill="#e65100">东方</text><text x="45" y="72" text-anchor="middle" font-size="12" fill="#2e7d32">西方</text><ellipse cx="105" cy="122" rx="45" ry="7" fill="#66bb6a" opacity="0.65"/><rect x="145" y="78" width="12" height="44" fill="#795548"/><circle cx="151" cy="65" r="24" fill="#43a047"/><text x="105" y="142" text-anchor="middle" font-size="12" fill="#1b5e20">影子朝西</text></svg>',
            options: ['早晨', '中午', '傍晚', '半夜'],
            answer: 0,
            explain: '太阳在东方，影子倒向相反的西方，说明这时是早晨。'
          },
          {
            k: 'p-1-2-k2',
            type: 'match',
            q: '在我国，把一天中不同的时间和影子的方向连起来',
            pairs: [
              ['早晨', '影子朝西'],
              ['正午', '影子朝北且最短'],
              ['傍晚', '影子朝东']
            ],
            explain: '影子永远指向太阳的反方向：早晨太阳在东影朝西，中午太阳在南影朝北，傍晚太阳在西影朝东。'
          },
          {
            k: 'p-1-2-k2',
            type: 'tf',
            q: '判断：中午12点左右，旗杆的影子是一天中最长的。',
            answer: false,
            explain: '中午太阳最高，所以旗杆的影子是一天中最短的；早晚太阳低，影子才长。'
          },
          {
            k: 'p-1-2-k3',
            type: 'choice',
            q: '晴朗的夜晚在野外露营，小敏抬头找到了北极星，她朝着北极星的方向走，就是在往哪边走？',
            options: ['正东', '正南', '正西', '正北'],
            answer: 3,
            explain: '北极星几乎正对地球北极上空，高挂在正北方天空。'
          },
          {
            k: 'p-1-2-k3',
            type: 'fill',
            q: '指南针静止时，标有字母 N 的一端指向___方，标有字母 S 的一端指向___方。',
            answers: ['北', '南'],
            pool: ['东', '南', '西', '北'],
            explain: 'N 是北方（North）的缩写，S 是南方（South）的缩写。'
          },
          {
            k: 'p-1-2-k3',
            type: 'tf',
            q: '判断：阴天看不见太阳和星星时，指南针依然可以帮我们辨认方向。',
            answer: true,
            explain: '指南针依靠地球磁场指方向，不受阴天或黑夜影响。'
          },
          {
            k: 'p-1-2-k4',
            type: 'multi',
            q: '在北半球的野外，下面哪些自然现象可以帮我们辨别方向？（多选）',
            options: [
              '独棵大树枝叶更茂密的一面通常是南面',
              '树桩年轮较宽疏的一面通常是南面',
              '晴朗夜晚北极星高挂在正北方',
              '随便找一块小石头就能看出南北'
            ],
            answer: [0, 1, 2],
            explain: '我国位于北半球，南面阳光多，因此大树南面枝叶密、年轮宽；北极星也在正北。普通小石头无法辨别方向。'
          },
          {
            k: 'p-1-2-k4',
            type: 'sort',
            q: '把下面辨别方向的方法，分成“白天常用”和“夜晚或全天可用”两类',
            buckets: ['白天常用', '夜晚或全天可用'],
            items: [
              ['看太阳位置', 0],
              ['看阳光下影子', 0],
              ['看北极星', 1],
              ['用指南针', 1]
            ],
            explain: '太阳和影子需要阳光，白天常用；北极星在晴朗夜晚使用，指南针白天黑夜都能用。'
          },
          {
            k: 'p-1-2-k4',
            type: 'choice',
            q: '冬天下雪后，小红在北半球的一座小山上发现，山坡一面的积雪化得很快，另一面还积着厚厚的雪。积雪化得快的那一面更可能是？',
            options: ['北坡', '南坡', '山底', '山洞里'],
            answer: 1,
            explain: '北半球山体的南坡是向阳坡，晒到的阳光更多、更暖和，积雪化得更快。',
            hard: true
          }
        ],
        explain: [
          {
            k: 'p-1-2-k2',
            q: '太阳在天空移动时，大树的影子为什么也会跟着转动？',
            points: ['光沿直线传播，物体挡住阳光就形成影子', '影子总在太阳的反方向', '太阳从东到南再到西，影子就从西转到北再到东']
          },
          {
            k: 'p-1-2-k3',
            q: '如果在野外迷了路，你能说出至少三种辨别方向的办法吗？',
            points: ['白天看太阳东升西落或看影子', '夜晚晴天找正北方的北极星', '使用指南针（或观察大树南密北疏）']
          }
        ]
      },
      {
        id: 'p-1-3',
        title: '走进地图与平面图',
        icon: '🗺️',
        intro: '地球那么大，校园那么宽，怎么一下子装进一张小小的纸里？地图和平面图有三大秘密武器！',
        anims: [
          { id: 'mapread', step: 'direction', caption: '认识地图上的“上北下南，左西右东”' },
          { id: 'mapread', step: 'legend', caption: '认识常见的地图图例符号' },
          { id: 'mapread', step: 'scale', caption: '试试放大缩小，感受比例尺的神奇' }
        ],
        cards: [
          {
            id: 'p-1-3-k1',
            title: '地图上的方向规则',
            text: '看没有特殊标记的普通地图时，我们都遵守“上北下南，左西右东”的规则。如果地图角落画了一个带箭头的指向标，箭头一般指向北方，就要按指向标来定方向。',
            anim: { id: 'mapread', step: 'direction' },
            tip: '口诀：一般地图，上北下南，左西右东；见了指向标，先看箭头指哪边。'
          },
          {
            id: 'p-1-3-k2',
            title: '地图的“语言”——图例',
            text: '地图上用各种简单明了的符号来代表现实中的事物，比如蓝色的线条代表河流，黑白相间的线段代表铁路，五角星代表首都，这些符号和说明叫做图例。有了图例，一看就能读懂地图。',
            anim: { id: 'mapread', step: 'legend' },
            tip: '看地图先找“图例框”，它就像地图的翻译官！'
          },
          {
            id: 'p-1-3-k3',
            title: '神奇的“缩小镜”——比例尺',
            text: '要把几百米长的操场甚至整个中国画在纸上，必须按一定的比例把实际距离缩小。比例尺就告诉我们“图上1厘米代表实际多少米或多少千米”。',
            anim: { id: 'mapread', step: 'scale' },
            tip: '图上距离 × 比例尺代表的实际长度 = 真实距离。'
          },
          {
            id: 'p-1-3-k4',
            title: '看懂校园和社区平面图',
            text: '平面图就像小鸟从正上方往下俯视拍下的简笔画，能清楚画出教学楼、操场、大门和道路的位置关系。学会看平面图，去动物园、商场或新学校都不会迷路！',
            tip: '方向、图例、比例尺，是看懂地图和平面图的“三件宝”。'
          }
        ],
        questions: [
          {
            k: 'p-1-3-k1',
            type: 'fill',
            q: '看普通地图时，一般遵守“上___下___，左___右___”的规则。',
            answers: ['北', '南', '西', '东'],
            pool: ['东', '南', '西', '北', '中'],
            explain: '没有指向标和经纬网的普通地图，统一采用“上北下南，左西右东”。'
          },
          {
            k: 'p-1-3-k1',
            type: 'map',
            q: '用“上北下南”的规则，在中国地图最南边找一找海南省，点击它！',
            map: 'china',
            target: { codes: ['海南'] },
            explain: '按上北下南的规则，海南省位于我国地图的南部（下方）。'
          },
          {
            k: 'p-1-3-k1',
            type: 'tf',
            q: '判断：如果一张校园平面图右上角画了指向标，我们应该优先按指向标的箭头方向来判断北方。',
            answer: true,
            explain: '有指向标的地图，必须以指向标箭头指示的北方为准。'
          },
          {
            k: 'p-1-3-k2',
            type: 'match',
            q: '把地图上常见的图例含义和生活事物连起来',
            pairs: [
              ['五角星 ★', '首都'],
              ['蓝色弯曲的线', '河流'],
              ['黑白相间的长线', '铁路'],
              ['绿色大片区域', '公园或绿地']
            ],
            explain: '图例用直观的图形和颜色代表地理事物，方便快速识别。'
          },
          {
            k: 'p-1-3-k2',
            type: 'choice',
            q: '小华第一次看一张旅游景区地图，不知道图里的小帐篷图案是什么意思，他最应该先看哪里？',
            options: ['地图的图例', '地图的边框颜色', '纸张的厚度', '地图背面'],
            answer: 0,
            explain: '图例专门用来解释地图上各种符号代表的含义。'
          },
          {
            k: 'p-1-3-k2',
            type: 'tf',
            q: '判断：图例只画图案，不写任何文字说明。',
            answer: false,
            explain: '图例既包含符号，也会配上简短的文字说明，这样大家才能看懂符号代表什么。'
          },
          {
            k: 'p-1-3-k3',
            type: 'choice',
            q: '一张校园平面图的比例尺写着“图上1厘米代表实际50米”。量得大门到教学楼图上距离是2厘米，实际有多远？',
            options: ['50米', '100米', '200米', '52米'],
            answer: 1,
            explain: '图上1厘米代表50米，2厘米就是 2 × 50 = 100米。'
          },
          {
            k: 'p-1-3-k3',
            type: 'fill',
            q: '地图把真实世界按比例缩小画到纸上，表示缩小程度的要素叫做___。',
            answers: ['比例尺'],
            pool: ['比例尺', '指南针', '温度计', '图例'],
            explain: '比例尺表示图上距离比实地距离缩小的程度。'
          },
          {
            k: 'p-1-3-k3',
            type: 'choice',
            q: '同样大小的两张纸，一张画“我们学校平面图”，一张画“中国地图”，哪一张画出的道路和房子更详细？',
            options: ['我们学校平面图', '中国地图', '两张一样详细', '两张都看不清'],
            answer: 0,
            explain: '画的范围越小（如学校），比例尺越大，能画出的内容就越详细。',
            hard: true
          },
          {
            k: 'p-1-3-k4',
            type: 'choice',
            q: '看下面的“阳光小学平面图”，操场在教学楼的什么方向？',
            svg: '<svg viewBox="0 0 300 200"><rect width="300" height="200" rx="14" fill="#f5f9ff"/><text x="150" y="22" text-anchor="middle" font-size="14" font-weight="bold" fill="#1565c0">阳光小学平面图</text><line x1="270" y1="54" x2="270" y2="26" stroke="#d84315" stroke-width="2.5"/><polygon points="270,20 264,32 276,32" fill="#d84315"/><text x="270" y="68" text-anchor="middle" font-size="12" font-weight="bold" fill="#d84315">北</text><rect x="35" y="45" width="90" height="45" rx="6" fill="#90caf9" stroke="#1e88e5" stroke-width="2"/><text x="80" y="72" text-anchor="middle" font-size="13" fill="#0d47a1">图书馆</text><rect x="35" y="115" width="90" height="45" rx="6" fill="#ffcc80" stroke="#fb8c00" stroke-width="2"/><text x="80" y="142" text-anchor="middle" font-size="13" fill="#e65100">教学楼</text><rect x="155" y="105" width="95" height="65" rx="14" fill="#a5d6a7" stroke="#43a047" stroke-width="2"/><text x="202" y="142" text-anchor="middle" font-size="13" fill="#1b5e20">操场</text><rect x="118" y="176" width="54" height="18" rx="4" fill="#ef9a9a"/><text x="145" y="190" text-anchor="middle" font-size="12" fill="#b71c1c">校门</text></svg>',
            options: ['正北方向', '正东方向', '正西方向', '正南方向'],
            answer: 1,
            explain: '指向标向上指北，遵守上北下南、左西右东，操场在教学楼的右边，也就是正东方向。'
          },
          {
            k: 'p-1-3-k4',
            type: 'choice',
            q: '再看上面那张阳光小学平面图，图书馆在教学楼的什么方向？',
            svg: '<svg viewBox="0 0 300 200"><rect width="300" height="200" rx="14" fill="#f5f9ff"/><text x="150" y="22" text-anchor="middle" font-size="14" font-weight="bold" fill="#1565c0">阳光小学平面图</text><line x1="270" y1="54" x2="270" y2="26" stroke="#d84315" stroke-width="2.5"/><polygon points="270,20 264,32 276,32" fill="#d84315"/><text x="270" y="68" text-anchor="middle" font-size="12" font-weight="bold" fill="#d84315">北</text><rect x="35" y="45" width="90" height="45" rx="6" fill="#90caf9" stroke="#1e88e5" stroke-width="2"/><text x="80" y="72" text-anchor="middle" font-size="13" fill="#0d47a1">图书馆</text><rect x="35" y="115" width="90" height="45" rx="6" fill="#ffcc80" stroke="#fb8c00" stroke-width="2"/><text x="80" y="142" text-anchor="middle" font-size="13" fill="#e65100">教学楼</text><rect x="155" y="105" width="95" height="65" rx="14" fill="#a5d6a7" stroke="#43a047" stroke-width="2"/><text x="202" y="142" text-anchor="middle" font-size="13" fill="#1b5e20">操场</text><rect x="118" y="176" width="54" height="18" rx="4" fill="#ef9a9a"/><text x="145" y="190" text-anchor="middle" font-size="12" fill="#b71c1c">校门</text></svg>',
            options: ['正北方向', '正东方向', '东南方向', '正南方向'],
            answer: 0,
            explain: '图书馆位于教学楼的正上方，按“上北下南”判断，是正北方向。'
          },
          {
            k: 'p-1-3-k4',
            type: 'multi',
            q: '如果你想自己画一张“我家到学校的路线平面图”，应该在图上标出哪些要素？（多选）',
            options: ['方向（或指向标）', '图例（如学校、超市符号）', '大概的比例尺', '今天中午吃了什么菜'],
            answer: [0, 1, 2],
            explain: '方向、图例和比例尺是地图与平面图的三要素，能让别人一眼看懂路线。'
          }
        ],
        explain: [
          {
            k: 'p-1-3-k1',
            q: '拿到一张陌生的动物园导览图，你应该怎样快速找到大熊猫馆？',
            points: ['先看图例，找到大熊猫馆的符号和位置', '再看方向（上北下南左西右东或指向标），确定自己在大门哪边', '沿着道路规划一条最近的路线']
          },
          {
            k: 'p-1-3-k3',
            q: '为什么地图上一定要有比例尺？',
            points: ['真实世界太大，不能按原大小画在纸上', '比例尺告诉我们缩小了多少倍', '有比例尺才能估算两地之间的真实距离']
          }
        ]
      }
    ]
  });
})();
