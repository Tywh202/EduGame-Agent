import {displayTitle} from './script.js';
export const chaptersEn = ['Willow Ferry', 'White Tide Harbor', 'Red Rivet Yard', 'Sail Terraces', 'The Copyists’ Hall', 'Mirror Snow Pass', 'The Lantern Festival', 'Palace of the Dragon Realm'];
export const numerals = '一二三四五六七八';
export const names = {
  '大将军':'The General','六婶':'Aunt Liu','老栓叔':'Old Shuan','沧澜国王':'King of Canglan','剑灵':'Sword Spirit',
  '周老兵':'Old Zhou','铆青':'Maoqing','阿帆':'Afan','阿简':'Ajian','老猎户':'Old Hunter','守卫龙':'Gate Guard',
  '掌柜娘子':'Innkeeper','掌柜':'The Cook','女儿':'Their Daughter','灰冠':'Graycrown','墨麟':'Molin','赤翎':'Chiling',
  '小龙':'Little Dragon','龙警察甲':'First Constable','龙警察乙':'Second Constable','龙族医官':'Palace Physician',
  '赤翎 & 灰冠':'Chiling & Graycrown'
};
export const portraitIndex = {'大将军':0,'六婶':1,'老栓叔':2,'沧澜国王':3,'剑灵':4,'周老兵':5,'铆青':6,'阿帆':7,'阿简':8,'老猎户':9,'小龙':10,'掌柜娘子':11,'墨麟':12,'赤翎':13,'赤翎 & 灰冠':13,'灰冠':14,'守卫龙':15};
export const extraPortraits = {'掌柜':'host','女儿':'daughter','龙警察甲':'officer','龙警察乙':'guard','龙族医官':'physician'};
// A place, a physical person or object to approach, and the player's immediate objective.
const places = {
  '村口　晒谷场':['The Threshing Ground','六婶','去晒谷场找六婶','Find Aunt Liu in the threshing ground'],
  '沧澜王宫　大殿':['The Royal Audience Hall','沧澜国王','进殿向国王请旨','Ask the king for leave to ride'],
  '王宫内库　镇国宝剑':['The Royal Vault','剑灵','走近石台，试拔镇国宝剑','Approach the sword in the plinth'],
  '白汐港驿站':['The Coastal Posting Station','周老兵','向修网的老兵打听去向','Ask the veteran mending his net'],
  '礁石滩　海战':['The Reef','海妖','穿过退潮的礁滩','Cross the reef at low tide'],
  '山脊　陆路':['The Ridge Path','山精','沿山脊走向矿谷','Follow the ridge to the mines'],
  '铁匠铺':['The Smithy','铆青','在炉边找铆青','Find Maoqing by the forge'],
  '矿道深处':['The Abandoned Mine','矿道妖物','沿白箭头走进矿道','Follow the white arrows underground'],
  '田埂边':['The Field Bank','阿帆','向阿帆认领妹妹的护腕','Identify Chiling’s bracer'],
  '林间遭遇战':['The Forest Track','山妖','穿过梯田尽头的树林','Cross the woods beyond the terraces'],
  '复写馆内':['The Map Archive','阿简','请阿简找出边关旧图','Ask Ajian for the old frontier map'],
  '半山腰　雪雾中':['The Snowfield','冰蝎','穿过雪雾寻找垭口','Find the pass in the whiteout'],
  '垭口下　避风石窝':['Shelter Below the Pass','老猎户','去火堆旁向猎户问路','Reach the hunter’s fire'],
  '城门　守卫龙':['The City Gate','守卫龙','接近北关门洞','Approach the northern gate'],
  '灯城街道':['Festival Street','煎饼摊矮龙','去煎饼摊看看街上的人','Stop by the griddle and watch the crowd'],
  '灯谜摊前':['The Riddle Stall','小龙','看看小龙递来的灯谜','Take the little dragon’s riddle'],
  '酒馆　月牙炉':['The Crescent Hearth','掌柜娘子','在月牙炉找张桌子坐下','Find a table at the Crescent Hearth'],
  '宫道　龙警察盘问':['The Palace Lanes','墨麟','按 M 展开复写馆旧图，沿宫墙潜入','Press M to read the old map and slip along the wall'],
  '宫殿门前':['The Stone Doors','墨麟','和墨麟走到石门前','Join Molin at the stone doors'],
  '内殿　灰冠':['The Inner Hall','灰冠','走到灰冠的石台前','Approach Graycrown’s stone dais'],
  '一剑之前':['Before the Blade Falls','灰冠','走到石台旁','Approach the fallen king'],
  '赤翎':['Chiling','赤翎','看向内殿侧门','Look to the side door'],
  '救治':['The Palace Healers','墨麟','向墨麟打听医署的位置','Ask Molin for directions to the infirmary'],
  '清算':['The Reckoning','灰冠','听灰冠说完','Hear the king out'],
  '双结局分支':['Brother and Sister','赤翎','问赤翎的打算','Ask Chiling what she wants'],
  '带妹妹回家':['The Road Home','赤翎','和赤翎回家','Ride home with Chiling'],
  '允许妹妹留下':['An Open Border','赤翎','听妹妹的决定','Hear Chiling’s decision']
};
export function direction(chapter,title) {
  if(title==='墨麟') return chapter===7 ? ['The Boy at the Next Table','墨麟','看向站起来的少年','Turn to the boy who stood up'] : ['The Prince','墨麟','看向撞开的殿门','Turn to the doors'];
  return places[displayTitle(title)];
}
// Short UI labels for the mechanics represented by each authoring cue.
export const trials = {
  sword:['剑灵三问','The Sword’s Three Questions',0],
  reef:['礁滩海妖','Tide Demons',1],ridge:['山脊伏击','Ridge Ambush',2],
  mine:['矿道妖物','Something in the Walls',3],bracelet:['辨认护腕','The Red-Cord Bracer',4],
  grove:['林中山妖','The Forest Ambush',5],archive:['打开保密匣','The Sealed Map Case',6],
  snow:['雪中冰蝎','Ice Scorpions',7],riddle:['猜灯谜','The Lantern Riddle',8],
  patrol:['宫道巡逻','The Palace Patrol',-1],
};
export const itemNames = {power:['力量药水','Strength potion'],ward:['护身符','Ward charm'],heal:['绷带','Bandage']};
