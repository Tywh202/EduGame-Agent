import { msg } from '../../js/locale.js';

export function openDistrictTool(view) {
  if (!view?.eight_chapters || !view.campaign_story) return null;
  switch (view.region_index) {
    case 2: return { kind: 'rail', siding: '', stopped: false };
    case 5: return { kind: 'lines', rope: '' };
    case 6: return { kind: 'bell', beat: 0 };
    case 7: return { kind: 'orrery', bearing: 0, elevation: 30 };
    default: return null;
  }
}

export function operateDistrictTool(state, action) {
  switch (state.kind) {
    case 'rail':
      if (action === 'hopper' || action === 'cooling') return { ...state, siding: action, stopped: false };
      if (action === 'brake' && state.siding === 'cooling') return { ...state, stopped: true };
      break;
    case 'lines':
      if (['drift', 'ice', 'post'].includes(action)) return { ...state, rope: action };
      break;
    case 'bell':
      if (action === 'ring') return { ...state, beat: state.beat % 3 + 1 };
      break;
    case 'orrery':
      if (action === 'rotate') return { ...state, bearing: (state.bearing + 1) % 4 };
      if (action === 'lower') return { ...state, elevation: Math.max(-30, state.elevation - 15) };
      if (action === 'raise') return { ...state, elevation: Math.min(30, state.elevation + 15) };
      break;
  }
  return state;
}

export function districtToolReady(state) {
  switch (state.kind) {
    case 'rail': return state.siding === 'cooling' && state.stopped;
    case 'lines': return state.rope === 'post';
    case 'bell': return state.beat === 3;
    case 'orrery': return state.bearing === 1 && state.elevation === 0;
    default: return false;
  }
}

const action = (key, label, selected, disabled = false) =>
  `<button type="button" data-do="set-control" data-tool="${key}"${selected == null ? '' : ' aria-pressed="' + selected + '"'}${disabled ? ' disabled' : ''}>${label}</button>`;

function instrument(state, name, drawing, reading, controls, finish) {
  return `<div class="lr-field-instrument lr-instrument-${state.kind}"><strong>${name}</strong>
    <div class="lr-tool-display" aria-hidden="true">${drawing}</div><p role="status">${reading}</p>
    <div class="lr-controls">${controls}<button type="button" class="lr-gold" data-do="inspect"${districtToolReady(state) ? '' : ' disabled'}>${finish}</button></div></div>`;
}

