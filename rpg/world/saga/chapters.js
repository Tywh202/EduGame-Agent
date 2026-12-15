// Choice and speaker IDs are saved. Dialogue and its English edition share each beat.
const spoken = (speaker, zh, en) => ({ speaker, text: [zh, en] });

export const acts = [
  {
    title: ['把桨手接上岸', 'Get the rowers ashore'],
    art: 'saga/ferry',
    speaker: ['守渡人苇舟', 'Reed, the ferryman'],
    arrival: [
      '你到烟柳渡接妹妹赤翎。她的马还拴在柳树下，人已经跳上逆水开拔的灰冠军船。船头每喊出一个名字，岸上就有人丢下包袱走去划桨。',
      'You came to Willow Ferry to meet your sister Kestrel. Her horse is still tied to the willow, while she is already aboard Ashcrown’s warship heading upstream. Each time a name rings out from the bow, someone on the bank drops their bundle and walks to an oar.',
    ],
    conversation: [
      spoken(
        'reed',
        '你妹妹连跳板都嫌慢，马往柳树上一拴就翻上灰冠的军船了。听船底那三长一短的敲击声，小时候她忘带钥匙拍你门板，也是这副德行吧？',
        'Your sister didn’t even wait for a plank. Tied her horse to that willow and jumped straight onto Ashcrown’s hull. Hear that knocking underneath? Three long, one short. She used to rattle your door like that when she locked herself out, didn’t she?',
      ),
      spoken(
        'reed',
        '喏，这半块虎符给你。你娘当年塞我兜里时说，哪天家里孩子找上门来，原样递过去就行。小艇我给你稳着，去把底舱敲开。',
        'Here. Your mother left this half-seal with me years back, said one of her kids would turn up asking for it sooner or later. I’ll hold the skiff against the current. Go knock back.',
      ),
      spoken(
        'kestrel',
        '这儿，往下看！整排桨手全铐成一串了。你手边够得着船牢的铁锁，前头船艏摆着军官的帅印，先砸锁还是先抢印，快拿主意！',
        'Down here! They’ve got the whole rowing bench chained together. You’ve got the brig padlock right by your boot, and there’s an officer’s seal up on the prow. Pick one, we’re losing water!',
      ),
    ],
    choices: [
      {
        id: 'ferry_child',
        label: ['砸开船牢', 'Smash the brig lock'],
        reply: spoken(
          'kestrel',
          '最后一个也拉上来了，抓紧我胳膊！别磨蹭，白汐港那口破钟只要再响，这帮人还得被叫回船上去。',
          'Last rower’s in. Grab my arm! Move it, because if that rotten bell at Salt Harbor rings again, half these folks will walk right back onto the benches.',
        ),
        outcome: [
          '铁锁沉进浑水里。赤翎把戴着脚链的桨手一个个塞进小艇，自己最后一个踩着船帮跳过来，袖口直滴水。「往下游走，去白汐港。那口钟再响一声，今天就算白忙活。」',
          'The padlock drops into the muddy river. Kestrel shoves the shackled rowers into the skiff one by one before vaulting over the rail herself, shaking water off her sleeves. “Downstream to Salt Harbor. One more ring from that bell and we did all this for nothing.”',
        ],
        echo: [
          '获救的几个桨手在白汐港跑了半辈子水运，趁着退潮抄暗沟把你们送到了钟楼底下。',
          'A few of the rowers you pulled out know every shoal around Salt Harbor. They take a back channel at low tide and drop you right beneath the bell tower.',
        ],
      },
      {
        id: 'ferry_decree',
        label: ['抢下帅印喊停船', 'Grab the seal and halt the ship'],
        reply: spoken(
          'reed',
          '嘿，桨真停了。那玩意儿揣紧点儿，下游水寨那帮守卡的认印不认人，亮给他们看省得费口舌。',
          'Well, that stopped the oars. Keep that thing in your pocket. The harbor watch downstream checks stamps, not faces, so waving it beats arguing.',
        ),
        outcome: [
          '红印盖上停船令，满船桨叶同时一顿。赤翎从底舱爬出来，衣角还在滴水，朝你努努嘴：「印别扔，前面水寨正好拿它糊弄过去。」',
          'You stamp the halt order and every oar lifts out of the water at once. Kestrel scrambles up from the hold, soaked to the elbows. “Hang onto that stamp. There’s a harbor gate downriver and I’d rather bluff it than fight it.”',
        ],
        echo: [
          '水寨值班的哨兵眯眼扫过船头那枚帅印，连舱都没查就拉开了铁栅。',
          'The watchman at the harbor gate squints at the seal on your prow and cranks the iron chain open without even checking the hold.',
        ],
      },
    ],
  },
  {
    title: ['让港钟哑火', 'Silence the harbor bell'],
    art: 'region-art/salt_harbor',
    speaker: ['盐港弩长', 'Harbor bow captain'],
    arrival: [
      '钟楼顶上空荡荡的，闷响却从水里那只浮标底下钻出来。每嗡一声，码头上的弩手就把手里的弩往岸边人群抬高半寸。',
      'The bell tower stands empty, yet the tolling rolls up from beneath a floating buoy. Each stroke makes the bowmen on the pier raise their crossbows a notch higher toward the crowd on shore.',
    ],
    conversation: [
      spoken(
        'bow',
        '你听那声儿！它响一下，我手底下这帮混账就往岸上瞄一分。人群里穿大号黄油布褂子那小子，那是我儿子啊！',
        'Hear that thing? Every time it tolls, my own men lift their sights toward the bank. The kid in the oversized yellow oilskin, that’s my boy!',
      ),
      spoken(
        'bow',
        '帮我按住这把破弩，我手直抖。你妹妹已经猫到浮标边上了，她那头看得见水底的链子。',
        'Hold this crossbow for me, my hands won’t stay still. Your sister already crept out to the buoy. She can see the chain from there.',
      ),
      spoken(
        'kestrel',
        '水落了，钟锤露出一半！链子我先死拽着，快撑不住了。你是去割断码头那排连着弩手手腕的牵索，还是下来跟我一块儿把锤头卸了？',
        'Tide’s out far enough to show the hammer! I’ve got the chain, though my palms are burning. Cut the wrist tethers on those bowmen up there, or get down here and help me unbolt this hammer!',
      ),
    ],
    choices: [
      {
        id: 'harbor_choir',
        label: ['割断弩手腕索', 'Cut the bowmen’s wrist lines'],
        reply: spoken(
          'bow',
          '断了，总算断了！那小子认出我了！听着，那口钟的铸缝我认得，早年在赤铆车场当学徒时亲手打过补丁，要查账就上那儿找。',
          'Snapped clean! He sees me! Look, I know the casting seam on that bell. I patched a crack just like it as an apprentice up at Copper Yard. Go check who poured it.',
        ),
        outcome: [
          '弩长丢下武器跑下石阶，一把把浑身湿漉漉的儿子捞进怀里。旁边军械员顺手从浑水里捞起半截钟链，上面砸着清晰的厂记。',
          'The captain drops his weapon and runs down the steps to scoop his soaked boy off the stone. Behind him, an armorer fishes a broken bell chain out of the surf with a foundry mark stamped into the iron.',
        ],
        echo: [
          '弩长领你们绕进赤铆车场后头的运煤小门，嘴里还念叨着这门栓二十年都没人上过油。',
          'The captain slips you into Copper Yard through the back coal gate, muttering that they still haven’t oiled the latch in twenty years.',
        ],
      },
      {
        id: 'harbor_bell',
        label: ['卸掉水底钟锤', 'Unbolt the bell hammer'],
        reply: spoken(
          'kestrel',
          '搭把手，沉死我了！把这层盐壳蹭掉……瞧见没，「赤铆车场」。八成是那边新铸的货，上去问个清楚。',
          'Give me a hand, this thing weighs a ton! Scrape the salt crust off... there, “Copper Yard.” Fresh pour, too. Let’s go ask the smiths who paid for it.',
        ),
        outcome: [
          '铜锤绞上码头，海风里只剩拍岸的水声。赤翎拿袖口把锤面蹭亮，底下露出一行凹进去的字：「赤铆车场」。',
          'Once the bronze hammer hits the planks, all you hear is surf slapping stone. Kestrel rubs the salt grime off the head with her cuff until a stamped line shows through: Copper Yard.',
        ],
        echo: [
          '你把沉甸甸的铜锤往赤铆车场门口一放，满脸煤灰的老师傅盯了两眼，脸色就沉了下来。',
          'You drop the bronze hammer onto the gravel at Copper Yard. A soot-streaked smith takes one look at the stamp and goes quiet.',
        ],
      },
    ],
  },
  {
    title: ['把炉工接回车场', 'Bring the foundry crew back'],
    art: 'saga/forge',
    speaker: ['铁匠铆青', 'Flint, the smith'],
    arrival: [
      '一列矿车正咯噔咯噔往山上爬，前头拉的全是新浇的铜钟，车场里的炉工却被反锁在末节车厢。灰冠打算给沿路每个镇子都挂上这种点名钟。',
      'An ore train grinds uphill with fresh bronze bells stacked in the lead cars and the yard’s own smiths padlocked in the caboose. Ashcrown means to hang a muster bell in every town along the ridge.',
    ],
    conversation: [
      spoken(
        'flint',
        '瞅瞅那趟上山的破车！头几节装的全是那些鬼铜钟，尾车里关的都是跟我一块儿打铁的弟兄。',
        'Look at that damned train. Front cars packed with their muster bells, and my own crew bolted inside the caboose.',
      ),
      spoken(
        'flint',
        '听见拍铁皮的声儿没？那拍子肯定是老邱，嗓门大、手劲重，人都还好好活着呢。我去扳道岔，你眼睛帮我死盯着末节车厢！',
        'Hear that banging on the sheet iron? That’s Old Qiu. Nobody else pounds steel like that, so they’re alive. I’m taking the switch lever. Keep your eyes on the last car!',
      ),
      spoken(
        'flint',
        '他们在车里敲门点人数呢。这鬼道岔卡涩得很，我顶多扳得动这一回。咱把尾车拉回站里救人，还是干脆拿车头撞开边上那个藏着军械图的铁柜？',
        'They’re knocking out a headcount in there. This rusted switch has one good throw left in it. Do I haul my boys’ car back onto the siding, or ram that iron locker where they keep the armor drawings?',
      ),
    ],
    choices: [
      {
        id: 'forge_knight',
        label: ['接回关着炉工的尾车', 'Switch the smiths’ car home'],
        reply: spoken(
          'flint',
          '停稳了！哎哟老邱，都什么时候了你还攥着那只磕瘪的铁饭盒！快把人扶出来，下一趟空车咱们追粮船去。',
          'She stopped! Old Qiu, you stubborn mule, you really hung onto that dented lunch tin? Get them off the tracks. We’ll take the next engine after that grain ship.',
        ),
        outcome: [
          '尾车一头扎进煤堆，车门震开了缝。头发花白的老邱拎着空饭盒跳下来，抹了把脸就喊：「别歇着，悬帆梯田那头还揭不开锅呢，快往上追！」',
          'The caboose buries its nose in a coal heap and pops its doors. Gray-haired Old Qiu hops out gripping an empty tin and wipes soot off his cheek. “Don’t stand around! Sail Terraces is boiling empty pots. Get up that hill!”',
        ],
        echo: [
          '老邱拿饭盒盖敲出一段老船工的暗号，山脊上的粮船愣了半拍，真垂下来一根粗麻绳。',
          'Old Qiu raps an old deckhand’s tattoo on his lunch tin. After a pause, a thick hemp line drops from the grain ship overhead.',
        ],
      },
      {
        id: 'forge_mask',
        label: ['撞开铁柜抢军械图', 'Ram the iron locker for the plans'],
        reply: spoken(
          'kestrel',
          '图纸到手了！等等，翻过来瞧，货运票背面还压着条调令，灰冠叫飞骑上梯田扣粮船。走，趁他们还没到山顶，先抢一步！',
          'Got the armor drawings! Wait, flip this waybill over. There’s an order on the back telling Ashcrown’s riders to seize the grain ship at Sail Terraces. Move, we can beat them up the ridge!',
        ),
        outcome: [
          '铁柜轰然拍在碎石地上，成卷图纸滚了一地。你抓起最厚那卷胸甲草图，瞥见夹在里头的货票背面写着一行急令：派飞骑截走梯田粮船。',
          'The locker crashes onto the ballast and spills rolls of blueprints across the rails. You grab the breastplate schematic, and spot a penciled order on the back of the waybill telling riders to seize the terraces’ grain ship.',
        ],
        echo: [
          '照着货票上记的换风时辰抄近道，你们赶在敌军飞骑前头摸到了粮船换帆的坳口。',
          'Following the schedule penciled on the waybill, you cut up the goat track and reach the sail-change saddle ahead of the riders.',
        ],
      },
    ],
  },
  {
    title: ['把粮卸进梯田', 'Get the grain down to the terraces'],
    art: 'region-art/sail_terraces',
    speaker: ['领航员阿帆', 'Reef, the navigator'],
    arrival: [
      '田埂边几口大锅咕嘟咕嘟冒着白气，里头全是一清二白的清水。头顶麻绳绷得嘎吱作响，一只巨鸢正拖着满仓粮袋的帆船往敌营方向滑。',
      'Big iron pots bubble along the terrace steps with nothing inside but plain water. Overhead, rigging creaks under strain as a huge kite hauls a grain-heavy sailing barge toward the enemy camp.',
    ],
    conversation: [
      spoken(
        'reef',
        '闻着柴火味儿了吧？村里灶倒是都点着了，锅里就剩刷锅水。抬头看，咱们一秋的米全悬在头顶那条船肚子里呢。',
        'Smell the hearth smoke? Every stove in the terraces is lit, and there’s nothing to boil in them but water. Look up. Our whole harvest is swinging in that hull overhead.',
      ),
      spoken(
        'reef',
        '石阶底下那堆小火是我丫头拢的。今儿轮到她掌勺，出门前我拍胸脯说天黑前一定把米扛回来，总不好让她端一锅开水上桌吧。',
        'That little fire by the stone steps is my girl’s. Her turn to cook tonight. I promised I’d get rice back before dark, and I’m not making her serve a pot of hot water.',
      ),
      spoken(
        'kestrel',
        '风转东南了，船身在歪！底下舱门我能撬开，驾驶台那边舵手把航图压在肘底下。先守住粮舱往下卸米，还是直接冲上去把航图夺过来？',
        'Wind just swung southeast, she’s listing! I can pry the grain hatch right under us, or we can jump the wheelhouse and rip the chart off the helmsman. Save the rice or grab the map?',
      ),
    ],
    choices: [
      {
        id: 'sail_seed',
        label: ['守住舱口先卸粮', 'Hold the hatch and drop the grain'],
        reply: spoken(
          'reef',
          '接着了！丫头，端盆过来舀吧。哎慢着，袋角怎么缝着布签儿？这红章子我见过，是复写馆的印。',
          'Caught it! Bring the basin over, girl. Hang on, what’s sewn into the corner of this burlap? I know that red ink. That’s the Palimpsest stamp.',
        ),
        outcome: [
          '麻袋砸在石板上，扬起一阵白糠。小姑娘欢天喜地舀米，你却翻开缝在袋底的一角布签，上面整整齐齐盖着复写馆的红印。',
          'The sack thumps onto the stone in a puff of chaff. While the girl scoops rice into her basin, you turn over a cloth tag stitched into the seam. The Palimpsest’s red stamp sits right across the corner.',
        ],
        echo: [
          '临走时阿帆的女儿拿装粮布包了两个热饭团塞给你。到了复写馆门口，门框上印着一模一样的红章。',
          'Before you leave, Reef’s daughter wraps two warm rice balls in a scrap of sackcloth for you. At the Palimpsest doorway, the same red stamp stares back from the lintel.',
        ],
      },
      {
        id: 'sail_chart',
        label: ['冲上驾驶台抢航图', 'Seize the chart in the wheelhouse'],
        reply: spoken(
          'kestrel',
          '船头总算掰回谷地了。拿过那张图我瞅瞅……等等，背面这行签名怎么写着我的名字？我压根没签过这东西！上复写馆，看是谁替我落了笔。',
          'Got her nose back toward the valley. Hand me that chart... wait a second. Why is my name signed across the back? I never touched this paper. Come on, we’re going to the Palimpsest to see who forged my hand.',
        ),
        outcome: [
          '你一把夺过舵轮把船头压回山谷。赤翎抖开航图背面，密密麻麻抄满人名，字迹工整得发假，角落里盖着一枚复写馆的红印。',
          'You wrench the wheel over and bring the bow back toward the terraces. Kestrel flips the chart to its reverse side, where columns of names run edge to edge in a stiff clerk’s hand above a Palimpsest seal.',
        ],
        echo: [
          '拿航图往复写馆门板上的调令一比，墨色和笔锋分毫不差，印版肯定还压在里头。',
          'Hold the chart beside the orders tacked to the Palimpsest door and the ink matches down to the dry strokes. The press has to be inside.',
        ],
      },
    ],
  },
  {
    title: ['翻出原来的名册', 'Pull the original muster roll'],
    art: 'region-art/palimpsest',
    speaker: ['编目员阿简', 'Wren, the archivist'],
    arrival: [
      '灰冠的征名底册就锁在复写馆里间。门外站着二十七名不声不响的老兵，胸前铜牌还刻着你母亲当年连队的番号。',
      'Ashcrown’s master roll sits locked in the back room of the Palimpsest. Twenty-seven quiet veterans guard the threshold, still wearing the brass company badges from your mother’s old unit.',
    ],
    conversation: [
      spoken(
        'wren',
        '这就是那本要命的征名底册。灰冠每加印一页，河上就多一船被叫走魂的桨手。门外端枪那二十七个老家伙，当年跟我吃过同一口行军锅的饭。',
        'There’s the master roll. Every extra page Ashcrown runs off the press puts another boatload of folks onto his oars. Those twenty-seven old soldiers outside ate out of the same camp pot I did.',
      ),
      spoken(
        'wren',
        '你腰上那半块虎符，不用藏了，我认得那道磕口。你娘当年当连长，借我的钢笔从来不还，有要紧事就拿沾着枪油的大拇指把战报折个角。喏，这页折角里还留着她的话呢。',
        'No need to hide that half-seal on your belt. I’d know that chipped corner anywhere. Your mother was my captain. Never once returned a pen she borrowed, and whenever a note mattered she dog-eared the corner with an oily thumb. Look here. She left one for you.',
      ),
      spoken(
        'mother',
        '镜雪山口给后队留了暗路。灰冠胸前那口炉子一开闸，别管他护腕，直接往炉心砸。要是谁上山来换我的班，记着多背两捆干麻绳。',
        'Left a back trail for the rearguard at Mirror Pass. When Ashcrown cracks his chest furnace open, ignore his vambraces and hit the core. Whoever comes up to relieve me, pack two extra coils of dry hemp.',
      ),
    ],
    choices: [
      {
        id: 'archive_names',
        label: ['照原册给老兵点名', 'Call the roll from the original book'],
        reply: spoken(
          'wren',
          '二十七声「到」，一个没少。行了，你领他们先出大门，杂物房顶架上还攒着几捆干麻绳，我去给你扛下来。',
          'Twenty-seven answers. Every last man accounted for. Get them out into the courtyard. I know which top shelf in the storeroom still holds those dry rope coils.',
        ),
        outcome: [
          '第一个名字刚念出口，门边头发全白的老兵肩头一震，笔直站住。二十七个名字念完，二十七声沙哑的「到」在廊下荡开。阿简合上笔帽，转身去库房拿绳。',
          'The first name barely leaves your mouth before a white-haired guard snaps his shoulders back. Twenty-seven names, twenty-seven hoarse replies down the corridor. Wren caps his pen and heads to the storeroom for the rope.',
        ],
        echo: [
          '被叫回魂的老兵一上镜雪山口，摸着木桩上的绳结就红了眼，手指头比眼睛更早认出老连长的手法。',
          'Up at Mirror Pass, one of the recalled veterans runs his thumb over a frozen trail knot before he even looks at it. His fingers remember his captain’s tie.',
        ],
      },
      {
        id: 'archive_pact',
        label: ['带走灰冠的换炉令', 'Take Ashcrown’s furnace schedule'],
        reply: spoken(
          'kestrel',
          '换炉的时辰我抄进护腕里了。哎，快看印板底下压着张运人单子，上头一排名字里，娘那一格居然空着。别愣着了，上镜雪山口，咱们自己去找。',
          'I’ve got the furnace changeover times inked inside my bracer. Hey, look under the press plate. There’s a transfer list for the pass, and Mum’s row is blank. Come on. Mirror Pass. We’ll find her ourselves.',
        ),
        outcome: [
          '赤翎把换炉钟点密密麻麻抄在皮护腕内侧。你掀开油墨未干的印板，底下压着一份往山口送人的名单，母亲的名字后头留着一片空白。',
          'Kestrel copies the furnace hours onto the inside of her leather bracer. Beneath the tacky printing plate sits a transfer roster for Mirror Pass. Beside your mother’s name, the fate column is blank.',
        ],
        echo: [
          '掐着顺来的换炉时刻表，你们趁山口守军交班偷懒的空当，没放一箭就摸进了雪沟。',
          'Timed to the stolen changeover sheet, you slip into the snowy pass while the sentry post is busy swapping shifts.',
        ],
      },
    ],
  },
  {
    title: ['把冰下的斥候拉上来', 'Haul the scouts out of the ice'],
    art: 'saga/mirror',
    speaker: ['斥候队长赤翎', 'Kestrel, scout captain'],
    arrival: [
      '镜雪山口的脚印一圈压着一圈。赤翎突然趴下来把耳朵死贴在冻冰上，半晌才抬起脸，嘴唇冻得发青：「三长一短。是我带出来的人，还没死。」',
      'Boot prints loop over themselves across Mirror Pass. Kestrel drops flat and presses her ear against the blue ice. When she looks up, her lips are gray with cold. “Three long, one short. That’s my patrol. Still breathing.”',
    ],
    conversation: [
      spoken(
        'kestrel',
        '轻点儿落脚，别踩裂这层薄壳！听见没，三长一短，他们卡在冰层底下了。',
        'Easy on your boots, don’t crack this crust! Hear it? Three long, one short. They’re stuck in a pocket underneath.',
      ),
      spoken(
        'kestrel',
        '瞅见石缝里那圈缠歪了的皮绳没？我九岁那年瞎绑的。娘嘴上嫌丑，真上山时还是把刀楔进石缝当绳桩，十九年风雪愣是没松过。',
        'See that crooked leather wrap sticking out of the rock seam? I tied that when I was nine. Mum complained it looked sloppy, then wedged the blade right into the stone as an anchor anyway. Nineteen winters and it hasn’t budged.',
      ),
      spoken(
        'kestrel',
        '绳子吃上劲了！我在这头死拉，你在洞口接人。手脚麻利点儿，要是腾得出空钉根新木桩，顺手把娘那把刀也拔回来吧，我不想留它在这儿挨冻。',
        'Rope’s taking weight! I’ll haul from here, you catch them at the lip. If you’ve got time to hammer in a fresh peg, pull Mum’s knife out too. I’m tired of leaving it out here in the frost.',
      ),
    ],
    choices: [
      {
        id: 'pass_echo',
        label: ['全力把斥候拉上来', 'Haul every scout clear'],
        reply: spoken(
          'kestrel',
          '齐了，一个没落！你听背鼓那家伙，十根指头都冻成紫萝卜了，敲七桥的接应鼓点倒是一拍不错。',
          'That’s the whole squad! Listen to our drummer. His fingers are purple with frostbite, and he still nails the Seven Bridges call without dropping a beat.',
        ),
        outcome: [
          '最后一个背战鼓的斥候刚被拽出冰窟，瘫在雪窝里大口喘气，手里的鼓槌已经本能地敲起了接应暗号。',
          'The last scout crawls out of the ice hole with his war drum still strapped to his back. He collapses in the drift gasping for air while his sticks already tap out the relief signal.',
        ],
        echo: [
          '背鼓的斥候顺风敲响接应拍，河对岸城头沉默了几息，稳稳回过来最后两下。',
          'Your rescued drummer beats the call down the wind. After a short silence, the far wall answers with the closing two strokes.',
        ],
      },
      {
        id: 'pass_blade',
        label: ['钉新桩，取回母亲的刀', 'Drive a new peg and pull Mum’s blade'],
        reply: spoken(
          'kestrel',
          '给我摸摸刀柄……哼，果然还是歪的。当年娘说偏这两寸反倒合手，拎着就上了山，一去这么些年。',
          'Let me look at the grip... yep, still crooked. Mum swore those two lopsided turns fit her hand better, took it right up the pass, and never came back down.',
        ),
        outcome: [
          '新木桩钉进岩缝吃住缆绳，你借力把旧军刀从冰隙里抽了出来。赤翎接过去摩挲着刀柄，声音低了半截：「上头这圈皮，是我小时候给她缠的。」',
          'The fresh timber peg takes the rope’s weight, and the old blade slides free from the ice seam. Kestrel turns the hilt in her gloves, her voice dropping. “I wrapped this leather when I was a kid.”',
        ],
        echo: [
          '母亲那把旧刀刚好卡进第一道桥锁的豁口。赤翎踩着刀背翻过铁栏，从里头拉开了门闩。',
          'Your mother’s blade wedges tight into the first bridge lock. Kestrel uses the spine as a step, vaults the railing, and throws the bolt from inside.',
        ],
      },
    ],
  },
  {
    title: ['把七座吊桥放下来', 'Drop the seven drawbridges'],
    art: 'region-art/bell_bridges',
    speaker: ['修钟匠阿铜', 'Copper, the bell tender'],
    arrival: [
      '七座吊桥全吊在半空晃荡。灰冠的铸师正抡大锤硬砸绞轮，黄铜齿轮磨得直冒火星，眼看就要崩牙。日轨天台的城坡就在河对岸。',
      'All seven drawbridges dangle in midair. Ashcrown’s founder swings a sledge straight into the winch, shooting sparks off bronze gears about to shear their teeth. The slope up to the Orrery waits on the far bank.',
    ],
    conversation: [
      spoken(
        'copper',
        '瞧那个糟蹋家伙的蠢货！他抡一下，缆绳就绷死一圈。再给他砸半圈，我修了三十年的铜齿轮全得碎成渣！',
        'Look at that butcher wrecking my gear! Every sledge blow winds the cable tighter. Half a turn more and thirty years of bronze teeth turn to scrap!',
      ),
      spoken(
        'copper',
        '音叉震完第三声，他肯定得换手歇气。趁那半拍我钻桥底下去拨松卡簧。桥板一砸下来，你带着大伙儿赶紧冲，别回头拉我这把老骨头。',
        'After the third ring on the fork he’ll have to switch hands. I’ll crawl under the deck and trip the catch spring. Soon as the planks drop, get your people across and leave an old man alone.',
      ),
      spoken(
        'kestrel',
        '桥落下来了！糟了，头一辆车轴卡进桥缝里，对面那帮人已经摸上绞盘了。咱先架盾把车抬过去，还是我掩护你直接抢绞盘？',
        'Bridge is down! Damn it, the lead cart’s axle wedged in the joint and enemy troops just reached the winch. Lift the carts under shields, or sprint the span and grab that wheel?',
      ),
    ],
    choices: [
      {
        id: 'bell_feast',
        label: ['架盾护送车队过桥', 'Shield the carts across the joint'],
        reply: spoken(
          'copper',
          '成了，军医的车全过来了！嘿，那大夫连马绳都没解，一转车头又往回接伤员去了。别看啦，快上天台！',
          'Made it! Every surgeon’s cart is clear. Look at that doc, didn’t even unhitch before turning back for the stragglers. Quit staring and climb to the Orrery!',
        ),
        outcome: [
          '你拿铁盾硬垫在车轴底下，几个人喊着号子把轮子抬过缝隙。压尾的是军医的马车，刚碾上对岸青石板，车夫便一抖缰绳掉头去接落单的伤员。',
          'You jam your shield under the axle and heave the wheel clear of the gap. The surgeon’s wagon rolls across last, and before the dust settles the driver whips the reins around to fetch the wounded left behind.',
        ],
        echo: [
          '军医车一路颠到天台脚下。刚包扎好的伤员站不住，把手里卷着的旗子塞给了身旁能跑的人。',
          'The surgeon’s wagon rattles all the way to the base of the Orrery. The bandaged soldiers who can’t climb press their flags into the hands of anyone still on their feet.',
        ],
      },
      {
        id: 'bell_duel',
        label: ['抢过吊桥夺下绞盘', 'Sprint the span and take the winch'],
        reply: spoken(
          'kestrel',
          '卡死在最低格了，算他们拉不上去！后队的都抬头看旗，踩着前头的脚印跑，一口气冲上天台！',
          'Jammed on the lowest tooth! They won’t crank it back up now. Rearguard, eyes on my flag! Follow the tracks and run straight up to the Orrery!',
        ),
        outcome: [
          '你踩着乱晃的桥板一路冲到对岸，拿铁栓把绞盘死死卡在最低一格。赤翎在桥头挥起红旗，整支队伍沿着泥脚印直扑天台。',
          'You sprint across the swaying planks and wedge an iron pin into the lowest notch of the winch. Kestrel snaps her red flag overhead, and the column streams across toward the Orrery.',
        ],
        echo: [
          '被卡死的绞盘把七座吊桥牢牢压在水面上。后头的援军一口气跑过桥面，在城坡半腰追上了你们。',
          'The jammed winch keeps all seven spans flat against their piers. Your reinforcements pour across the river and catch up halfway up the slope.',
        ],
      },
    ],
  },
  {
    title: ['关掉征名炉', 'Shut down the muster furnace'],
    art: 'region-art/orrery',
    speaker: ['斥候队长赤翎', 'Kestrel, scout captain'],
    arrival: [
      '赤翎一把拽住名册的一角，纸页已经烤得卷边冒烟。灰冠反手将她震开，黑铁胸甲错开一道指宽的缝，里头那截红透的铜管直捅进炉膛。',
      'Kestrel grabs a corner of the muster roll as the paper curls and smokes. Ashcrown shoves her back, and between the shifted plates on his chest, a glowing copper flue runs straight into the furnace.',
    ],
    conversation: [
      spoken(
        'kestrel',
        '盯紧那几辆推车！他们成捆成捆地把名册往他胸口那座炉子里塞。每添一回纸，他胸甲就得张开一拍。',
        'Watch those wheelbarrows! Every bundle of names goes straight into the furnace built into his chest. He has to open his breastplate every time they feed it.',
      ),
      spoken(
        'kestrel',
        '娘当年留下的战报旁印着个拇指印，说他吸气蓄势时赶紧举盾硬扛。等他重锤落空，抬头看我手里这面旗。',
        'Mum left her thumbprint next to this line in the dispatch. Raise your shield when he draws breath. The second his heavy blow misses, look up for my flag.',
      ),
      spoken(
        'kestrel',
        '咱们后队还在坡底下喘气呢，他最后一块胸甲正压在铸甲机里没成型。先下去把兄弟们接进阵，还是趁现在把那台破机子卡死？给个准话，我听你的。',
        'Our rearguard is still catching its breath down the ramp, and his last chest plate is sitting halfway stamped in the press. Pull our people up first, or jam that machine while it’s open? Your call.',
      ),
    ],
    choices: [
      {
        id: 'star_girl',
        label: ['接应赤翎的后队上坡', 'Bring Kestrel’s rearguard up'],
        reply: spoken(
          'kestrel',
          '齐活，都站进来了！盾稍微抬高两寸……对，旗杆卡这儿正稳。等我一挥手，你领头往上压。',
          'All present! Lift your shield two inches... there, the flagstaff holds. The moment I drop it, take them straight in.',
        ),
        outcome: [
          '你举盾退到坡口护住侧翼。赤翎最后一个退进阵中，顺手把红旗插进你的盾沿。「成啦，这回大伙儿一抬头就能看见。」',
          'You plant your shield at the top of the ramp to cover the climb. Kestrel steps into the line last and wedges her red flag into the rim of your shield. “There. Now everybody can see it.”',
        ],
        echo: null,
      },
      {
        id: 'star_key',
        label: ['卡死敌军的铸甲机', 'Jam the armor press'],
        reply: spoken(
          'kestrel',
          '卡住了！半块虎符真顶事！瞧他胸口，炉火全从甲缝里漏出来了。盯着我的旗，冲！',
          'Jammed solid! Mother’s half-seal actually held! Look at his chest, furnace glow pouring right through the seam. Follow my flag!',
        ),
        outcome: [
          '你把那半块虎符狠狠楔进齿缝。铸甲机咔吧一声卡死，灰冠猛地侧身，一线刺眼的橙红炉火从胸甲裂口泄了出来。赤翎挥下红旗。',
          'You jam the half-seal straight between the press teeth. The gears lock with a screech, Ashcrown twists sideways, and a bright orange strip of furnace fire spills through his parted plates. Kestrel drops her flag.',
        ],
        echo: null,
      },
    ],
  },
];

