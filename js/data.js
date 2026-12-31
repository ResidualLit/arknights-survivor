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
      hazardDesc: '场地周期性浮现寒气扩散圈，踩入后移动速度降低 40%，需及时规避。',
      bossId: 'frostnova',
      hiddenBossId: 'patriot',
      hiddenReqRelic: 'patriot_emblem',
      enemies: ['slug', 'soldier', 'yeti_caster', 'heavy_defender'],
      summary: '整合运动徘徊的废墟雪原。可在此线通过「不期而遇」获取信物挑战隐藏强敌【爱国者】。'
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
      hazardName: '溟痕侵蚀',
      hazardDesc: '荧光溟痕持续蔓延，踩踏会累积「神经损伤」(0→100)，满条爆发高额伤害并短暂眩晕。',
      bossId: 'isharmla',
      enemies: ['sea_runner', 'sea_floater', 'sea_reefer', 'sea_born'],
      summary: '被海嗣与溟痕吞噬的潮湿礁岸，擅长高速突袭与精神损伤压制。'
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
      hazardName: '光环共振区',
      hazardDesc: '场地随机刷新金色圣光圈，站入其中可获得 +45% 攻速与 +60% 技力回复加成。',
      bossId: 'andoain',
      enemies: ['gunner', 'dessert_cart', 'notarial_knight', 'artillery_sankta'],
      summary: '大理石与光环交织的萨科塔圣城，敌方火力密集且擅长远程炮击。'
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
      hazardName: '晦明交替',
      hazardDesc: '每 15 秒切换「晦(暗朱)/明(青玉)」灵气；站入当前同色区域可获双倍伤害与周期墨爆。',
      bossId: 'free',
      enemies: ['ink_spirit', 'vessel_ghost', 'rock_crab', 'free_phantom'],
      summary: '笔墨丹青构筑的画境世界，掌握晦明节拍即可反客为主清扫群怪。'
    }
  },

  ENEMIES: {
    // Chernobog
    slug: { id: 'slug', name: '源石虫', hp: 32, atk: 8, speed: 92, radius: 13, color: '#eab308', xp: 10, res: 0, def: 0, icon: '虫' },
    soldier: { id: 'soldier', name: '整合运动士兵', hp: 62, atk: 12, speed: 70, radius: 15, color: '#94a3b8', xp: 15, res: 0, def: 5, icon: '兵' },
    yeti_caster: { id: 'yeti_caster', name: '雪怪术师', hp: 85, atk: 13, speed: 54, radius: 16, color: '#38bdf8', xp: 24, res: 25, def: 4, ranged: true, shootCd: 2.6, projSpeed: 210, projColor: '#7dd3fc', icon: '术' },
    heavy_defender: { id: 'heavy_defender', name: '重装防御者', hp: 185, atk: 18, speed: 44, radius: 21, color: '#64748b', xp: 34, res: 0, def: 32, ingotChance: 0.45, icon: '盾' },

    // Iberia
    sea_runner: { id: 'sea_runner', name: '深溟猎食者', hp: 46, atk: 11, speed: 120, radius: 14, color: '#c084fc', xp: 14, res: 10, def: 0, nervousHit: 10, icon: '猎' },
    sea_floater: { id: 'sea_floater', name: '深海浮游者', hp: 74, atk: 12, speed: 58, radius: 15, color: '#22d3ee', xp: 22, res: 20, def: 5, ranged: true, homing: true, shootCd: 2.9, projSpeed: 150, projColor: '#a855f7', nervousHit: 14, icon: '浮' },
    sea_reefer: { id: 'sea_reefer', name: '裂礁者', hp: 205, atk: 19, speed: 48, radius: 22, color: '#7e22ce', xp: 36, res: 20, def: 18, ingotChance: 0.45, icon: '礁' },
    sea_born: { id: 'sea_born', name: '拟态溟生体', hp: 110, atk: 14, speed: 82, radius: 17, color: '#d8b4fe', xp: 26, res: 15, def: 8, nervousHit: 18, icon: '溟' },

    // Laterano
    gunner: { id: 'gunner', name: '拉特兰铳手', hp: 64, atk: 11, speed: 64, radius: 15, color: '#fbbf24', xp: 18, res: 5, def: 5, ranged: true, shootCd: 2.1, projSpeed: 310, projColor: '#fde047', icon: '铳' },
    dessert_cart: { id: 'dessert_cart', name: '甜点爆破车', hp: 42, atk: 24, speed: 132, radius: 14, color: '#fb7185', xp: 16, res: 0, def: 0, explodeOnHit: true, icon: '车' },
    notarial_knight: { id: 'notarial_knight', name: '公证所骑士', hp: 170, atk: 17, speed: 58, radius: 20, color: '#f59e0b', xp: 32, res: 15, def: 20, ingotChance: 0.45, icon: '骑' },
    artillery_sankta: { id: 'artillery_sankta', name: '重炮萨科塔', hp: 115, atk: 22, speed: 42, radius: 18, color: '#f97316', xp: 30, res: 10, def: 10, mortar: true, shootCd: 3.4, icon: '炮' },

    // Yan
    ink_spirit: { id: 'ink_spirit', name: '墨魉', hp: 38, atk: 9, speed: 104, radius: 13, color: '#10b981', xp: 11, res: 10, def: 0, icon: '墨' },
    vessel_ghost: { id: 'vessel_ghost', name: '器鬼', hp: 78, atk: 12, speed: 56, radius: 15, color: '#ef4444', xp: 22, res: 25, def: 5, ranged: true, shootCd: 2.4, projSpeed: 200, projColor: '#fca5a5', icon: '器' },
    rock_crab: { id: 'rock_crab', name: '磐蟹', hp: 195, atk: 17, speed: 44, radius: 21, color: '#34d399', xp: 35, res: 10, def: 36, ingotChance: 0.5, icon: '磐' },
    free_phantom: { id: 'free_phantom', name: '自在幻影', hp: 105, atk: 15, speed: 78, radius: 17, color: '#f8fafc', xp: 28, res: 25, def: 10, icon: '幻' }
  },

  BOSSES: {
    frostnova: {
      id: 'frostnova',
      name: '霜星',
      title: '雪怪小队队长 · 冬季的疤痕',
      hp: 3400,
      atk: 24,
      speed: 56,
      radius: 34,
      color: '#38bdf8',
      res: 30,
      def: 14,
      icon: '霜',
      endingTitle: '常规结局 · 凛冬的余温',
      endingDesc: '你在切尔诺伯格的寒风中击破了霜星，雪花静静覆盖了战场的痕迹。'
    },
    patriot: {
      id: 'patriot',
      name: '爱国者',
      title: '温迪戈 · 最后的骑士',
      hp: 5600,
      atk: 34,
      speed: 44,
      radius: 42,
      color: '#f59e0b',
      res: 38,
      def: 38,
      icon: '博',
      endingTitle: '隐藏结局 · 不屈的盾徽',
      endingDesc: '凭着「破碎的盾徽」，你正面迎战并击败了温迪戈老兵博卓卡替。'
    },
    isharmla: {
      id: 'isharmla',
      name: '伊莎玛拉投影',
      title: '溟痕母体 · 群星之泪',
      hp: 3800,
      atk: 24,
      speed: 52,
      radius: 38,
      color: '#a855f7',
      res: 28,
      def: 12,
      icon: '海',
      endingTitle: '海岸结局 · 静谧的潮汐',
      endingDesc: '荧光溟痕暂且退去，伊比利亚海岸的灯塔再次映亮了漆黑的海面。'
    },
    andoain: {
      id: 'andoain',
      name: '殉道者·安多恩',
      title: '光赐于苦 · 寻路者',
      hp: 3600,
      atk: 22,
      speed: 64,
      radius: 34,
      color: '#fbbf24',
      res: 22,
      def: 16,
      icon: '圣',
      endingTitle: '圣城结局 · 光之疑问',
      endingDesc: '圣城的光环归于宁静，安多恩在弹幕的余光中缓缓垂下了手中的铳。'
    },
    free: {
      id: 'free',
      name: '“自在”',
      title: '画境墨魁 · 晦明无常',
      hp: 3700,
      atk: 23,
      speed: 58,
      radius: 36,
      color: '#10b981',
      res: 26,
      def: 18,
      icon: '自',
      endingTitle: '画境结局 · 墨尽天明',
      endingDesc: '随着最后一笔朱砂消散，画中百灶的晦明流转重归山水长卷。'
    }
  },

  LEADS: {
    silverash: {
      id: 'silverash',
      name: '银灰',
      role: '领主近卫',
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
    mlynar: {
      id: 'mlynar',
      name: '玛恩纳',
      role: '解放者近卫',
      color: '#eab308',
      accent: '#fef08a',
      icon: '玛',
      quote: '荣光，早已不在。',
      hp: 165,
      speed: 214,
      atk: 24,
      atkCd: 0.56,
      spMax: 58,
      spRegen: 3.9,
      skillName: '未照耀的荣光',
      skillDur: 5.0,
      skillDesc: '5s 内向四周挥出宽广金辉剑气，同时造成物理与真实混合高额伤害。',
      talentName: '积蓄',
      talentDesc: '未释放大招时持续蓄力，最多为普攻与大招提供 +60% 伤害。'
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
      e2Desc: '【精二】子弹变为五连发且附带穿透！',
      levels: [
        '双连发高速物理射击',
        '三连发，伤害与攻速提升',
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
        '爆炸范围与伤害大幅提高',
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
      e2Desc: '【精二】4面高速锯齿盾牌环绕，高频切割！',
      levels: [
        '2 面旋转重盾消除弹幕并击退',
        '3 面重盾，旋转加速',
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
        '定期回复 12 生命并小范围减速',
        '回复 18 生命，光环扩大',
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
        '冷却缩短、伤害提升',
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
        '全队 SP 回复 +25%，支援冷却 -10%',
        '全队 SP 回复 +45%，支援冷却 -18%',
        '精二「脑啡肽」：危急时触发无敌回复力场'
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
        '3 道浮游激光，伤害与频率提升',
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
        '全队伤害 +15%，每 5 秒回复 5 HP',
        '全队伤害 +25%，每 4 秒回复 7 HP',
        '精二「潮涌，潮枯」：伤害 +35% 并持续释放真实伤光环'
      ]
    },
    lappland: {
      id: 'lappland',
      name: '拉普兰德',
      role: '领主近卫',
      color: '#cbd5e1',
      icon: '拉',
      evoRelic: 'blood_sapphire',
      evoName: '荒芜狼魂风暴',
      baseDesc: '发射交叉狼魂剑气并「沉默」敌人（大幅延缓敌方射击与技能）',
      e2Name: '狼魂',
      e2Desc: '【精二】四向狼魂剑气，转为法术伤害并强力沉默！',
      levels: [
        '双交叉剑气并施加 3s 沉默',
        '伤害提升，剑气附带穿透',
        '精二「狼魂」：四向法术剑气与广域沉默'
      ]
    }
  },

  RELICS: {
    civilight: {
      id: 'civilight',
      name: '文明的存续',
      rarity: 'SR',
      color: '#facc15',
      price: 36,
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
      desc: '【剧情信物】生命上限 +25。切尔诺伯格关底 Boss 替换为隐藏强敌「爱国者」！'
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
    }
  },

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
    }
  },

  ENCOUNTERS: [
    {
      id: 'snow_echo',
      maps: ['chernobog'],
      title: '雪境的残响',
      badge: '不期而遇 · 关键事件',
      text: '暴风雪停歇的瞬间，你在残破的铁盾旁发现了一枚刻着温迪戈纹章的金属盾徽。远处隐约传来沉重的行军脚步声……',
      choices: [
        {
          label: '拾取「破碎的盾徽」',
          desc: '获得信物（生命+25），切尔诺伯格关底变为隐藏强敌【爱国者】',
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
    }
  ]
};
