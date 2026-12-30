import { AmbientLight, Bone, CircleGeometry, Color, DirectionalLight, Matrix4, Mesh, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera, PMREMGenerator, Scene, Skeleton, SkinnedMesh, SRGBColorSpace, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { readBody } from './body.mjs';
import { equip } from './gear.mjs';
import { EXTRA } from './extra.mjs';
import { GYM } from './gym.mjs';
import { MORE } from './more.mjs';
import { HEADS, MOVES, ORDER } from './moves.mjs';
const ALL = { ...MOVES, ...GYM, ...MORE, ...EXTRA }, rgb = (h) => new Color(h).toArray();
const COLOURS = { skin: rgb('#b9bdc3'), main: rgb('#ff5a14'), also: rgb('#f7b08a') };
// the sculpted figure travels compressed (0.8 MB instead of 2.6)
let figure;
const open = async (answer) => { if (!answer.ok) throw new Error('body.dat'); figure = readBody(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); };

// One hidden 3D canvas draws every exercise in turn: a phone allows only a few of them.
const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.shadowMap.enabled = true; renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = NeutralToneMapping;
const pm = new PMREMGenerator(renderer), room = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
// vertex colours are kept as square roots, which keeps the pale tones exact in one byte
const skin = new MeshStandardMaterial({ vertexColors: true, roughness: 0.56 }); skin.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb;'); };

// The coach's name is drawn into the picture itself, so screenshots and recordings keep it.
function sign(pen, w, h, q) {
  pen.save(); pen.globalAlpha = 0.5; pen.fillStyle = '#fff'; pen.font = `600 ${13 * q}px Manrope, Arial, sans-serif`; pen.direction = 'ltr'; pen.textAlign = 'right'; pen.textBaseline = 'alphabetic';
  pen.fillText('Coach Rabii', w - 14 * q, h - 14 * q); pen.restore();
}

function make({ id, view, main, also }, canvas) {
  const move = ALL[id], scene = new Scene(), camera = new PerspectiveCamera(30, 1, 0.1, 30), pen = canvas.getContext('2d');
  scene.environment = room; scene.environmentIntensity = 0.32;
  const key = new DirectionalLight('#fff4ea', 2.3); key.position.set(2.2, 3.9, 2.4); if (Math.abs(view.angle - 180) < 90) key.position.z = -2.4; key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.normalBias = 0.012; Object.assign(key.shadow.camera, { left: -1.9, right: 1.9, top: 2.2, bottom: -1.9, near: 0.5, far: 10 });
  const rim = new DirectionalLight('#cfe0ff', 1.5); rim.position.set(-2.5, 2.6, -key.position.z); scene.add(key, rim, new AmbientLight('#ffffff', 0.12));
  const floor = new Mesh(new CircleGeometry(view.floor ?? 1.3, 72), new MeshStandardMaterial({ color: '#3d4047', roughness: 1, envMapIntensity: 0.4 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.004, view.floorZ ?? 0); floor.receiveShadow = true; scene.add(floor);
  const bones = ORDER.map(() => new Bone()), mesh = new SkinnedMesh(figure.geometry(main, also, COLOURS), skin); mesh.add(...bones); mesh.bind(new Skeleton(bones, ORDER.map((n) => new Matrix4().makeTranslation(HEADS[n].clone().negate()))), new Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  const gear = equip(id, scene), controls = new OrbitControls(camera, canvas); Object.assign(controls, { enablePan: false, enableZoom: false, enableDamping: true, minPolarAngle: 0.8, maxPolarAngle: 1.54 }); canvas.style.touchAction = 'pan-y'; controls.target.set(...view.look);
  const look = (angle, high = view.high) => { const a = (angle * Math.PI) / 180, h = (high * Math.PI) / 180, [x, y, z] = view.look; camera.position.set(x + Math.sin(a) * Math.cos(h) * view.dist, y + Math.sin(h) * view.dist, z + Math.cos(a) * Math.cos(h) * view.dist); controls.update(); };
  look(view.angle);
  return { look, drop() { controls.dispose(); key.shadow.map?.dispose(); mesh.skeleton.dispose(); figure.free(mesh.geometry); scene.traverse((m) => { if (m.isMesh && m !== mesh && m.geometry.type !== 'CylinderGeometry') m.geometry.dispose(); }); floor.material.dispose(); }, focus([x, y, z, dist]) { view = { ...view, look: [x, y, z], dist }; controls.target.set(x, y, z); }, draw(t) {
    const r = move.pose(t); ORDER.forEach((n, i) => { bones[i].position.copy(r.o[n].p); bones[i].quaternion.copy(r.o[n].q); }); gear(r); controls.update();
    const q = Math.min(devicePixelRatio, sharp), w = Math.round(canvas.clientWidth * q), h = Math.round(canvas.clientHeight * q); if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.render(scene, camera); pen.clearRect(0, 0, w, h); pen.drawImage(renderer.domElement, 0, 0); sign(pen, w, h, w / canvas.clientWidth);
  } };
}

const KEEP = 9;
let sharp = 2, slow = 0, frames = 0;
/** A phone that cannot follow gets slightly less sharp pictures instead of a jerky page. */
function adapt(ms) { if (ms > 250) return; frames++; if (ms > 38) slow++; if (frames < 45) return; if (slow > 25 && sharp > 1) sharp -= 0.5; frames = slow = 0; }
/** Draws the cards that are on screen, for as long as the page is open. */
export async function run(cards, body) {
  await open(await body);
  let last = 0;
  renderer.setAnimationLoop((now) => {
    adapt(now - last); const dt = Math.min(0.1, (now - last) / 1000); last = now; let made = false;
    for (const c of cards) {
      if (!c.near) continue; if (!c.made) { if (made) continue; made = true; c.made = make(c, c.canvas); c.made.look(c.angle); }
      const seconds = ALL[c.id].seconds; if (c.time === null) c.time = seconds * 0.4; if (c.playing) c.time += dt * c.speed;
      const ready = c.el.classList.contains('ready'); c.seen = now;
      // the next card is prepared before it shows; then only what is on screen and moving is drawn
      if (ready && !c.shown) continue; if (c.turned) { c.made.look(c.angle); c.turned = false; c.still = 0; }
      if (c.playing || c.held) c.still = 0; if (ready && c.still > 40 && c.width === c.canvas.clientWidth) continue;
      c.still = (c.still ?? 0) + 1; c.width = c.canvas.clientWidth; c.made.draw((c.time / seconds) % 1); c.el.classList.add('ready');
    }
    // far more exercises than a phone can hold: the ones out of sight give their memory back
    const ready = cards.filter((c) => c.made); if (ready.length > KEEP) { const far = ready.filter((c) => !c.near).sort((a, b) => a.seen - b.seen)[0]; if (far) { far.made.drop(); far.made = null; far.still = 0; far.canvas.width = far.canvas.height = 1; far.el.classList.remove('ready'); } }
  });
}