export const speakers = Object.fromEntries(
  ['reed', 'bow', 'flint', 'reef', 'wren', 'kestrel', 'copper', 'mother'].map((id, frame) => [
    id,
    { frame, name: id === 'mother' ? ['先锋连长的手令', 'The captain’s dispatch'] : acts[frame].speaker },
  ]),
);

export function portraitPosition(frame) {
  return (frame % 4) * 100 / 3 + '% ' + Math.floor(frame / 4) * 100 + '%';
}

export const endings = [
  {
    id: 'shatter_crown',
    title: ['砸烂黑铁冠', 'Smash the iron crown'],
    text: [
      '苇舟喘着粗气把铁砧抬到你脚边。最后那锤砸下去，黑铁裂成几块滚进石缝，码头上发愣的桨手互相看了一眼，各自往家的方向散开了。',
      'Reed grunts as he hauls an anvil up to your boots. After the final blow splits the iron into scraps, the rowers waiting on the quay look at one another and start walking home to their families.',
    ],
    short: [
      '铁冠在你锤下裂成两半。赤翎解开船缆，站在船头等最后一个伤员扶进舱里，才撑篙离岸。',
      'The crown splits under your hammer. Kestrel casts off the mooring line, waiting at the bow until the last wounded rower is seated before pushing clear.',
    ],
  },
  {
    id: 'keep_watch',
    title: ['留下守星门', 'Take the gate watch'],
    shortTitle: ['留下值头一班岗', 'Take the first watch'],
    text: [
      '赤翎赶着车队往山下走，临拐弯还回头冲你摆了摆手。你接过油迹斑斑的值班册，翻到母亲那行已经发黄的签名底下，写上今天的日子。',
      'Kestrel leads the wagons downhill, waving once before the road bends. You take the grease-stained watch book, find your mother’s faded signature, and write today’s date underneath.',
    ],
    short: [
      '你把船上的空位让给伤员，自己留在渡口守夜。天刚蒙蒙亮，赤翎端着一碗冒热气的白粥走过来替你的班。',
      'You give your seat on the boat to a wounded rower and take the night watch. Just past first light, Kestrel turns up with a hot bowl of porridge to relieve you.',
    ],
  },
  {
    id: 'wake_towns',
    title: ['通告各站拦住残军', 'Signal the posts to block the retreat'],
    text: [
      '七桥城头很快升起回旗。你带着人卡住山口，赤翎领前队冲过星门，趁炉火未冷，一锤接一锤拆掉了最后那座征名炉。',
      'Seven Bridges raises its answering flag within minutes. You hold the pass while Kestrel takes the vanguard through the gate and tears down the last muster furnace before the coals cool.',
    ],
    short: [
      '河湾那边升起回旗，守驿站的人顺势堵住了追兵。伤员坐的几条船趁着天亮，顺水滑出了河口。',
      'An answering flag climbs the pole at the river bend, and the post crew cuts off the pursuit. At daylight the boats carrying the wounded slip downstream.',
    ],
  },
];

export function arrivalEcho(view) {
  const previous = view.map?.[view.region_index - 1];
  const mark = view.story_marks?.[previous?.region_id];
  if (!mark) return null;
  const prior = acts[view.region_index - 1]?.choices.find((choice) => choice.id === mark);
  return prior?.echo || null;
}
