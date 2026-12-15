// Feet and the grounds under them share one coordinate system. Width is
// derived from each sprite's trimmed alpha so antlers and wings retain scale.
import {fairCast} from './stage-festival.js';
import {patrolSquads} from './stage-patrol.js';
import {bindWing,pressureCloth} from './palace-healers.js';
const definitions = {
  ...fairCast,
  '大将军':['general','General',68], '赤翎':['chiling','Chiling',58],
  '六婶':['aunt','Aunt Liu',52], '老栓叔':['hunter','Uncle Shuan',59],
  '老猎户':['hunter','Old hunter',55], '沧澜国王':['king','King of Canglan',69],
  '周老兵':['veteran','Veteran Zhou',57], '铆青':['smith','Maoqing',65],
  '阿帆':['farmer','Afan',55], '阿简':['archivist','Archivist Jian',58],
  '守卫龙':['guard','Gate guard',72], '小龙':['fair-riddle','Riddle hatchling',42],
  '掌柜':['host','Innkeeper',58], '掌柜娘子':['hostess','Innkeeper’s wife',55],
  '女儿':['daughter','Daughter',41], '墨麟':['prince','Molin',53],
  ...Object.fromEntries(patrolSquads.flatMap(s=>s.actors).map(a=>[a.name,[a.asset,a.en,a.height]])),
  '龙族医官':['physician','Dragon physician',62], '灰冠':['dragon','Graycrown',114],
  '剑灵':['sword','Sword spirit',52], '海妖':['sea','Reef beast',45],
  '山精':['hill','Hill sprite',41], '矿道妖物':['minebeast','Mine beast',60],
  '山妖':['wood','Forest spirit',57], '冰蝎':['scorpion','Ice scorpion',37],
  '伤兵':['veteran','Wounded soldier',54], '船夫':['farmer','Boatman',55],
};

export function canonical(name) {
  const key=String(name??'').replace(/[【】*]/g,'').replace(/[：:]\s*$/,'').trim();
  if (/&|＆/.test(key)) return canonical(key.split(/[&＆]/)[0]);
  if(/勇者|大将军|将军/.test(key)) return '大将军';
  if(/灰冠|黑龙王/.test(key)) return '灰冠';
  if(/墨麟|太子/.test(key)) return '墨麟';
  return key;
}
export function character(name) {
  return definitions[canonical(name)] || null;
}
export function actorKey(actor,stage) {
  if (actor.name==='灰冠' && stage.wounded) return stage.treated?'dragon-treated':'dragon-hurt';
  if (actor.name==='墨麟' && (stage.careBeat||stage.treated&&stage.scene==='清算')) return 'prince-rest';
  if (actor.name==='墨麟' && stage.princeDragon) return stage.wings>.48 ? 'prince-shield' : 'prince-run';
  return actor.look[0];
}

const textures=new Map();
export function sprite(key) {
  if (!textures.has(key)) {
    const image=new Image(); image.decoding='async';
    image.src=new URL('./stage-art/'+key+'.webp',import.meta.url).href;
    textures.set(key,image);
  }
  const img=textures.get(key);
  return img.complete && img.naturalWidth ? img : null;
}

