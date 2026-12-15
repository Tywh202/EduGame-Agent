// Coordinates are percentages of a 3:2 stage. A concave floor follows each
// location's route. The same floor is used for walking and tap-to-approach.
const scenes = {
  village:   ['willow_ferry','leaves', '#e8b971', [9,79, 25,62, 37,52, 55,49, 69,55, 88,66, 93,84, 77,92, 29,92], [33,78], [58,63], ['六婶','老栓叔']],
  palace:    ['palimpsest','dust', '#e7bc67', [14,91, 16,71, 34,60, 39,45, 62,45, 68,59, 86,74, 87,91], [48,82], [49,51], ['沧澜国王']],
  vault:     ['orrery','motes', '#78e9e0', [13,82, 24,65, 40,57, 44,46, 57,46, 62,57, 76,65, 86,81, 73,91, 27,91], [47,80], [50,54], ['剑灵']],
  harbor:    ['salt_harbor','gulls', '#c2ecdf', [8,84, 16,69, 34,55, 49,58, 64,51, 87,62, 89,76, 73,88, 37,91], [35,79], [59,62], ['周老兵']],
  reef:      ['salt_harbor','rain', '#91dbe0', [10,81, 23,72, 36,69, 43,59, 57,52, 70,54, 78,62, 66,69, 52,74, 42,85, 22,91], [29,81], [60,59], ['海妖']],
  ridge:     ['sail_terraces','wind', '#e9b379', [10,83, 31,69, 43,68, 48,59, 62,52, 67,44, 76,46, 71,58, 56,66, 52,75, 35,77, 21,90], [27,80], [63,56], ['山精']],
  smith:     ['copper_yard','embers', '#ffac60', [9,86, 21,63, 35,52, 54,56, 68,49, 83,61, 90,84, 66,92, 28,92], [30,82], [63,61], ['铆青']],
  mine:      ['copper_yard','embers', '#8be9cd', [11,86, 21,71, 37,61, 46,64, 59,50, 68,45, 74,50, 70,63, 55,73, 47,77, 32,85, 20,92], [28,81], [60,58], ['矿道妖物']],
  terrace:   ['sail_terraces','seeds', '#f4d17a', [8,85, 19,70, 33,61, 48,62, 60,55, 78,51, 86,60, 67,66, 51,72, 42,76, 24,83, 16,91], [26,78], [63,61], ['阿帆']],
  forest:    ['willow_ferry','leaves', '#b6e192', [9,81, 22,66, 39,54, 61,52, 77,59, 90,76, 82,87, 55,91, 29,90], [32,79], [57,60], ['山妖']],
  archive:   ['palimpsest','dust', '#f3cf86', [15,87, 21,69, 31,66, 39,52, 61,49, 68,60, 78,65, 88,83, 76,92, 27,92], [36,82], [60,60], ['阿简']],
  snow:      ['mirror_pass','snow', '#a9d9ff', [10,83, 22,69, 35,68, 43,57, 59,55, 71,46, 84,52, 77,63, 59,66, 50,73, 34,79, 18,92], [30,78], [60,61], ['冰蝎']],
  gate:      ['bell_bridges','wind', '#e6bd81', [12,88, 22,72, 40,62, 43,49, 59,49, 63,62, 77,70, 89,89, 70,94, 29,93], [45,84], [54,60], ['守卫龙']],
  palaceroad:['palaceroad','wind', '#839dae',[4,88, 5,56, 92,54, 94,87], [9,82], [38,66], ['墨麟','龙警察甲','龙警察乙']],
  festival:  ['bell_bridges','lanterns', '#ffbe68', [8,84, 18,66, 37,57, 49,48, 64,50, 70,62, 85,67, 94,82, 86,91, 27,93], [31,81], [57,60], ['小龙']],
  tavern:    ['palimpsest','embers', '#f7bc78', [13,84, 23,68, 36,66, 40,53, 61,50, 72,62, 83,68, 89,83, 76,92, 24,92], [35,81], [59,60], ['掌柜','掌柜娘子','女儿']],
  dragonhall:['orrery','ash', '#b1d6d5', [7,88, 18,70, 31,63, 39,49, 65,46, 74,58, 87,69, 94,85, 78,94, 25,93], [30,80], [63,55], ['灰冠']],
};

