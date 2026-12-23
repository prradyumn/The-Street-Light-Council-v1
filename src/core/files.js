// Where every asset lives, written out plainly. Paths are relative to index.html. In the packed offline file,
// tools/pack.py puts each file inside the page as window.FILES, and the same path finds it there.
import { LINES } from '../vo/lines.js';
import { bytes } from './bytes.js';
export const file = (path) => (window.FILES && window.FILES[path]) || path;
const set = (dir, names) => Object.fromEntries(names.map((n) => [n.replace(/\.\w+$/, ''), file(dir + n)]));
export const ASSETS = set('src/assets/', ['lane.glb', 'props.glb', 'lane_albedo.webp', 'lane_scale.json', 'leaves.json', 'lm_bare.webp', 'lm_dawn.webp', 'lm_dusk.webp', 'lm_hood.webp', 'lm_house.webp', 'lm_sky.webp', ...LINES.map(([id]) => `vo_${id}.mp3`)]);
export const SKAI = set('src/skai/', [
  'bulb.svg', 'bulb_base.svg', 'bulb_base_glow.svg', 'bulb_glow.svg', 'bulb_key_glow.svg', 'card_gold.svg', 'card_mint.svg', 'cta_bolt.svg', 'cta_disabled.svg', 'cta_dot.svg', 'cta_plate.svg', 'exit_frame.svg', 'exit_symbol.svg',
  'hint_close.svg', 'hint_corner.svg', 'hint_corner_base.svg', 'hint_corner_bulb.svg', 'hint_frame.svg', 'hint_panel.svg', 'hint_wire.svg', 'icon_sound.svg', 'key_frame.svg', 'logo_panel.svg', 'logo_skai.svg', 'logo_space.svg',
  'modal_button.svg', 'modal_corner.svg', 'modal_corner_base.svg', 'modal_corner_bulb.svg', 'modal_frame.svg', 'modal_panel.svg', 'option_badge.svg', 'option_badge_sel.svg', 'option_corner.svg', 'option_corner_sel.svg', 'option_dot.svg', 'option_dot_sel.svg', 'option_radio.svg',
  'panel_large.svg', 'popover_frame.svg', 'popover_mute_disc.svg', 'popover_mute_icon.svg', 'popover_mute_plus.svg', 'popover_replay.svg', 'rail.svg', 'rail_bg.svg', 'rail_bolt.svg', 'timer_frame.svg']);
// Served as separate files, a panel or voice would only be asked for when it is first needed, and arrive late.
// So the SKAI pictures load with the game, and the voices follow quietly, one by one, in story order.
const held = [];
export const loadSkai = () => Promise.all(Object.values(SKAI).map((u) => new Promise((r) => { const i = new Image(); i.onload = r; i.onerror = () => { console.error('MISSING', u); r(); }; i.src = u; held.push(i); })));
export async function loadVoices() { if (window.FILES) return; for (const [id] of LINES) await bytes(ASSETS['vo_' + id]).catch(() => {}); }
