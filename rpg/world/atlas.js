import { acts } from './saga/chapters.js';
import { msg } from '../../js/locale.js';

// Each signal is a piece of physical evidence in the continuing story.
// Coordinates on the printed atlas are percentages, separate from scene hotspots.
export const atlas = [
  {
    id: 'willow_ferry',
    name: ['烟柳渡', 'Willow Ferry'],
    at: [15, 67],
    keeper: ['守渡人', 'Ferry keeper'],
    site: ['水尺', 'Flood gauge'],
    signal: ['河灯', 'River lamp'],
    opening: acts[0].arrival,
    dialogue: acts[0].conversation[0].text,
    clue: [
      '三块踏板里头，最底下那块水线低，木纹还干爽着。绳结打在那儿，渡船才吃得住水势。',
      'Out of three mooring boards, only the lowest still shows dry wood grain. Hitch the line there so the ferry can hold against the wash.',
    ],
    tool: ['系紧渡缆', 'Hitch the ferry line'],
    found: [
      '缆绳绷直了。翻过木牌一看，背面刻着白汐港的潮记。',
      'The rope pulls tight. Turn the timber tag over and a Salt Harbor tide mark is carved across the back.',
    ],
    end: [
      '守渡人往船头挂了盏河灯。下游黑处晃起一团黄亮，有人应上了。',
      'The ferryman hangs a lamp at the bow. Downriver, another yellow flame lifts out of the dark in answer.',
    ],
  },
  {
    id: 'salt_harbor',
    name: ['白汐港', 'Salt Harbor'],
    at: [36, 74],
    keeper: ['读潮员', 'Tide reader'],
    site: ['潮汐浮标', 'Tide buoy'],
    signal: ['航灯', 'Harbor light'],
    opening: acts[1].arrival,
    dialogue: acts[1].conversation[0].text,
    clue: [
      '塔影正好压在长满藤壶的青石上。拉起铜链看，第三环还结着一层白盐霜。',
      'The tower shadow cuts across the barnacled stone. Lift the bronze chain and fresh salt crust still coats the third link.',
    ],
    tool: ['校准浮标', 'Set the tide buoy'],
    found: [
      '浮标浮出一圈红漆。上面刻的数，跟发去车场的调令刚好写反了。',
      'A red painted band clears the water. Its markings run backward from the order sent up to the foundry.',
    ],
    end: [
      '绿灯亮了，运盐驳船解缆出港。信袋底下半响咣当直响，摸出一把还带余温的铜钥匙。',
      'The green lamp clicks on and the salt barge casts off. Something clinks at the bottom of the mailbag, a bronze key still warm from someone’s pocket.',
    ],
  },
  {
    id: 'copper_yard',
    name: ['赤铆车场', 'Copper Yard'],
    at: [24, 40],
    keeper: ['扳道工', 'Switch tender'],
    site: ['断轨扳机', 'Rail switch'],
    signal: ['炉火', 'Furnace fire'],
    opening: acts[2].arrival,
    dialogue: acts[2].conversation[0].text,
    clue: [
      '风箱和岔轨串在同一根铁轴上。往下压冷却柄，矿车底下的安全钩也会跟着落槽。',
      'Bellows and switch share one iron shaft. Pull the cooling handle down and the wagon’s safety catch drops with it.',
    ],
    tool: ['扣下安全钩', 'Drop the rail catch'],
    found: [
      '铁轮卡死在轨面上，车座底下滚出一袋果树种子，布签写着送往山上。',
      'The wheels lock on the rail. A sack of orchard seeds rolls out from under the bench, tagged for the highlands.',
    ],
    end: [
      '末班矿车哐当哐当轧过修好的接缝，拉响的汽笛翻过山梁传远了。',
      'The last ore car clatters across the fresh weld, and its whistle carries clear over the ridge.',
    ],
  },
  {
    id: 'sail_terraces',
    name: ['悬帆梯田', 'Sail Terraces'],
    at: [40, 22],
    keeper: ['风袋师', 'Sail maker'],
    site: ['风索绞盘', 'Sail winch'],
    signal: ['风旗', 'Wind pennant'],
    opening: acts[3].arrival,
    dialogue: acts[3].conversation[0].text,
    clue: [
      '风向袋直往山口吹。逆着风向摇绞盘，种袋就能顺着索道稳稳滑下去。',
      'The windsock strains toward the pass. Crank the winch against it so the seed sacks slide down without fouling.',
    ],
    tool: ['拴住侧帆', 'Belay the side sail'],
    found: [
      '帆袋口滑出一张借书卡。上面八个驿站名字，全被同一支红笔改过。',
      'A library slip slides out of the sail bag. All eight station names on it carry corrections in the same red ink.',
    ],
    end: [
      '头一袋种子落进田埂，农人擦了把汗，把风旗一口气升到了杆顶。',
      'The first sack hits the terrace dirt. The farmers wipe their foreheads and run their pennant straight to the top of the mast.',
    ],
  },
  {
    id: 'palimpsest',
    name: ['复写馆', 'The Palimpsest'],
    at: [53, 47],
    keeper: ['编目员', 'Archivist'],
    site: ['校样透光台', 'Proofing table'],
    signal: ['书灯', 'Reading lamp'],
    opening: acts[4].arrival,
    dialogue: acts[4].conversation[0].text,
    clue: [
      '一张纸上压着两茬字迹。拿灯从底下透过来，原稿的墨水就从红杠缝里浮了出来。',
      'Two hands wrote over the same page. Slide the lamp underneath and the original ink shows between the red strokes.',
    ],
    tool: ['透光读底稿', 'Backlight the proof'],
    found: [
      '原稿清清楚楚写着「各站各自报时」。天台那边硬把八座钟表拧成了一个钟点。',
      'The original order reads “Each station keeps its own clock.” Someone at the Orrery forced all eight towns onto one schedule.',
    ],
    end: [
      '馆员挨个把借书卡退回原主手里。你折好那张没被涂改过的校时单，揣进内袋。',
      'The archivist hands every slip back to its owner. You fold the untouched calibration sheet and tuck it inside your coat.',
    ],
  },
  {
    id: 'mirror_pass',
    name: ['镜雪山口', 'Mirror Pass'],
    at: [65, 19],
    keeper: ['雪线测绘员', 'Snow surveyor'],
    site: ['山口木铃', 'Pass chimes'],
    signal: ['雪铃', 'Snow bell'],
    opening: acts[5].arrival,
    dialogue: acts[5].conversation[0].text,
    clue: [
      '山谷里回声乱窜，听不准方向。攥紧绳结，震动只顺着那条实冰脊往掌心里送。',
      'Sound bounces wild between the cliffs, so don’t trust your ears. Grip the knot and feel the tug run up one solid ice ridge into your palm.',
    ],
    tool: ['扣响路铃', 'Ring the trail bell'],
    found: [
      '冰墙后头传来叮当一声回响。巡山队爬上来，把张折皱的七桥敲钟表塞进你的棉手套里。',
      'A tinny ring answers behind the ice wall. When the patrol clears the drift, they stuff a crumpled Seven Bridges bell timetable into your mitt.',
    ],
    end: [
      '测绘队踩着那串干脆的铃声摸回营地，雪坡上兜圈子的脚印总算往山下去了。',
      'The survey crew follows that single steady bell back to camp. At last the boot tracks head downhill instead of looping.',
    ],
  },
  {
    id: 'bell_bridges',
    name: ['七桥钟城', 'Seven Bridges'],
    at: [74, 61],
    keeper: ['修钟匠', 'Bell tender'],
    site: ['铜簧音叉', 'Tuning fork'],
    signal: ['桥钟', 'Bridge bell'],
    opening: acts[6].arrival,
    dialogue: acts[6].conversation[0].text,
    clue: [
      '音叉侧面磨亮了一道铜槽。轻轻抵在第三根铜簧上，混成一团的嗡声立马就清了。',
      'One groove along the fork is rubbed bright. Rest it against the third bronze reed and the muddled ringing separates.',
    ],
    tool: ['调准第三响', 'Tune the third peal'],
    found: [
      '低头看桥下河面，水里映着天台那对铜环，其中一圈转得比另一圈快出一拍。',
      'Down in the river, the Orrery’s twin rings float upside down. One of them runs a full beat fast.',
    ],
    end: [
      '七座桥板咚咚咚依次坐稳，等急了的婚船鸣着锣穿城而过。老钟匠递来最后一封交班信。',
      'Seven spans thud onto their piers in order, and a waiting wedding barge slips right through town. The bell tender hands you the final dispatch.',
    ],
  },
  {
    id: 'orrery',
    name: ['日轨天台', 'The Orrery'],
    at: [89, 24],
    keeper: ['日轨守台人', 'Orrery keeper'],
    site: ['黄铜日环', 'Brass meridian'],
    signal: ['日晷', 'Solar dial'],
    opening: acts[7].arrival,
    dialogue: acts[7].conversation[0].text,
    clue: [
      '把铜环上那枚晨星对平地平线。八道刻度顺次亮起，每一格底下都对应一座还有人值班的城。',
      'Bring the brass ring’s morning star level with the horizon. Eight notches catch the light one by one, each matching a town that still has someone on watch.',
    ],
    tool: ['松开联动铜环', 'Release the linked rings'],
    found: [
      '两枚铜环脱开咬合，各自转顺了。东边山脊后头终于透出亮白的天光。',
      'The two brass rings unhook and spin on their own tracks. Cold daylight clears the eastern ridge.',
    ],
    end: [
      '八座驿站隔着时辰陆续报来平安。你把最后一封信交回渡口，桌上还留着半壶温热的粗茶。',
      'Word comes back from all eight posts in their own time. When you drop the last letter at the ferry house, half a pot of coarse tea is still warm on the table.',
    ],
  },
];
export const line = (pair) => msg(...pair);
// Campaign dialogue and quest targets for each region.
const campaignPosts = {
  willow_ferry: {
    meet: ['去军船船头，听赤翎敲船底', 'Listen for Kestrel’s knocks at the ship’s prow'],
    approach: ['顺着河工栈道把挡路的巡兵清掉', 'Clear the patrol blocking the ferry channel'],
    boss: ['打退柳根闸主，把去白汐港的水闸放开', 'Beat the Willow Gatekeeper to open the harbor sluice'],
    keeper: acts[0].speaker, site: ['渡口水尺', 'Ferry gauge'],
    landmark: ['去水尺旁把渡缆拴牢', 'Tie the ferry line down at the gauge'],
    clue: ['高堤那根缆桩早就泡朽了。换低岸那根试试，水退下来以后，木芯还咬得住麻绳。', 'The upper mooring post is waterlogged and loose. Try the lower bank. Once the river drops, the timber down there still bites a hemp rope.'],
    found: ['缆绳一下绷紧，苇舟提着河灯站上船头。后头跟过来的船瞧见这团亮光，就知道该往哪儿靠。', 'The rope snaps tight. Reed steps onto the bow with a river lamp so the boats behind know where to land.'],
    end: ['闸门轰隆拉开。赤翎趴在船尾听了半晌，伸手一指下游。白汐港那口破钟还在响。', 'The sluice cranks open. Kestrel listens from the stern, then jabs a finger downstream. Salt Harbor’s bell is still tolling.'],
  },
  salt_harbor: {
    scoutFirst: true,
    needSignal: ['瞅瞅船舷那道吃水线，一船伤员，吃水足有两米。先上灯塔，给它点条够深的水道。', 'Look how low she rides. Two metres of draught and wounded packed inside. Climb the lighthouse first and mark a channel deep enough for her.'],
    meet: ['上码头，找那个穿黄褂子孩子的爹', 'Find the father of the boy in yellow on the wharf'],
    approach: ['清开去往潮泵的巡道', 'Clear the patrol between here and the tide pump'],
    boss: ['砸停逆潮司泵，把出港航道通开', 'Shut down the Tide Engine to open the harbor'],
    keeper: acts[1].speaker, site: ['灯塔领港台', 'Pilots’ table'], landmark: ['上灯塔看水深，给伤员船亮标', 'Check the soundings at the lighthouse and light a buoy'],
    clue: ['盐池外头停着一条伤员船等进港，船舷水尺标着两米。领港台上刚挂出三条水道实测的深浅，你点亮哪盏灯，船老大就敢往哪条槽里扎。', 'A hospital boat is idling outside the salt pans, drawing two full metres. The pilot just chalked up fresh soundings for all three channels. Whichever lamp you light, the skipper takes.'],
    found: ['中槽亮起绿灯。伤员船擦着盐堤拐进来，稳稳靠上了弩长守着的码头。', 'The middle channel turns green. The hospital boat clears the salt bank with room to spare and bumps against the captain’s wharf.'],
    end: ['航道刚一通，弩长立刻往山上赤铆车场打了旗语。那边隔了好半天才回，升起来的却是求援旗。', 'The minute the lane clears, the captain waves a flag signal up toward Copper Yard. A long pause goes by before they answer, and it’s a call for help.'],
  },
  copper_yard: {
    meet: ['找道岔旁的铆青，问炉工锁在哪节车', 'Ask Flint at the switch which car holds his smiths'],
    approach: ['沿着车场铁轨摸到熔轨侧门', 'Push past the rail patrol toward the furnace gate'],
    boss: ['赶走铆翼炉龙，把铁轨抢回来', 'Drive off the Rivetwing Drake and reclaim the track'],
    keeper: acts[2].speaker, landmark: ['去断轨旁把矿车安全钩挂上', 'Hook the ore cart’s safety catch at the switch'],
    clue: ['铁轮还烧得发红呢。先扳进冷却那档，浇透了水，安全钩才咬得住车轴。', 'The wheels are still cherry hot. Throw the lever to Cool first. Until cold water hits the rims, that catch will slip right off the axle.'],
    found: ['铁钩咔哒咬紧轮轴，熄了一半的炉子重新呼呼冒火。留守的炉工吐口唾沫抡起大锤，给援军赶打第一批护甲。', 'The hook bites the axle and the dying forge roars back up. The remaining smiths spit on their palms and start pounding out armor for the relief column.'],
    end: ['山轨总算清通了。铆青一脚踩上矿车踏板，拍得铁皮砰砰响：「上来！能追上那艘粮船的，满山也就这趟车。」', 'The uphill rails are clear. Flint hops onto the footboard and slaps the iron side. “Climb in. Nothing else on this mountain is fast enough to catch that grain ship.”'],
  },
  sail_terraces: {
    scoutFirst: true,
    needSignal: ['先帮我把那面疯摆的侧帆压住！我腾出一只手来，才好拉你上船。', 'Pin that loose side sail down first! Give me one free hand and I’ll haul you up.'],
    meet: ['在梯田找领航员，问哪根绳还拽着粮船', 'Find the navigator and ask which rope still holds the grain ship'],
    approach: ['清出通向帆索的山道', 'Clear the patrol off the sail trail'],
    boss: ['打跑悬帆渡鸢，把粮船拽回谷地', 'Drive off the Sailwing Kite and bring the grain ship down'],
    keeper: acts[3].speaker, landmark: ['去风索绞盘把侧帆拉稳', 'Hold the side sail down at the winch'],
    clue: ['山口灌下来的大风把侧帆抽得桅杆直抖。先绞紧迎风那根索，再把铁爪卡进绞盘齿里，手才算腾出来。', 'Wind pouring out of the pass slams the side sail against its mast. Haul the windward sheet tight first, then drop the iron pawl into the ratchet so it holds.'],
    found: ['铁爪死死咬住齿轮，乱拍的侧帆立马老实了。领航员顺着绳梯滑下来朝你招手，头顶山脊上那只巨鸢还在硬拖粮船。', 'The pawl locks the gears and the sail quits thrashing. The navigator scrambles down the rope ladder waving you over, while up on the ridge the giant kite keeps tugging at the barge.'],
    end: ['最后一袋米卸进村口。赤翎把那张盖着红印的运单折好塞进怀里，转身往复写馆走去。', 'The last sack drops onto the village cobbles. Kestrel folds the red-stamped waybill into her jacket and heads straight for the Palimpsest.'],
  },
  palimpsest: {
    scoutFirst: true,
    needSignal: ['拿好这张折过角的旧战报，红印底下压着行小字。去透光台帮我念清楚，我就给你把原册翻出来。', 'Take this dog-eared dispatch. There’s fine print buried under that red stamp. Hold it over the light table, read me what it says, and I’ll dig out the real muster book.'],
    meet: ['拿着折角战报找阿简，翻出二十七名老兵的名字', 'Bring the folded dispatch to Wren and find the 27 veterans’ names'],
    approach: ['穿过书架去装订房找原稿', 'Push past the book stacks to the binding room'],
    boss: ['收拾掉红线总校官，把底册夺回来', 'Beat the Redline Scribe and get the master roll back'],
    keeper: acts[4].speaker, landmark: ['去档案厅透光台，照出折角战报的底字', 'Check the folded dispatch on the archive light table'],
    clue: ['透光台上摊着封旧战报，折角下露出的半枚虎符跟你腰上那块正好严丝合缝。红印盖住了底字，把灯切到纸背照照看。', 'An old dispatch lies flat on the glass. Half a seal peeks out by the crease, matching the half on your belt. Red ink hides the line beneath, so try lighting it from behind.'],
    found: ['你抄下纸背露出的暗号「木铃一响，就是自己人」，顺手拎起桌边书灯，去找编目员阿简。', 'You jot down the hidden line, “One wooden chime means a friend,” grab the reading lamp off the desk, and head over to Wren.'],
    end: ['阿简把原册重新锁进铁柜。你跟赤翎一人扛起一捆干麻绳，动身去镜雪山口接母亲的后队。', 'Wren locks the master roll back inside the safe. You and Kestrel each sling a coil of dry hemp over a shoulder and start up for Mirror Pass.'],
  },
  mirror_pass: {
    meet: ['去山口跟赤翎趴冰听响，摸清斥候困在哪儿', 'Join Kestrel at the pass and listen through the ice for the scouts'],
    approach: ['沿冰脊替斥候清出下山的路', 'Clear a route down the ice ridge for the patrol'],
    boss: ['打跑雪镜猞猁，领队伍下山', 'Chase off the Mirror Lynx and get the scouts downhill'],
    keeper: acts[5].speaker, landmark: ['用山口木铃给冰下的人回个信', 'Ring the pass bell to answer the scouts below'],
    clue: ['母亲一向把铃绳拴在实木桩上。拽一拽实木桩那根，动静才能顺着绳子震到冰底。', 'Your mother always tied signal lines to solid timber. Pull the rope on the timber post so the tug carries down under the ice.'],
    found: ['冰底回过来三长一短。你把木铃挂回实木桩，后头掉队的人顺着响声就能找过来。', 'Three long tugs and one short come right back up the rope. You hang the bell back on the post for any stragglers behind them.'],
    end: ['领头的斥候把麻绳往肩上一甩：「翻过前面那道梁就能望见七桥。谁脚快先到，替我捎句话，人齐了。」', 'The lead scout slings the hemp over his shoulder. “Seven Bridges sits just past that ridge. Whoever gets there first, tell them we made it out whole.”'],
  },
  bell_bridges: {
    meet: ['去桥头问阿铜，敲几下钟才放桥', 'Ask Copper at the bridge how many strokes lower the span'],
    approach: ['穿过钟架抢下吊桥桥头', 'Fight through the bell galleries to the bridgehead'],
    boss: ['放倒七桥铸钟师，把吊桥降下来', 'Beat the Bellfounder and drop the bridges'],
    keeper: acts[6].speaker, landmark: ['上钟楼拉响桥钟，清开车道好放桥', 'Ring the tower bell so carts clear the drawbridge'],
    clue: ['头两响是叫两边车队停轮，第三响才算落桥。拿音叉抵住第三根铜簧敲一下试试。', 'The first two strokes halt traffic on the banks. The third drops the bridge. Touch the tuning fork to the third reed and give it a tap.'],
    found: ['第三响脆生生越过屋脊，河对岸跟着回了声钟。后头赶来的援军这下有了过桥的准信。', 'The third peal rings clean over the rooftops, and the far shore answers. The reinforcements coming behind have their crossing signal now.'],
    end: ['七座桥板接连砸回桥墩。最后一道铁链一松，日轨天台的城坡就在脚底下了。', 'One after another the spans drop onto their piers. The last chain runs slack, opening the steep approach to the Orrery.'],
  },
  orrery: {
    meet: ['上天台找赤翎，摸清征名炉从哪儿添纸', 'Find Kestrel on the Orrery and check how they feed the furnace'],
    approach: ['冲开天台守卫，抢上日环', 'Break through the Orrery guard toward the solar ring'],
    boss: ['登上日环，正面迎战灰冠龙将', 'Step onto the solar ring and face Ashcrown'],
    keeper: acts[7].speaker, landmark: ['拨准黄铜日环，给山下联军打光', 'Line up the brass meridian to flash the allies below'],
    clue: ['头一缕亮光贴着东边地平线进来。把星纹拨到地平刻度，光就能打回山下。', 'Early daylight skims straight in along the eastern horizon. Turn the star notch to Horizon to throw the flash downhill.'],
    found: ['黄铜日环把亮光直直甩下山坡。底下的旗子一面接一面竖起来，全瞧见了。', 'The brass ring throws a clean flash down the mountainside. Banners pop up one after another along the foothills. They saw it.'],
    end: ['天台脚下的战鼓停了。赤翎卷起红旗插回背后，转头等你拿主意。', 'The drums down the slope quit beating. Kestrel rolls up her red flag and turns to wait for your call.'],
  },
};

