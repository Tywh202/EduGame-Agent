// The same named constables appear on the road and in the battle that follows.
const officer=(name,en,asset,height)=>({name,en,asset,height});
export const patrolSquads=[
  {label:['宫墙值守','Wall watch'],actors:[officer('龙警察甲','Veteran Constable','watch-seeds',63),officer('龙警察乙','Bluehorn Constable','watch-tail',67)]},
  {label:['提灯夜巡','Lantern watch'],actors:[officer('提灯巡卫','Lantern Warden','watch-lantern',61),officer('铁盾巡卫','Ironshield','watch-shield',70)]},
  {label:['近殿哨队','Inner watch'],actors:[officer('白角斥候','Whitehorn Scout','watch-scout',57),officer('赤披队正','Redcloak Captain','watch-captain',73)]}
];
