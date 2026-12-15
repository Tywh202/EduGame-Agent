import { msg } from '../../js/locale.js';
import { renderDistrictTool } from './district-tools.js';

const pick = (i, label, active, extra = '') =>
  `<button type="button" data-do="set-control" data-index="${i}" ${active === null ? '' : 'aria-pressed="'+(active === i)+'"'}>${label}${extra}</button>`;
const commit = (label, ready) => `<button class="lr-gold" type="button" data-do="inspect" ${ready ? '' : 'disabled'}>${label}</button>`;

// The harbor is a signal board, the winch uses a sheet and a ratchet, and the
// archive has a light table. The single persisted event records a completed repair.
export function stationInstrument(view, setting, districtTool) {
  if (districtTool) return renderDistrictTool(districtTool);
  if (!view.campaign_story) return '';
  switch (view.region_index) {
    case 1: {
      const shoals = [msg('西滩', 'West shoal'), msg('中槽', 'Middle channel'), msg('外礁', 'Outer reef')];
      const soundings = ['1.2 m', '2.6 m', '0.9 m'];
      const response = setting === 0 ? msg('西滩水太浅，刚没过半截船底，船开进来准搁浅。领港员抬手捂住灯罩，等你重选。', 'West shoal is far too shallow; she’d scrape bottom halfway in. The pilot covers the lamp and waits for another pick.')
        : setting === 2 ? msg('外礁水面上都露着白尖儿呢，船贴上去就得撞漏。', 'White reef teeth break the water out there. A hull would split wide open.') : '';
      return `<div class="lr-field-instrument lr-buoys"><strong>${msg('领港灯盘', 'Pilot lights')}</strong><div class="lr-controls">
        ${shoals.map((name, i) => pick(i, name, null, '<small>' + soundings[i] + '</small>')).join('')}</div><p role="status">${response}</p></div>`;
    }
    case 3: {
      const taut = setting === 0;
      const response = taut ? msg('迎风索吃上劲了，绞盘齿刚好卡到铁爪底下。', 'The windward line takes the load, and a ratchet tooth lines up right under the pawl.')
        : setting === 1 ? msg('顺风索松垮垮垂在桅杆边上，用不上力。换另一根试试。', 'The leeward sheet hangs limp by the mast. No grip there. Try the other line.')
        : msg('两根帆索一根绷得吱嘎响，另一根正噼啪抽着甲板。', 'One sheet groans tight against its block while the other whips across the planks.');
      return `<div class="lr-field-instrument lr-winch"><p role="status">${response}</p><div class="lr-controls">
        ${pick(0,msg('绞紧迎风索','Haul windward'),setting)}${pick(1,msg('绞紧顺风索','Haul leeward'),setting)}
        ${commit(msg('扣住绞盘铁爪', 'Drop the pawl'), taut)}</div></div>`;
    }
    case 4: {
      const light = setting >= 0 ? setting : 0;
      const glimpses = [
        msg('正面照过去，红印盖满了折角，底下的签名只露着半个竖笔。', 'Under front light the red stamp blots out the corner, leaving only a single stroke of the signature.'),
        msg('灯光从纸背透过来，压在底下的细字全浮出来了：「木铃一响，就是自己人。」落款旁还画着半枚虎符。', 'Backlit from underneath, fine ink shows straight through the paper: “One wooden chime means a friend.” Half a seal sits beside the sign-off.'),
        msg('斜光扫过纸面，只照出一道翻旧了的折痕和粗纸纹。', 'Raking light across the sheet only brings out a worn crease and the rough paper grain.'),
      ];
      return `<div class="lr-field-instrument lr-light-table" data-light="${light}"><p role="status">${glimpses[light]}</p><div class="lr-controls">
        ${[msg('正面照','Front light'),msg('纸背透光','Backlight'),msg('侧面照','Raking light')].map((name,i) => pick(i,name,light)).join('')}</div>
        ${commit(msg('抄下暗号，收起战报', 'Copy the signal and pocket the dispatch'), light === 1)}</div>`;
    }
    default: return '';
  }
}