// Eight-chapter instruments have their own controls. Earlier story saves keep
// the map clues for their three-position dials.
const chapterControls = {
  copper_yard: {
    site: ['矿车分道闸', 'Ore cart points'], tool: ['挂好车轴安全钩', 'Hook the axle ring'],
    clue: ['矿车正往炉口溜呢。先扳去有水槽那条侧线，等铁轮浇凉了再踩踏闸，把钩子挂进车轴。', 'The ore cart is rolling straight for the furnace mouth. Switch it onto the siding with the water trough, stomp the brake once the rims cool, then hook the axle.'],
  },
  mirror_pass: {
    site: ['山口听绳台', 'Bell line post'], tool: ['敲一声木铃报平安', 'Ring once to answer'],
    clue: ['赤翎把木铃塞进你手里。冰下的人会拽绳子回信，手心里摸到动静就敲一声，给他们指明方向。', 'Kestrel presses a wooden bell into your glove. The patrol below will tug a rope in reply. The moment you feel it, ring once so they know which way to dig.'],
  },
  bell_bridges: {
    site: ['钟楼放桥台', 'Drawbridge signals'], tool: ['拔销放桥', 'Unpin the bridge'],
    clue: ['桥面上还挤着车。第一响叫东岸勒马，第二响停西岸的车。等两边旗手都让开道，第三响再拔销放桥。', 'Wagons are still on the planks. Ring once to stop the east bank, twice for the west. Once both flaggers wave clear, pull the pin on the third stroke.'],
  },
  orrery: {
    site: ['日环信镜', 'Meridian signal mirror'], tool: ['打开信镜', 'Uncover signal mirror'],
    clue: ['东边山头刚露出一线亮光。把瞄准槽转朝东，再把铜环压低到地平线，晨光就能直打进信镜里。', 'Daylight is just clearing the eastern peaks. Swing the sight east and drop the ring level with the horizon so the beam hits the mirror.'],
  },
};

