import { chapters } from './chapter-plans.js';

const ferryLandmarks = [[20, 57], [93, 14], [95, 53]];

// The three branches of each trail use a different landmark and a local clue.
const districts = [
  [
    ['wheel', '旧水车房', 'Old mill', '木轮咯吱咯吱空转了两圈，叶板甩出一截湿透的断缆，绳头还在往泥地上滴水。', 'The wooden wheel groans through two empty turns and slings a soaked length of snapped rope onto the mud.'],
    ['beacon', '乌篷哨楼', 'Boatmen’s lookout', '哨窗正冲北桥。窗台上搁着半碗还没凉透的阳春面，筷子架在碗边。', 'The lookout window faces the north bridge. Half a bowl of noodles sits on the sill, still warm, chopsticks laid across the rim.'],
    ['wharf', '芦荡卸货场', 'Reed wharf', '湿芦席角露出半截货单，墨水晕开了一块，勉强认得出「箭簇二十箱，送东岸」。', 'A soaked bill of lading pokes from under the reed mats. Ink has bled across the corner, though “20 crates arrowheads, east bank” is still readable.'],
  ],
  [
    ['salt', '结晶池', 'Salt pans', '盐壳踩出一串深脚印，折返时却浅得几乎贴着面皮。池埂旁歪着两只空盐筐，扁担不见了。', 'Deep boot prints punch across the salt crust, while the tracks heading back to the pier barely dent it. Two empty baskets lie tipped by the dike with no carrying pole in sight.'],
    ['beacon', '鱼骨灯塔', 'Fishbone light', '踩上铁梯才看出不对劲：灯罩被人硬掰着朝内陆转了半圈，海上来的船压根看不见亮。', 'You only notice the trick from the iron stairs. Someone cranked the hood half a turn inland, leaving every hull offshore in the dark.'],
    ['wharf', '搁浅船坞', 'Dry dock', '木船龙骨边散着一堆新鲜松木刨花，原本挂舵的铁销子光秃秃地晃着。', 'Fresh pine shavings litter the cobbles under the keel, and the iron rudder pins hang bare.'],
  ],
  [
    ['rail', '换轨场', 'Switchyard', '大号扳手还死卡在道岔口，把手底下夹着半只磨破的帆布手套。拉手旁边用粉笔潦草划了道勾。', 'A heavy wrench is still wedged in the switch jaws, pinning half a torn canvas glove underneath. Beside the lever, someone chalked a hurried checkmark.'],
    ['kiln', '三号熔炉', 'Kiln Three', '炉门冰凉，灰坑里只剩冷渣。你随手敲了三下炉壳，隔着半个院子的排气管竟闷闷回过来三声。', 'Nothing but cold clinker inside the firebox. You rap the iron shell three times with your knuckles, and three dull knocks answer through a pipe across the yard.'],
    ['rail', '废车编组台', 'Freight sidings', '一整串空矿车全挤在上坡那条轨上，车轮底下只垫了块松木楔。踢开那块木头，整列铁疙瘩就能直冲东岗。', 'A string of empty ore cars sits bunched on the uphill track with one pine chock holding the front wheel. Kick that wedge loose and the whole line rolls straight at the east post.'],
  ],
  [
    ['terrace', '背风苗圃', 'Sheltered nursery', '竹篱笆给撞豁了个大口子，三排嫩秧齐刷刷往山坡上倒着，泥里拖出一道宽帆布压痕。', 'A wide gap splits the bamboo fence. Three rows of seedlings lie flattened uphill along a heavy canvas drag mark.'],
    ['wheel', '高坡风磨', 'Highland windmill', '风叶转得呼呼响，底下磨盘却纹丝不动。村里人把传动木轴拆了，横着顶死在谷仓大门后头。', 'The sails spin hard in the wind above a dead millstone. The farmers pulled the drive shaft right out and wedged it across the granary doors.'],
    ['terrace', '晒谷坪', 'Threshing terraces', '稻垛之间被人硬挪出一条窄缝，刚好过得去一副担架。泥地上落着几段沾了药味的麻布条。', 'Someone shoved the grain stacks apart just enough to squeeze a stretcher through. A few strips of bitter-smelling bandage linen sit in the dirt.'],
  ],
  [
    ['press', '晒纸院', 'Papermakers’ court', '山风掀开晾架最上面那张宣纸，底下压着半枚赶工盖歪的军印，红油墨顺着纸边往下淌。', 'A gust lifts the top drying sheet and uncovers half a rushed military stamp underneath, red ink still running toward the edge.'],
    ['ring', '抄图回廊', 'Map gallery', '墙上的旧舆图钉反了。掀开右下角一瞧，背面挤挤挨挨抄着几百个撤离人名，写到最后笔锋都散了。', 'The old regional map hangs face to the wall. Lift the bottom corner and hundreds of evacuee names crowd the back, the handwriting getting wilder near the margin.'],
    ['press', '藏版库', 'Plate vault', '木架积灰里空出个方方正正的印子，旁边挂着半片扯烂的油布。抱走母版的人走得够急。', 'A clean rectangle cuts through the shelf dust with a shredded strip of oilcloth snagged on a nail beside it. Whoever took the master plate was in a rush.'],
  ],
  [
    ['cairn', '雪崩避难棚', 'Avalanche shelter', '冷炉子旁边码着六双湿靴子，雪地里往外却走出去七串脚印。最后那双脚丫子连袜子都没穿。', 'Six pairs of wet boots dry beside a cold stove, while seven sets of tracks head out into the drift. The last person left barefoot.'],
    ['beacon', '冰脊烽台', 'Ice ridge beacon', '雪壳底下埋着捆劈细的干松柴，油麻引线一直拉到背风岩后头，省得在风口擦不着火石。', 'Split dry pine waits under the snow crust, with an oiled fuse run back behind a leeward boulder so a spark actually catches in the gale.'],
    ['cairn', '蓝冰裂谷', 'Blue ice cleft', '扁石板底下压着根磨毛的旧麻绳。你试着拉了一寸，对面冰壁上那只铜铃叮当响了一声。', 'A frayed rope lies pinned under a flat slab. Tug it an inch and a brass bell clinks across the cleft on the far ice wall.'],
  ],
  [
    ['kiln', '铸铃坊', 'Bell foundry', '青石板上滚着只断成两截的钟舌。断茬刚拿锉刀推平，油布上还撒着细碎的铁末。', 'A snapped bell clapper lies on the flagstones, its break freshly filed down. Fine iron dust still dusts the oilcloth beside it.'],
    ['beacon', '夜巡钟塔', 'Watch bell tower', '钟绳另一头胡乱系在条长木凳腿上。看样子值夜的本来想打个盹，结果整条凳子给硬拖到了窗口边。', 'The bell rope is knotted around the leg of a wooden bench. Whoever stood night watch tried to catch a nap, and the whole bench got dragged straight up to the window.'],
    ['wharf', '吊桥机房', 'Drawbridge works', '绞盘滚筒上新划了道白粉笔印，边上歪歪扭扭写着两个字：「平墩」。对准那道线，船桅刚好擦着桥底钻过去。', 'A fresh chalk stripe marks the winch drum with two messy words scrawled beside it: “Pier level.” Line up that mark and a mast scrapes right under the deck.'],
  ],
  [
    ['ring', '月影测场', 'Moonshadow court', '青砖上一长一短两道影斜着交在一起。蹲下去才看明白，短的那道是北沿那根砸弯的铜针投下来的。', 'Two shadows cross the tiles, one long and one stubby. Drop to a knee and you see the short one comes off a brass pointer hammered crooked on the north rim.'],
    ['cairn', '坠星台', 'Starfall platform', '焦坑底下的黑玻璃摸着还烫手。碎碴里映出天台高处的铜环，东边那一圈转得比别处快出一大截。', 'The black glass at the bottom of the pit is still warm to the knuckle. Across its broken shine, the eastern ring high above the Orrery spins faster than the rest.'],
    ['ring', '定日环阵', 'Heliostat court', '八枚地钉里就数正东那颗给靴底蹭得锃亮。守台人八成天天站这儿，抬着头盯高台上那位龙将。', 'Out of eight brass floor studs, only the east one is rubbed bright by boot heels. The keeper stood on this exact spot watching the high platform where Ashcrown waits.'],
  ],
];

export function landmarksFor(region) {
  const positions = region === 0 ? ferryLandmarks : chapters[region].landmarks;
  return districts[region].map(([motif, zh, en, zhDetail, enDetail], i) => ({
    key: ['south-yard', 'north-post', 'east-court'][i],
    col: positions[i][0], row: positions[i][1], motif, name: [zh, en], description: [zhDetail, enDetail],
  }));
}
