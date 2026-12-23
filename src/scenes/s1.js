// 1. Five in the morning: the walk that this whole lamp is for. Then day, and four notes on the pole.
import { S, gsap, h, enter, leave, wait } from './kit.js';
export async function s1(G) {
  const { ui, stage, world, props, audio } = G; benchOff(G); world.setup({ leds: 3, hood: 0 }); world.setTime(29); world.lamp(true, true); audio.night(1);
  const c = stage.camera, t = stage.target, cam = { dx: 0.75, y: 0.55, dz: 3.5, ly: 1.12, lz: -4 }; c.fov = 42; c.updateProjectionMatrix();
  const w = props.walkSu(1.2, -10.5, 30, { onStep: (st) => audio.step(st) }); const follow = () => { const p = props.su.g.position; c.position.set(p.x + cam.dx, cam.y, p.z + cam.dz); t.set(p.x + 0.12, cam.ly, p.z + cam.lz); stage.invalidate(); }; gsap.ticker.add(follow); follow();
  ui.bars(true, 0.01); const st = ui.stamp('5:00 am<small>A lane in December</small>'); await ui.black(false, 2.6);
  gsap.to(cam, { dx: 0.35, y: 0.9, dz: 3.3, ly: 1.7, duration: 9, ease: 'sine.inOut' }); await wait(2600); await ui.speak('a1', { auto: 1700 }); leave(st);
  gsap.to(cam, { dx: -0.55, y: 0.4, dz: 4.4, ly: 2.75, lz: -5, duration: 7, ease: 'power2.inOut' }); await wait(2600); await ui.title({ h: 'The Street Light Council' }, 2300);
  ui.dissolve(1.8); gsap.ticker.remove(follow); w.kill(); props.hide(); ui.bars(false);
  // day: the notes
  world.lamp(false, true); world.setTime(15.5); audio.night(0); stage.cut({ pos: [-0.9, 1.5, -3.6], look: [1.75, 2.5, -10], fov: 46 }); const mv = stage.shot({ ...S.pole, pos: [0.15, 1.6, -6.6] }, 6.5, 'power2.inOut'); await wait(1200); await ui.speak('a2'); await mv; stage.shot(S.pole, 1.2);
  for (let i = 0; i < 4; i++) { const p = props.notes.children[i * 2].getWorldPosition(new stage.target.constructor()); stage.shot({ pos: [p.x - 0.32, p.y + 0.02, p.z + 1.25], look: [p.x, p.y, p.z], fov: 24 }, 1.0, 'power3.inOut'); audio.paper(); await wait(800); const v = await audio.voice(G.A['vo_n' + (i + 1)]); await ui.tap(0, null, v ? v.dur * 1000 + 350 : 2500, true); }
  stage.shot({ pos: [0.2, 1.15, -6.4], look: [1.5, 3.55, -10], fov: 46 }, 1.8); await wait(1700); await ui.speak('a3');   // the notes have left the lower left before the words arrive
}
const benchOff = (G) => { G.props.bench.visible = false; G.props.pcard.visible = false; };