export function regionOf(view) {
  const post = atlas[view?.region_index] || atlas[0];
  if (!view?.campaign_story) return post;
  return { ...post, ...campaignPosts[post.id], ...(view.eight_chapters ? chapterControls[post.id] : {}) };
}

export function atChapterExit(view) {
  return Boolean(view?.eight_chapters && view.phase === 'reward' &&
    view.region_index + 1 < view.map.length &&
    view.scene_index + 1 === view.map[view.region_index].chapters.length);
}

// Eight-chapter encounters open once the player has agreed on this region's orders.
export function encounterPrerequisite(view) {
  if (view.phase === 'route' && view.eight_chapters && !view.story_marks?.[regionOf(view).id])
    return fieldQuest(view);
  return null;
}

export function fieldQuest(view) {
  const post = regionOf(view);
  const title = line(view?.campaign_story ? acts[view.region_index]?.title || post.name : post.name);
  const step = (target, copy, verb) => ({ title, target, text: line(copy), verb: line(verb) });
  if (atChapterExit(view)) {
    const next = atlas[view.region_index + 1];
    return step('ship', ['去出口领补给，前往' + next.name[0], 'Meet the convoy at the exit for ' + next.name[1]], ['领补给', 'Take supplies']);
  }
  if (view?.phase !== 'route') return { title, target: null, text: '', verb: '' };
  if (view.eight_chapters && post.scoutFirst && !view.story_marks?.[post.id] && !view.field_signals?.includes(post.id))
    return step('site', post.landmark, post.tool);
  if (view.campaign_story && !view.story_marks?.[post.id]) {
    const ship = post.id === 'willow_ferry';
    return step(ship ? 'ship' : 'keeper', post.meet, ship ? ['调查船首', 'Inspect the prow'] : ['交谈', 'Talk']);
  }
  const chapters = view.map?.[view.region_index]?.chapters;
  if (chapters?.[view.scene_index]?.kind === 'exploration') {
    if (!view.field_signals?.includes(post.id)) return step('site', post.landmark, post.tool);
    const next = atlas[view.region_index + 1];
    return step('ship', next ? ['去出口，前往' + next.name[0], 'Head to the exit for ' + next.name[1]] : ['前往出口集合', 'Regroup at the exit'], ['出发', 'Depart']);
  }
  const routes = view.routes || [];
  const route = routes.find((r) => r.id === 'normal') || routes.find((r) => r.id === 'boss_steady') || routes[0];
  if (!route) return { title, target: null, text: '', verb: '' };
  let task = view.campaign_story ? (route.boss ? post.boss : post.approach) : ['前往守卫据守的路口', 'Head for the guarded crossing'];
  if (route.encounter_id === 'ash_crown') task = ['迎战灰冠龙将，打碎征名炉', 'Fight Ashcrown and break the muster furnace'];
  return step(route.id, task, ['迎战', 'Fight']);
}

// Supply stops also occur midway through a region; save the departure line for
// the checkpoint where the player actually changes maps.
export function checkpointAftermath(view) {
  const post = regionOf(view);
  const chapters = view.map?.[view.region_index]?.chapters || [];
  if (!view.campaign_story || view.scene_index + 1 >= chapters.length) return line(post.end);
  return msg('挡路的巡兵退散了。顺手领份补给，继续往前走。', 'The patrol fell back. Grab supplies and keep moving.');
}