const defaults = ['village','harbor','smith','terrace','archive','snow','gate','gate'];
const rules = [
  [1, /王宫内库|镇国宝剑|剑灵|第一章结尾|第\s*1\s*章结尾/, 'vault'],
  [1, /大殿|朝堂/, 'palace'],
  [2, /礁石|海战|海妖|分支\s*A/, 'reef'],
  [2, /山脊|山精|分支\s*B/, 'ridge'],
  [3, /矿道|矿谷/, 'mine'],
  [4, /林间|林野|山妖/, 'forest'],
  [6, /酒馆/, 'tavern'],
  [7, /酒馆|月牙炉|墨麟/, 'tavern'],
  [7, /灯城街道|灯谜|结尾/, 'festival'],
  [8, /宫道|盘问|开场/, 'palaceroad'],
  [8, /宫殿门前/, 'gate'],
  [8, /./, 'dragonhall'],
];

export function placeFor(chapter, label) {
  const scene = String(label || '');
  const index = Math.max(1,Math.min(8,Number(chapter)||1));
  const name = rules.find(([n,test])=>n===index && test.test(scene))?.[2] || defaults[index-1];
  const [fallback,weather,accent,floor,spawn,focus,names] = scenes[name];
  const sheltered = name==='snow' && /石窝|避风/.test(scene);
  return {name, fallback,weather:sheltered?'shelter':weather,accent,floor,spawn:[...spawn],focus:[...focus],names:[...names],sheltered};
}

// A farewell is spoken in the palace. The later epilogue lines cut to the
// actual locations described in each of the two endings.
const epilogues = [
  [1973,'兄妹俩并肩走出',8,'宫殿门前',['赤翎']], [1979,'大将军带着赤翎翻过雪岭',6,'雪雾',['赤翎']],
  [1981,'回京以后他连夜上奏',1,'大殿',['沧澜国王']], [1983,'大将军亲自带着赔偿',7,'城门',['守卫龙']],
  [1985,'两国签了平息文书',7,'城门',['守卫龙']], [1987,'赤翎回到烟柳渡',1,'村口',['赤翎']],
  [1989,'她把那些鳞片',1,'村口',['赤翎']], [2050,'大将军独自翻过雪岭',6,'雪雾',[]],
  [2052,'回京以后他做了',1,'大殿',['沧澜国王']], [2054,'灰冠盖了',8,'内殿',['灰冠']],
  [2056,'雪岭垭口修了路',4,'田埂',['阿帆']], [2058,'赤翎在苍龙境开了',7,'灯城街道',['赤翎','墨麟']],
  [2060,'大将军每隔几个月',5,'复写馆内',[]], [2062,'大将军把信收在',5,'复写馆内',[]],
  [2064,'然后把抽屉关上',5,'复写馆内',[]],
];
export function epilogueFor(sourceLine,text) {
  return epilogues.find(([n,prefix])=>n===sourceLine || text.startsWith(prefix));
}

export function insideFloor(points,x,y) {
  let inside=false;
  for(let i=0,j=points.length-2; i<points.length; j=i,i+=2) {
    const a=points[i+1], b=points[j+1];
    if ((a>y)!==(b>y) && x < (points[j]-points[i])*(y-a)/(b-a)+points[i]) inside=!inside;
  }
  return inside;
}

export function nearestFloor(floor,x,y) {
  if(insideFloor(floor,x,y)) return [x,y];
  let nearest=null, best=Infinity;
  // One percent cells are well below a character's foot width.
  for(let row=43;row<=94;row++) for(let col=7;col<=93;col++) {
    const d=(col-x)**2+(row-y)**2;
    if(d<best && insideFloor(floor,col,row)){nearest=[col,row];best=d;}
  }
  return nearest;
}

export function walkRoute(floor, from, to) {
  const start=nearestFloor(floor,...from),end=nearestFloor(floor,...to);
  if(!start||!end) return [];
  function visible(a,b) {
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])));
    for(let i=0;i<=n;i++) if(!insideFloor(floor,a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n)) return false;
    return true;
  }
  if(visible(start,end)) return [end];
  // Find a connected detour through narrow banks, then skip visible waypoints.
  const key=p=>Math.round((p[0]-start[0])/2)+','+Math.round((p[1]-start[1])/2);
  const open=[start],previous=new Map([[key(start),null]]);
  for(let i=0;i<open.length;i++) {
    const p=open[i];
    if(Math.hypot(p[0]-end[0],p[1]-end[1])<3 && visible(p,end)) {
      const route=[end]; let step=p;
      while(step){route.unshift(step);step=previous.get(key(step));}
      const short=[]; let anchor=start;
      for(let j=1;j<route.length;j++) if(!visible(anchor,route[j])){anchor=route[j-1];short.push(anchor);}
      short.push(end); return short;
    }
    for(const [dx,dy] of [[0,-2],[2,0],[0,2],[-2,0],[2,2],[-2,2],[2,-2],[-2,-2]]) {
      const n=[p[0]+dx,p[1]+dy], k=key(n);
      if(!previous.has(k) && visible(p,n)){previous.set(k,p);open.push(n);}
    }
  }
  return [];
}