export function ellipse(c,x,y,w,h,color) {
  c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2); c.fill();
}
function shadow(c,x,y,w,h,opacity) {
  c.save(); c.translate(x,y); c.scale(1,h/w);
  const g=c.createRadialGradient(0,0,1,0,0,w);
  g.addColorStop(0,'rgba(14,16,22,'+opacity+')'); g.addColorStop(1,'rgba(11,14,18,0)');
  c.fillStyle=g;c.fillRect(-w,-w,w*2,w*2);c.restore();
}
export function drawActor(c,actor,stage,now,isHero) {
  if(actor.offstage)return;
  const groundX=actor.x*7.2,groundY=actor.y*4.8;
  const key=actorKey(actor,stage), texture=sprite('actor-'+key);
  const prince=actor.name==='墨麟'&&stage.princeDragon;
  const dragon=actor.name==='灰冠';
  const scale=.62+actor.y*.0053;
  const height=(key==='prince-rest'?42:prince?(stage.wings>.48?82:58):actor.look[2])*scale;
  const width=texture ? height*texture.naturalWidth/texture.naturalHeight : height*.53;
  const stride=actor.walking?Math.sin(actor.stride):0;
  let bob=actor.walking?Math.abs(stride)*2.1:Math.sin(now*.002+actor.seed)*.65;
  if(key==='sword') bob+=Math.sin(now*.0033)*3+7;
  const talk=stage.speaker===actor.name;
  // The fallen illustration's paws touch row 416 of 460. Set the paws on the
  // same paving stones as the live dragon and the pool beneath it.
  const groundOffset=dragon&&stage.wounded?height*(44/460)+bob:0;
  const x=Math.round(groundX),y=Math.round(groundY+groundOffset-bob-(actor.lift||0));
  shadow(c,x,groundY+1,Math.max(8,width*(dragon?.4:.48)),Math.max(3,height*.11),.46);
  c.save();c.translate(x,y);
  const face=actor.face || 1;
  c.scale(face,1);
  if(actor.lean)c.rotate(actor.lean);
  if(actor.knelt) {c.rotate(-.09);c.scale(1,.82);}
  if(actor.fallen) {c.translate(3,0);c.rotate(-.76);c.scale(1,.79);}
  if(actor.walking) c.rotate(stride*.025);
  if (texture) {
    if(actor.walking&&!dragon&& !prince && key!=='sword') {
      const split=Math.round(texture.height*.72),top=height*split/texture.height;
      c.drawImage(texture,0,0,texture.width,split,-width/2,-height,width,top+.45);
      const legH=texture.height-split, h=height-top;
      const half=Math.floor(texture.width/2),step=stride*1.7;
      c.drawImage(texture,0,split,half,legH,-width/2+step,-h,width*half/texture.width,h+Math.max(0,step));
      c.drawImage(texture,half,split,texture.width-half,legH,-width/2+width*half/texture.width-step,-h,width*(texture.width-half)/texture.width,h+Math.max(0,-step));
    } else if(prince && key==='prince-shield') {
      const reveal=Math.min(1,Math.max(0,(stage.wings-.48)/.52));
      const stretch=.69+.31*Math.sin(reveal*Math.PI/2);
      c.drawImage(texture,-width*stretch/2,-height,width*stretch,height);
    } else c.drawImage(texture,-width/2,-height,width,height);
    if(key==='dragon-hurt' && stage.careBeat==='splint')bindWing(c,width,height);
    if(key==='dragon-hurt' && (stage.careBeat==='pressure'||stage.careBeat==='return'))pressureCloth(c,width,height);
  } else {
    // Only while the local WebP is decoding. The silhouette never replaces a
    // character in the game state and cannot affect interaction timing.
    c.fillStyle=isHero?'#56393d':'#334c52';c.beginPath();c.moveTo(-8,0);c.lineTo(-6,-height*.58);
    c.lineTo(5,-height*.64);c.lineTo(10,0);c.fill();
    ellipse(c,0,-height*.72,6,8,'#ac8b6b');
  }
  c.restore();
  if((talk||actor.name===stage.target) && !actor.extra) {
    const high=groundY-height-bob-8;
    const gold=talk?'#ffe0a5':'#f4c776';
    c.save();c.shadowBlur=7;c.shadowColor='#523719'; c.fillStyle=gold;c.strokeStyle='#543c26';c.lineWidth=1.1;
    c.beginPath();c.moveTo(x,high-5);c.lineTo(x+3,high);c.lineTo(x,high+4);c.lineTo(x-3,high);c.closePath();c.fill();c.stroke();c.restore();
  }
}

export const combatantNames = new Set(['海妖','山精','矿道妖物','山妖','冰蝎']);
