window.ARK = window.ARK || {};

window.ARK.DATA = {
  MAPS: {
    chernobog: {
      id: 'chernobog',
      name: '切尔诺伯格·冻土废墟',
      enName: 'CHERNOBOG · RUINS',
      tag: '雪境废墟',
      topology: 'infinite',
      topologyLabel: '四向无限雪原',
      accent: '#38bdf8',
      accent2: '#facc15',
      bg: '#141920',
      grid: 'rgba(148, 163, 184, 0.08)',
      floorAccent: '#1e293b',
      borderColor: '#facc15',
      hazardType: 'frost',
      hazardName: '源石冰晶',
      hazardDesc: '场地周期浮现可拾取的「源石冰晶」，拾取后获得 15 秒【冰晶赐福】：全队伤害 +40%、移动速度 +30%。',
      mapBuff: { name: '冰晶赐福', duration: 15, color: '#38bdf8', icon: '冰', desc: '全队伤害 +40%、移动速度 +30%' },
      // 双 Boss 随机路线：每把开局从池中随机锁定一位关底 Boss（无需信物解锁）
      bossIds: ['frostnova', 'patriot'],
      enemies: ['slug', 'soldier', 'hound_pro', 'yeti_caster', 'snow_sniper', 'shield_captain'],
      elites: ['heavy_defender', 'elite_caster'],
      // 分阶段波次：at = 该阶段开始的秒数，pool = 本阶段可用常规怪，batch = 每批刷怪数，elites = 本阶段每轮精锐个数（0 = 不出精锐）
      // 精锐位只放官方图鉴 enemyLevel=ELITE 的兵种；普通池只放 official NORMAL 的兵种
      phases: [
        { at: 0, name: '源石虫潮', pool: ['slug'], batch: 1, elites: 0, note: '源石虫从废墟缝隙里涌出' },
        { at: 45, name: '巡逻小队', pool: ['slug', 'soldier'], batch: 1, elites: 0, note: '整合运动巡逻队进场' },
        { at: 95, name: '猎犬突袭', pool: ['slug', 'soldier', 'hound_pro'], batch: 2, elites: 0, note: '猎狗高速扑咬' },
        { at: 145, name: '雪原枪线', pool: ['soldier', 'hound_pro', 'yeti_caster', 'snow_sniper'], batch: 2, elites: 0, note: '雪怪术师与狙击手开始远程压制' },
        { at: 200, name: '盾阵推进', pool: ['soldier', 'hound_pro', 'yeti_caster', 'snow_sniper', 'shield_captain'], batch: 3, elites: 1, note: '机动盾兵顶盾压上，精锐单位登场' },
        { at: 300, name: '全军压上', pool: ['slug', 'soldier', 'hound_pro', 'yeti_caster', 'snow_sniper', 'shield_captain'], batch: 4, elites: 2, note: '整合运动全线突入，精锐成对出现' }
      ],
      summary: '整合运动徘徊的废墟雪原。关底强敌每把随机：或将迎战雪怪小队队长【霜星】，或直面温迪戈老兵【爱国者】。'
    },
    iberia: {
      id: 'iberia',
      name: '伊比利亚·溟痕海岸',
      enName: 'IBERIA · NETHERSEA',
      tag: '溟痕侵蚀',
      topology: 'vertical',
      corridorHalf: 520,
      topologyLabel: '纵向无限海岸',
      accent: '#a855f7',
      accent2: '#22d3ee',
      bg: '#0c1220',
      grid: 'rgba(139, 92, 246, 0.09)',
      floorAccent: '#1b1433',
      borderColor: '#a855f7',
      hazardType: 'nethersea',
      hazardName: '净海结晶',
      hazardDesc: '场地周期浮现可拾取的「净海结晶」，拾取后获得 15 秒【溟海共鸣】：立刻清除神经损伤并免疫累积，全队伤害 +35%、攻击速度 +30%。',
      mapBuff: { name: '溟海共鸣', duration: 15, color: '#c084fc', icon: '溟', desc: '立刻清除神经损伤并免疫累积，全队伤害 +35%、攻击速度 +30%' },
      // 双 Boss 随机路线：溟痕母体或斯图提斐拉号的大群意志，每把随机其一压阵
      bossIds: ['isharmla', 'dsdevr'],
      enemies: ['sea_runner', 'sea_born', 'sea_floater', 'deep_spitter', 'deep_stalker', 'deep_splasher'],
      elites: ['deep_tracer', 'sea_reefer', 'reef_alpha', 'tide_caller'],
      phases: [
        { at: 0, name: '潮汐爬行体', pool: ['sea_runner'], batch: 1, elites: 0, note: '壳海狂奔者贴着礁石窜上来' },
        { at: 45, name: '溟生体浮现', pool: ['sea_runner', 'sea_born'], batch: 1, elites: 0, note: '底海滑动者成形' },
        { at: 95, name: '深海游弋', pool: ['sea_runner', 'sea_born', 'sea_floater'], batch: 2, elites: 0, note: '浮海飘航者发射追踪弹' },
        { at: 145, name: '猎食者入场', pool: ['sea_born', 'sea_floater', 'deep_spitter', 'deep_stalker'], batch: 2, elites: 0, note: '脊海喷吐者与深溟猎食者压上' },
        { at: 200, name: '深溟喷溅', pool: ['sea_floater', 'deep_spitter', 'deep_stalker', 'deep_splasher'], batch: 3, elites: 1, note: '深溟喷溅者铺开孢子，精锐单位出现' },
        { at: 300, name: '海嗣倾巢', pool: ['sea_runner', 'sea_born', 'sea_floater', 'deep_spitter', 'deep_stalker', 'deep_splasher'], batch: 4, elites: 2, note: '海嗣全线涌岸，精锐成对' }
      ],
      summary: '被海嗣与溟痕吞噬的潮湿礁岸，擅长高速突袭与精神损伤压制。关底强敌每把随机：【盐风主教昆图斯】或【“屠谕者”，大群意志】。'
    },
    laterano: {
      id: 'laterano',
      name: '拉特兰·圣城回廊',
      enName: 'LATERANO · SANCTUM',
      tag: '圣光共振',
      topology: 'horizontal',
      corridorHalf: 440,
      topologyLabel: '横向无限长廊',
      accent: '#f59e0b',
      accent2: '#fef08a',
      bg: '#1c1917',
      grid: 'rgba(245, 158, 11, 0.09)',
      floorAccent: '#292524',
      borderColor: '#f59e0b',
      hazardType: 'halo',
      hazardName: '圣光符文',
      hazardDesc: '场地周期浮现可拾取的「圣光符文」，拾取后获得 15 秒【圣光共鸣】：全队攻击速度 +40%、SP 回复速度 +60%。',
      mapBuff: { name: '圣光共鸣', duration: 15, color: '#facc15', icon: '光', desc: '全队攻击速度 +40%、SP 回复速度 +60%' },
      // 双 Boss 随机路线：寻路者领袖或育婴圣堂的“圣徒”，每把随机其一压阵
      bossIds: ['andoain', 'pope'],
      enemies: ['path_sniper', 'candy_cart', 'path_soldier', 'path_raider', 'sanctum_knight', 'path_caster'],
      elites: ['path_confectioner', 'sanctum_preacher', 'path_envoy', 'path_saboteur'],
      phases: [
        { at: 0, name: '圣城铳线', pool: ['path_sniper'], batch: 1, elites: 0, note: '寻路者狙击手在回廊尽头架铳' },
        { at: 45, name: '糖果车突入', pool: ['path_sniper', 'candy_cart'], batch: 1, elites: 0, note: '糖果车循着热气追踪而来' },
        { at: 95, name: '寻路者列阵', pool: ['path_sniper', 'candy_cart', 'path_soldier'], batch: 2, elites: 0, note: '寻路者战士持剑推进' },
        { at: 145, name: '术师掩护', pool: ['path_soldier', 'path_raider', 'path_caster', 'path_sniper'], batch: 2, elites: 0, note: '寻路者突击手与术师混编压上' },
        { at: 200, name: '圣堂介入', pool: ['path_raider', 'path_caster', 'sanctum_knight', 'candy_cart'], batch: 3, elites: 1, note: '圣堂剑士列阵，精锐单位登场' },
        { at: 300, name: '圣光审判', pool: ['path_sniper', 'candy_cart', 'path_soldier', 'path_raider', 'sanctum_knight', 'path_caster'], batch: 4, elites: 2, note: '寻路者与圣堂全线出动，精锐成对' }
      ],
      summary: '大理石与光环交织的萨科塔圣城，敌方火力密集且擅长远程炮击。关底强敌每把随机：寻路者【“殉道者”，安多恩】或育婴圣堂的【“圣徒”】。'
    },
    yan: {
      id: 'yan',
      name: '炎国·画中百灶',
      enName: 'YAN · PAINTED REALM',
      tag: '晦明交替',
      topology: 'infinite',
      topologyLabel: '四向无限画卷',
      accent: '#10b981',
      accent2: '#ef4444',
      bg: '#111a18',
      grid: 'rgba(16, 185, 129, 0.08)',
      floorAccent: '#1a2926',
      borderColor: '#ef4444',
      hazardType: 'ink_duality',
      hazardName: '画境灵墨',
      hazardDesc: '场地周期浮现可拾取的「画境灵墨」，拾取后获得 15 秒【晦明加护】：全队伤害 +80%，并每 1.6 秒释放一次随当前晦/明变色的墨爆。',
      mapBuff: { name: '晦明加护', duration: 15, color: '#34d399', icon: '墨', desc: '全队伤害 +80%，每 1.6 秒触发一次墨爆范围法伤' },
      // 双 Boss 随机路线：画境墨魁或岁兽阴影，每把随机其一压阵
      bossIds: ['free', 'sui'],
      // 直接刷新的只有“阿咬 / 磨砻 / 俗心”；木制瑞印、小说卷轴是磨砻 / 俗心被击倒后的分裂体，
      // 列在这里只用于简报「区域敌人生态」展示与无阶段波次的兜底（带 summonedOnly 标记，不进任何 phase 池）
      enemies: ['ink_spirit', 'scroll', 'celadon_teapot', 'vessel_ghost', 'free_phantom'],
      elites: ['ink_wave', 'ink_porcelain', 'ink_surge', 'ink_wrath'],
      phases: [
        { at: 0, name: '墨魉群聚', pool: ['ink_spirit'], batch: 1, elites: 0, note: '墨魉“阿咬”从画卷里蹦出来' },
        { at: 45, name: '磨砻入画', pool: ['ink_spirit', 'scroll'], batch: 1, elites: 0, note: '磨砻登场：击倒后会分裂出 2 个木制瑞印' },
        { at: 95, name: '俗心成伥', pool: ['ink_spirit', 'scroll', 'celadon_teapot'], batch: 2, elites: 0, note: '俗心登场：击倒后会分裂出 3 个小说卷轴' },
        { at: 145, name: '器伥成潮', pool: ['ink_spirit', 'scroll', 'celadon_teapot'], batch: 2, elites: 0, note: '磨砻与俗心成片倒下，分裂体铺满画卷' },
        { at: 200, name: '精锐入画', pool: ['ink_spirit', 'scroll', 'celadon_teapot'], batch: 3, elites: 1, note: '精锐器伥入画，精英单位登场' },
        { at: 300, name: '墨尽天明', pool: ['ink_spirit', 'scroll', 'celadon_teapot'], batch: 4, elites: 2, note: '画中百灶全军压上，精锐成对' }
      ],
      summary: '笔墨丹青构筑的画境世界，掌握晦明节拍即可反客为主清扫群怪。关底强敌每把随机：【“自在”】或岁兽阴影【岁相】。'
    }
  },

  // tier：fodder 杂兵 / normal 常规 / ranged 远程 / tank 重甲 / elite 精锐
  // 每张图 6 只常规（MAPS.enemies，由弱到强）+ 精锐池（MAPS.elites，只给精锐波次抽）
  // 阵营规则：每张图只放该地区的官方敌人；精锐池只放官方图鉴 enemyLevel=ELITE 的兵种，
  // 官方仅仅是 NORMAL 的兵种绝不放进精锐池，也不做换色。
  // 全部使用方舟官方敌人 Q 版小人（assets/enemies/<id>.png，由官方 spine 模型渲染）
  ENEMIES: {
    // ===== 切尔诺伯格 · 冻土废墟（整合运动 / 雪怪小队）=====
    slug: { id: 'slug', name: '源石虫', tier: 'fodder', hp: 32, atk: 8, speed: 92, radius: 13, color: '#eab308', xp: 10, res: 0, def: 0, icon: '虫' },
    soldier: { id: 'soldier', name: '士兵', tier: 'fodder', hp: 62, atk: 12, speed: 70, radius: 15, color: '#94a3b8', xp: 15, res: 0, def: 5, icon: '兵' },
    hound_pro: { id: 'hound_pro', name: '猎狗', tier: 'fodder', hp: 46, atk: 10, speed: 138, radius: 13, color: '#f97316', xp: 12, res: 0, def: 0, icon: '犬' },
    yeti_caster: { id: 'yeti_caster', name: '雪怪术师', tier: 'ranged', hp: 85, atk: 13, speed: 54, radius: 16, color: '#38bdf8', xp: 24, res: 25, def: 4, ranged: true, shootCd: 2.6, projSpeed: 210, projColor: '#7dd3fc', icon: '术' },
    snow_sniper: {
      id: 'snow_sniper', name: '雪怪狙击手', tier: 'ranged',
      hp: 78, atk: 12, speed: 66, radius: 15, color: '#67e8f9', xp: 23, res: 15, def: 4,
      ranged: true, shootCd: 1.6, projSpeed: 320, projColor: '#93c5fd', icon: '狙'
    },
    // 机动盾兵在方舟图鉴里是 NORMAL，所以只能当常规重甲，不能算精锐
    shield_captain: {
      id: 'shield_captain', name: '机动盾兵', tier: 'tank',
      hp: 170, atk: 16, speed: 44, radius: 20, color: '#f59e0b', xp: 32, res: 10, def: 28, ingotChance: 0.4, icon: '盾'
    },
    // 重装防御者在方舟图鉴里是 ELITE，精锐位当之无愧
    heavy_defender: {
      id: 'heavy_defender', name: '重装防御者', tier: 'elite',
      hp: 215, atk: 20, speed: 42, radius: 22, color: '#64748b', xp: 44, res: 10, def: 40, ingotChance: 0.55, icon: '重'
    },
    elite_caster: {
      id: 'elite_caster', name: '高阶术师', tier: 'elite',
      hp: 170, atk: 26, speed: 48, radius: 19, color: '#c4b5fd', xp: 44, res: 30, def: 8,
      ranged: true, shootCd: 2.4, projSpeed: 205, projColor: '#c4b5fd', ingotChance: 0.55, icon: '法'
    },

    // ===== 伊比利亚 · 溟痕海岸（海嗣 / 恐鱼）=====
    sea_runner: { id: 'sea_runner', name: '壳海狂奔者', tier: 'fodder', hp: 46, atk: 11, speed: 120, radius: 14, color: '#c084fc', xp: 14, res: 10, def: 0, nervousHit: 10, icon: '猎' },
    sea_born: { id: 'sea_born', name: '底海滑动者', tier: 'normal', hp: 110, atk: 14, speed: 82, radius: 17, color: '#d8b4fe', xp: 26, res: 15, def: 8, nervousHit: 18, icon: '溟' },
    sea_floater: { id: 'sea_floater', name: '浮海飘航者', tier: 'ranged', hp: 74, atk: 12, speed: 58, radius: 15, color: '#22d3ee', xp: 22, res: 20, def: 5, ranged: true, homing: true, shootCd: 2.9, projSpeed: 150, projColor: '#a855f7', nervousHit: 14, icon: '浮' },
    deep_spitter: {
      id: 'deep_spitter', name: '脊海喷吐者', tier: 'ranged',
      hp: 88, atk: 15, speed: 50, radius: 16, color: '#a78bfa', xp: 27, res: 18, def: 6,
      mortar: true, shootCd: 3.0, nervousHit: 12, icon: '溅'
    },
    // 新增：愚人号时期的 NORMAL 恐鱼，补足常规池（原本误把两只 ELITE 塞进了常规位）
    deep_stalker: {
      id: 'deep_stalker', name: '深溟猎食者', tier: 'normal',
      hp: 105, atk: 15, speed: 84, radius: 17, color: '#818cf8', xp: 28, res: 15, def: 10, nervousHit: 16, icon: '逐'
    },
    deep_splasher: {
      id: 'deep_splasher', name: '深溟喷溅者', tier: 'ranged',
      hp: 92, atk: 15, speed: 52, radius: 16, color: '#60a5fa', xp: 27, res: 20, def: 12,
      mortar: true, shootCd: 2.9, nervousHit: 12, icon: '孢'
    },
    // 以下四只在方舟图鉴里全是 ELITE，统一进精锐池
    deep_tracer: {
      id: 'deep_tracer', name: '钵海收割者', tier: 'elite',
      hp: 175, atk: 20, speed: 74, radius: 19, color: '#818cf8', xp: 44, res: 24, def: 10, nervousHit: 16, ingotChance: 0.55, icon: '痕'
    },
    sea_reefer: {
      id: 'sea_reefer', name: '囊海爬行者', tier: 'elite',
      hp: 225, atk: 22, speed: 46, radius: 23, color: '#7e22ce', xp: 46, res: 22, def: 26, nervousHit: 14, ingotChance: 0.6, icon: '礁'
    },
    reef_alpha: {
      id: 'reef_alpha', name: '始海穿刺者', tier: 'elite',
      hp: 250, atk: 22, speed: 46, radius: 24, color: '#22d3ee', xp: 46, res: 24, def: 26, nervousHit: 16, ingotChance: 0.6, icon: '富'
    },
    tide_caller: {
      id: 'tide_caller', name: '首言者', tier: 'elite',
      hp: 180, atk: 24, speed: 52, radius: 19, color: '#a5b4fc', xp: 45, res: 32, def: 10,
      ranged: true, shootCd: 2.0, projSpeed: 190, projColor: '#a5b4fc', nervousHit: 18, ingotChance: 0.55, icon: '潮'
    },

    // ===== 拉特兰 · 圣城回廊（寻路者 + 育婴圣堂，全部出自拉特兰剧情线）=====
    path_sniper: { id: 'path_sniper', name: '寻路者狙击手', tier: 'fodder', hp: 62, atk: 11, speed: 62, radius: 15, color: '#fbbf24', xp: 18, res: 5, def: 4, ranged: true, shootCd: 2.1, projSpeed: 310, projColor: '#fde047', icon: '铳' },
    candy_cart: { id: 'candy_cart', name: '糖果车', tier: 'fodder', hp: 42, atk: 24, speed: 132, radius: 14, color: '#fb7185', xp: 16, res: 0, def: 0, explodeOnHit: true, icon: '糖' },
    path_soldier: { id: 'path_soldier', name: '寻路者战士', tier: 'normal', hp: 96, atk: 13, speed: 72, radius: 16, color: '#38bdf8', xp: 24, res: 10, def: 8, icon: '战' },
    path_raider: { id: 'path_raider', name: '寻路者突击手', tier: 'normal', hp: 82, atk: 14, speed: 112, radius: 15, color: '#22d3ee', xp: 24, res: 5, def: 5, icon: '突' },
    sanctum_knight: { id: 'sanctum_knight', name: '圣堂剑士', tier: 'normal', hp: 155, atk: 17, speed: 58, radius: 19, color: '#e0f2fe', xp: 30, res: 10, def: 22, ingotChance: 0.4, icon: '圣' },
    path_caster: {
      id: 'path_caster', name: '寻路者术师', tier: 'ranged',
      hp: 84, atk: 15, speed: 54, radius: 16, color: '#c4b5fd', xp: 26, res: 26, def: 4,
      ranged: true, shootCd: 2.5, projSpeed: 205, projColor: '#c4b5fd', icon: '术'
    },
    // 四只官方 ELITE：甜品商 / 布道员 / 信使 / 阵地破坏者
    path_confectioner: {
      id: 'path_confectioner', name: '寻路者甜品商', tier: 'elite',
      hp: 185, atk: 22, speed: 66, radius: 20, color: '#f9a8d4', xp: 44, res: 15, def: 16, ingotChance: 0.55, icon: '甜'
    },
    sanctum_preacher: {
      id: 'sanctum_preacher', name: '圣堂布道员', tier: 'elite',
      hp: 180, atk: 26, speed: 50, radius: 19, color: '#facc15', xp: 45, res: 30, def: 10,
      ranged: true, shootCd: 2.2, projSpeed: 220, projColor: '#fde68a', ingotChance: 0.55, icon: '布'
    },
    path_envoy: {
      id: 'path_envoy', name: '寻路者信使', tier: 'elite',
      hp: 190, atk: 25, speed: 78, radius: 19, color: '#e879f9', xp: 46, res: 28, def: 12,
      ranged: true, shootCd: 1.9, projSpeed: 250, projColor: '#e879f9', ingotChance: 0.55, icon: '信'
    },
    path_saboteur: {
      id: 'path_saboteur', name: '寻路者阵地破坏者', tier: 'elite',
      hp: 205, atk: 24, speed: 44, radius: 21, color: '#f97316', xp: 46, res: 10, def: 22,
      mortar: true, shootCd: 3.2, ingotChance: 0.55, icon: '炮'
    },

    // ===== 炎国 · 画中百灶（墨魉 + 岁相器伥，出自「画中人」）=====
    // 官方机制：磨砻被击倒后生成 2 个【木制瑞印】，俗心被击倒后生成 3 个【小说卷轴】。
    // 所以木制瑞印 / 小说卷轴是分裂体（summonedOnly），不进任何直接刷新池。
    ink_spirit: { id: 'ink_spirit', name: '“阿咬”', tier: 'fodder', hp: 40, atk: 10, speed: 108, radius: 13, color: '#34d399', xp: 11, res: 10, def: 0, icon: '咬' },
    vessel_ghost: { id: 'vessel_ghost', name: '木制瑞印', tier: 'ranged', hp: 78, atk: 12, speed: 56, radius: 15, color: '#ef4444', xp: 22, res: 25, def: 5, ranged: true, shootCd: 2.4, projSpeed: 200, projColor: '#fca5a5', icon: '器', summonedOnly: true },
    scroll: {
      id: 'scroll', name: '磨砻', tier: 'normal',
      hp: 108, atk: 14, speed: 60, radius: 17, color: '#f5d0a9', xp: 27, res: 22, def: 8,
      ranged: true, shootCd: 2.2, projSpeed: 200, projColor: '#f5d0a9', icon: '磨',
      splitOnDeath: { id: 'vessel_ghost', count: 2 }
    },
    celadon_teapot: {
      id: 'celadon_teapot', name: '俗心', tier: 'tank',
      hp: 170, atk: 16, speed: 52, radius: 20, color: '#7dd3fc', xp: 32, res: 12, def: 28, ingotChance: 0.45, icon: '俗',
      splitOnDeath: { id: 'free_phantom', count: 3 }
    },
    free_phantom: { id: 'free_phantom', name: '小说卷轴', tier: 'normal', hp: 105, atk: 15, speed: 78, radius: 17, color: '#f8fafc', xp: 28, res: 25, def: 10, icon: '卷', summonedOnly: true },
    // 磐蟹不是炎国怪（通用感染生物，出场于主线 2-8 / 火蓝之心 / 多索雷斯等）：
    // 已从炎国波次移除，数据与官方立绘保留，留给以后对应的地图，不进任何现役波次。
    rock_crab: { id: 'rock_crab', name: '磐蟹', tier: 'tank', hp: 195, atk: 17, speed: 44, radius: 21, color: '#34d399', xp: 35, res: 10, def: 36, ingotChance: 0.5, icon: '磐' },
    // 四只官方 ELITE：身观 / 青花 / 墨浪 / “盛怒”（磨砻原本只是 NORMAL，已降回常规位）
    ink_wave: {
      id: 'ink_wave', name: '身观', tier: 'elite',
      hp: 180, atk: 24, speed: 58, radius: 19, color: '#94a3b8', xp: 44, res: 32, def: 12,
      ranged: true, shootCd: 2.0, projSpeed: 215, projColor: '#cbd5e1', ingotChance: 0.55, icon: '观'
    },
    ink_porcelain: {
      id: 'ink_porcelain', name: '青花', tier: 'elite',
      hp: 175, atk: 27, speed: 54, radius: 19, color: '#38bdf8', xp: 45, res: 34, def: 10,
      ranged: true, shootCd: 2.1, projSpeed: 230, projColor: '#7dd3fc', ingotChance: 0.55, icon: '瓷'
    },
    ink_surge: {
      id: 'ink_surge', name: '墨浪', tier: 'elite',
      hp: 235, atk: 25, speed: 50, radius: 22, color: '#2dd4bf', xp: 46, res: 22, def: 34, ingotChance: 0.6, icon: '浪'
    },
    ink_wrath: {
      id: 'ink_wrath', name: '“盛怒”', tier: 'elite',
      hp: 250, atk: 28, speed: 46, radius: 23, color: '#ef4444', xp: 46, res: 18, def: 30, ingotChance: 0.6, icon: '怒'
    },
  },

  // 预留阵营：不参与任何现有地图与波次，等做对应地区的地图时整组挂到 MAPS 上即可。
  // 立绘同样是官方 spine 渲染图（assets/enemies/<id>.png），命名统一 kz_ 前缀。
  RESERVED_FACTIONS: {
    kazimierz: {
      id: 'kazimierz',
      name: '卡西米尔 · 大骑士领',
      note: '骑士竞技与商业联合会的地盘：无胄盟 + 各骑士团 + 赞助商无人机。暂未开放地图。',
      enemies: {
        kz_gunner: { id: 'kz_gunner', name: '无胄盟弩手', tier: 'fodder', hp: 64, atk: 11, speed: 64, radius: 15, color: '#fbbf24', xp: 18, res: 5, def: 5, ranged: true, shootCd: 2.1, projSpeed: 310, projColor: '#fde047', icon: '弩' },
        kz_breacher: { id: 'kz_breacher', name: '无人爆破艇', tier: 'fodder', hp: 42, atk: 24, speed: 132, radius: 14, color: '#fb7185', xp: 16, res: 0, def: 0, explodeOnHit: true, icon: '艇' },
        kz_drone_promo: { id: 'kz_drone_promo', name: '斗志昂扬无人机', tier: 'normal', hp: 100, atk: 14, speed: 70, radius: 17, color: '#b45309', xp: 24, res: 15, def: 8, ranged: true, shootCd: 2.4, projSpeed: 200, projColor: '#fbbf24', icon: '播' },
        kz_knight_free: { id: 'kz_knight_free', name: '无名独立骑士', tier: 'normal', hp: 95, atk: 12, speed: 74, radius: 16, color: '#f9a8d4', xp: 26, res: 15, def: 8, icon: '骑' },
        kz_knight_shield: { id: 'kz_knight_shield', name: '持盾独立骑士', tier: 'tank', hp: 145, atk: 17, speed: 68, radius: 18, color: '#cbd5e1', xp: 29, res: 10, def: 18, ingotChance: 0.4, icon: '持' },
        kz_knight_blood: { id: 'kz_knight_blood', name: '沸血骑士团学徒', tier: 'normal', hp: 170, atk: 17, speed: 58, radius: 20, color: '#f59e0b', xp: 32, res: 15, def: 20, ingotChance: 0.45, icon: '沸' },
        kz_armorless_squad: { id: 'kz_armorless_squad', name: '无胄盟清扫小队', tier: 'ranged', hp: 115, atk: 22, speed: 42, radius: 18, color: '#f97316', xp: 30, res: 10, def: 10, mortar: true, shootCd: 3.4, icon: '清' },
        kz_knight_helm: { id: 'kz_knight_helm', name: '锋盔骑士团学徒', tier: 'elite', hp: 245, atk: 27, speed: 76, radius: 21, color: '#e2e8f0', xp: 45, res: 16, def: 28, ingotChance: 0.55, icon: '盔' },
        kz_nightmare: { id: 'kz_nightmare', name: '梦魇效仿者', tier: 'elite', hp: 210, atk: 25, speed: 62, radius: 20, color: '#f472b6', xp: 46, res: 28, def: 14, ranged: true, shootCd: 2.1, projSpeed: 240, projColor: '#f9a8d4', ingotChance: 0.55, icon: '魇' },
      },
      elites: ['kz_knight_helm', 'kz_nightmare'],
      boss: {
        id: 'kz_bloodknight',
        name: '血骑士狄开俄波利斯',
        title: '大骑士领感染者 · 英雄',
        hp: 10200,
        atk: 24,
        speed: 66,
        radius: 34,
        color: '#fbbf24',
        res: 24,
        def: 20,
        icon: '血',
        endingTitle: '卡西米尔结局 · 骑士的黄昏',
        endingDesc: '血骑士的铠甲在大骑士领的灯火中碎裂，感染者们终于等来了一位肯为他们举盾的人。'
      }
    }
  },

  BOSSES: {
    frostnova: {
      id: 'frostnova',
      name: '霜星',
      title: '雪怪小队队长 · 冬季的疤痕',
      hp: 9600,
      atk: 26,
      speed: 58,
      radius: 34,
      color: '#38bdf8',
      res: 32,
      def: 18,
      icon: '霜',
      endingTitle: '雪原结局 · 凛冬的余温',
      endingDesc: '你在切尔诺伯格的寒风中击破了霜星，雪花静静覆盖了战场的痕迹。'
    },
    patriot: {
      id: 'patriot',
      name: '爱国者',
      title: '温迪戈 · 最后的骑士',
      hp: 14800,
      atk: 36,
      speed: 46,
      radius: 42,
      color: '#f59e0b',
      res: 40,
      def: 42,
      icon: '博',
      endingTitle: '冻土结局 · 不屈的盾徽',
      endingDesc: '你在切尔诺伯格的风雪中正面击败了温迪戈老兵博卓卡替，残破的盾徽随他一同长眠雪原。'
    },
    isharmla: {
      id: 'isharmla',
      name: '盐风主教昆图斯',
      title: '溟痕母体 · 群星之泪',
      hp: 10800,
      atk: 26,
      speed: 54,
      radius: 38,
      color: '#a855f7',
      res: 30,
      def: 16,
      icon: '海',
      endingTitle: '海岸结局 · 静谧的潮汐',
      endingDesc: '荧光溟痕暂且退去，伊比利亚海岸的灯塔再次映亮了漆黑的海面。'
    },
    dsdevr: {
      id: 'dsdevr',
      name: '“屠谕者”，大群意志',
      title: '斯图提斐拉号 · 大群意志',
      hp: 11800,
      atk: 28,
      speed: 58,
      radius: 36,
      color: '#3b82f6',
      res: 34,
      def: 22,
      icon: '屠',
      endingTitle: '海岸结局 · 大群低语',
      endingDesc: '斯图提斐拉号的甲板上，屠谕者在海潮退去前完成了最后一次蜕变，深蓝的海面重归寂静。'
    },
    andoain: {
      id: 'andoain',
      name: '“殉道者”，安多恩',
      title: '寻路者 · 光之疑问',
      hp: 10200,
      atk: 24,
      speed: 66,
      radius: 34,
      color: '#fbbf24',
      res: 24,
      def: 20,
      icon: '殉',
      endingTitle: '圣城结局 · 光之疑问',
      endingDesc: '圣城的光环归于宁静，安多恩在弹幕的余光中缓缓垂下了手中的铳。'
    },
    pope: {
      id: 'pope',
      name: '“圣徒”',
      title: '拉特兰最初的圣徒 · 律法之始',
      hp: 12400,
      atk: 29,
      speed: 54,
      radius: 38,
      color: '#f8fafc',
      res: 42,
      def: 34,
      icon: '圣',
      endingTitle: '圣堂结局 · 律法初启',
      endingDesc: '育婴圣堂的钟声回荡，拉特兰最初的圣徒在圣光中归于沉寂，律法重归宁静。'
    },
    free: {
      id: 'free',
      name: '“自在”',
      title: '画境墨魁 · 晦明无常',
      hp: 10600,
      atk: 25,
      speed: 60,
      radius: 36,
      color: '#10b981',
      res: 28,
      def: 22,
      icon: '自',
      endingTitle: '画境结局 · 墨尽天明',
      endingDesc: '随着最后一笔朱砂消散，画中百灶的晦明流转重归山水长卷。'
    },
    sui: {
      id: 'sui',
      name: '岁相',
      title: '岁兽阴影 · 古奥巍峨',
      hp: 13200,
      atk: 30,
      speed: 48,
      radius: 40,
      color: '#eab308',
      res: 38,
      def: 30,
      icon: '岁',
      endingTitle: '画境结局 · 远山惊雷',
      endingDesc: '岁兽的阴影在画中散去，百灶的墨色重归清明，唯余远山雷声渐息。'
    }
  },

  // 阵容羁绊（参考卫戍协议「盟约」）：核心盟约按干员所属势力/阵营计数，附加盟约按战斗职能计数。
  // 每名干员可同时拥有 1 个核心盟约 + 1~2 个附加盟约；支援位入队/升阶后立即重算。
  // 每个 tiers[i].mods 是该档位的完整数值（不与该盟约低档叠加），引擎读取 mods 结算，UI 读取 text 展示。
  BONDS: {
    rhodes: {
      id: 'rhodes', name: '罗德岛', kind: 'core', icon: '岛', color: '#38bdf8',
      desc: '罗德岛干员的协同调度：加快技能周转与支援节奏。',
      tiers: [
        { need: 2, text: '全队 SP 回复 +12%，支援冷却 -6%', mods: { spMult: 0.12, supCdMult: -0.06 } },
        { need: 4, text: '全队 SP 回复 +24%，支援冷却 -12%', mods: { spMult: 0.24, supCdMult: -0.12 } },
        { need: 6, text: '全队 SP 回复 +36%，支援冷却 -18%，技能伤害 +15%', mods: { spMult: 0.36, supCdMult: -0.18, skillDmg: 0.15 } }
      ]
    },
    rhine: {
      id: 'rhine', name: '莱茵生命', kind: 'core', icon: '莱', color: '#84cc16',
      desc: '莱茵生命的科研与医疗体系：强化法术输出与治疗。',
      tiers: [
        { need: 2, text: '全队法术伤害 +12%，治疗效果 +15%', mods: { artsDmg: 0.12, healMult: 0.15 } },
        { need: 3, text: '全队法术伤害 +25%，治疗效果 +30%，受到伤害 -8%', mods: { artsDmg: 0.25, healMult: 0.30, dmgTaken: -0.08 } }
      ]
    },
    penguin: {
      id: 'penguin', name: '企鹅物流', kind: 'core', icon: '企', color: '#fbbf24',
      desc: '企鹅物流的疾速配送：跑得快、打得快、闪得快。',
      tiers: [
        { need: 2, text: '全队移速 +12%，攻击速度 +12%，闪避冷却 -18%', mods: { moveSpd: 0.12, atkSpd: 0.12, dashCd: -0.18 } }
      ]
    },
    lungmen: {
      id: 'lungmen', name: '龙门', kind: 'core', icon: '龙', color: '#f87171',
      desc: '龙门近卫局的执法防线：减伤并周期性获得护盾。',
      tiers: [
        { need: 2, text: '全队受到伤害 -12%，每 8 秒获得 6 点护盾（上限为生命上限的 50%）', mods: { dmgTaken: -0.12, lungmenShieldAmt: 6, lungmenShieldCd: 8 } }
      ]
    },
    siracusa: {
      id: 'siracusa', name: '叙拉古', kind: 'core', icon: '叙', color: '#a855f7',
      desc: '叙拉古的荒野猎手：强化物理伤害与暴击。',
      tiers: [
        { need: 2, text: '全队物理伤害 +16%，暴击率 +10%，暴击伤害 +15%', mods: { physDmg: 0.16, critC: 0.10, critD: 0.15 } }
      ]
    },
    victoria: {
      id: 'victoria', name: '维多利亚', kind: 'core', icon: '维', color: '#dc2626',
      desc: '维多利亚的蒸汽与密探：强化支援干员的输出与调度。',
      tiers: [
        { need: 2, text: '支援位伤害 +18%，支援冷却 -10%', mods: { supDmg: 0.18, supCdMult: -0.10 } }
      ]
    },
    solo: {
      id: 'solo', name: '独行', kind: 'core', icon: '独', color: '#e2e8f0', rule: 'solo',
      desc: '仅编入 1 名【独行】干员时生效；编入 2 名及以上【独行】干员时失效。',
      tiers: [
        { need: 1, text: '该【独行】干员伤害 +60%；若为主控，最大生命 +60% 且初始 SP +15', mods: { soloDmg: 0.60 } }
      ]
    },
    bulwark: {
      id: 'bulwark', name: '坚守', kind: 'additional', icon: '守', color: '#22c55e',
      desc: '重装干员构筑的铁壁阵线。',
      tiers: [
        { need: 2, text: '全队受到伤害 -12%', mods: { dmgTaken: -0.12 } },
        { need: 3, text: '全队受到伤害 -22%，每 6 秒获得 8 点护盾（上限为生命上限的 50%）', mods: { dmgTaken: -0.22, bulwarkShieldAmt: 8, bulwarkShieldCd: 6 } }
      ]
    },
    arts: {
      id: 'arts', name: '奥术', kind: 'additional', icon: '奥', color: '#22d3ee',
      desc: '术师与法伤干员的范围压制。',
      tiers: [
        { need: 2, text: '全队法术伤害 +15%', mods: { artsDmg: 0.15 } },
        { need: 4, text: '全队法术伤害 +30%；法术命中削减敌人 1 点法抗（最多 15 层）', mods: { artsDmg: 0.30, resShredStep: 1, resShredCap: 15 } },
        { need: 5, text: '全队法术伤害 +45%；法术命中削减敌人 2 点法抗（最多 20 层）', mods: { artsDmg: 0.45, resShredStep: 2, resShredCap: 20 } }
      ]
    },
    assault: {
      id: 'assault', name: '突袭', kind: 'additional', icon: '突', color: '#f97316',
      desc: '近卫干员组成的近身突击集群。',
      tiers: [
        { need: 2, text: '全队物理伤害 +12%', mods: { physDmg: 0.12 } },
        { need: 4, text: '全队物理伤害 +22%，攻击速度 +10%', mods: { physDmg: 0.22, atkSpd: 0.10 } },
        { need: 5, text: '全队物理伤害 +35%，攻击速度 +18%，暴击率 +15%', mods: { physDmg: 0.35, atkSpd: 0.18, critC: 0.15 } }
      ]
    },
    precision: {
      id: 'precision', name: '精准', kind: 'additional', icon: '精', color: '#facc15',
      desc: '狙击与远程射手：强化【精准】干员的点杀能力。',
      tiers: [
        { need: 2, text: '【精准】干员伤害 +18%', mods: { preciseDmg: 0.18 } },
        { need: 3, text: '【精准】干员伤害 +32%，暴击率 +12%，暴击伤害 +20%', mods: { preciseDmg: 0.32, preciseCritC: 0.12, preciseCritD: 0.20 } }
      ]
    },
    aggregate: {
      id: 'aggregate', name: '聚合', kind: 'additional', icon: '聚', color: '#4ade80',
      desc: '医疗与辅助干员的持续恢复体系。',
      tiers: [
        { need: 2, text: '每 6 秒回复 2% 最大生命，受到治疗效果 +15%', mods: { healTickInt: 6, healTickPct: 0.02, healMult: 0.15 } },
        { need: 4, text: '每 5 秒回复 3% 最大生命，受到治疗效果 +30%', mods: { healTickInt: 5, healTickPct: 0.03, healMult: 0.30 } },
        { need: 6, text: '每 4 秒回复 4% 最大生命，受到治疗效果 +45%', mods: { healTickInt: 4, healTickPct: 0.04, healMult: 0.45 } }
      ]
    },
    swift: {
      id: 'swift', name: '迅捷', kind: 'additional', icon: '迅', color: '#a78bfa',
      desc: '先锋、特种与机动干员：提速、减闪避冷却，闪避后强化伤害。',
      tiers: [
        { need: 2, text: '全队移速 +10%，闪避冷却 -18%', mods: { moveSpd: 0.10, dashCd: -0.18 } },
        { need: 3, text: '全队移速 +16%，闪避冷却 -30%，主控闪避后 2 秒内伤害 +25%', mods: { moveSpd: 0.16, dashCd: -0.30, swiftDur: 2.0, swiftDmg: 0.25 } },
        { need: 4, text: '全队移速 +22%，闪避冷却 -42%，主控闪避后 2.5 秒内伤害 +40%', mods: { moveSpd: 0.22, dashCd: -0.42, swiftDur: 2.5, swiftDmg: 0.40 } }
      ]
    },
    elite: {
      id: 'elite', name: '绝技', kind: 'additional', icon: '绝', color: '#fde047', auto: 'elite',
      desc: '精二（或觉醒）的支援干员数量达到要求时激活，无需额外标签。',
      tiers: [
        { need: 2, text: '精二/觉醒支援位伤害 +25%', mods: { eliteSupDmg: 0.25 } },
        { need: 4, text: '精二/觉醒支援位伤害 +45%，全队支援冷却 -10%', mods: { eliteSupDmg: 0.45, supCdMult: -0.10 } }
      ]
    }
  },

  // 每名干员（6 主控 + 19 支援）的羁绊标签：核心盟约按官方所属势力/阵营，附加盟约按战斗职能。
  // 独行 = 出身单一阵营的孤高强者（谢拉格/莱塔尼亚/阿戈尔/伊比利亚/卡西米尔）；其余按官方势力归类。
  BOND_MEMBERS: {
    silverash: ['solo', 'assault'],
    amiya: ['rhodes', 'arts'],
    chen: ['lungmen', 'precision'],
    surtr: ['rhodes', 'assault', 'arts'],
    wisadel: ['rhodes', 'precision'],
    entelechia: ['rhodes', 'assault', 'swift'],

    exusiai: ['penguin', 'precision'],
    eyja: ['solo', 'arts'],
    hoshiguma: ['lungmen', 'bulwark'],
    saria: ['rhine', 'bulwark', 'aggregate'],
    texas: ['penguin', 'swift'],
    ptilopsis: ['rhine', 'aggregate'],
    goldenglow: ['victoria', 'arts'],
    skalter: ['solo', 'aggregate'],
    lappland: ['siracusa', 'assault', 'arts'],
    mudrock: ['rhodes', 'bulwark'],
    suzuran: ['rhodes', 'aggregate'],
    ifrit: ['rhine', 'arts'],
    kaltsit: ['rhodes', 'aggregate'],
    angelina: ['siracusa', 'swift', 'aggregate'],
    mountain: ['rhodes', 'assault', 'swift'],
    blaze: ['rhodes', 'assault'],
    thorns: ['solo', 'precision'],
    phantom: ['victoria', 'swift'],
    mlynar: ['solo', 'assault']
  },

  LEADS: {
    silverash: {
      id: 'silverash',
      name: '银灰',
      role: '领主近卫',
      atkMode: 'ranged',
      atkModeNote: '领主·2 格剑气',
      color: '#38bdf8',
      accent: '#e0f2fe',
      icon: '银',
      quote: '此身即剑，斩断霜雪！',
      hp: 155,
      speed: 225,
      atk: 28,
      atkCd: 0.42,
      spMax: 55,
      spRegen: 4.0,
      skillName: '真银斩',
      skillDur: 5.0,
      skillDesc: '5s 内向最近敌人方向连续释放超大 130° 扇形剑气斩击，期间自身承受伤害 +25%。',
      talentName: '领袖',
      talentDesc: '全队 SP 回复速度 +15%。'
    },
    amiya: {
      id: 'amiya',
      name: '阿米娅',
      role: '中坚术师',
      atkMode: 'ranged',
      atkModeNote: '远程法术弹',
      color: '#06b6d4',
      accent: '#c084fc',
      icon: '阿',
      quote: '不会再让你伤害任何人了！',
      hp: 125,
      speed: 220,
      atk: 24,
      atkCd: 0.46,
      spMax: 50,
      spRegen: 3.6,
      skillName: '奇美拉',
      skillDur: 6.0,
      skillDesc: '6s 内攻击转为无视抗性的真实伤害、射速翻倍，并持续向四周释放法术弹幕。',
      talentName: '情绪吸收',
      talentDesc: '每次击败敌人额外回复 +3 SP。'
    },
    chen: {
      id: 'chen',
      name: '假日威龙陈',
      role: '散射手狙击',
      atkMode: 'ranged',
      atkModeNote: '散射铳击',
      color: '#f97316',
      accent: '#38bdf8',
      icon: '陈',
      quote: '假日的宁静，就由高压水炮来守护！',
      hp: 140,
      speed: 232,
      atk: 19,
      atkCd: 0.62,
      spMax: 52,
      spRegen: 3.8,
      skillName: '假日风暴',
      skillDur: 5.0,
      skillDesc: '5s 内持续在周围引爆高压水炮炸弹，造成高额范围伤害并留下减速水渍。',
      talentName: '节水',
      talentDesc: '25% 概率瞬间额外连射一次。'
    },
    surtr: {
      id: 'surtr',
      name: '史尔特尔',
      role: '术战者近卫',
      atkMode: 'melee',
      atkModeNote: '近身炽焰斩',
      color: '#ef4444',
      accent: '#fb923c',
      icon: '42',
      quote: '莱万汀，燃尽一切！',
      hp: 145,
      speed: 222,
      atk: 30,
      atkCd: 0.5,
      spMax: 54,
      spRegen: 3.8,
      skillName: '黄昏',
      skillDur: 6.0,
      skillDesc: '6s 内释放巨幅炽焰法术波，期间锁血 1 HP 不会倒下！',
      talentName: '熔火',
      talentDesc: '法术攻击无视敌人 15 点法术抗性。'
    },
    wisadel: {
      id: 'wisadel',
      name: '维什戴尔',
      role: '投掷手狙击',
      atkMode: 'ranged',
      atkModeNote: '榴弹投掷',
      color: '#e11d48',
      accent: '#facc15',
      icon: '维',
      quote: '好好欣赏这场盛大的烟火吧！',
      hp: 132,
      speed: 226,
      atk: 26,
      atkCd: 0.68,
      spMax: 56,
      spRegen: 3.7,
      skillName: '爆裂黎明',
      skillDur: 5.5,
      skillDesc: '5.5s 内召唤 2 座「魂灵之影」浮游炮，协同倾泻大范围爆炸弹幕。',
      talentName: '余震',
      talentDesc: '爆炸类攻击的作用范围 +15%。'
    },
    entelechia: {
      id: 'entelechia',
      name: '隐德来希',
      role: '收割者近卫',
      atkMode: 'melee',
      atkModeNote: '镰刀横扫',
      color: '#e11d48',
      accent: '#fda4af',
      icon: '隐',
      quote: '这抹猩红，将为你奏响终幕。',
      hp: 158,
      speed: 224,
      atk: 26,
      atkCd: 0.52,
      spMax: 52,
      spRegen: 3.8,
      skillName: '猩红终幕',
      skillDur: 5.5,
      skillDesc: '5.5s 内高速旋转猩红巨镰 360° 收割周围敌潮，并引爆血色残响，期间攻击吸血翻倍！',
      talentName: '鲜血的馈赠',
      talentDesc: '镰刀横扫命中回复生命，击杀敌人额外回复 +1 HP 并有概率触发血爆溅射。'
    }
  },

  SUPPORTS: {
    exusiai: {
      id: 'exusiai',
      name: '能天使',
      role: '速射手狙击',
      color: '#ef4444',
      icon: '能',
      evoRelic: 'rusty_blade',
      evoName: '铳火终焉齐射',
      baseDesc: '高速锁定最近敌人连射物理子弹',
      e2Name: '过载模式',
      e2Desc: '【精二】五连发穿透高速弹幕！',
      levels: [
        '双连发高速物理射击',
        '二连发伤害与射速小幅提升',
        '三连发高速物理弹幕',
        '四连发并附带 1 层穿透',
        '精二「过载模式」：五连发穿透弹幕'
      ]
    },
    eyja: {
      id: 'eyja',
      name: '艾雅法拉',
      role: '中坚术师',
      color: '#f97316',
      icon: '羊',
      evoRelic: 'radiant_weep',
      evoName: '灭世熔岩火山',
      baseDesc: '周期性在怪群密集处引爆「点燃」法术范围伤',
      e2Name: '火山',
      e2Desc: '【精二】全场持续降下熔岩火球轰炸！',
      levels: [
        '释放点燃法术爆炸圈',
        '爆炸范围与伤害提升',
        '冷却缩短，附带持续灼烧',
        '超大范围熔岩爆轰',
        '精二「火山」：连续熔岩流星雨轰炸'
      ]
    },
    hoshiguma: {
      id: 'hoshiguma',
      name: '星熊',
      role: '铁卫重装',
      color: '#22c55e',
      icon: '熊',
      evoRelic: 'kings_ring',
      evoName: '般若绝对壁垒',
      baseDesc: '召唤旋转重盾环绕主控，击退敌人并消除敌方弹幕',
      e2Name: '力之锯',
      e2Desc: '【精二】4 面高速锯齿盾牌环绕，高频切割！',
      levels: [
        '2 面旋转重盾消除弹幕并击退',
        '2 面重盾加速并提升切割伤害',
        '3 面重盾环绕护体',
        '3 面重盾扩大半径并加快频率',
        '精二「力之锯」：4 面高频切割重盾'
      ]
    },
    saria: {
      id: 'saria',
      name: '塞雷娅',
      role: '守护者重装',
      color: '#eab308',
      icon: '塞',
      baseDesc: '周期性释放「药物配置」光环回复生命并减速周围敌人',
      e2Name: '钙质化',
      e2Desc: '【精二】超大减速领域 + 敌方受到法伤 +40%！',
      levels: [
        '定期回复 10 生命并小范围减速',
        '回复 14 生命，冷却缩短',
        '回复 18 生命，光环扩大',
        '回复 21 生命并延长减速时间',
        '精二「钙质化」：强力减速与法术易伤领域'
      ]
    },
    texas: {
      id: 'texas',
      name: '德克萨斯',
      role: '尖兵先锋',
      color: '#6366f1',
      icon: '德',
      evoRelic: 'golden_chalice',
      evoName: '叙拉古黄金审判',
      baseDesc: '定时召唤「剑雨」覆盖周围敌人造成法伤与短暂眩晕',
      e2Name: '剑雨·缄默',
      e2Desc: '【精二】范围翻倍、高额法伤并额外掉落源石锭！',
      levels: [
        '召唤剑雨造成范围法伤与眩晕',
        '剑雨范围扩大，伤害提升',
        '冷却缩短并延长眩晕时间',
        '剑雨数量与伤害大幅提升',
        '精二「剑雨·缄默」：大范围剑雨并产源石锭'
      ]
    },
    ptilopsis: {
      id: 'ptilopsis',
      name: '白面鸮',
      role: '群愈师医疗',
      color: '#2dd4bf',
      icon: '白',
      baseDesc: '被动光环提升全队 SP 回复速度与支援技触发频率',
      e2Name: '脑啡肽',
      e2Desc: '【精二】生命低于 30% 时触发短时无敌与高速回血！',
      levels: [
        '全队 SP 回复 +18%，支援冷却 -8%',
        '全队 SP 回复 +28%，支援冷却 -12%',
        '全队 SP 回复 +38%，支援冷却 -16%',
        '全队 SP 回复 +50%，支援冷却 -22%',
        '精二「脑啡肽」：SP +65%，危急触发无敌回复力场'
      ]
    },
    goldenglow: {
      id: 'goldenglow',
      name: '澄闪',
      role: '驭械术师',
      color: '#f472b6',
      icon: '澄',
      evoRelic: 'shattered_crown',
      evoName: '澄亮星穹阵列',
      baseDesc: '释放追踪浮游单元以激光锁定全屏敌人',
      e2Name: '澄亮悲鸣',
      e2Desc: '【精二】激光命中时引发法术爆炸溅射！',
      levels: [
        '2 道浮游激光精准打击远处敌人',
        '2 道激光伤害与射频提升',
        '3 道浮游激光锁定敌群',
        '3 道激光大幅强化伤害',
        '精二「澄亮悲鸣」：激光命中触发范围法爆'
      ]
    },
    skalter: {
      id: 'skalter',
      name: '浊心斯卡蒂',
      role: '吟游者辅助',
      color: '#fb7185',
      icon: '蒂',
      baseDesc: '被动提高全队攻击力并周期性回复生命',
      e2Name: '潮涌，潮枯',
      e2Desc: '【精二】周期性释放绯金海歌光环，造成持续真实伤害！',
      levels: [
        '全队伤害 +10%，每 5.5 秒回复 4 HP',
        '全队伤害 +16%，每 5 秒回复 5 HP',
        '全队伤害 +22%，每 4.5 秒回复 6 HP',
        '全队伤害 +28%，每 4 秒回复 7 HP',
        '精二「潮涌，潮枯」：伤害 +35% 并持续释放真实伤光环'
      ]
    },
    lappland: {
      id: 'lappland',
      name: '拉普兰德',
      role: '领主近卫',
      atkMode: 'ranged',
      atkModeNote: '领主·2 格剑气',
      color: '#cbd5e1',
      icon: '拉',
      evoRelic: 'blood_sapphire',
      evoName: '荒芜狼魂风暴',
      baseDesc: '发射交叉狼魂剑气并「沉默」敌人（大幅延缓敌方射击与技能）',
      e2Name: '狼魂',
      e2Desc: '【精二】四向狼魂剑气，转为法术伤害并强力沉默！',
      levels: [
        '双交叉剑气并施加 2.5s 沉默',
        '伤害提升，沉默延至 3s',
        '剑气附带 2 层穿透',
        '三向狼魂剑气并强化穿透',
        '精二「狼魂」：四向法术剑气与广域沉默'
      ]
    },
    mudrock: {
      id: 'mudrock',
      name: '泥岩',
      role: '绝食重装',
      color: '#a8a29e',
      icon: '泥',
      baseDesc: '周期性凝聚岩石护盾并挥锤震击击退周围敌人',
      e2Name: '秽壤的血脉',
      e2Desc: '【精二】厚重护盾 + 大范围眩晕震锤！',
      levels: [
        '每 8s 获得 10 护盾并小范围击退',
        '护盾提至 14，震击范围扩大',
        '冷却缩至 6.5s，伤害提升',
        '护盾提至 20，附带短暂眩晕',
        '精二「秽壤的血脉」：28 护盾 + 广域强眩晕震击'
      ]
    },
    suzuran: {
      id: 'suzuran',
      name: '铃兰',
      role: '凝滞师辅助',
      color: '#fde047',
      icon: '铃',
      evoRelic: 'white_flower',
      evoName: '九尾圣域',
      baseDesc: '展开狐火圣域减速敌人、施加「脆弱」增伤并回复生命',
      e2Name: '狐火渺然',
      e2Desc: '【精二】广域狐火领域，敌人承受全伤害 +35%！',
      levels: [
        '定期展开狐火圈：减速 + 脆弱 +15%',
        '狐火范围扩大，回复 6 HP',
        '脆弱提至 +22%，领域持续更久',
        '冷却缩短，脆弱提至 +28%',
        '精二「狐火渺然」：超大领域脆弱 +35% 与持续回复'
      ]
    },
    ifrit: {
      id: 'ifrit',
      name: '伊芙利特',
      role: '轰击术师',
      color: '#f97316',
      icon: '火',
      evoRelic: 'magma_core',
      evoName: '焚天炎狱',
      baseDesc: '发射超长直线烈焰光束穿透敌群，灼烧并削减法抗',
      e2Name: '炎爆',
      e2Desc: '【精二】超宽贯穿烈焰并大幅降低敌人法抗！',
      levels: [
        '向最近敌人发射贯穿直线火柱',
        '火柱更长更宽，伤害提升',
        '命中降低敌人 15 法抗并灼烧',
        '冷却缩短，伤害大幅提高',
        '精二「炎爆」：巨幅烈焰贯穿并降低 25 法抗'
      ]
    },
    kaltsit: {
      id: 'kaltsit',
      name: '凯尔希',
      role: '医生医疗',
      color: '#10b981',
      icon: '凯',
      evoRelic: 'mon3tr_crystal',
      evoName: '指令：终焉熔毁',
      baseDesc: '部署 Mon3tr 主动出击追击敌群，造成真实伤害并协同治疗（等级越高追击范围越大）',
      e2Name: '指令：熔毁',
      e2Desc: '【精二】Mon3tr 狂暴化，高频真实伤害撕碎强敌！',
      levels: [
        '召唤 Mon3tr 主动出击撕咬敌人造成真伤并小额治疗，追击范围随等级扩大',
        'Mon3tr 攻速与真实伤害提升，追击范围继续扩大',
        '每 5s 额外为玩家回复生命（觉醒后频率更高）',
        'Mon3tr 攻击变为小范围溅射真伤',
        '精二「指令：熔毁」：高速大范围真实伤害冲击'
      ]
    },
    angelina: {
      id: 'angelina',
      name: '安洁莉娜',
      role: '凝滞师辅助',
      color: '#fb923c',
      icon: '洁',
      baseDesc: '被动提高全队移速并释放追踪重力法球减速敌群',
      e2Name: '反重力模式',
      e2Desc: '【精二】四枚追踪重力法球连发并显著减速！',
      levels: [
        '移速 +6%，发射 1 枚追踪减速法球',
        '移速 +9%，发射 2 枚重力法球',
        '移速 +12%，法球附带小范围伤害',
        '移速 +15%，发射 3 枚强化法球',
        '精二「反重力模式」：移速 +18% + 四连发重力法球'
      ]
    },
    mountain: {
      id: 'mountain',
      name: '山',
      role: '斗士近卫',
      color: '#f59e0b',
      icon: '山',
      baseDesc: '近身高速轰出震荡拳波，强力击退敌人并小额吸血',
      e2Name: '横扫架势',
      e2Desc: '【精二】360° 狂猛震拳连环击退并回复生命！',
      levels: [
        '近身释放拳波击退周围敌人',
        '攻击速度与伤害提升',
        '每次挥拳回复 2 HP',
        '冲击范围大幅扩大并提升击退力',
        '精二「横扫架势」：高频 360° 震拳与稳定续航'
      ]
    },
    blaze: {
      id: 'blaze',
      name: '煌',
      role: '强攻手近卫',
      color: '#ef4444',
      icon: '煌',
      baseDesc: '挥舞沸腾电锯横扫前方大扇形，撕裂贴脸敌潮',
      e2Name: '链锯延伸模块',
      e2Desc: '【精二】超宽炽热链锯横扫并引发炎爆！',
      levels: [
        '前方扇形电锯持续斩击',
        '扇形范围与斩击伤害提升',
        '攻击频率提高并附带轻微灼烧',
        '超大弧度链锯斩击',
        '精二「链锯延伸模块」：双倍幅宽烈焰电锯横扫'
      ]
    },
    thorns: {
      id: 'thorns',
      name: '棘刺',
      role: '领主近卫',
      atkMode: 'ranged',
      atkModeNote: '领主·2 格剑气',
      color: '#06b6d4',
      icon: '棘',
      evoRelic: 'venom_vial',
      evoName: '至高之术·海渊剧毒',
      baseDesc: '高速射出剧毒飞针，附加可叠加的法术中毒掉血',
      e2Name: '至高之术',
      e2Desc: '【精二】暖机完成！双连发高毒穿透飞针！',
      levels: [
        '发射单枚带毒飞针',
        '毒素持续伤害提高',
        '攻击频率加快，射程扩大',
        '升级为双连发剧毒飞针',
        '精二「至高之术」：三连发高毒穿透飞针'
      ]
    },
    phantom: {
      id: 'phantom',
      name: '傀影',
      role: '处决者特种',
      color: '#94a3b8',
      icon: '影',
      baseDesc: '瞬移突袭视野内高血量或远程敌人，造成高额物理爆发',
      e2Name: '夜幕突袭',
      e2Desc: '【精二】本体与虚影双重瞬杀，优先清理精英与术师！',
      levels: [
        '定期瞬杀 1 名高血量/远程敌人',
        '冷却缩短，爆发伤害提升',
        '斩击附带小范围溅射伤害',
        '斩击附带 1.2s 眩晕效果',
        '精二「夜幕突袭」：本体+虚影双重瞬杀爆发'
      ]
    },
    mlynar: {
      id: 'mlynar',
      name: '玛恩纳',
      role: '解放者近卫',
      color: '#eab308',
      icon: '玛',
      evoRelic: 'old_fan',
      evoName: '照耀卡西米尔的荣光',
      baseDesc: '平日静默蓄力不普攻；受击反弹真伤，蓄满爆发「未照耀的荣光」金辉真伤巨波',
      e2Name: '未照耀的荣光',
      e2Desc: '【精二】蓄力大幅缩短，释放 4 向宽幅物理+真实混合金辉剑气！',
      levels: [
        '静默蓄力 8s，爆发 2 向金辉物理+真伤波并反弹受击真伤',
        '蓄力缩至 7.2s，剑气范围与伤害提升',
        '蓄力缩至 6.4s，升级为 3 向金辉剑气波',
        '蓄力缩至 5.6s，反伤与真伤爆发大幅强化',
        '精二「未照耀的荣光」：4.8s 蓄力，4 向宽幅金辉物理+真伤清场'
      ]
    }
  },

  RELICS: {
    civilight: {
      id: 'civilight',
      name: '文明的存续',
      rarity: 'SR',
      color: '#facc15',
      price: 38,
      icon: '王',
      desc: '全队伤害 +30%，且所有攻击伤害转为真实伤害。'
    },
    old_fan: {
      id: 'old_fan',
      name: '老蒲扇',
      rarity: 'R',
      color: '#fb923c',
      price: 24,
      icon: '扇',
      desc: '主控干员主动爆发大招（Space）伤害 +60%。'
    },
    golden_chalice: {
      id: 'golden_chalice',
      name: '金酒之杯',
      rarity: 'SR',
      color: '#f59e0b',
      price: 28,
      icon: '杯',
      desc: '每持有 10 个源石锭，全队攻击速度 +8%（最多 +80%）。'
    },
    kings_spear: {
      id: 'kings_spear',
      name: '国王的新枪',
      rarity: 'SR',
      color: '#ef4444',
      price: 30,
      icon: '枪',
      desc: '生命值低于 30% 时，全队攻速 +50%、伤害 +25%。'
    },
    kings_ring: {
      id: 'kings_ring',
      name: '国王的护戒',
      rarity: 'R',
      color: '#38bdf8',
      price: 24,
      icon: '戒',
      desc: '生命值低于 30% 时，每 6 秒自动获得 25 点护盾（上限 45）。'
    },
    kettle: {
      id: 'kettle',
      name: '热水壶',
      rarity: 'N',
      color: '#22c55e',
      price: 18,
      icon: '壶',
      desc: '立刻回复 50% 最大生命值，且最大生命值 +40。'
    },
    radiant_weep: {
      id: 'radiant_weep',
      name: '璀璨悲泣',
      rarity: 'R',
      color: '#a855f7',
      price: 26,
      icon: '泪',
      desc: '所有法术与真实伤害附带灼烧，每秒造成持续伤害。'
    },
    rusty_blade: {
      id: 'rusty_blade',
      name: '锈蚀的刀片',
      rarity: 'R',
      color: '#f97316',
      price: 25,
      icon: '刃',
      desc: '物理暴击率 +25%，暴击伤害提升并触发小范围溅射。'
    },
    therapy_tape: {
      id: 'therapy_tape',
      name: '精神治疗录像带',
      rarity: 'N',
      color: '#2dd4bf',
      price: 20,
      icon: '带',
      desc: '神经损伤累积速度 -45%，且受伤无敌帧延长。'
    },
    patriot_emblem: {
      id: 'patriot_emblem',
      name: '破碎的盾徽',
      rarity: 'KEY',
      color: '#f59e0b',
      price: 999,
      icon: '徽',
      desc: '【剧情信物】生命上限 +25。温迪戈老兵遗落的盾徽，持之如负其志。'
    },
    abyssal_compass: {
      id: 'abyssal_compass',
      name: '深海罗盘',
      rarity: 'R',
      color: '#38bdf8',
      price: 24,
      icon: '盘',
      desc: '移动速度 +18%，战术闪避（Shift）冷却时间 -35%。'
    },
    rhodes_medallion: {
      id: 'rhodes_medallion',
      name: '罗德岛战术勋章',
      rarity: 'N',
      color: '#22d3ee',
      price: 20,
      icon: '勋',
      desc: '作战记录经验获取 +30%，掉落物拾取磁吸范围 +45%。'
    },
    blood_sapphire: {
      id: 'blood_sapphire',
      name: '染血的蓝宝石',
      rarity: 'SR',
      color: '#3b82f6',
      price: 32,
      icon: '石',
      desc: '每击败 15 名敌人，全队伤害永久 +3%（最多 +45%）。'
    },
    shattered_crown: {
      id: 'shattered_crown',
      name: '碎裂王冠',
      rarity: 'SR',
      color: '#eab308',
      price: 34,
      icon: '冕',
      desc: 'SP 回复速度 +25%，且每次闪避会在起点释放冲击波伤害周围敌人。'
    },
    magma_core: {
      id: 'magma_core',
      name: '熔核结晶',
      rarity: 'SR',
      color: '#ea580c',
      price: 30,
      icon: '核',
      desc: '所有法术伤害 +22%，灼烧伤害翻倍。'
    },
    mon3tr_crystal: {
      id: 'mon3tr_crystal',
      name: '重构结晶',
      rarity: 'SR',
      color: '#10b981',
      price: 34,
      icon: '晶',
      desc: '真实伤害 +30%，击杀精英怪额外回复 20% 生命。'
    },
    white_flower: {
      id: 'white_flower',
      name: '净秽白花',
      rarity: 'R',
      color: '#fef08a',
      price: 26,
      icon: '花',
      desc: '受到的所有治疗效果 +40%，且每秒自动回复 1.5 HP。'
    },
    venom_vial: {
      id: 'venom_vial',
      name: '海渊毒瓶',
      rarity: 'R',
      color: '#06b6d4',
      price: 25,
      icon: '毒',
      desc: '攻击 20% 概率施加毒素，对处于减速/灼烧/中毒/沉默敌人伤害 +25%。'
    },
    vampire_fang: {
      id: 'vampire_fang',
      name: '血魔之牙',
      rarity: 'SR',
      color: '#dc2626',
      price: 32,
      icon: '牙',
      desc: '每击杀 25 名敌人回复 4 HP 并永久提高 +2 最大生命值。'
    },
    chariot_wheel: {
      id: 'chariot_wheel',
      name: '骑士战车轮',
      rarity: 'R',
      color: '#f59e0b',
      price: 24,
      icon: '轮',
      desc: '移动时全队攻速 +20%，并小幅击退贴身的常规敌人。'
    },
    cursed_coin: {
      id: 'cursed_coin',
      name: '诅咒源石币',
      rarity: 'N',
      color: '#a855f7',
      price: 16,
      icon: '币',
      desc: '每次拾取源石锭额外 +1 锭，但经验获取 -10%。'
    },
    overclock_chip: {
      id: 'overclock_chip',
      name: '超频模组芯片',
      rarity: 'SR',
      color: '#38bdf8',
      price: 34,
      icon: '芯',
      desc: '所有支援干员冷却 -20%，主控大招持续时间 +1.5s。'
    },
    rhodes_armor: {
      id: 'rhodes_armor',
      name: '罗德岛制式护甲',
      rarity: 'N',
      color: '#64748b',
      price: 22,
      icon: '甲',
      desc: '最大生命值 +30，且每次受到伤害固定减免 4 点（最低 1 点）。'
    },
    glass_cannon: {
      id: 'glass_cannon',
      name: '破釜沉舟之誓',
      rarity: 'SR',
      color: '#e11d48',
      price: 28,
      icon: '誓',
      desc: '全队伤害 +45%，但最大生命值 -20%！'
    },
    lightning_rod: {
      id: 'lightning_rod',
      name: '引雷源石棒',
      rarity: 'R',
      color: '#60a5fa',
      price: 26,
      icon: '雷',
      desc: '每 4 秒随机劈下 3 道连锁雷电，造成高额法术伤害。'
    },
    frost_heart: {
      id: 'frost_heart',
      name: '霜冻之心',
      rarity: 'R',
      color: '#7dd3fc',
      price: 26,
      icon: '霜',
      desc: '受到伤害时释放冰环冻结周围敌人并震碎近身弹幕。'
    },
    lucky_dice: {
      id: 'lucky_dice',
      name: '幸运源石骰子',
      rarity: 'R',
      color: '#facc15',
      price: 24,
      icon: '骰',
      desc: '升级界面「刷新选项」永久免费，且精英宝箱更易开出 3/5 连！'
    },
    black_tulip: {
      id: 'black_tulip',
      name: '黑郁金香',
      rarity: 'SR',
      color: '#c084fc',
      price: 30,
      icon: '郁',
      desc: '全队攻速 +22%；每次释放大招消耗当前 10% 生命换取大招伤害 ×2！'
    },

    // ——— 常备物资（N）：小幅加成，数量最多，抽Card时占大头 ———
    field_bandage: {
      id: 'field_bandage', name: '战地绷带', rarity: 'N', color: '#4ade80', price: 16, icon: '绷',
      desc: '受到的所有治疗效果 +12%。',
      mods: { heal: 1.12 }
    },
    orirock_shard: {
      id: 'orirock_shard', name: '源岩碎屑', rarity: 'N', color: '#94a3b8', price: 14, icon: '岩',
      desc: '作战记录经验获取 +8%。',
      mods: { xp: 1.08 }
    },
    lmd_purse: {
      id: 'lmd_purse', name: '龙门币袋', rarity: 'N', color: '#facc15', price: 18, icon: '袋',
      desc: '每次拾取源石锭额外 +1 锭。',
      mods: { ingotBonus: 1 }
    },
    canteen_card: {
      id: 'canteen_card', name: '食堂饭卡', rarity: 'N', color: '#fb923c', price: 16, icon: '卡',
      desc: '最大生命值 +12。',
      mods: { hpMax: 12 }
    },
    iron_ration: {
      id: 'iron_ration', name: '压缩口粮', rarity: 'N', color: '#a3e635', price: 18, icon: '粮',
      desc: '治疗效果 +10%，最大生命值 +8。',
      mods: { heal: 1.10, hpMax: 8 }
    },
    radar_dish: {
      id: 'radar_dish', name: '便携雷达', rarity: 'N', color: '#22d3ee', price: 15, icon: '雷',
      desc: '战利品吸附范围 +18%。',
      mods: { pickup: 1.18 }
    },
    spring_boots: {
      id: 'spring_boots', name: '弹簧靴', rarity: 'N', color: '#38bdf8', price: 16, icon: '靴',
      desc: '干员移动速度 +6%。',
      mods: { moveSpd: 1.06 }
    },
    oil_can: {
      id: 'oil_can', name: '润滑油罐', rarity: 'N', color: '#fbbf24', price: 17, icon: '油',
      desc: '全队攻击速度 +6%。',
      mods: { atkSpd: 1.06 }
    },
    training_dummy: {
      id: 'training_dummy', name: '训练假人', rarity: 'N', color: '#cbd5e1', price: 16, icon: '木',
      desc: '全队伤害 +5%。',
      mods: { dmg: 1.05 }
    },
    cooling_paste: {
      id: 'cooling_paste', name: '散热膏', rarity: 'N', color: '#7dd3fc', price: 17, icon: '膏',
      desc: '支援干员冷却时间 -6%。',
      mods: { supCd: 0.94 }
    },
    lucky_coin: {
      id: 'lucky_coin', name: '幸运弹壳', rarity: 'N', color: '#fde047', price: 15, icon: '币',
      desc: '物理暴击率 +6%。',
      mods: { critC: 0.06 }
    },
    scope_lens: {
      id: 'scope_lens', name: '瞄准镜片', rarity: 'N', color: '#93c5fd', price: 16, icon: '镜',
      desc: '物理暴击伤害 +12%。',
      mods: { critD: 0.12 }
    },
    sp_battery: {
      id: 'sp_battery', name: '微型电池', rarity: 'N', color: '#a78bfa', price: 17, icon: '电',
      desc: '技力自然回复速度 +7%。',
      mods: { spRegen: 1.07 }
    },
    kevlar_patch: {
      id: 'kevlar_patch', name: '凯夫拉补丁', rarity: 'N', color: '#64748b', price: 18, icon: '补',
      desc: '受到的伤害 -5%。',
      mods: { dmgTaken: 0.95 }
    },
    medic_gloves: {
      id: 'medic_gloves', name: '医疗手套', rarity: 'N', color: '#34d399', price: 17, icon: '套',
      desc: '治疗效果 +15%。',
      mods: { heal: 1.15 }
    },
    nomad_map: {
      id: 'nomad_map', name: '游牧地图', rarity: 'N', color: '#d6b370', price: 16, icon: '图',
      desc: '吸附范围 +14%，经验获取 +5%。',
      mods: { pickup: 1.14, xp: 1.05 }
    },
    stone_totem: {
      id: 'stone_totem', name: '风化石图腾', rarity: 'N', color: '#a8a29e', price: 18, icon: '碑',
      desc: '最大生命值 +18。',
      mods: { hpMax: 18 }
    },
    signal_flare: {
      id: 'signal_flare', name: '信号弹', rarity: 'N', color: '#f87171', price: 15, icon: '焰',
      desc: '作战记录经验获取 +10%。',
      mods: { xp: 1.10 }
    },
    brass_knuckle: {
      id: 'brass_knuckle', name: '黄铜指虎', rarity: 'N', color: '#eab308', price: 17, icon: '指',
      desc: '全队伤害 +6%。',
      mods: { dmg: 1.06 }
    },
    tin_whistle: {
      id: 'tin_whistle', name: '铁皮哨子', rarity: 'N', color: '#94a3b8', price: 16, icon: '哨',
      desc: '支援干员冷却时间 -8%。',
      mods: { supCd: 0.92 }
    },
    steel_sole: {
      id: 'steel_sole', name: '钢制鞋底', rarity: 'N', color: '#9ca3af', price: 18, icon: '鞋',
      desc: '每次受到伤害固定减免 2 点（最低 1 点）。',
      mods: { dmgFlat: 2 }
    },
    fibre_vest: {
      id: 'fibre_vest', name: '纤维背心', rarity: 'N', color: '#78716c', price: 19, icon: '衣',
      desc: '最大生命值 +10，受到的伤害 -4%。',
      mods: { hpMax: 10, dmgTaken: 0.96 }
    },

    // ——— 精英物资（R）：中等加成 ———
    black_market_badge: {
      id: 'black_market_badge', name: '黑市徽章', rarity: 'R', color: '#f59e0b', price: 26, icon: '市',
      desc: '每次拾取源石锭额外 +3 锭。',
      mods: { ingotBonus: 3 }
    },
    veteran_manual: {
      id: 'veteran_manual', name: '老兵手册', rarity: 'R', color: '#cbd5e1', price: 28, icon: '册',
      desc: '全队伤害 +12%，经验获取 +10%。',
      mods: { dmg: 1.12, xp: 1.10 }
    },
    sniper_scope: {
      id: 'sniper_scope', name: '高倍瞄准镜', rarity: 'R', color: '#60a5fa', price: 26, icon: '狙',
      desc: '物理暴击率 +15%，暴击伤害 +35%。',
      mods: { critC: 0.15, critD: 0.35 }
    },
    riot_shield: {
      id: 'riot_shield', name: '防暴盾板', rarity: 'R', color: '#94a3b8', price: 27, icon: '盾',
      desc: '受到的伤害 -12%，移动速度 -4%。',
      mods: { dmgTaken: 0.88, moveSpd: 0.96 }
    },
    bio_reactor: {
      id: 'bio_reactor', name: '生物反应堆', rarity: 'R', color: '#22c55e', price: 27, icon: '堆',
      desc: '技力自然回复速度 +18%。',
      mods: { spRegen: 1.18 }
    },
    field_hospital: {
      id: 'field_hospital', name: '战地医院', rarity: 'R', color: '#4ade80', price: 26, icon: '院',
      desc: '受到的所有治疗效果 +30%。',
      mods: { heal: 1.30 }
    },
    magnetic_coil: {
      id: 'magnetic_coil', name: '磁力线圈', rarity: 'R', color: '#a78bfa', price: 25, icon: '磁',
      desc: '战利品吸附范围 +40%。',
      mods: { pickup: 1.40 }
    },
    turbo_gear: {
      id: 'turbo_gear', name: '涡轮齿轮', rarity: 'R', color: '#fb923c', price: 27, icon: '轮',
      desc: '全队攻击速度 +14%。',
      mods: { atkSpd: 1.14 }
    },
    gravity_boots: {
      id: 'gravity_boots', name: '重力靴', rarity: 'R', color: '#38bdf8', price: 26, icon: '重',
      desc: '移动速度 +14%，闪避冷却 -15%。',
      mods: { moveSpd: 1.14, dashCd: 0.85 }
    },
    command_radio: {
      id: 'command_radio', name: '指挥电台', rarity: 'R', color: '#fbbf24', price: 28, icon: '台',
      desc: '支援干员冷却时间 -16%。',
      mods: { supCd: 0.84 }
    },
    acid_flask: {
      id: 'acid_flask', name: '腐蚀烧瓶', rarity: 'R', color: '#22d3ee', price: 27, icon: '酸',
      desc: '所有法术伤害 +14%。',
      mods: { arts: 1.14 }
    },
    hollow_point: {
      id: 'hollow_point', name: '空尖弹', rarity: 'R', color: '#fb7185', price: 27, icon: '弹',
      desc: '所有物理伤害 +14%。',
      mods: { phys: 1.14 }
    },

    // ——— 稀有物资（SR）：强力但极难抽到 ———
    orundum_heart: {
      id: 'orundum_heart', name: '源石之心', rarity: 'SR', color: '#f43f5e', price: 34, icon: '心',
      desc: '全队伤害 +25%，技力回复速度 +25%。',
      mods: { dmg: 1.25, spRegen: 1.25 }
    },
    prts_core: {
      id: 'prts_core', name: 'PRTS 战术核心', rarity: 'SR', color: '#38bdf8', price: 34, icon: '核',
      desc: '支援干员冷却时间 -25%，技力回复速度 +15%。',
      mods: { supCd: 0.75, spRegen: 1.15 }
    },
    immortal_shell: {
      id: 'immortal_shell', name: '不朽之壳', rarity: 'SR', color: '#a78bfa', price: 33, icon: '壳',
      desc: '最大生命值 +60，受到的伤害 -15%。',
      mods: { hpMax: 60, dmgTaken: 0.85 }
    },
    seraph_wing: {
      id: 'seraph_wing', name: '炽天使之翼', rarity: 'SR', color: '#fde68a', price: 32, icon: '翼',
      desc: '移动速度 +18%，治疗效果 +35%。',
      mods: { moveSpd: 1.18, heal: 1.35 }
    },

    // ——— 官方收藏品同源（取自集成战略「长生者宝盒」，效果移植成幸存者玩法）———
    suppressor: {
      id: 'suppressor', name: '特殊抑制器', rarity: 'N', color: '#7dd3fc', price: 15, icon: '抑',
      desc: '【收藏品】最大生命值 +14。原效果：立即获得目标生命 +6。',
      mods: { hpMax: 14 }
    },
    gargoyle: {
      id: 'gargoyle', name: '石像鬼塑像', rarity: 'N', color: '#a8a29e', price: 15, icon: '像',
      desc: '【收藏品】最大生命值 +10，受到的伤害 -3%。',
      mods: { hpMax: 10, dmgTaken: 0.97 }
    },
    vampire_bed: {
      id: 'vampire_bed', name: '血魔的寝床', rarity: 'N', color: '#dc2626', price: 17, icon: '床',
      desc: '【收藏品】最大生命值 +20。',
      mods: { hpMax: 20 }
    },
    props_box: {
      id: 'props_box', name: '被撬开的道具箱', rarity: 'N', color: '#d6b370', price: 16, icon: '箱',
      desc: '【收藏品】入场即获得 8 点技力。原效果：希望 +4。',
      mods: { spInit: 8 }
    },
    old_score: {
      id: 'old_score', name: '古旧乐谱残章', rarity: 'N', color: '#cbd5e1', price: 15, icon: '谱',
      desc: '【收藏品】入场即获得 6 点技力，经验获取 +4%。',
      mods: { spInit: 6, xp: 1.04 }
    },
    old_coin: {
      id: 'old_coin', name: '古旧钱币', rarity: 'N', color: '#fbbf24', price: 16, icon: '钱',
      desc: '【收藏品】每次拾取源石锭额外 +2 锭。原效果：源石锭 +10。',
      mods: { ingotBonus: 2 }
    },
    flawless_gem: {
      id: 'flawless_gem', name: '无瑕宝玉', rarity: 'N', color: '#93c5fd', price: 18, icon: '玉',
      desc: '【收藏品】每次拾取源石锭额外 +3 锭。',
      mods: { ingotBonus: 3 }
    },
    lucky_charm: {
      id: 'lucky_charm', name: '幸运硬币', rarity: 'N', color: '#facc15', price: 15, icon: '运',
      desc: '【收藏品】每次拾取源石锭额外 +1 锭，经验获取 +5%。',
      mods: { ingotBonus: 1, xp: 1.05 }
    },
    scrap_medal: {
      id: 'scrap_medal', name: '维多利亚「废铁」勋章', rarity: 'N', color: '#9ca3af', price: 18, icon: '章',
      desc: '【收藏品】作战记录经验获取 +20%。',
      mods: { xp: 1.20 }
    },
    gilded_silver: {
      id: 'gilded_silver', name: '古高卢银币', rarity: 'N', color: '#cbd5e1', price: 17, icon: '银',
      desc: '【收藏品】入场即获得 10 点技力。',
      mods: { spInit: 10 }
    },
    alysse_purse: {
      id: 'alysse_purse', name: '爱丽舍钱袋', rarity: 'N', color: '#f59e0b', price: 19, icon: '囊',
      desc: '【收藏品】入场即获得 12 点技力。',
      mods: { spInit: 12 }
    },
    vanilla_soda: {
      id: 'vanilla_soda', name: '香草沙士汽水', rarity: 'N', color: '#84cc16', price: 15, icon: '汽',
      desc: '【收藏品】技力自然回复速度 +10%。原效果：技力恢复 +0.2/s。',
      mods: { spRegen: 1.10 }
    },
    ball_juice: {
      id: 'ball_juice', name: '球球果汁', rarity: 'N', color: '#f472b6', price: 16, icon: '汁',
      desc: '【收藏品】技力自然回复速度 +12%。',
      mods: { spRegen: 1.12 }
    },
    pate: {
      id: 'pate', name: '羽兽肝酱', rarity: 'N', color: '#fb923c', price: 19, icon: '酱',
      desc: '【收藏品】技力自然回复速度 +15%。',
      mods: { spRegen: 1.15 }
    },
    tequila: {
      id: 'tequila', name: '荒地龙舌兰', rarity: 'N', color: '#a3e635', price: 17, icon: '龙',
      desc: '【收藏品】技力自然回复速度 +10%，全队攻速 +3%。',
      mods: { spRegen: 1.10, atkSpd: 1.03 }
    },
    morgan_brew: {
      id: 'morgan_brew', name: '摩根队长佳酿', rarity: 'N', color: '#f59e0b', price: 19, icon: '酿',
      desc: '【收藏品】技力自然回复速度 +14%。',
      mods: { spRegen: 1.14 }
    },
    coin_toy: {
      id: 'coin_toy', name: '投币玩具', rarity: 'N', color: '#fbbf24', price: 20, icon: '玩',
      desc: '【收藏品】每持有 5 源石锭，全队攻速 +3%（最多 +60%）。',
      mods: { atkSpdPerIngot: 0.03 }
    },
    knight_code: {
      id: 'knight_code', name: '骑士戒律·新编', rarity: 'N', color: '#fde047', price: 20, icon: '律',
      desc: '【收藏品】每持有 5 源石锭，全队攻速 +5%（最多 +60%）。',
      mods: { atkSpdPerIngot: 0.05 }
    },

    skeleton_key: {
      id: 'skeleton_key', name: '万能钥匙', rarity: 'R', color: '#cbd5e1', price: 24, icon: '钥',
      desc: '【收藏品】支援位上限 +1。原效果：希望 +6 / 可携带干员 +1。',
      mods: { supSlot: 1 }
    },
    banshee_kiss: {
      id: 'banshee_kiss', name: '女妖之吻', rarity: 'R', color: '#c084fc', price: 26, icon: '吻',
      desc: '【收藏品】支援位上限 +1，治疗效果 +5%。',
      mods: { supSlot: 1, heal: 1.05 }
    },
    treasure_ring: {
      id: 'treasure_ring', name: '至宝指环', rarity: 'R', color: '#fbbf24', price: 24, icon: '戒',
      desc: '【收藏品】战斗掉落的源石锭 +50%。',
      mods: { ingotMult: 1.5 }
    },
    leithanien_medal: {
      id: 'leithanien_medal', name: '莱塔尼亚荣誉勋章', rarity: 'R', color: '#a855f7', price: 24, icon: '誉',
      desc: '【收藏品】作战记录经验获取 +30%。',
      mods: { xp: 1.30 }
    },
    rusty_hammer: {
      id: 'rusty_hammer', name: '锈蚀的铁锤', rarity: 'R', color: '#94a3b8', price: 26, icon: '锤',
      desc: '【收藏品】黑市采购价格 -50%。',
      mods: { shopOff: 0.5 }
    },
    clover_fossil: {
      id: 'clover_fossil', name: '四叶草化石', rarity: 'R', color: '#4ade80', price: 28, icon: '叶',
      desc: '【收藏品】精英宝箱的候选补给提升一档（单连→三连、三连→五连）。',
      mods: { chestBonus: 1 }
    },
    blue_scarf: {
      id: 'blue_scarf', name: '蓝色丝巾', rarity: 'R', color: '#38bdf8', price: 22, icon: '巾',
      desc: '【收藏品】支援位上限 +1。',
      mods: { supSlot: 1 }
    },
    red_ribbon: {
      id: 'red_ribbon', name: '红色蝴蝶结', rarity: 'R', color: '#ef4444', price: 22, icon: '结',
      desc: '【收藏品】支援位上限 +1，移动速度 +4%。',
      mods: { supSlot: 1, moveSpd: 1.04 }
    },
    canned_greens: {
      id: 'canned_greens', name: '绿叶菜罐头', rarity: 'R', color: '#84cc16', price: 24, icon: '罐',
      desc: '【收藏品】主控大招伤害 +18%。原效果：技能触发后攻击力 +60%。',
      mods: { skill: 1.18 }
    },
    noble_rapier: {
      id: 'noble_rapier', name: '贵族刺剑', rarity: 'R', color: '#e8eaed', price: 23, icon: '刺',
      desc: '【收藏品】全队伤害 +10%。',
      mods: { dmg: 1.10 }
    },
    holy_pendant: {
      id: 'holy_pendant', name: '显圣吊坠', rarity: 'R', color: '#22d3ee', price: 24, icon: '坠',
      desc: '【收藏品】所有法术伤害 +12%。',
      mods: { arts: 1.12 }
    },
    silver_fork: {
      id: 'silver_fork', name: '银餐叉', rarity: 'R', color: '#cbd5e1', price: 24, icon: '叉',
      desc: '【收藏品】所有物理伤害 +12%。',
      mods: { phys: 1.12 }
    },
    royal_brooch: {
      id: 'royal_brooch', name: '皇族金胸针', rarity: 'R', color: '#f59e0b', price: 27, icon: '胸',
      desc: '【收藏品】受到的伤害 -10%，入场获得 6 点技力。',
      mods: { dmgTaken: 0.90, spInit: 6 }
    },

    dream_essence: {
      id: 'dream_essence', name: '迷梦香精', rarity: 'SR', color: '#c084fc', price: 30, icon: '香',
      desc: '【收藏品】技力自然回复速度 +20%。原效果：技力恢复 +0.5/s。',
      mods: { spRegen: 1.20 }
    },
    royal_liqueur: {
      id: 'royal_liqueur', name: '皇家利口酒', rarity: 'SR', color: '#fbbf24', price: 32, icon: '利',
      desc: '【收藏品】技力自然回复速度 +24%。原效果：技力每 1.5 秒回复 1 点。',
      mods: { spRegen: 1.24 }
    },
    siracusa_rage: {
      id: 'siracusa_rage', name: '叙拉古人的愤怒', rarity: 'SR', color: '#dc2626', price: 32, icon: '怒',
      desc: '【收藏品】主控大招伤害 +30%。原效果：技能触发后攻击力 +100%。',
      mods: { skill: 1.30 }
    },
    old_guard_blade: {
      id: 'old_guard_blade', name: '老近卫军之锋', rarity: 'SR', color: '#e8eaed', price: 31, icon: '锋',
      desc: '【收藏品】全队伤害 +15%。',
      mods: { dmg: 1.15 }
    },
    silent_squad: {
      id: 'silent_squad', name: '「静音小队」', rarity: 'SR', color: '#38bdf8', price: 34, icon: '静',
      desc: '【收藏品】全队伤害 +12%，受到的伤害 -10%。',
      mods: { dmg: 1.12, dmgTaken: 0.90 }
    },
    iris_flower: {
      id: 'iris_flower', name: '源石鸢尾花', rarity: 'SR', color: '#a78bfa', price: 34, icon: '鸢',
      desc: '【收藏品】支援位上限 +2（编制直接扩容）。',
      mods: { supSlot: 2 }
    },
    mourner_tears: {
      id: 'mourner_tears', name: '「逝者垂泪」', rarity: 'SR', color: '#7dd3fc', price: 33, icon: '泪',
      desc: '【收藏品】受到的伤害 -15%，被控制时额外获得庇护。',
      mods: { dmgTaken: 0.85 }
    },

    // ★ SSR 级藏品：全图鉴唯一的炫彩藏品，图标带流光 + 闪光特效
    rainbow_prism: {
      id: 'rainbow_prism', name: '虹彩棱镜', rarity: 'SSR', color: '#ff6ad5', price: 60, icon: '棱',
      desc: '【收藏品 · SSR】支援位上限 +3，且所有支援位伤害 +10%。',
      mods: { supSlot: 3, supDmg: 1.10 }
    }
  },

  // 藏品抽取权重：按稀有度分档。普通物资大量铺货，稀有藏品才是真·稀有；SSR 虹彩棱镜为超稀有
  RELIC_DRAW_WEIGHT: { N: 1.9, R: 0.95, SR: 0.6, SSR: 0.14, KEY: 0 },

  EVOLUTIONS: {
    exusiai: {
      supportId: 'exusiai',
      relicId: 'rusty_blade',
      name: '铳火终焉齐射',
      color: '#facc15',
      desc: '8 连发高暴穿透弹幕，瞬间撕碎敌潮！'
    },
    eyja: {
      supportId: 'eyja',
      relicId: 'radiant_weep',
      name: '灭世熔岩火山',
      color: '#f97316',
      desc: '同时降下 3 颗巨型熔岩陨石并留下灼烧火海！'
    },
    hoshiguma: {
      supportId: 'hoshiguma',
      relicId: 'kings_ring',
      name: '般若绝对壁垒',
      color: '#22c55e',
      desc: '6 面巨型锯齿重盾高速环绕，彻底粉碎弹幕与近身敌群！'
    },
    texas: {
      supportId: 'texas',
      relicId: 'golden_chalice',
      name: '叙拉古黄金审判',
      color: '#eab308',
      desc: '全屏黄金剑雨强力眩晕 2s，并爆出 8 枚源石锭！'
    },
    goldenglow: {
      supportId: 'goldenglow',
      relicId: 'shattered_crown',
      name: '澄亮星穹阵列',
      color: '#f472b6',
      desc: '同时锁定 6 名目标发射连环法爆星穹激光！'
    },
    lappland: {
      supportId: 'lappland',
      relicId: 'blood_sapphire',
      name: '荒芜狼魂风暴',
      color: '#e2e8f0',
      desc: '八向法术狼魂剑气席卷全场并强力沉默！'
    },
    ifrit: {
      supportId: 'ifrit',
      relicId: 'magma_core',
      name: '焚天炎狱',
      color: '#ea580c',
      desc: '三条超宽贯穿烈焰射线横扫敌群并剧烈灼烧！'
    },
    kaltsit: {
      supportId: 'kaltsit',
      relicId: 'mon3tr_crystal',
      name: '指令：终焉熔毁',
      color: '#10b981',
      desc: 'Mon3tr 狂暴释放超大范围真实伤害冲击波！'
    },
    suzuran: {
      supportId: 'suzuran',
      relicId: 'white_flower',
      name: '九尾圣域',
      color: '#fef08a',
      desc: '近乎常驻的超大狐火领域，脆弱 +50% 与强力回血！'
    },
    thorns: {
      supportId: 'thorns',
      relicId: 'venom_vial',
      name: '至高之术·海渊剧毒',
      color: '#22d3ee',
      desc: '4 连发高毒穿透飞针席卷屏幕并传播致命毒素！'
    },
    mlynar: {
      supportId: 'mlynar',
      relicId: 'old_fan',
      name: '照耀卡西米尔的荣光',
      color: '#fef08a',
      desc: '蓄力大幅缩短，每次爆发释放 8 向金辉真伤巨浪席卷全屏！'
    }
  },

  META_UPGRADES: {
    hp: {
      id: 'hp',
      name: '生命强化',
      desc: '初始最大生命值 +15 / 级',
      maxLv: 5,
      baseCost: 80,
      costStep: 70,
      color: '#22c55e',
      icon: '生'
    },
    atk: {
      id: 'atk',
      name: '火力强化',
      desc: '全队基础伤害 +8% / 级',
      maxLv: 5,
      baseCost: 100,
      costStep: 85,
      color: '#ef4444',
      icon: '火'
    },
    spd: {
      id: 'spd',
      name: '机动强化',
      desc: '干员移动速度 +6% / 级',
      maxLv: 5,
      baseCost: 75,
      costStep: 65,
      color: '#38bdf8',
      icon: '速'
    },
    ingot: {
      id: 'ingot',
      name: '后勤经费',
      desc: '初始源石锭 +8 / 级',
      maxLv: 5,
      baseCost: 70,
      costStep: 60,
      color: '#facc15',
      icon: '锭'
    },
    squad: {
      id: 'squad',
      name: '编队扩容',
      desc: '支援干员最大携带数 +1 / 级（初始 3，最高 6）',
      maxLv: 3,
      baseCost: 140,
      costStep: 120,
      color: '#e8eaed',
      icon: '编'
    },
    sp: {
      id: 'sp',
      name: '技力整备',
      desc: '技力自然回复速度 +10% / 级',
      maxLv: 5,
      baseCost: 95,
      costStep: 80,
      color: '#9ab3c2',
      icon: '技'
    },
    xp: {
      id: 'xp',
      name: '作战记录',
      desc: '局内经验获取 +10% / 级',
      maxLv: 5,
      baseCost: 90,
      costStep: 75,
      color: '#38bdf8',
      icon: '经'
    },
    pickup: {
      id: 'pickup',
      name: '磁力拾取',
      desc: '战利品自动吸附范围 +22% / 级',
      maxLv: 4,
      baseCost: 75,
      costStep: 65,
      color: '#a78bfa',
      icon: '吸'
    },
    reroll: {
      id: 'reroll',
      name: '战术刷新',
      desc: '每局升级免费刷新次数 +1 / 级',
      maxLv: 3,
      baseCost: 110,
      costStep: 95,
      color: '#c89b3c',
      icon: '刷'
    },
    slot: {
      id: 'slot',
      name: '战术位扩容',
      desc: '藏品携带上限 +2 / 级（初始 20，最高 30）',
      maxLv: 5,
      baseCost: 200,
      costStep: 180,
      color: '#c89b3c',
      icon: '位'
    },
    revive: {
      id: 'revive',
      name: '紧急复苏',
      desc: '每局致命伤触发 1 次复苏（回血 50% + 2.5s 无敌清场）',
      maxLv: 1,
      baseCost: 280,
      costStep: 0,
      color: '#f87171',
      icon: '复'
    }
  },

  MEDALS: [
    { id: 'first_clear', name: '初露锋芒', desc: '首次通关任意作战区域', reward: 150, color: '#e8eaed', icon: 'Ⅰ' },
    { id: 'slayer_500', name: '千军横扫', desc: '单局击破数达到 500 名敌人', reward: 160, color: '#9ab3c2', icon: '斩' },
    { id: 'evo_master', name: '模组觉醒', desc: '单局内首次开启模组觉醒进化宝箱', reward: 180, color: '#c89b3c', icon: '★' },
    { id: 'rob_win', name: '行商噩梦', desc: '抢劫坎诺特并最终通关该局', reward: 240, color: '#f87171', icon: '劫' },
    { id: 'challenge_clear', name: '合约精锐', desc: '签约至少 3 条危机合约并通关', reward: 260, color: '#fb923c', icon: '约' },
    { id: 'all_maps', name: '泰拉踏破', desc: '通关全部 4 张作战区域', reward: 320, color: '#facc15', icon: '冠' },
    { id: 'patriot_slayer', name: '不朽之盾', desc: '击败冻土强敌「爱国者」', reward: 300, color: '#f59e0b', icon: '盾' },
    { id: 'endless_12m', name: '无尽行者', desc: '在无尽模式中存活满 12 分钟', reward: 280, color: '#c084fc', icon: '∞' }
  ],

  SQUADS: [
    {
      id: 'guard', name: '近卫分队', tag: 'GUARD', color: '#38bdf8', icon: '卫',
      desc: '全队伤害 +18%，受到伤害 -6%',
      dmgMult: 1.18, dmgTaken: 0.94, spMult: 1.0, supCdMult: 1.0, xpMult: 1.0, pickup: 1.0, ingots: 0, shield: 0, hpMult: 1.0
    },
    {
      id: 'caster', name: '术师分队', tag: 'CASTER', color: '#c084fc', icon: '术',
      desc: '全队伤害 +10%，技力回复 +15%，支援冷却 -10%',
      dmgMult: 1.10, dmgTaken: 1.0, spMult: 1.15, supCdMult: 0.9, xpMult: 1.0, pickup: 1.0, ingots: 0, shield: 0, hpMult: 1.0
    },
    {
      id: 'defender', name: '重装分队', tag: 'DEFENDER', color: '#22c55e', icon: '盾',
      desc: '开局 30 点护盾，受到伤害 -10%，最大生命 +10%',
      dmgMult: 1.0, dmgTaken: 0.90, spMult: 1.0, supCdMult: 1.0, xpMult: 1.0, pickup: 1.0, ingots: 0, shield: 30, hpMult: 1.10
    },
    {
      id: 'logistic', name: '后勤分队', tag: 'LOGISTIC', color: '#facc15', icon: '勤',
      desc: '初始源石锭 +30，经验 +12%，拾取范围 +25%',
      dmgMult: 1.0, dmgTaken: 1.0, spMult: 1.0, supCdMult: 1.0, xpMult: 1.12, pickup: 1.25, ingots: 30, shield: 0, hpMult: 1.0
    }
  ],

  // 危机合约：不再限制签约条数，难度完全由签约词条的「权重」决定（见 CONTRACT_GRADES）。
  // 每条词条按 Ⅰ/Ⅱ/Ⅲ 档细分，eff 里的乘区由 engine 统一结算。
  CONTRACT_GROUPS: [
    { id: 'life', name: '生存强化', en: 'VITALITY', color: '#ef4444' },
    { id: 'atk', name: '火力强化', en: 'FIREPOWER', color: '#f97316' },
    { id: 'mass', name: '数量压制', en: 'MASS', color: '#a855f7' },
    { id: 'elite', name: '精锐调度', en: 'ELITE', color: '#facc15' },
    { id: 'mobility', name: '机动施压', en: 'MOBILITY', color: '#38bdf8' },
    { id: 'ban', name: '禁制条款', en: 'EMBARGO', color: '#94a3b8' }
  ],

  CONTRACTS: [
    // —— 生存强化 ——
    { id: 'hp_1', group: 'life', tier: 1, weight: 1, name: '强韧躯体', desc: '敌方生命 +18%', orundum: 0.10, color: '#ef4444', eff: { enemyHp: 1.18 } },
    { id: 'hp_2', group: 'life', tier: 2, weight: 2, name: '装甲重铸', desc: '敌方生命 +35%', orundum: 0.20, color: '#ef4444', eff: { enemyHp: 1.35 } },
    { id: 'hp_3', group: 'life', tier: 3, weight: 3, name: '血肉壁垒', desc: '敌方生命 +60%', orundum: 0.32, color: '#ef4444', eff: { enemyHp: 1.60 } },
    // —— 火力强化 ——
    { id: 'atk_1', group: 'atk', tier: 1, weight: 1, name: '锋锐武装', desc: '敌方攻击 +15%', orundum: 0.10, color: '#f97316', eff: { enemyAtk: 1.15 } },
    { id: 'atk_2', group: 'atk', tier: 2, weight: 2, name: '破甲弹头', desc: '敌方攻击 +30%', orundum: 0.18, color: '#f97316', eff: { enemyAtk: 1.30 } },
    { id: 'atk_3', group: 'atk', tier: 3, weight: 3, name: '处刑指令', desc: '敌方攻击 +55%', orundum: 0.30, color: '#f97316', eff: { enemyAtk: 1.55 } },
    // —— 数量压制 ——
    { id: 'spawn_1', group: 'mass', tier: 1, weight: 1, name: '人海动员', desc: '刷新速率 +15%，场上上限 +12', orundum: 0.12, color: '#a855f7', eff: { spawnRate: 1.15, capBonus: 12 } },
    { id: 'spawn_2', group: 'mass', tier: 2, weight: 2, name: '集群增援', desc: '刷新速率 +30%，场上上限 +25', orundum: 0.22, color: '#a855f7', eff: { spawnRate: 1.30, capBonus: 25 } },
    { id: 'spawn_3', group: 'mass', tier: 3, weight: 3, name: '无尽潮汐', desc: '刷新速率 +50%，场上上限 +40', orundum: 0.34, color: '#a855f7', eff: { spawnRate: 1.50, capBonus: 40 } },
    { id: 'surge_1', group: 'mass', tier: 2, weight: 2, name: '怪潮加压', desc: '怪潮间隔 -20%', orundum: 0.18, color: '#a855f7', eff: { surgeCd: 0.80 } },
    { id: 'surge_2', group: 'mass', tier: 3, weight: 3, name: '怪潮连环', desc: '怪潮间隔 -35%，每波规模 +60%', orundum: 0.28, color: '#a855f7', eff: { surgeCd: 0.65, surgeMult: 1.60 } },
    // —— 精锐调度 ——
    { id: 'elite_1', group: 'elite', tier: 1, weight: 1, name: '精锐轮换', desc: '精英刷新间隔 -20%', orundum: 0.12, color: '#facc15', eff: { eliteGap: 0.80 } },
    { id: 'elite_2', group: 'elite', tier: 2, weight: 2, name: '精锐密度', desc: '精英刷新间隔 -35%', orundum: 0.22, color: '#facc15', eff: { eliteGap: 0.65 } },
    { id: 'elite_3', group: 'elite', tier: 3, weight: 3, name: '精锐常驻', desc: '精英间隔 -50%，双精英提前至 3 分钟', orundum: 0.32, color: '#facc15', eff: { eliteGap: 0.50, eliteDoubleEarly: 1 } },
    { id: 'boss_1', group: 'elite', tier: 2, weight: 2, name: '战术压制', desc: 'Boss 技能冷却 -20%', orundum: 0.18, color: '#facc15', eff: { bossCd: 0.80 } },
    { id: 'boss_2', group: 'elite', tier: 2, weight: 2, name: '提前接触', desc: 'Boss 提前 40 秒登场', orundum: 0.20, color: '#facc15', eff: { bossDelay: -40 } },
    // —— 机动施压 ——
    { id: 'spd_1', group: 'mobility', tier: 1, weight: 1, name: '疾行步频', desc: '敌方移速 +8%', orundum: 0.10, color: '#38bdf8', eff: { enemySpd: 1.08 } },
    { id: 'spd_2', group: 'mobility', tier: 2, weight: 2, name: '冲锋号令', desc: '敌方移速 +16%', orundum: 0.18, color: '#38bdf8', eff: { enemySpd: 1.16 } },
    { id: 'lane_1', group: 'mobility', tier: 2, weight: 2, name: '多线施压', desc: '主攻方向轮换加快 50%', orundum: 0.16, color: '#38bdf8', eff: { lane: 0.66 } },
    // —— 禁制条款 ——
    { id: 'no_medic', group: 'ban', tier: 2, weight: 2, name: '禁疗条款', desc: '医疗 / 守护类支援无法编入', orundum: 0.22, color: '#94a3b8', eff: { noMedic: 1 } },
    { id: 'no_revive', group: 'ban', tier: 1, weight: 1, name: '孤注一掷', desc: '复活次数归零', orundum: 0.14, color: '#94a3b8', eff: { noRevive: 1 } },
    { id: 'heal_cut', group: 'ban', tier: 2, weight: 2, name: '治疗抑制', desc: '自身治疗量 -40%', orundum: 0.18, color: '#94a3b8', eff: { heal: 0.60 } },
    { id: 'sp_drain', group: 'ban', tier: 2, weight: 2, name: '技力压制', desc: '技力回复 -30%，支援冷却 +15%', orundum: 0.20, color: '#94a3b8', eff: { sp: 0.70, supCd: 1.15 } },
    { id: 'sup_cut', group: 'ban', tier: 2, weight: 2, name: '编制压缩', desc: '支援位 -1', orundum: 0.18, color: '#94a3b8', eff: { supSlots: -1 } },
    { id: 'relic_cut', group: 'ban', tier: 2, weight: 2, name: '战术紧缩', desc: '战术位 -2', orundum: 0.20, color: '#94a3b8', eff: { relicSlots: -2 } },
    { id: 'hp_cut', group: 'ban', tier: 1, weight: 1, name: '体质削弱', desc: '最大生命 -12%', orundum: 0.12, color: '#94a3b8', eff: { ourHp: 0.88 } },
    { id: 'dmg_cut', group: 'ban', tier: 2, weight: 2, name: '火力压制', desc: '我方伤害 -12%', orundum: 0.16, color: '#94a3b8', eff: { ourDmg: 0.88 } },
    { id: 'ingot_cut', group: 'ban', tier: 1, weight: 1, name: '财政紧缩', desc: '初始源石锭 -8', orundum: 0.10, color: '#94a3b8', eff: { ingots: -8 } },
    { id: 'xp_cut', group: 'ban', tier: 1, weight: 1, name: '经验抑制', desc: '经验获取 -20%', orundum: 0.10, color: '#94a3b8', eff: { xp: 0.80 } },
    { id: 'pickup_cut', group: 'ban', tier: 1, weight: 1, name: '视野收束', desc: '拾取范围 -25%', orundum: 0.10, color: '#94a3b8', eff: { pickup: 0.75 } }
  ],

  // 威胁等级：由签约词条的 weight 之和推导，不再手动选 N0~N3
  CONTRACT_GRADES: [
    { lv: 0, minWeight: 0, tag: 'CL0', name: '常规作战', color: '#9ab3c2' },
    { lv: 1, minWeight: 1, tag: 'CL1', name: '轻度封锁', color: '#38bdf8' },
    { lv: 2, minWeight: 3, tag: 'CL2', name: '高压封锁', color: '#c89b3c' },
    { lv: 3, minWeight: 6, tag: 'CL3', name: '灾厄契约', color: '#fb923c' },
    { lv: 4, minWeight: 10, tag: 'CL4', name: '绝境天灾', color: '#f97316' },
    { lv: 5, minWeight: 15, tag: 'CL5', name: '无解协议', color: '#ef4444' },
    { lv: 6, minWeight: 21, tag: 'CL6', name: '湮灭阈值', color: '#c084fc' }
  ],

  ENCOUNTERS: [
    {
      id: 'snow_echo',
      maps: ['chernobog'],
      title: '雪境的残响',
      badge: '不期而遇 · 关键事件',
      text: '暴风雪停歇的瞬间，你在残破的铁盾旁发现了一枚刻着温迪戈纹章的金属盾徽。风雪深处，沉重的行军脚步声与冰晶碎裂声交错回响……',
      choices: [
        {
          label: '拾取「破碎的盾徽」',
          desc: '获得信物（生命上限 +25），并回复 25% 生命值',
          effect: { relic: 'patriot_emblem', healPct: 0.25 }
        },
        {
          label: '默默致敬并搜寻补给',
          desc: '获得 22 源石锭，回复 40% 生命值',
          effect: { ingots: 22, healPct: 0.4 }
        }
      ]
    },
    {
      id: 'iberia_lighthouse',
      maps: ['iberia'],
      title: '搁浅的灯塔日志',
      badge: '不期而遇 · 海岸',
      text: '咸湿的海风吹翻了一本被紫黑盐渍浸湿的航海日志，里面夹着一盘还能运转的旧录像带和些许金币。',
      choices: [
        {
          label: '收下「精神治疗录像带」',
          desc: '神经损伤累积 -45%，并立刻清空当前神经损伤',
          effect: { relic: 'therapy_tape', clearNervous: true }
        },
        {
          label: '回收航海补给',
          desc: '获得 24 源石锭并回复 35% 生命',
          effect: { ingots: 24, healPct: 0.35 }
        }
      ]
    },
    {
      id: 'laterano_choir',
      maps: ['laterano'],
      title: '圣堂的甜点推车',
      badge: '不期而遇 · 圣城',
      text: '一位拉特兰修女推着堆满糖霜甜点的推车路过回廊，旁边竟放着一把擦得锃亮的铳械礼盒与金杯。',
      choices: [
        {
          label: '喝下圣堂饮品',
          desc: '获得藏品「金酒之杯」，当前 SP 直接回满',
          effect: { relic: 'golden_chalice', fullSp: true }
        },
        {
          label: '打包甜点带走',
          desc: '回复 60% 生命值并获得 18 源石锭',
          effect: { healPct: 0.6, ingots: 18 }
        }
      ]
    },
    {
      id: 'yan_teahouse',
      maps: ['yan'],
      title: '画境残茶摊',
      badge: '不期而遇 · 画中',
      text: '纸墨勾勒的小茶摊在烟雨中若隐若现，案上放着一把摇动的旧蒲扇，旁边的铜壶还冒着热气。',
      choices: [
        {
          label: '借走「老蒲扇」',
          desc: '主动大招伤害 +60%，立刻回满 SP',
          effect: { relic: 'old_fan', fullSp: true }
        },
        {
          label: '喝一碗热茶',
          desc: '获得「热水壶」（最大生命+40并回复50%生命）',
          effect: { relic: 'kettle' }
        }
      ]
    },
    {
      id: 'troupe_invite',
      maps: ['all'],
      title: '剧团的邀约',
      badge: '不期而遇',
      text: '身穿暗红礼服的影子向你递出一枚金色的面具与一把生锈的短刃：“演出即将开场，你打算带上哪一件道具？”',
      choices: [
        {
          label: '接受「锈蚀的刀片」',
          desc: '物理暴击率 +25% 并附带溅射',
          effect: { relic: 'rusty_blade' }
        },
        {
          label: '接受「璀璨悲泣」',
          desc: '法术与真伤附带灼烧效果',
          effect: { relic: 'radiant_weep' }
        },
        {
          label: '婉拒并拿走演出小费',
          desc: '获得 26 源石锭',
          effect: { ingots: 26 }
        }
      ]
    },
    {
      id: 'ancient_crown',
      maps: ['all'],
      title: '遗失的王冠碎片',
      badge: '不期而遇 · 罕见',
      text: '微弱的辉光在废墟缝隙中律动，仿佛回应着你手中罗德岛的终端信号。',
      choices: [
        {
          label: '激活「文明的存续」',
          desc: '全队伤害 +30% 并转为真实伤害（生命 -15%）',
          effect: { relic: 'civilight', dmgPctHp: 0.15 }
        },
        {
          label: '换取「国王的新枪」',
          desc: '残血时获得极高攻速与伤害加成',
          effect: { relic: 'kings_spear' }
        },
        {
          label: '暂不触碰，修复装备',
          desc: '回复 45% 生命并获得 15 源石锭',
          effect: { healPct: 0.45, ingots: 15 }
        }
      ]
    },
    {
      id: 'abandoned_armory',
      maps: ['all'],
      title: '废弃的罗德岛前哨库',
      badge: '不期而遇 · 军械',
      text: '锈迹斑斑的武器架上仍挂着几件尚可使用的精密零件与制式防具。',
      choices: [
        { label: '装配「超频模组芯片」', desc: '全支援冷却 -20%，大招持续时间 +1.5s', effect: { relic: 'overclock_chip' } },
        { label: '穿戴「罗德岛制式护甲」', desc: '最大生命 +30，受伤固定减免 4 点', effect: { relic: 'rhodes_armor' } },
        { label: '带走「引雷源石棒」', desc: '每 4s 随机劈下 3 道连锁雷电', effect: { relic: 'lightning_rod' } }
      ]
    },
    {
      id: 'doctor_memory',
      maps: ['all'],
      title: '尘封的实验记录',
      badge: '不期而遇 · 科研',
      text: '终端屏幕亮起一串熟悉的代码，旁边安静躺着两枚散发幽光的结晶。',
      choices: [
        { label: '提取「重构结晶」', desc: '真实伤害 +30%，击杀精英回血 20%', effect: { relic: 'mon3tr_crystal' } },
        { label: '携带「海渊毒瓶」', desc: '攻击概率中毒，对异常敌人伤害 +25%', effect: { relic: 'venom_vial' } },
        { label: '解析数据换取报酬', desc: '获得 30 源石锭并回复 30% 生命', effect: { ingots: 30, healPct: 0.3 } }
      ]
    },
    {
      id: 'mysterious_altar',
      maps: ['all'],
      title: '暗红的祭坛',
      badge: '不期而遇 · 禁忌',
      text: '空气中弥漫着血色与花香，石台上镌刻着古老的誓言：“代价越重，锋刃越利。”',
      choices: [
        { label: '立下「破釜沉舟之誓」', desc: '全队伤害 +45%，最大生命 -20%', effect: { relic: 'glass_cannon' } },
        { label: '摘下「黑郁金香」', desc: '攻速 +22%，开大耗血 10% 换取 2 倍大招伤', effect: { relic: 'black_tulip' } },
        { label: '收走「血魔之牙」', desc: '每 25 杀回复生命并永久增加生命上限', effect: { relic: 'vampire_fang' } }
      ]
    },
    {
      id: 'deserted_supply',
      maps: ['all'],
      title: '遗落的赌徒行囊',
      badge: '不期而遇 · 奇遇',
      text: '一枚闪烁着金光的骰子与几枚奇怪的硬币散落在焦土上，似乎在等待下一位主人。',
      choices: [
        { label: '拾起「幸运源石骰子」', desc: '升级刷新永久免费，提高 3/5 连宝箱概率', effect: { relic: 'lucky_dice' } },
        { label: '带走「霜冻之心」', desc: '受伤时释放冰环冻结敌人并清除近身弹幕', effect: { relic: 'frost_heart' } },
        { label: '捡走「诅咒源石币」与补给', desc: '源石锭额外 +1，额外获赠 20 源石锭', effect: { relic: 'cursed_coin', ingots: 20 } }
      ]
    }
  ]
};