export function renderDistrictTool(state) {
  switch (state.kind) {
    case 'rail': {
      const cooling = state.siding === 'cooling';
      const reading = state.stopped ? msg('铁轮在水槽里停死了，车轴上那枚铁环刚好对准安全钩。', 'The wheels stop dead in the water trough, and the axle ring sits right under the safety hook.')
        : cooling ? msg('冷水浇上滚烫的轮缘，白汽呼地腾起半人高。车子还在往前溜，脚边就是踏闸。', 'Cold water hits the hot rims and shoots steam waist-high. The cart is still coasting, and the brake pedal sits right by your boot.')
        : state.siding === 'hopper' ? msg('装料轨直捅进炉口。车越溜越近，轮缘烤得发白。', 'The hopper track runs straight into the firebox. The closer the cart rolls, the brighter the rims glow.')
        : msg('左叉通炉口，右叉穿过冷却水槽。这会儿车轮还烧得通红。', 'One track feeds the furnace and the other dips through a water trough. Right now the wheels glow cherry red.');
      const drawing = `<div class="lr-rail-plan" data-track="${state.siding}" data-stop="${state.stopped}"><i></i><b></b><span></span></div>`;
      return instrument(state, msg('矿车分道闸', 'Ore cart points'), drawing, reading,
        action('hopper', msg('拨向装料口', 'Switch to hopper'), state.siding === 'hopper') +
        action('cooling', msg('拨向冷却槽', 'Switch to trough'), cooling) +
        action('brake', msg('踩下踏闸', 'Set foot brake'), null, !cooling || state.stopped),
        msg('挂好车轴安全钩', 'Hook the axle ring'));
    }
    case 'lines': {
      const { rope } = state;
      const echo = rope === 'post';
      const reading = echo ? msg('绳头在掌心稳稳顶了三下，顿了一息，又轻扯一下。冰底下有人回信了！', 'Three steady tugs hit your palm, a pause, then one light flick. Somebody down under the ice is answering!')
        : rope === 'drift' ? msg('浮雪哗啦往下滑，绳头顺手就抽出来一截，底下是空的。', 'Loose powder slumps down the slope and the rope comes right out in your hand. Nothing on the other end.')
        : rope === 'ice' ? msg('冰壁那头咔嚓脆响了一声，绳子跟着一松，卡在冰缝里了。', 'The ice wall answers with a sharp snap and the line goes slack. Frozen fast into a crack.')
        : msg('三条麻绳从雪坡垂下来。挨个攥在手心里试试，看哪根连着冰底的动静。', 'Three hemp lines disappear into the snow. Grip each one and feel which line carries a tug from underneath.');
      const drawing = `<div class="lr-line-trace" data-echo="${echo}">${(echo ? [3,3,3,1] : rope ? [1] : []).map(n => '<i style="--length:' + n + '"></i>').join('')}</div>`;
      return instrument(state, msg('山口听绳', 'Pass bell lines'), drawing, reading,
        action('drift', msg('牵雪坡绳', 'Tug snowbank line'), rope === 'drift') +
        action('ice', msg('牵冰壁绳', 'Tug ice line'), rope === 'ice') +
        action('post', msg('牵实木桩绳', 'Tug timber line'), echo),
        msg('敲一声木铃报平安', 'Ring once to answer'));
    }
    case 'bell': {
      const { beat } = state;
      const readings = [
        msg('桥头三扇信号窗全黑着。阿铜抬手先指指车道，再指了指吊桥插销。', 'All three signal shutters stay dark. Copper jabs a thumb at the wagon lane, then at the drawbridge pin.'),
        msg('头一响。东岸旗手刷地举起黄旗，领头的车夫赶紧勒住缰绳。', 'First stroke. The east-bank flagger hoists yellow and the lead carter hauls back on his reins.'),
        msg('第二响。西岸跟着举黄旗，最后一辆马车吱呀呀退下了桥板。', 'Second stroke. Yellow goes up on the west bank, and the last wagon backs off the planks.'),
        msg('第三响！绿旗升起，两岸车道全清干净了。现在能拔销放桥。', 'Third stroke! Green flag up, both banks clear. Pull the pin and drop the span.'),
      ];
      const drawing = `<div class="lr-bridge-signals">${['I','II','III'].map((n,i) => '<i data-lit="' + (beat > i) + '">' + n + '</i>').join('')}</div>`;
      return instrument(state, msg('钟楼放桥台', 'Drawbridge signals'), drawing, readings[beat],
        action('ring', msg('拉钟绳', 'Pull bell rope')), msg('拔销放桥', 'Unpin the bridge'));
    }
    case 'orrery': {
      const { bearing, elevation } = state;
      const bearings = [msg('北', 'north'), msg('东', 'east'), msg('南', 'south'), msg('西', 'west')];
      const height = elevation ? msg((elevation > 0 ? '高出' : '低于') + '地平线 ' + Math.abs(elevation) + '°',
        Math.abs(elevation) + '° ' + (elevation > 0 ? 'above' : 'below') + ' the horizon') : msg('齐平地平线', 'level with the horizon');
      const reading = districtToolReady(state)
        ? msg('铜环正对东方地平线。头一束天光穿过两层黄铜槽，在信镜正中聚成刺眼的一点。', 'The meridian faces straight down the eastern horizon. Early light cuts through both brass slots and hits the mirror dead center.')
        : msg('瞄准槽这会儿朝' + bearings[bearing] + '，' + height + '。东边山脊那线天光还压得低低的。', 'Right now the sight points ' + bearings[bearing] + ', ' + height + '. First light is still hugging the eastern skyline.');
      const drawing = `<div class="lr-orbit-sight" data-aligned="${districtToolReady(state)}"><i style="--turn:${bearing * 90}deg"></i><b style="--tilt:${elevation}deg"></b></div>`;
      return instrument(state, msg('黄铜日环', 'Brass meridian'), drawing, reading,
        action('rotate', msg('向右转四分之一圈', 'Turn a quarter clockwise')) +
        action('lower', msg('压低日环', 'Lower ring'), null, elevation === -30) +
        action('raise', msg('抬高日环', 'Raise ring'), null, elevation === 30),
        msg('打开信镜', 'Uncover signal mirror'));
    }
    default: return '';
  }
}
