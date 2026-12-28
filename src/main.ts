import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';

type ViewKey = 'overview' | 'wiring' | 'repairs' | 'solar' | 'installations' | 'contact' | 'lighting' | 'bedroom' | 'kitchen' | 'bathroom' | 'utility';
type Circuit = { name: string; color: number; intensity: number; range: number; on: boolean; lights: THREE.PointLight[]; meshes: THREE.Mesh[] };
type View = { eyebrow: string; title: string; copy: string; position: [number, number, number]; target: [number, number, number] };
const WA = 'https://wa.me/message/GNX3YLT63S6TA1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const views: Record<ViewKey, View> = {
  overview: { eyebrow: 'WELCOME TO CHOKYBOI', title: 'Power, done\nproperly.', copy: 'Electrical work carried out with care, clear communication and a clean finish. Explore the room and test the lighting circuits.', position: [0, 3.35, 8], target: [0, 2.3, -2] },
  wiring: { eyebrow: '01 / WIRING', title: 'A safer setup\nstarts here.', copy: 'House wiring and rewiring, planned to suit your space and installed with attention to the details you can’t see.', position: [-2.5, 3.1, 3.4], target: [0, 2.5, -5] },
  repairs: { eyebrow: '02 / FAULTS & REPAIRS', title: 'Let’s find the\nsource of it.', copy: 'Fault finding and electrical repairs for homes. Share what’s happening and we’ll talk through the next step.', position: [4.4, 2.6, 2.4], target: [7.7, 1.8, 0] },
  solar: { eyebrow: '03 / BACKUP POWER', title: 'Keep essential\npower close.', copy: 'Inverter and solar installation, with a setup suited to your power needs and the way you use your home.', position: [1.8, 2.8, 2.6], target: [0, 2, -5.6] },
  installations: { eyebrow: '04 / INSTALLATIONS', title: 'The finishing\ntouches matter.', copy: 'Lighting, sockets, switches, AC and water heater connections, generator changeover, prepaid meters and DB boards.', position: [-1.5, 3.2, 3], target: [-5, 1.3, 2] },
  contact: { eyebrow: 'GET IN TOUCH', title: 'Let’s get your\nproject moving.', copy: 'Fully active 24/7. Send a message to discuss your electrical work or arrange a site visit.', position: [0, 3, 8], target: [0, 2.1, -2] },
  lighting: { eyebrow: 'LIGHTING DESIGN', title: 'Every layer has\na purpose.', copy: 'Explore the chandelier, cove, wall accents, pendant and step lights. Turn every circuit off to see the room settle into night.', position: [0, 3.1, 7.1], target: [0, 4.9, 0] },
  bedroom: { eyebrow: '02 / PRIVATE SUITE', title: 'Rest, with every detail\nin its place.', copy: 'Explore bedside switching, layered ceiling light, reading lamps, socket placement and the dedicated electrical points behind a comfortable bedroom.', position: [18, 3.45, 9.8], target: [18, 2.25, -.35] },
  kitchen: { eyebrow: '03 / WORKING KITCHEN', title: 'Power for the heart\nof the home.', copy: 'See task lighting, appliance points, dedicated kitchen circuits, extractor connections and practical power planning around the worktop.', position: [-18, 3.25, 8], target: [-18, 2.2, -1] },
  bathroom: { eyebrow: '04 / BATHROOM', title: 'Light, comfort\nand protection.', copy: 'Discover mirror lighting, ventilation, shower-zone lighting and the importance of suitable electrical protection in wet areas.', position: [0, 3.25, -10], target: [0, 2.2, -19] },
  utility: { eyebrow: '05 / POWER ROOM', title: 'The systems behind\nevery switch.', copy: 'Explore a custom-modelled distribution board, protective devices, inverter, battery storage and backup-power connections.', position: [18, 3.25, -10], target: [18, 2.2, -19] },
};

const host = document.querySelector<HTMLDivElement>('#scene');
const content = document.querySelector<HTMLDivElement>('#content');
const switchRoot = document.querySelector<HTMLDivElement>('#switches');
const hotspotsRoot = document.querySelector<HTMLDivElement>('#hotspots');
if (!host || !content || !switchRoot || !hotspotsRoot) throw new Error('Portfolio layout is incomplete.');

const scene = new THREE.Scene();
const daySkyColor = new THREE.Color('#c2c7d0'); const nightSkyColor = new THREE.Color('#09111d'); const currentSkyColor = daySkyColor.clone();
scene.background = new THREE.Color('#07101f');
scene.fog = new THREE.Fog('#07101f', 20, 42);
const camera = new THREE.PerspectiveCamera(50, 1, .1, 70);
const isMobile = window.matchMedia('(max-width: 760px)').matches;
const renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.12 : 1.4));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.16;
renderer.shadowMap.enabled = false;
renderer.domElement.setAttribute('aria-label', 'Interactive 3D house. Click the building to enter, then drag to explore rooms and operate the lighting controls.');
host.prepend(renderer.domElement);

const mat = (color: THREE.ColorRepresentation, roughness = .62, metalness = 0, options: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...options });
const cream = mat('#e9e4d8', .48), wallMat = mat('#ddd8cf', .78), charcoal = mat('#20232a', .42, .44), walnut = mat('#79543e', .42), fabric = mat('#596676', .92), fabricLight = mat('#aeb2b6', .92), metal = mat('#c0c5c8', .24, .82), brass = mat('#d6a968', .3, .72), glass = mat('#b9d8de', .12, .14, { transparent: true, opacity: .27 });
const circuitMap = new Map<string, Circuit>();
function circuit(name: string, color: number, intensity: number, range: number): Circuit { const value = { name, color, intensity, range, on: true, lights: [], meshes: [] }; circuitMap.set(name, value); return value; }
function box(w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, shadows = true): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); mesh.castShadow = shadows; mesh.receiveShadow = false; scene.add(mesh); return mesh;
}
function rounded(w: number, h: number, d: number, radius: number, material: THREE.Material, x: number, y: number, z: number, segments = 4): THREE.Mesh {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, Math.min(segments, 4), radius), material); mesh.position.set(x, y, z); mesh.castShadow = false; mesh.receiveShadow = false; scene.add(mesh); return mesh;
}
function tube(points: [number, number, number][], radius: number, material: THREE.Material, parent: THREE.Object3D = scene): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, points.length * 8), radius, 6, false), material); mesh.castShadow = false; mesh.receiveShadow = false; parent.add(mesh); return mesh;
}
function point(c: Circuit, x: number, y: number, z: number): void { const l = new THREE.PointLight(c.color, c.intensity, c.range, 1.5); l.position.set(x, y, z); l.castShadow = false; scene.add(l); c.lights.push(l); }

const ambientLight = new THREE.HemisphereLight('#f5f2ff', '#75604d', 1.08); scene.add(ambientLight);
const keyLight = new THREE.DirectionalLight('#fff1d8', 2.4); keyLight.position.set(-4, 9, 7); keyLight.castShadow = false; scene.add(keyLight);
const moonLight = new THREE.DirectionalLight('#9aa9db', 0); moonLight.position.set(-7, 7, -8); scene.add(moonLight);
const cove = circuit('Cove', 0xffd39e, .92, 9), accents = circuit('Wall accents', 0xffb768, .72, 5.5), pendant = circuit('Pendant', 0xffe7c4, .9, 6.2), media = circuit('Media wall', 0xffb06f, .4, 3.6), chandelier = circuit('Chandelier', 0xffe9c9, 1.05, 7.5), sconces = circuit('Sconces', 0xffc58c, .62, 4.8), steps = circuit('Step lights', 0xffbd79, .38, 3.8), floorLampCircuit = circuit('Floor lamp', 0xffd39e, .58, 4.7);
point(cove, -4.5, 5.8, 0); point(cove, 4.5, 5.8, 0); point(accents, -2.3, 2.8, -5.25); point(accents, 2.3, 2.8, -5.25); point(pendant, -5, 2.7, 2); point(media, 0, 2.05, -5.1); point(chandelier, 0, 4.95, .1); point(chandelier, .65, 5.05, .1); point(sconces, -2.85, 3.05, -5.1); point(sconces, 2.85, 3.05, -5.1); point(steps, -3.7, .8, -2.6); point(floorLampCircuit, 3.7, 2.4, 2.55);

// Architectural shell, feature wall and glass mezzanine.
box(16, .24, 14, mat('#b8b9bf', .3), 0, -.14, 0); box(16, 6.4, .2, wallMat, 0, 3.1, -6); box(.2, 6.4, 14, wallMat, -8, 3.1, 0); box(.2, 6.4, 14, wallMat, 8, 3.1, 0); box(16, .18, 14, mat('#d7d4cf'), 0, 6.42, 0, false);
box(6.1, 5.5, .2, walnut, 0, 2.95, -5.82); box(4.45, 5.16, .11, mat('#e4dfd6', .26, .08), 0, 2.95, -5.66);
// Finished distribution board plus an installed inverter and battery bank on the service wall.
rounded(.17, 1.72, 1.2, .07, mat('#f0eee8', .35), 7.84, 1.78, 0, 5); rounded(.025, 1.42, .92, .025, mat('#242b31', .25), 7.735, 1.78, 0, 3); for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) { const breaker = rounded(.06, .2, .105, .015, mat('#56616a', .42), 7.71, 1.27 + row * .42, -.31 + col * .155, 2); breaker.castShadow = false; }
rounded(.23, 1.18, .86, .08, mat('#eeeae1', .32), 7.83, 2.08, -2.15, 5); rounded(.025, .4, .29, .012, mat('#252c31', .2), 7.695, 2.2, -2.15, 3); rounded(.035, .065, .07, .015, mat('#80c78c', .3, 0, { emissive: '#38a94d', emissiveIntensity: .7 }), 7.66, 2.47, -2.15, 3); for (const z of [-2.59, -1.71]) { rounded(.52, .64, .54, .055, mat('#343a3d', .42), 7.79, .44, z, 4); rounded(.012, .34, .025, .008, mat('#80c78c', .3, 0, { emissive: '#38a94d', emissiveIntensity: .4 }), 7.513, .46, z, 2); }
for (const x of [-2.3, 2.3]) { const trim = box(.035, 5.1, .035, brass, x, 2.95, -5.56, false); circuitMap.get('Wall accents')?.meshes.push(trim); }
for (const side of [-1, 1]) { box(2.25, .34, 10, cream, side * 6.78, 3.58, -.55); const panel = box(.055, .91, 10, glass, side * 5.66, 4.18, -.55); panel.castShadow = false; tube([[side * 5.68, 3.44, 4.5], [side * 5.3, 3.44, 1], [side * 5.55, 3.44, -2.2], [side * 3.5, 3.44, -5.35]], .035, mat('#d7aa71', .25, .6)); }
const covePoints: [number, number, number][] = [[-5, 6.18, -3.1], [0, 6.18, -4.5], [5, 6.18, -3.1], [4.1, 6.18, 3], [0, 6.18, 4.1], [-4.6, 6.18, 3], [-5, 6.18, -3.1]]; const coveStrip = tube(covePoints, .045, mat('#ffcf97', .25, .2, { emissive: '#b96728', emissiveIntensity: .55 })); circuitMap.get('Cove')?.meshes.push(coveStrip);
// A full-height window gives the all-off state a believable night view.
function cityTexture(night: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512; const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas texture could not be created.');
  const sky = ctx.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, night ? '#10182a' : '#80a9c8'); sky.addColorStop(.68, night ? '#25334c' : '#d8cbb5'); sky.addColorStop(1, night ? '#39404b' : '#aaa9a2'); ctx.fillStyle = sky; ctx.fillRect(0, 0, 1024, 512);
  if (night) { ctx.fillStyle = '#f2e5c7'; ctx.beginPath(); ctx.arc(780, 92, 31, 0, Math.PI * 2); ctx.fill(); for (let i = 0; i < 52; i++) { ctx.fillStyle = `rgba(242,237,218,${.24 + (i % 3) * .18})`; ctx.fillRect((i * 173) % 1000, (i * 71) % 210, 2, 2); } }
  for (let x = -4; x < 1040; x += 72) { const height = 130 + ((x * 31 + 4096) % 190); const top = 490 - height; ctx.fillStyle = night ? '#151e2d' : '#7d8788'; ctx.fillRect(x, top, 62, height); ctx.fillStyle = night ? '#efbd73' : '#e9dfc9'; for (let y = top + 15; y < 485; y += 22) for (let wx = x + 9; wx < x + 56; wx += 16) { const lit = (Math.floor(x + y + wx) % (night ? 4 : 7)) !== 0; if (lit) { ctx.globalAlpha = night ? .7 : .22; ctx.fillRect(wx, y, 6, 9); } } }
  ctx.globalAlpha = 1; const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}
const dayWindowMaterial = new THREE.MeshBasicMaterial({ map: cityTexture(false), transparent: true, depthWrite: false, side: THREE.DoubleSide });
const nightWindowMaterial = new THREE.MeshBasicMaterial({ map: cityTexture(true), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
const dayWindow = new THREE.Mesh(new THREE.PlaneGeometry(5.55, 3.12), dayWindowMaterial); dayWindow.position.set(-7.84, 3.12, 0); dayWindow.rotation.y = Math.PI / 2; dayWindow.renderOrder = 1; scene.add(dayWindow);
const nightWindow = new THREE.Mesh(new THREE.PlaneGeometry(5.55, 3.12), nightWindowMaterial); nightWindow.position.set(-7.82, 3.12, 0); nightWindow.rotation.y = Math.PI / 2; nightWindow.renderOrder = 2; scene.add(nightWindow);
const windowFrameMaterial = mat('#564c42', .36, .25); for (const y of [1.53, 4.71]) box(.11, .09, 5.68, windowFrameMaterial, -7.78, y, 0); for (const z of [-2.84, 0, 2.84]) box(.11, 3.18, .09, windowFrameMaterial, -7.78, 3.12, z);
// Layered crystal chandelier: brass canopy, three rings, candle bulbs and hanging prisms.
const chandelierMetal = mat('#bd965c', .22, .78), chandelierBulb = mat('#fff0d5', .16, .06, { emissive: '#ffcf82', emissiveIntensity: .88 });
const canopy = new THREE.Mesh(new THREE.CylinderGeometry(.28, .34, .09, 32), chandelierMetal); canopy.position.set(0, 6.26, 0); scene.add(canopy); tube([[0, 6.21, 0], [0, 5.65, 0]], .025, chandelierMetal);
const chandelierCore = new THREE.Mesh(new THREE.CylinderGeometry(.08, .13, .68, 16), chandelierMetal); chandelierCore.position.set(0, 5.25, 0); scene.add(chandelierCore);
for (const [radius, y, count] of [[1.28, 5.2, 16], [.96, 4.9, 14], [.62, 4.62, 10]] as [number, number, number][]) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .028, 8, 64), chandelierMetal); ring.position.set(0, y, 0); ring.rotation.x = Math.PI / 2; scene.add(ring); chandelier.meshes.push(ring);
  for (let i = 0; i < count; i++) { const a = (i / count) * Math.PI * 2; const x = Math.cos(a) * radius, z = Math.sin(a) * radius; const crystalY = y - .28 - (i % 3) * .08; tube([[x, y - .03, z], [x, crystalY, z]], .006, chandelierMetal); const prism = new THREE.Mesh(new THREE.OctahedronGeometry(.07 + (i % 3) * .012), mat('#c4d5dc', .13, .14, { transparent: true, opacity: .82, emissive: '#ffe0aa', emissiveIntensity: .22 })); prism.position.set(x, crystalY - .08, z); prism.scale.y = 1.65; scene.add(prism); chandelier.meshes.push(prism); }
}
for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = Math.cos(a) * .91, z = Math.sin(a) * .91; tube([[0, 5.31, 0], [x * .55, 5.37, z * .55], [x, 5.4, z]], .018, chandelierMetal); const cup = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, .11, 12), chandelierMetal); cup.position.set(x, 5.42, z); scene.add(cup); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.085, 16, 12), chandelierBulb); bulb.position.set(x, 5.52, z); scene.add(bulb); chandelier.meshes.push(bulb); }
// Sculpted wall sconces, warm stair nosing and a soft-shade floor lamp complete the lighting plan.
for (const x of [-2.82, 2.82]) { const backplate = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .055, 24), chandelierMetal); backplate.position.set(x, 3.02, -5.48); backplate.rotation.x = Math.PI / 2; scene.add(backplate); const stem = new THREE.Mesh(new THREE.CylinderGeometry(.018, .025, .34, 12), chandelierMetal); stem.position.set(x, 3.02, -5.31); stem.rotation.x = Math.PI / 2; scene.add(stem); const shade = new THREE.Mesh(new THREE.ConeGeometry(.14, .24, 24, 1, true), mat('#f0dfc7', .24, .04, { emissive: '#ffbc78', emissiveIntensity: .75, side: THREE.DoubleSide })); shade.position.set(x, 3.14, -5.18); shade.rotation.x = Math.PI; scene.add(shade); sconces.meshes.push(shade); }
// Floating timber staircase: individually modelled cantilever treads, concealed steel spine and glass balustrade.
const stairTimber = mat('#8b5d3c', .34, .16), stairUnder = mat('#292d32', .3, .72), stairGlass = new THREE.MeshPhysicalMaterial({ color: '#cce5ee', metalness: .08, roughness: .08, transmission: .72, transparent: true, opacity: .34, thickness: .12, ior: 1.46, side: THREE.DoubleSide }), stairEdge = mat('#c4a06a', .24, .76), stairGlowMat = mat('#ffe5bb', .2, .03, { emissive: '#ffb25e', emissiveIntensity: .78 });
const stairSteps: THREE.Vector3[] = [];
for (let i = 0; i < 11; i++) {
  const x = -3.4 - i * .2, y = .16 + i * .25, z = -3.2 - Math.sin(i / 8) * 1.2;
  const tread = rounded(.94, .16, .49, .035, stairTimber, x, y, z, 3);
  tread.castShadow = true; tread.receiveShadow = true; stairSteps.push(new THREE.Vector3(x, y + .08, z));
  const nosing = rounded(.91, .018, .035, .009, stairEdge, x, y + .073, z + .235, 2);
  const underside = rounded(.72, .035, .36, .018, stairUnder, x, y - .095, z, 2);
  const glow = rounded(.72, .018, .018, .008, stairGlowMat, x, y + .035, z + .253, 2);
  for (const mesh of [tread,nosing,underside,glow]) { mesh.castShadow = true; mesh.receiveShadow = true; }
  steps.meshes.push(glow);
}
// A sculpted central steel stringer carries the floating treads.
tube([[-3.25,.13,-3.05],[-4.25,1.35,-3.75],[-5.45,2.72,-4.48]], .105, stairUnder);
// Glass panels are individual architectural panes with slim brass shoe channels.
for (const side of [-1,1]) {
  const points: [number,number,number][] = stairSteps.map(p=>[p.x+side*.49,p.y+.52,p.z] as [number,number,number]);
  const paneGeo = new THREE.BufferGeometry();
  const verts:number[]=[];
  for(let i=0;i<points.length-1;i++){
    const a=new THREE.Vector3(...points[i]), b=new THREE.Vector3(...points[i+1]);
    const up=new THREE.Vector3(0,.78,0), v=[a,b,b.clone().add(up),a.clone().add(up)];
    verts.push(v[0].x,v[0].y,v[0].z,v[1].x,v[1].y,v[1].z,v[2].x,v[2].y,v[2].z,v[0].x,v[0].y,v[0].z,v[2].x,v[2].y,v[2].z,v[3].x,v[3].y,v[3].z);
  }
  paneGeo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3)); paneGeo.computeVertexNormals();
  const pane=new THREE.Mesh(paneGeo,stairGlass); pane.castShadow=false; pane.receiveShadow=true; scene.add(pane);
  const shoe=tube(points,.035,stairEdge); scene.add(shoe);
  const railPoints: [number,number,number][] = points.map(p=>[p[0],p[1]+.79,p[2]]);
  const handrail=tube(railPoints,.052,stairEdge); scene.add(handrail);
  for(let i=0;i<points.length;i+=2){const p=points[i]; const clamp=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.08,12),stairEdge); clamp.position.set(p[0],p[1]+.08,p[2]); scene.add(clamp);}
}
const lampX = 3.9, lampZ = 2.75; const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(.28, .33, .06, 24), chandelierMetal); lampBase.position.set(lampX, .05, lampZ); scene.add(lampBase); const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, 2.05, 12), chandelierMetal); lampStem.position.set(lampX, 1.08, lampZ); scene.add(lampStem); const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(.37, .24, .45, 32, 1, true), mat('#e8ddcb', .34, 0, { emissive: '#ffd18d', emissiveIntensity: .5, side: THREE.DoubleSide })); lampShade.position.set(lampX, 2.15, lampZ); scene.add(lampShade); floorLampCircuit.meshes.push(lampShade);


// One television only: a single flush display plane with its own broadcast-style picture.
const tvFrame = rounded(3.64, 2.1, .13, .09, charcoal, 0, 2.55, -5.49, 6); tvFrame.castShadow = true;
const tvScreen = rounded(3.44, 1.9, .022, .055, mat('#080d16', .18), 0, 2.55, -5.405, 5); tvScreen.castShadow = false;
// Draw the programme directly onto a canvas. This avoids using an interior photograph
// as screen content (which can create the visual illusion of a television inside a TV).
const tvCanvas = document.createElement('canvas'); tvCanvas.width = 1280; tvCanvas.height = 720;
const tvCtx = tvCanvas.getContext('2d');
if (!tvCtx) throw new Error('TV display could not be created.');
const tvSky = tvCtx.createLinearGradient(0, 0, 0, 720);
tvSky.addColorStop(0, '#07172c'); tvSky.addColorStop(.48, '#17607a'); tvSky.addColorStop(1, '#f0a66b');
tvCtx.fillStyle = tvSky; tvCtx.fillRect(0, 0, 1280, 720);
const sunGlow = tvCtx.createRadialGradient(850, 330, 12, 850, 330, 360);
sunGlow.addColorStop(0, 'rgba(255,224,169,.95)'); sunGlow.addColorStop(1, 'rgba(255,190,120,0)');
tvCtx.fillStyle = sunGlow; tvCtx.fillRect(420, 0, 860, 720);
tvCtx.fillStyle = '#102b42'; tvCtx.beginPath(); tvCtx.moveTo(0, 510); tvCtx.lineTo(190, 330); tvCtx.lineTo(370, 475); tvCtx.lineTo(590, 270); tvCtx.lineTo(850, 500); tvCtx.lineTo(1050, 350); tvCtx.lineTo(1280, 485); tvCtx.lineTo(1280, 720); tvCtx.lineTo(0, 720); tvCtx.closePath(); tvCtx.fill();
tvCtx.fillStyle = '#0a2438'; tvCtx.beginPath(); tvCtx.moveTo(0, 590); tvCtx.quadraticCurveTo(340, 520, 650, 610); tvCtx.quadraticCurveTo(970, 690, 1280, 565); tvCtx.lineTo(1280, 720); tvCtx.lineTo(0, 720); tvCtx.closePath(); tvCtx.fill();
const tvWater = tvCtx.createLinearGradient(0, 570, 0, 720); tvWater.addColorStop(0, 'rgba(66,155,171,.65)'); tvWater.addColorStop(1, 'rgba(5,24,42,.95)');
tvCtx.fillStyle = tvWater; tvCtx.fillRect(0, 570, 1280, 150);
tvCtx.globalAlpha = .42; tvCtx.strokeStyle = '#d8e8e8'; tvCtx.lineWidth = 3;
for (let y = 610; y < 700; y += 17) { tvCtx.beginPath(); tvCtx.moveTo(510 + (y % 31), y); tvCtx.lineTo(1190, y); tvCtx.stroke(); }
tvCtx.globalAlpha = 1;
tvCtx.fillStyle = 'rgba(4,15,27,.55)'; tvCtx.fillRect(48, 48, 250, 54);
tvCtx.fillStyle = '#fff'; tvCtx.font = '600 25px Arial, sans-serif'; tvCtx.fillText('LIVE  ·  HOME CINEMA', 68, 83);
tvCtx.fillStyle = '#f5c77e'; tvCtx.beginPath(); tvCtx.arc(1178, 77, 9, 0, Math.PI * 2); tvCtx.fill();
const screenTexture = new THREE.CanvasTexture(tvCanvas); screenTexture.colorSpace = THREE.SRGBColorSpace; screenTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
const screenMaterial = new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false }); const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.36, 1.89), screenMaterial); screen.position.set(0, 2.55, -5.388); scene.add(screen); media.meshes.push(screen);
box(3.45, .025, .045, brass, 0, 1.56, -5.365, false); rounded(2.25, .16, .13, .06, charcoal, 0, 1.19, -5.29, 5);
for (let i = -13; i <= 13; i++) { const hole = new THREE.Mesh(new THREE.CircleGeometry(.012, 8), metal); hole.position.set(i * .075, 1.19, -5.218); scene.add(hole); }
// Blue status light confirms the television is powered on.
const led = new THREE.Mesh(new THREE.SphereGeometry(.018, 12, 8), new THREE.MeshBasicMaterial({ color: '#55d7ff' })); led.position.set(1.61, 1.62, -5.34); scene.add(led);
box(4.8, .32, .58, mat('#e4dfd4', .24, .08), 0, .38, -5.25);
for (const x of [-2.35, 2.35]) { box(.55, .04, .28, brass, x, 1.08, -5.5, false); for (let y = 1.45; y < 5.25; y += .87) box(.56, .045, .33, walnut, x, y, -5.5); }

// Contemporary lounge seating: sculpted rounded upholstery, soft piping, tailored seams, brass feet.
function chair(cx: number, cz: number, angle: number, tone: THREE.Material, scale = 1): void {
  const group = new THREE.Group(); group.position.set(cx, 0, cz); group.rotation.y = angle; group.scale.setScalar(scale); scene.add(group);
  const seat = new THREE.Mesh(new RoundedBoxGeometry(1.12, .23, .96, 7, .17), tone); seat.position.set(0, .67, 0); seat.castShadow = true; seat.receiveShadow = true; group.add(seat);
  const cushion = new THREE.Mesh(new RoundedBoxGeometry(.9, .16, .75, 7, .15), mat('#b9bec1', .96)); cushion.position.set(0, .81, -.035); cushion.castShadow = true; group.add(cushion);
  const back = new THREE.Mesh(new RoundedBoxGeometry(1.04, .98, .24, 8, .22), tone); back.position.set(0, 1.18, -.43); back.rotation.x = -.12; back.castShadow = true; group.add(back);
  const inner = new THREE.Mesh(new RoundedBoxGeometry(.84, .74, .025, 7, .17), mat('#747f89', .98)); inner.position.set(0, 1.2, -.295); inner.rotation.x = -.12; group.add(inner);
  for (const s of [-1, 1]) { const arm = new THREE.Mesh(new RoundedBoxGeometry(.23, .45, .88, 6, .1), tone); arm.position.set(s * .46, .88, .02); arm.rotation.x = -.035; arm.castShadow = true; group.add(arm); for (const z of [-.3, .3]) { const metalLeg = new THREE.Mesh(new THREE.CylinderGeometry(.026, .04, .48, 12), metal); metalLeg.position.set(s * .37, .28, z); metalLeg.rotation.z = s * -.12; metalLeg.castShadow = true; group.add(metalLeg); } }
  const pipingMaterial = new THREE.MeshBasicMaterial({ color: '#d3b386' });
  const seam = new THREE.Mesh(new THREE.TorusGeometry(.17, .009, 6, 24), pipingMaterial); seam.scale.set(1.5, 1.2, 1); seam.position.set(0, .81, .36); group.add(seam);
  for (const [x, z, r] of [[-.34, .33, -.18], [.34, .33, .18], [-.34, -.33, .18], [.34, -.33, -.18]] as [number, number, number][]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, .4, 16), metal); f.position.set(x, .27, z); f.rotation.z = r; f.castShadow = true; group.add(f); const tip = new THREE.Mesh(new THREE.CylinderGeometry(.052, .048, .05, 14), brass); tip.position.set(x, .075, z); group.add(tip); }
}
chair(-5.2, -.1, Math.PI / 2, fabric, .92); chair(-4.85, 2.35, Math.PI / 2, fabricLight, .88); chair(4.7, 2, -Math.PI / 2, fabric, .95);
// Long low sofa with independently sculpted back and seat cushions.
rounded(4.65, .43, 1.13, .14, fabric, .2, .39, 3.2, 6); rounded(4.62, .62, .29, .13, fabric, .2, .83, 3.73, 6); rounded(1.18, .44, 1.95, .14, fabric, 2.9, .4, 1.65, 6);
for (const x of [-1.45, -.36, .73, 1.82]) rounded(.99, .19, .83, .12, fabricLight, x, .72, 3.17, 5);
rounded(.76, .52, .18, .12, mat('#c4a685'), -1.35, .94, 3.44, 5).rotation.z = .16; rounded(.76, .52, .18, .12, mat('#a7b0b4'), .04, .94, 3.44, 5).rotation.z = -.16;
rounded(2.16, .17, 1.3, .065, mat('#ded9d0', .25, .08), .1, .58, .65, 5); for (const x of [-.7, .9]) { const support = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .37, 12), brass); support.position.set(x, .34, .65); scene.add(support); }

// Dining nook and modern ring pendant.
box(1.85, .12, 2.6, mat('#dedbd4', .24), -5, .94, 2); const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(.34, .47, .82, 32), charcoal); tableBase.position.set(-5, .47, 2); scene.add(tableBase);
const pendantRing = new THREE.Mesh(new THREE.TorusGeometry(.45, .045, 12, 64), mat('#fff0d8', .2, .1, { emissive: '#e4a657', emissiveIntensity: .4 })); pendantRing.position.set(-5, 2.92, 2); pendantRing.rotation.x = Math.PI / 2; scene.add(pendantRing); circuitMap.get('Pendant')?.meshes.push(pendantRing); tube([[-5, 6.1, 2], [-5, 3.55, 2]], .012, charcoal);
for (const x of [-6.18, -3.82]) chair(x, 2, x < -5 ? -Math.PI / 2 : Math.PI / 2, fabricLight, .62);

// A few quiet props give the room believable scale without fighting the portfolio controls.
for (const [x, z] of [[-3, -4.8], [3, -4.8], [-3.1, 3.4]] as [number, number][]) { const pot = new THREE.Mesh(new THREE.CylinderGeometry(.17, .2, .42, 20), charcoal); pot.position.set(x, .21, z); scene.add(pot); for (let i = 0; i < 11; i++) { const leaf = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), mat('#537a59', .92)); leaf.position.set(x + Math.sin(i * 2.2) * .17, .54 + (i % 3) * .09, z + Math.cos(i * 2.2) * .17); leaf.scale.y = 2.1; scene.add(leaf); } }

// Wiring overlay removed: the showcase focuses on finished installations and room lighting.

const livingRoomObjects = [...scene.children];
// Additional rooms are modelled from original Three.js geometry and materials.
// No downloaded room meshes or converted stock artefacts are used.
const roomWall = mat('#d9d4cb', .82), roomFloor = mat('#b7b4ae', .55), roomTrim = mat('#b68b5b', .34, .55);
const bedFabric = mat('#a9aeb6', .94), bedWood = mat('#684b3a', .48), cabinetCream = mat('#e7e2d8', .42), darkAppliance = mat('#30383d', .28, .32);
const interactiveSwitches: THREE.Object3D[] = [];
function wallSwitch(c: Circuit, cx: number, cz: number, slot = 0, count = 1): void {
  if (slot === 0) { const plate = rounded(.075, .78, .48, .055, mat('#d9e0e3', .26, .22), cx + 6.82, 1.55, cz, 4); plate.castShadow = false; }
  const switchZ = cz + (slot - (count - 1) / 2) * .105;
  const rocker = rounded(.09, .25, .075, .025, mat('#fff0d4', .22, .08, { emissive:'#ffcf87', emissiveIntensity:.5 }), cx + 6.74, 1.56, switchZ, 4);
  rocker.castShadow = false;
  rocker.userData.circuitName = c.name;
  c.meshes.push(rocker);
  interactiveSwitches.push(rocker);
}
function roomShell(cx: number, cz: number, tone: THREE.Material = roomWall): void {
  box(14, .22, 14, roomFloor, cx, -.14, cz, false);
  box(14, 5.8, .2, tone, cx, 2.8, cz - 7);
  box(.2, 5.8, 14, tone, cx - 7, 2.8, cz);
  box(.2, 5.8, 14, tone, cx + 7, 2.8, cz);
  box(14, .16, .2, roomTrim, cx, 5.68, cz - 7, false);
  box(.2, .16, 14, roomTrim, cx - 7, 5.68, cz, false);
  box(.2, .16, 14, roomTrim, cx + 7, 5.68, cz, false);
}
const bedroomCircuit = circuit('Bedroom ceiling', 0xffd8ae, 1.42, 10.5);
const bedroomBedsideCircuit = circuit('Bedside lamps', 0xffc39a, 1.18, 6.5);
const bedroomCoveCircuit = circuit('Bedroom cove', 0xffd5a4, 1.12, 9);
const bedroomWardrobeCircuit = circuit('Wardrobe lights', 0xffe4bc, .92, 5.5);
const kitchenCircuit = circuit('Kitchen ceiling', 0xffe0a0, 1.48, 11);
const kitchenTaskCircuit = circuit('Worktop lights', 0xffd29a, 1.35, 8.5);
const kitchenIslandCircuit = circuit('Island pendants', 0xffe7bb, 1.22, 7.5);
const kitchenCabinetCircuit = circuit('Cabinet glow', 0xffc27e, 1.05, 6.5);
const bathroomCircuit = circuit('Bathroom', 0x9edcff, .62, 5);
const utilityCircuit = circuit('Power room', 0x8ce6bb, .75, 6);
wallSwitch(circuitMap.get('Chandelier')!, 0, 0);
wallSwitch(bedroomCircuit, 18, 0, 0, 4);
wallSwitch(bedroomBedsideCircuit, 18, 0, 1, 4);
wallSwitch(bedroomCoveCircuit, 18, 0, 2, 4);
wallSwitch(bedroomWardrobeCircuit, 18, 0, 3, 4);
wallSwitch(kitchenCircuit, -18, 0, 0, 4);
wallSwitch(kitchenTaskCircuit, -18, 0, 1, 4);
wallSwitch(kitchenIslandCircuit, -18, 0, 2, 4);
wallSwitch(kitchenCabinetCircuit, -18, 0, 3, 4);
wallSwitch(bathroomCircuit, 0, -18);
wallSwitch(utilityCircuit, 18, -18);
roomShell(18, 0);
// Bedroom: custom bed, upholstered headboard, side tables, wardrobe, pendant and reading lights.
box(5.1, .34, 2.7, bedWood, 18, .28, 2.2);
rounded(4.95, .42, 2.55, .18, bedFabric, 18, .62, 2.2, 7);
rounded(4.72, .2, 2.34, .14, mat('#e5e0d8', .98), 18, .91, 2.2, 7);
rounded(2.15, .28, .72, .16, mat('#f1eee8', .98), 16.8, 1.08, 1.55, 7);
rounded(2.15, .28, .72, .16, mat('#d7dce0', .98), 19.2, 1.08, 1.55, 7);
rounded(5.35, 1.65, .24, .12, bedWood, 18, 1.3, .72, 5);
for (const x of [14.5, 21.5]) {
  rounded(1.55, .95, 1.15, .09, bedWood, x, .55, 1.9, 5);
  rounded(1.25, .08, .88, .04, roomTrim, x, 1.07, 1.9, 4);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.2, .27, .35, 20), mat('#f4e5cf', .38, 0, { emissive:'#ffc987', emissiveIntensity:.4 }));
  lamp.position.set(x, 1.34, 1.9); scene.add(lamp); bedroomBedsideCircuit.meshes.push(lamp);
  point(bedroomBedsideCircuit, x, 1.65, 1.9);
}
rounded(2.2, 2.65, .72, .08, cabinetCream, 23.5, 1.35, -4.9, 5);
for (let y=.55;y<2.5;y+=.62) box(1.9,.025,.76,roomTrim,23.5,y,-4.5,false);
for (const x of [16.2,19.8]) { const down = new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.045,24), mat('#fff0d6',.2,0,{emissive:'#ffcf91',emissiveIntensity:.8})); down.position.set(x,5.55,-2.8); scene.add(down); bedroomCircuit.meshes.push(down); point(bedroomCircuit,x,4.6,-2.8); }
const bedroomCovePath: [number,number,number][] = [[14,5.48,3.7],[18,5.48,3.7],[22,5.48,3.7],[22,5.48,-4.8],[18,5.48,-5.2],[14,5.48,-4.8],[14,5.48,3.7]];
const bedroomCoveStrip=tube(bedroomCovePath,.055,mat('#ffdcad',.22,.08,{emissive:'#ffbd70',emissiveIntensity:.9}));
bedroomCoveCircuit.meshes.push(bedroomCoveStrip);
for(const x of [15.5,18,20.5]) point(bedroomCoveCircuit,x,4.75,3.2);
const wardrobeStrip=rounded(.045,2.15,.035,.018,mat('#fff0d6',.2,0,{emissive:'#ffe0a8',emissiveIntensity:.85}),22.34,1.55,-4.9,3);
wardrobeStrip.castShadow=false; bedroomWardrobeCircuit.meshes.push(wardrobeStrip);
point(bedroomWardrobeCircuit,22.0,2.1,-4.7);

roomShell(-18, 0);
// Kitchen: original island, worktops, lower/upper cabinets, sink, tap, hob and appliance blocks.
box(12,.16,1.1,cabinetCream,-18,1.08,-5.75);
for (const x of [-23,-20.5,-18,-15.5,-13]) {
  rounded(2.35,1.9,.78,.045,cabinetCream,x,.95,-6.25,3);
  rounded(2.35,.1,.83,.035,roomTrim,x,1.98,-6.22,3);
  rounded(2.35,1.05,.55,.035,cabinetCream,x,4.1,-6.15,3);
  box(2.35,.055,.62,roomTrim,x,3.53,-6.12,false);
}
rounded(2.1,.09,.72,.035,darkAppliance,-20.5,1.22,-5.68,4);
for(let i=0;i<4;i++){const burner=new THREE.Mesh(new THREE.TorusGeometry(.19,.035,8,28),darkAppliance);burner.position.set(-21.1+(i%2)*.65,1.29,-5.7+Math.floor(i/2)*.32);scene.add(burner);}
rounded(1.7,.18,.9,.08,mat('#aebcc0',.22,.65),-15.5,1.24,-5.7,5);
const tap=tube([[-15.7,1.35,-5.85],[-15.7,1.8,-5.85],[-15.35,1.8,-5.85]],.035,roomTrim); tap.castShadow=false;
rounded(4.2,.18,2.1,.08,cabinetCream,-18,.95,-1.2,6);
for(const x of [-19.45,-18,-16.55]) rounded(.12,.85,.12,.035,roomTrim,x,.48,-1.2,3);
for(const x of [-21,-18,-15]) { const down=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.04,20),mat('#fff0d2',.2,0,{emissive:'#ffdc9f',emissiveIntensity:.7}));down.position.set(x,5.55,-2.3);scene.add(down);kitchenCircuit.meshes.push(down);point(kitchenCircuit,x,4.65,-2.3); }
const taskStrip=rounded(10.6,.035,.045,.012,mat('#fff0d4',.18,0,{emissive:'#ffcf83',emissiveIntensity:1.05}),-18,3.48,-5.72,3);
taskStrip.castShadow=false; kitchenTaskCircuit.meshes.push(taskStrip);
for(const x of [-22,-19.5,-17,-14]) point(kitchenTaskCircuit,x,2.9,-5.1);
for(const x of [-19.1,-16.9]) {
 tube([[x,5.5,-1.1],[x,3.75,-1.1]],.018,roomTrim);
 const pendantRing=new THREE.Mesh(new THREE.TorusGeometry(.34,.035,10,32),mat('#fff0d6',.2,.08,{emissive:'#ffdda7',emissiveIntensity:.9}));
 pendantRing.position.set(x,3.65,-1.1); pendantRing.rotation.x=Math.PI/2; scene.add(pendantRing);
 kitchenIslandCircuit.meshes.push(pendantRing); point(kitchenIslandCircuit,x,3.2,-1.1);
}
const cabinetGlow=rounded(10.5,.045,.06,.015,mat('#ffdba5',.22,.04,{emissive:'#ffbd75',emissiveIntensity:.9}),-18,3.48,-6.05,3);
cabinetGlow.castShadow=false; kitchenCabinetCircuit.meshes.push(cabinetGlow);
for(const x of [-22,-19,-16,-14]) point(kitchenCabinetCircuit,x,3.0,-5.8);

roomShell(0, -18);
// Bathroom: walk-in shower enclosure, vanity, mirror, basin, toilet and protected lighting.
box(3.8, .12, 3.6, mat('#b8c8ca',.2), -4,.08,-21.7,false);
for(const x of [-5.9,-2.1]) { const glassPanel=new THREE.Mesh(new THREE.BoxGeometry(.055,3.3,3.6),glass);glassPanel.position.set(x,1.7,-21.7);scene.add(glassPanel); }
rounded(3.2,.9,1.1,.08,cabinetCream,3.9,.48,-23.1,5);
rounded(1.45,.18,.85,.08,mat('#c6d5d8',.18,.22),3.9,1.02,-23.1,5);
const mirror=new THREE.Mesh(new THREE.BoxGeometry(2.2,1.5,.06),mat('#b7c9d0',.12,.7,{metalness:.75}));mirror.position.set(3.9,2.55,-23.65);scene.add(mirror);
rounded(1.4,.65,1.9,.22,mat('#f0eee8',.2),-4.4,.36,-15.4,6);
rounded(.72,.48,.85,.18,mat('#f2f0e9',.18),-4.4,.73,-15.5,6);
for(const x of [-2.8,2.8]) { const light=new THREE.Mesh(new THREE.BoxGeometry(.08,1.5,.08),mat('#c8edff',.2,.1,{emissive:'#7ccfff',emissiveIntensity:.9}));light.position.set(x,2.7,-23.4);scene.add(light);bathroomCircuit.meshes.push(light);point(bathroomCircuit,x,2.7,-22.7); }
roomShell(18, -18);
// Utility room: custom distribution enclosure, breaker rows, inverter and battery bank.
rounded(3.2,3.35,.24,.09,mat('#e9e8e2',.3),13.4,2.15,-24.55,5);
rounded(2.8,2.95,.08,.04,mat('#242d35',.22),13.4,2.15,-24.38,4);
for(let row=0;row<4;row++)for(let col=0;col<6;col++){
  rounded(.27,.38,.12,.025,mat('#66737c',.32),12.25+col*.46,1.1+row*.67,-24.31,2);
}
rounded(1.65,2.2,.82,.12,cabinetCream,22,1.2,-24.7,5);
rounded(1.12,.42,.06,.035,darkAppliance,22,1.75,-24.25,4);
for(const z of [-21.5,-18.5]) { rounded(1.8,1.65,1.3,.12,darkAppliance,17,.85,z,5); const ledDot=new THREE.Mesh(new THREE.SphereGeometry(.055,12,8),new THREE.MeshBasicMaterial({color:'#7ee3ad'}));ledDot.position.set(16.06,1.2,z);scene.add(ledDot);utilityCircuit.meshes.push(ledDot); }
for(const x of [15,18,21]) { const light=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.04,20),mat('#dcffec',.2,0,{emissive:'#79e4aa',emissiveIntensity:.65}));light.position.set(x,5.55,-20);scene.add(light);utilityCircuit.meshes.push(light);point(utilityCircuit,x,4.7,-20); }


// Exterior arrival view: the complete home is the first thing visitors see.
const interiorObjects = [...scene.children];
interiorObjects.forEach((object) => { object.visible = false; });
livingRoomObjects.forEach((object) => { object.visible = true; });
const exterior = new THREE.Group();
// Locally generated, layered cloud field: no remote sky request or extra loading delay.
function createExteriorNightSky(): THREE.CanvasTexture {
 const width=768,height=384,canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d');
 if(!ctx)throw new Error('Night sky canvas could not be created.');
 const image=ctx.createImageData(width,height),data=image.data;
 const smooth=(a:number,b:number,v:number)=>{const t=THREE.MathUtils.clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
 const hash=(x:number,y:number)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
 const noise=(u:number,v:number,sx:number,sy:number)=>{
  const gx=u*sx,gy=v*sy,x0=Math.floor(gx),y0=Math.floor(gy),tx=gx-x0,ty=gy-y0;
  const fx=tx*tx*(3-2*tx),fy=ty*ty*(3-2*ty);
  const x1=(x0+1)%sx;
  const a=hash(x0,y0)*(1-fx)+hash(x1,y0)*fx;
  const b=hash(x0,y0+1)*(1-fx)+hash(x1,y0+1)*fx;
  return a*(1-fy)+b*fy;
 };
 for(let y=0;y<height;y++){
  const v=y/(height-1),horizon=Math.pow(v,1.25);
  for(let x=0;x<width;x++){
   const u=x/(width-1);
   const broad=noise(u,v,5,3),middle=noise(u,v,11,6),fine=noise(u,v,23,12);
   const density=broad*.57+middle*.29+fine*.14;
   const cloud=smooth(.53,.72,density)*(.68+.32*(1-v));
   const baseR=4+(24-4)*horizon,baseG=9+(39-9)*horizon,baseB=23+(65-23)*horizon;
   const cloudR=105+(145-105)*(1-v),cloudG=124+(158-124)*(1-v),cloudB=153+(187-153)*(1-v);
   const blend=cloud*.78,offset=(y*width+x)*4;
   data[offset]=baseR*(1-blend)+cloudR*blend;
   data[offset+1]=baseG*(1-blend)+cloudG*blend;
   data[offset+2]=baseB*(1-blend)+cloudB*blend;
   data[offset+3]=255;
  }
 }
 ctx.putImageData(image,0,0);
 const moonGlow=ctx.createRadialGradient(width*.79,height*.2,2,width*.79,height*.2,112);
 moonGlow.addColorStop(0,'rgba(195,211,235,.22)');moonGlow.addColorStop(1,'rgba(110,145,190,0)');
 ctx.fillStyle=moonGlow;ctx.fillRect(width*.79-112,height*.2-112,224,224);
 ctx.fillStyle='#e7edf4';ctx.beginPath();ctx.arc(width*.79,height*.2,17,0,Math.PI*2);ctx.fill();
 let seed=73;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
 for(let i=0;i<260;i++){const x=random()*width,y=random()*height*.68,r=.45+random()*1.1,a=.25+random()*.6;ctx.fillStyle=`rgba(225,235,249,${a})`;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.wrapS=THREE.RepeatWrapping;return texture;
}
exterior.name = 'Chokyboi exterior house';
const exteriorNightTexture=createExteriorNightSky();
const exteriorSky = new THREE.Mesh(
 new THREE.SphereGeometry(110,48,32),
 new THREE.MeshBasicMaterial({map:exteriorNightTexture,side:THREE.BackSide,depthWrite:false,fog:false})
);
exteriorSky.position.y=5;exteriorSky.renderOrder=-100;exterior.add(exteriorSky);
// A real CC0 moon-and-cloud photograph sits behind the villa; the generated sky remains as an offline fallback.
const exteriorSkyPhotoMaterial=new THREE.MeshBasicMaterial({color:'#ffffff',depthWrite:false,fog:false,toneMapped:false});
const exteriorSkyPhoto=new THREE.Mesh(new THREE.PlaneGeometry(220,124),exteriorSkyPhotoMaterial);
exteriorSkyPhoto.position.set(0,24,-60);exteriorSkyPhoto.renderOrder=-90;exteriorSkyPhoto.visible=false;exterior.add(exteriorSkyPhoto);
const exteriorSkyPhotoLoader=new THREE.TextureLoader();
exteriorSkyPhotoLoader.setCrossOrigin('anonymous');
exteriorSkyPhotoLoader.load(
 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/Beautiful_moon_covered_by_clouds.jpg/1280px-Beautiful_moon_covered_by_clouds.jpg',
 texture=>{texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());exteriorSkyPhotoMaterial.map=texture;exteriorSkyPhotoMaterial.needsUpdate=true;exteriorSkyPhoto.visible=true;},
 undefined,
 error=>console.warn('Photographic night sky unavailable; using the local cloud-sky fallback.',error)
);
scene.add(exterior);
const exteriorArchitecture = new THREE.Group();
exteriorArchitecture.name = 'Procedural glass-house fallback';
exterior.add(exteriorArchitecture);
let useProceduralArchitecture = true;
const exteriorTargets: THREE.Object3D[] = [];
const exteriorMat = (color:string,roughness=.55,metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const facadeShade=exteriorMat('#b8b6ad',.68), darkTrim=exteriorMat('#26323a',.34,.38), exteriorStone=exteriorMat('#9b9b91',.82);
function extBox(w:number,h:number,d:number,material:THREE.Material,x:number,y:number,z:number,hit=false):THREE.Mesh {
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material); mesh.position.set(x,y,z); mesh.castShadow=true; mesh.receiveShadow=true; (useProceduralArchitecture ? exteriorArchitecture : exterior).add(mesh); if(hit) exteriorTargets.push(mesh); return mesh;
}
function extSphere(radius:number,material:THREE.Material,x:number,y:number,z:number):THREE.Mesh {
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,18,14),material); mesh.position.set(x,y,z); mesh.scale.y=.62; exterior.add(mesh); return mesh;
}
// Contemporary glass residence: transparent curtain walls, slender dark frames and a floating roof canopy.
const architecturalGlass=new THREE.MeshStandardMaterial({color:'#b8dce6',roughness:.24,metalness:.12,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false});
const smokedGlass=new THREE.MeshStandardMaterial({color:'#6f8791',roughness:.3,metalness:.18,transparent:true,opacity:.32,side:THREE.DoubleSide,depthWrite:false});
extBox(18,.42,14,exteriorStone,0,.12,0);
extBox(18.5,.28,14.6,darkTrim,0,9.05,0);
extBox(19,.16,15,facadeShade,0,9.25,0);
extBox(19.4,.18,15.4,darkTrim,0,9.38,0);
extBox(18.8,.18,15.1,darkTrim,0,6.2,0);
for(const x of [-8.55,-4.3,0,4.3,8.55]) extBox(.16,8.9,.18,darkTrim,x,4.55,6.72,true);
for(const y of [.35,3.15,6.15,8.9]) extBox(18,.12,.18,darkTrim,0,y,6.72,true);
for(const x of [-6.4,-2.15,2.15,6.4]){const pane=extBox(3.95,5.65,.055,architecturalGlass,x,3.28,6.61,true);pane.castShadow=false;}
const entryPaneL=extBox(1.78,3.05,.07,smokedGlass,-.94,1.72,6.58,true);
const entryPaneR=extBox(1.78,3.05,.07,smokedGlass,.94,1.72,6.58,true);
entryPaneL.castShadow=false;entryPaneR.castShadow=false;
extBox(.11,3.2,.12,darkTrim,0,1.72,6.52,false);
for(const x of [-8.25,8.25]){
 for(const z of [-5.5,-1.85,1.85,5.5]){const sidePane=extBox(.055,5.8,3.45,architecturalGlass,x,3.15,z,false);sidePane.castShadow=false;}
 extBox(.18,8.9,.18,darkTrim,x,4.55,0,false);
}
for(const x of [-6,-2,2,6])extBox(.12,8.65,.12,darkTrim,x,4.55,-6.65,false);
for(const y of [.35,3.2,6.15,8.9])extBox(17.2,.1,.12,darkTrim,0,y,-6.65,false);
const rearGlass=extBox(17.1,8.5,.055,smokedGlass,0,4.55,-6.58,false);rearGlass.castShadow=false;
extBox(8.8,.16,2.1,darkTrim,0,5.0,7.82,true);
for(const x of [-4.3,0,4.3])extBox(.08,1.05,.08,brass,x,5.58,8.75,false);
const balconyGlass=extBox(8.55,.92,.055,architecturalGlass,0,5.62,8.75,false);balconyGlass.castShadow=false;
extBox(20,.2,3.3,darkTrim,0,9.02,8.0,false);
extBox(19.6,.075,3.05,brass,0,8.88,8.0,false);
extBox(5.4,.18,2.3,darkTrim,0,5.05,7.8,true);
for(const x of [-2.35,2.35])extBox(.2,3.2,.2,darkTrim,x,3.55,7.95);
extBox(5.1,.08,1.8,architecturalGlass,0,4.25,7.77,false);
for(let i=0;i<4;i++)extBox(3.1,.12,.7,exteriorStone,0,.42+i*.13,8.1+i*.65,false);
useProceduralArchitecture = false;
extBox(28,.18,25,exteriorMat('#687c63',.95),0,-.18,0);extBox(3.5,.12,12,exteriorStone,0,.02,14.3);
for(const x of [-11,-9,9,11]){extBox(.28,2.1,.28,exteriorMat('#624a37'),x,1,2);extSphere(1.45,exteriorMat('#526d57',.9),x,2.45,2);extSphere(1.1,exteriorMat('#67816a',.9),x+.45,3,2.15);}

 // Architectural detailing and believable exterior objects: paving, planting, furniture and lighting.
 const exteriorConcrete=exteriorMat('#b7b7ae',.78), pavingDark=exteriorMat('#555f60',.52), planterMat=exteriorMat('#333d40',.34,.28), leafDark=exteriorMat('#354f42',.92), leafLight=exteriorMat('#718b69',.9), outdoorWood=exteriorMat('#77553d',.48), outdoorFabric=exteriorMat('#d6d0c3',.82), waterMat=new THREE.MeshStandardMaterial({color:'#789da5',roughness:.32,metalness:.16,transparent:true,opacity:.62});
 function extCylinder(radiusTop:number,radiusBottom:number,height:number,material:THREE.Material,x:number,y:number,z:number):THREE.Mesh { const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radiusTop,radiusBottom,height,24),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;exterior.add(mesh);return mesh; }
 function extSphereDetail(radius:number,material:THREE.Material,x:number,y:number,z:number):THREE.Mesh { const mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,20,16),material);mesh.position.set(x,y,z);mesh.scale.y=.7;exterior.add(mesh);return mesh; }
 // Stone arrival court with visible paving joints and a darker driveway apron.
 extBox(11,.12,9,exteriorConcrete,0,-.045,13.3,false);
 for(let x=-4.5;x<=4.5;x+=1.5)extBox(.025,.012,8.6,pavingDark,x,.022,13.3,false);
 for(let z=9.2;z<=17.2;z+=1.5)extBox(10.8,.012,.025,pavingDark,0,.023,z,false);
 extBox(6.4,.09,7.5,pavingDark,0,-.035,19.8,false);
 for(let x=-3;x<=3;x+=1.5)extBox(.025,.012,7.3,exteriorStone,x,.012,19.8,false);
 // Raised planters with layered tropical planting frame the glass facade.
 for(const x of [-8.2,8.2]){extBox(2.4,.72,7.8,planterMat,x,.32,8.5,false);for(let i=0;i<8;i++){const px=x+(i%2?-.48:.48),pz=5.3+i*.88;extCylinder(.08,.11,.85,exteriorMat('#52634b',.9),px,.78,pz);extSphereDetail(.57,leafDark,px,.98,pz);extSphereDetail(.42,leafLight,px+.18,1.28,pz-.12);}}
 // Vertical champagne fins add depth and rhythm to the double-height curtain wall.
 for(const x of [-7.7,-6.9,6.9,7.7])extBox(.055,8.1,.24,brass,x,4.55,6.82,false);
 for(const z of [-4.8,-2.4,0,2.4,4.8])extBox(.06,5.65,.16,darkTrim,8.34,3.25,z,false);
 // Terrace lounge: low sofa, cushions, side tables and outdoor chairs.
 extBox(5.4,.38,1.15,outdoorWood,-4.1,.38,9.6,false);
 for(const x of [-6.35,-4.1,-1.85])extBox(.12,.9,.12,outdoorWood,x,.18,9.6,false);
 extBox(5.05,.28,1.02,outdoorFabric,-4.1,.72,9.6,false);
 for(const x of [-5.8,-4.1,-2.4])extBox(1.35,.25,.88,outdoorFabric,x,1.02,9.25,false);
 for(const x of [2.2,5.2]){extCylinder(.48,.48,.12,outdoorWood,x,.62,10.1);extCylinder(.055,.055,.58,darkTrim,x,.31,10.1);extBox(1.05,.16,.85,outdoorFabric,x,.92,11.2,false);extBox(.12,.8,.12,outdoorWood,x-.42,.48,11.2,false);extBox(.12,.8,.12,outdoorWood,x+.42,.48,11.2,false);}
 // Reflecting pool and a clean stepping-stone approach.
 extBox(8,.18,3.2,darkTrim,0,-.04,22.1,false);extBox(7.72,.08,2.92,waterMat,0,.075,22.1,false);
 for(let i=0;i<5;i++)extBox(1.25,.1,.85,exteriorConcrete,0,.045,16.7+i*.95,false);
 // Low bollards and warm wall washers establish a finished evening arrival.
 for(const x of [-5.8,-3.9,3.9,5.8]){extCylinder(.09,.12,.85,darkTrim,x,.43,16.2);extCylinder(.105,.105,.06,mat('#ffe5b7',.2,0,{emissive:'#ffca7d',emissiveIntensity:.8}),x,.87,16.2);const glow=new THREE.PointLight('#ffd39b',.38,4);glow.position.set(x,1.05,16.2);exterior.add(glow);}
 for(const x of [-7.6,7.6]){extBox(.12,.7,.12,brass,x,7.2,6.78,false);extBox(.28,.08,.28,mat('#fff0cf',.2,0,{emissive:'#ffcc8d',emissiveIntensity:.75}),x,7.62,6.78,false);}
 // A light pergola creates a strong architectural silhouette over the terrace.
 for(const x of [-8.7,8.7])extBox(.12,3.1,.12,darkTrim,x,7.35,10.1,false);
 for(let z=8.1;z<=12.1;z+=1)extBox(17.5,.1,.12,darkTrim,0,8.9,z,false);
 for(const x of [-8,-6,-4,-2,0,2,4,6,8])extBox(.08,.08,4.2,brass,x,8.84,10.1,false);
exterior.add(new THREE.HemisphereLight('#e9f3ff','#7a6b58',1.65));
const outdoorKey=new THREE.DirectionalLight('#fff0d8',1.7);outdoorKey.position.set(-8,14,12);outdoorKey.castShadow=false;exterior.add(outdoorKey);

// Load the bundled CC0 Modern Villa model. Keep the landscaped arrival court as the scene around it.
const exteriorSensorGroup=new THREE.Group(); exterior.add(exteriorSensorGroup);
function setExteriorSensors(points:{x:number;y:number;z:number;side?:'left'|'right';room:ViewKey}[]):void {
 exteriorSensorGroup.clear(); exteriorTargets.length=0;
 const hitMaterial=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false});
 const ringMaterial=new THREE.MeshBasicMaterial({color:'#8deaff'});
 const coreMaterial=new THREE.MeshBasicMaterial({color:'#d9fbff'});
 for(const point of points){
  const marker=new THREE.Group(); marker.position.set(point.x,point.y,point.z);
  if(point.side)marker.rotation.y=point.side==='left'?-Math.PI/2:Math.PI/2;
  const hit=new THREE.Mesh(new THREE.SphereGeometry(.46,12,10),hitMaterial); hit.userData.exteriorSensor=true; hit.userData.room=point.room;
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.23,.026,6,20),ringMaterial);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),coreMaterial);
  marker.add(hit,ring,core); exteriorSensorGroup.add(marker); exteriorTargets.push(hit);
 }
}
setExteriorSensors([{x:-6.3,y:4.55,z:6.92,room:'kitchen'},{x:0,y:1.95,z:7.12,room:'overview'},{x:6.3,y:4.55,z:6.92,room:'bedroom'},{x:0,y:8.25,z:6.92,room:'lighting'},{x:-8.5,y:3.55,z:0,side:'left',room:'bathroom'},{x:8.5,y:3.55,z:0,side:'right',room:'utility'}]);
const houseLoader=new GLTFLoader();
houseLoader.load('/assets/modern-minimalist-villa.glb',(gltf)=>{
 const model=gltf.scene;
 const originalBounds=new THREE.Box3().setFromObject(model);
 const originalSize=originalBounds.getSize(new THREE.Vector3());
 model.scale.setScalar(18/Math.max(originalSize.x,originalSize.z,.001));
 model.updateMatrixWorld(true);
 const scaledBounds=new THREE.Box3().setFromObject(model);
 const center=scaledBounds.getCenter(new THREE.Vector3());
 model.position.set(-center.x,-scaledBounds.min.y,-center.z);
 model.updateMatrixWorld(true);
 model.name='Bundled CC0 Modern Villa';
 model.traverse(object=>{
  if(object instanceof THREE.Mesh){
   object.castShadow=false; object.receiveShadow=false;
   object.frustumCulled=true;
  }
 });
 exteriorArchitecture.visible=false;
 exterior.add(model);
 const bounds=new THREE.Box3().setFromObject(model);
 const size=bounds.getSize(new THREE.Vector3());
 const centerAfter=bounds.getCenter(new THREE.Vector3());
 const front=bounds.max.z+.2;
 setExteriorSensors([
  {x:bounds.min.x+size.x*.2,y:bounds.min.y+size.y*.7,z:front,room:'kitchen'},
  {x:centerAfter.x,y:bounds.min.y+size.y*.28,z:front,room:'overview'},
  {x:bounds.max.x-size.x*.2,y:bounds.min.y+size.y*.7,z:front,room:'bedroom'},
  {x:centerAfter.x,y:bounds.max.y+.28,z:front,room:'lighting'},
  {x:bounds.min.x-.16,y:bounds.min.y+size.y*.55,z:centerAfter.z,side:'left',room:'bathroom'},
  {x:bounds.max.x+.16,y:bounds.min.y+size.y*.55,z:centerAfter.z,side:'right',room:'utility'}
 ]);
},undefined,(error)=>{
 console.error('Bundled Modern Villa failed to load; using the procedural glass-house fallback.',error);
 exteriorArchitecture.visible=true;
});
let isExterior=true;

const cameraTarget = { position: new THREE.Vector3(0, 7.5, 29) };
const lookTarget = { position: new THREE.Vector3(0, 4.2, 0) };
const orbit = { yaw: 0, pitch: 0 };
const roomMood = { nightMix: 0 };
let dragging: { x: number; y: number } | null = null;

function updateRoomAtmosphere(): void {
  if (isExterior) return;
  currentSkyColor.copy(daySkyColor).lerp(nightSkyColor, roomMood.nightMix);
  if (scene.background instanceof THREE.Color) scene.background.copy(currentSkyColor);
  if (scene.fog) scene.fog.color.copy(currentSkyColor);
  const activity = 1 - roomMood.nightMix;
  ambientLight.intensity = THREE.MathUtils.lerp(.14, .58, activity);
  keyLight.intensity = THREE.MathUtils.lerp(.055, .24, activity);
  moonLight.intensity = THREE.MathUtils.lerp(.31, .1, activity);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(.7, .96, activity);
  dayWindowMaterial.opacity = 1 - roomMood.nightMix;
  nightWindowMaterial.opacity = roomMood.nightMix;
}
function syncRoomAtmosphere(): void {
  const roomCircuits = circuitsForRoom();
  const active = roomCircuits.filter((item) => item.on).length;
  const target = roomCircuits.length ? 1 - active / roomCircuits.length : 0;
  gsap.killTweensOf(roomMood, 'nightMix');
  gsap.to(roomMood, { nightMix: target, duration: reducedMotion ? 0 : 1.25, ease: 'sine.inOut', onUpdate: updateRoomAtmosphere });
}
function focusScene(markup: string, position: [number, number, number], target: [number, number, number], duration = 1.25): void {
  const previousElements = content!.querySelectorAll('*');
  gsap.killTweensOf(content); gsap.killTweensOf(previousElements);
  gsap.killTweensOf(cameraTarget.position); gsap.killTweensOf(lookTarget.position); gsap.killTweensOf(orbit);
  content!.innerHTML = markup;
  const details = content!.querySelectorAll<HTMLElement>('.content-eyebrow, h1, .content-copy, .content-actions');
  const time = reducedMotion ? 0 : (window.innerWidth < 760 ? Math.min(duration,.86) : duration);
  const timeline = gsap.timeline({ defaults: { ease: 'power2.inOut', overwrite: 'auto' } });
  timeline.to(cameraTarget.position, { x: position[0], y: position[1], z: position[2], duration: time }, 0);
  timeline.to(lookTarget.position, { x: target[0], y: target[1], z: target[2], duration: time }, 0);
  timeline.to(orbit, { yaw: 0, pitch: 0, duration: time * .82 }, 0);
  timeline.fromTo(content, { autoAlpha: 0, y: 12, scale: .985 }, { autoAlpha: 1, y: 0, scale: 1, duration: reducedMotion ? 0 : .34, ease: 'power2.out' }, 0);
  timeline.fromTo(details, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: reducedMotion ? 0 : .38, stagger: reducedMotion ? 0 : .045, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }, .04);
}
const showcaseLines: Record<ViewKey,string[]> = {
 overview:['Power, done properly.','Showcasing safer home wiring.','Showcasing thoughtful electrical details.','Powering the way your home works.'],
 wiring:['A safer setup starts here.','Showcasing careful wiring routes.','Built around the needs of your home.'],
 repairs:['Let’s find the source of it.','Showcasing careful fault finding.','Restoring power with a clear plan.'],
 solar:['Keep essential power close.','Showcasing dependable backup power.','Designed around the way you use energy.'],
 installations:['The finishing touches matter.','Showcasing lighting with purpose.','Every connection has a place.'],
 contact:['Let’s get your project moving.','Showcasing service built around you.','Your next electrical project starts here.'],
 lighting:['Every layer has a purpose.','Showcasing light from every angle.','A better mood, one circuit at a time.'],
 bedroom:['Rest, with every detail in its place.','Showcasing comfort behind the switch.','Power planned around your routine.'],
 kitchen:['Power for the heart of the home.','Showcasing practical kitchen power.','Every appliance, carefully considered.'],
 bathroom:['Light, comfort and protection.','Showcasing safer wet-area electrical work.','The right details matter in every zone.'],
 utility:['The systems behind every switch.','Showcasing the power that supports the home.','Protection, distribution and backup power.']
};
let showcaseTimer:number|undefined;
let showcaseIndex=0;
function setShowcasePhrases(phrases:string[]):void {
 if(showcaseTimer!==undefined) window.clearInterval(showcaseTimer);
 showcaseIndex=0;
 showcaseTimer=window.setInterval(()=>{
  const title=content!.querySelector<HTMLElement>('[data-showcase-title]');
  if(!title||phrases.length<2)return;
  showcaseIndex=(showcaseIndex+1)%phrases.length;
  const next=phrases[showcaseIndex].replace(/\\n/g,'<br>');
  if(reducedMotion){title.innerHTML=next;return;}
  gsap.to(title,{autoAlpha:0,duration:.24,ease:'power2.in',onComplete:()=>{
   title.innerHTML=next;
   gsap.fromTo(title,{autoAlpha:0},{autoAlpha:1,duration:.34,ease:'power3.out',clearProps:'opacity,visibility'});
  }});
 },4600);
}
function renderContent(key:ViewKey):void {
 const item=views[key];
 const markup=`<p class="content-eyebrow">${item.eyebrow}</p><h1 data-showcase-title aria-live="off">${item.title.replace('\\n','<br>')}</h1><p class="content-copy">${item.copy}</p><div class="content-actions"><a class="primary-action" href="${WA}" target="_blank" rel="noreferrer">Ask Chokyboi about this <span aria-hidden="true">↗</span></a><span class="response-note"><i></i> QUICK RESPONSE</span></div>`;
 focusScene(markup,item.position,item.target);
 setShowcasePhrases(showcaseLines[key]);
}
function showExteriorIntro():void {
 const phrases=['A home wired for the way you live.','Showcasing smarter spaces.','Showcasing thoughtful electrical work.','Explore what powers every room.'];
 const markup=`<p class="content-eyebrow">CHOKYBOI / THE ELECTRICAL HOME</p><h1 data-showcase-title aria-live="off">A home wired for the way you live.</h1><p class="content-copy">Take in the whole house, then click the building to step inside and explore the electrical details room by room.</p><div class="content-actions"><span class="response-note"><i></i> CLICK THE HOUSE TO ENTER</span></div>`;
 focusScene(markup,[0,7.5,29],[0,4.2,0],1.1);
 setShowcasePhrases(phrases);
}
const lightingProfiles: Record<string, { position: [number, number, number]; target: [number, number, number]; title: string; eyebrow: string; copy: string }> = {
  Cove: { position: [-1.7, 4.1, 3.6], target: [-1.8, 6.05, -2.2], title: 'A soft glow, tucked away.', eyebrow: 'CONCEALED COVE LIGHTING', copy: 'Chokyboi can plan the strip placement, wire the circuit and fit a clean cove finish suited to your ceiling.' },
  'Wall accents': { position: [1.4, 3.1, -2.4], target: [2.35, 3.1, -5.3], title: 'Make the feature wall sing.', eyebrow: 'WALL ACCENT LIGHTING', copy: 'Add focused light to a feature wall, with fixture placement and wiring planned around the room.' },
  Pendant: { position: [-2.5, 2.55, 4.4], target: [-5, 2.9, 2], title: 'Bring the table into focus.', eyebrow: 'DINING PENDANT', copy: 'Chokyboi can install a pendant and place its switch where it makes sense for the dining area.' },
  'Media wall': { position: [0, 2.55, -2.65], target: [0, 2.55, -5.4], title: 'Light that frames the screen.', eyebrow: 'MEDIA WALL LIGHTING', copy: 'Plan a soft media-wall glow alongside the concealed TV, power and connection points.' },
  Chandelier: { position: [0, 3.75, 5.3], target: [0, 5.22, 0], title: 'A centrepiece, installed right.', eyebrow: 'CRYSTAL CHANDELIER', copy: 'Ask Chokyboi about secure mounting, suitable wiring and a separate switch for a chandelier.' },
  Sconces: { position: [0, 3.15, -2.15], target: [2.8, 3.12, -5.2], title: 'Warmth at eye level.', eyebrow: 'WALL SCONCES', copy: 'Add wall-mounted lighting with tidy wiring and placement that complements the rest of the room.' },
  'Step lights': { position: [-1.1, 2.5, .7], target: [-3.7, 1.3, -2.1], title: 'A clear path after dark.', eyebrow: 'STAIR & STEP LIGHTS', copy: 'Low-level step lighting makes the staircase easier to see. Chokyboi can plan and wire a dedicated circuit.' },
  'Floor lamp': { position: [1.4, 2.55, 5], target: [3.9, 2.25, 2.75], title: 'Add a layer of light.', eyebrow: 'LOUNGE LIGHTING', copy: 'Layer the room with a focused lounge light, then balance it with the ceiling and feature circuits.' },
  'Bedroom ceiling': { position: [18, 4.25, 8.4], target: [18, 5.25, -2.8], title: 'A brighter bedroom, beautifully balanced.', eyebrow: 'BEDROOM CEILING LIGHTS', copy: 'Layered ceiling lighting brings even, comfortable light across the whole bedroom.' },
  'Bedside lamps': { position: [18, 2.35, 7.4], target: [18, 1.6, 1.9], title: 'Light within easy reach.', eyebrow: 'BEDSIDE LIGHTING', copy: 'Independent bedside lamps let each side of the bed have its own comfortable light.' },
  'Bedroom cove': { position: [18, 4.8, 7.8], target: [18, 5.45, -1], title: 'A soft ceiling glow.', eyebrow: 'BEDROOM COVE LIGHTING', copy: 'Concealed perimeter lighting adds a softer layer for relaxing in the evening.' },
  'Wardrobe lights': { position: [20.7, 2.9, 6.8], target: [22.3, 1.7, -4.8], title: 'A clearer view inside.', eyebrow: 'WARDROBE LIGHTING', copy: 'Dedicated wardrobe lighting helps make storage practical and easy to use.' },
  'Kitchen ceiling': { position: [-18, 4.4, 7], target: [-18, 5.45, -2.3], title: 'Bright, even kitchen light.', eyebrow: 'KITCHEN CEILING LIGHTS', copy: 'Evenly spaced ceiling lights keep the kitchen bright and comfortable to work in.' },
  'Worktop lights': { position: [-18, 2.8, 5], target: [-18, 3.45, -5.7], title: 'See every detail on the worktop.', eyebrow: 'KITCHEN TASK LIGHTING', copy: 'Focused task lighting makes food preparation and everyday kitchen work easier.' },
  'Island pendants': { position: [-18, 3.6, 4], target: [-18, 3.65, -1.1], title: 'A little focus over the island.', eyebrow: 'KITCHEN ISLAND PENDANTS', copy: 'Pendant lighting gives the island its own warm pool of light and a clear visual centre.' },
  'Cabinet glow': { position: [-18, 3.1, 5], target: [-18, 3.5, -6], title: 'A warm line beneath the cabinets.', eyebrow: 'UNDER-CABINET LIGHTING', copy: 'Concealed cabinet lighting adds useful task illumination and a refined evening finish.' },
  Bedroom: { position: [18, 3.1, 7], target: [18, 2.2, 1.8], title: 'A calmer kind of comfort.', eyebrow: 'BEDROOM LIGHTING', copy: 'Independent bedside controls, soft ceiling light and practical power points keep the suite comfortable and functional.' },
  Kitchen: { position: [-18, 3.1, 7], target: [-18, 1.4, -5.6], title: 'Every appliance, considered.', eyebrow: 'KITCHEN POWER', copy: 'Dedicated appliance points and well-planned task lighting help make a kitchen safer and easier to use.' },
  Bathroom: { position: [0, 3.1, -10], target: [3, 1.8, -21], title: 'Designed for wet spaces.', eyebrow: 'BATHROOM ELECTRICAL', copy: 'Lighting and electrical installations in wet areas need suitable equipment, zoning and protective devices.' },
  'Power room': { position: [18, 3.1, -10], target: [13.5, 2.1, -24], title: 'Protection starts here.', eyebrow: 'DISTRIBUTION & BACKUP', copy: 'Explore protective devices, circuit distribution and backup-power equipment. Actual installations must be sized and tested for the property.' },
};
const circuitButtons = new Map<Circuit, HTMLButtonElement>();
function animateCircuit(circuit: Circuit): void {
  const active = circuit.on && circuitsForRoom().includes(circuit);
  circuit.lights.forEach((light, index) => { gsap.killTweensOf(light, 'intensity'); gsap.to(light, { intensity: active ? circuit.intensity : 0, duration: reducedMotion ? 0 : .28, delay: reducedMotion ? 0 : index * .018, ease: active ? 'sine.out' : 'sine.inOut' }); });
  circuit.meshes.forEach((mesh) => {
    const material = mesh.material;
    if (material instanceof THREE.MeshStandardMaterial) { gsap.killTweensOf(material, 'emissiveIntensity'); gsap.to(material, { emissiveIntensity: active ? .55 : 0, duration: reducedMotion ? 0 : .46, ease: 'sine.inOut' }); }
    else if (material instanceof THREE.MeshBasicMaterial) { gsap.killTweensOf(material.color); gsap.to(material.color, { r: active ? 1 : .025, g: active ? 1 : .03, b: active ? 1 : .045, duration: reducedMotion ? 0 : .44, ease: 'sine.inOut' }); }
  });
}
function focusCircuit(circuit: Circuit): void {
  const profile = lightingProfiles[circuit.name]; if (!profile) return;
  const markup = `<p class="content-eyebrow">${profile.eyebrow} <span class="live-state ${circuit.on ? 'is-on' : ''}">${circuit.on ? 'ON' : 'OFF'}</span></p><h1 data-showcase-title aria-live="off">${profile.title}</h1><p class="content-copy">${profile.copy}</p><div class="content-actions"><a class="primary-action" href="${WA}" target="_blank" rel="noreferrer">Ask Chokyboi about this <span aria-hidden="true">↗</span></a><span class="response-note"><i></i> CIRCUIT ${circuit.on ? 'ACTIVE' : 'OFF'}</span></div>`;
  focusScene(markup, profile.position, profile.target, 1.45);
  setShowcasePhrases([profile.title, 'Showcasing ' + profile.eyebrow.toLowerCase() + '.', 'Planned for comfort, safety and everyday use.']);
  document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => button.classList.remove('is-active'));
}
function updateCircuitButton(circuit: Circuit): void {
  const button = circuitButtons.get(circuit); if (!button) return;
  button.classList.toggle('is-on', circuit.on); button.setAttribute('aria-pressed', String(circuit.on));
  button.setAttribute('aria-label', `Turn ${circuit.name} lighting ${circuit.on ? 'off' : 'on'}`);
  gsap.fromTo(button, { scale: .965, y: 1 }, { scale: 1, y: 0, duration: reducedMotion ? 0 : .38, ease: 'back.out(1.7)', overwrite: 'auto' });
}
function setCircuitState(circuit: Circuit, on: boolean, focus = true): void {
  circuit.on = on; animateCircuit(circuit); updateCircuitButton(circuit); updateOrbMenu(); syncRoomAtmosphere();
  const allOff = [...circuitMap.values()].every((item) => !item.on); allOffButton?.classList.toggle('is-active', allOff); allOffButton?.setAttribute('aria-pressed', String(allOff));
  if (focus) focusCircuit(circuit);
}
function showNightOverview(): void {
  const markup = `<p class="content-eyebrow">NIGHT SCENE <span class="live-state">ALL CIRCUITS OFF</span></p><h1 data-showcase-title aria-live="off">City light takes over.</h1><p class="content-copy">With every circuit off, the room drops to its night ambience. Switch on a single fixture to see its light stay close to the fitting.</p><div class="content-actions"><a class="primary-action" href="${WA}" target="_blank" rel="noreferrer">Plan your lighting <span aria-hidden="true">↗</span></a><span class="response-note"><i></i> ROOM AT NIGHT</span></div>`;
  focusScene(markup, views.overview.position, views.overview.target, 1.5);
  setShowcasePhrases(['City light takes over.','A different mood after dark.','One switch at a time.']);
}
let activeRoomKey: ViewKey = 'overview';
function roomForView(key:ViewKey):ViewKey {
 if(key==='bedroom')return 'bedroom';
 if(key==='kitchen')return 'kitchen';
 if(key==='bathroom')return 'bathroom';
 if(key==='utility')return 'utility';
 return 'overview';
}
function selectView(key: ViewKey): void {
 activeRoomKey=roomForView(key);
 renderContent(key);
 syncRoomCircuitLights();
 updateOrbMenu();
 document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => button.classList.toggle('is-active', button.dataset.view === key));
 document.querySelectorAll<HTMLButtonElement>('[data-room]').forEach((button) => button.classList.toggle('is-active', button.dataset.room === key));
}
showExteriorIntro();
hotspotsRoot.style.display='none';
const hotspotDefinitions: { label: string; view: ViewKey; point: THREE.Vector3 }[] = [
  { label: 'FEATURE LIGHTING', view: 'installations', point: new THREE.Vector3(-2.2, 4.9, -5.46) },
  { label: 'CRYSTAL CHANDELIER', view: 'lighting', point: new THREE.Vector3(0, 5.82, 0) },
  { label: 'TV & MEDIA', view: 'installations', point: new THREE.Vector3(0, 2.55, -5.34) },
  { label: 'DISTRIBUTION BOARD', view: 'repairs', point: new THREE.Vector3(7.66, 1.85, 0) },
  { label: 'BACKUP POWER', view: 'solar', point: new THREE.Vector3(7.62, 1.6, -2.1) },
  { label: 'DINING LIGHT', view: 'installations', point: new THREE.Vector3(-5, 2.92, 2) },
  { label: 'HOUSE WIRING', view: 'wiring', point: new THREE.Vector3(5.72, 4.2, -1.3) },
  { label: 'BEDROOM LIGHTING', view: 'bedroom', point: new THREE.Vector3(18, 5.45, -2.8) },
  { label: 'KITCHEN WORKTOP', view: 'kitchen', point: new THREE.Vector3(-18, 1.4, -5.6) },
  { label: 'BATHROOM MIRROR', view: 'bathroom', point: new THREE.Vector3(3.9, 2.55, -23.6) },
  { label: 'POWER & INVERTER', view: 'utility', point: new THREE.Vector3(13.4, 2.2, -24.4) },
];
const hotspots = hotspotDefinitions.map((item) => { const button = document.createElement('button'); button.type = 'button'; button.className = 'hotspot'; button.dataset.view = item.view; button.textContent = item.label; button.addEventListener('click', (event) => { event.stopPropagation(); selectView(item.view); }); hotspotsRoot!.append(button); return { ...item, button }; });
document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((button) => button.addEventListener('click', () => { selectView(button.dataset.view as ViewKey); }));
document.querySelectorAll<HTMLButtonElement>('[data-room]').forEach((button) => button.addEventListener('click', () => { selectView(button.dataset.room as ViewKey); }));
function makeSwitches(root: HTMLDivElement): void {
  for (const circuit of circuitMap.values()) {
    const button = document.createElement('button'); button.className = 'light-switch is-on'; button.dataset.circuit = circuit.name; button.type = 'button'; button.setAttribute('aria-pressed', 'true'); button.setAttribute('aria-label', `Turn ${circuit.name} lighting off`);
    button.innerHTML = `<span class="switch-icon" aria-hidden="true">✳</span><span class="switch-name">${circuit.name}</span><span class="toggle" aria-hidden="true"><i></i></span>`;
    button.addEventListener('click', () => requestSwitchControl(circuit)); root.append(button); circuitButtons.set(circuit, button);
  }

}

makeSwitches(switchRoot);

// Compact, intent-first controls: the house remains the primary canvas.
const switchAssist = document.createElement('aside');
switchAssist.id = 'switch-assist';
switchAssist.className = 'switch-assist';
switchAssist.setAttribute('aria-live', 'polite');
switchAssist.innerHTML = '<button class="assist-close" type="button" aria-label="Close switch guidance">×</button><p class="assist-kicker">SELECTED CONTROL</p><h2 class="assist-title">Bedroom light</h2><p class="assist-copy">This switch controls the selected light. Confirm before changing its state.</p><div class="assist-actions"><button class="assist-confirm" type="button">Turn on</button><button class="assist-cancel" type="button">Not now</button></div>';
host.append(switchAssist);
let pendingCircuit: Circuit | null = null;
function requestSwitchControl(item: Circuit): void {
  pendingCircuit = item;
  focusCircuit(item);
  switchAssist.classList.add('is-visible');
  const profile = lightingProfiles[item.name];
  window.setTimeout(() => {
    if (pendingCircuit !== item || !profile) return;
    const projected = new THREE.Vector3(...profile.target).project(camera);
    const panelWidth = switchAssist.offsetWidth || 310;
    const panelHeight = switchAssist.offsetHeight || 150;
    const left = Math.max(12, Math.min(host!.clientWidth - panelWidth - 12, (projected.x * .5 + .5) * host!.clientWidth + 24));
    const top = Math.max(82, Math.min(host!.clientHeight - panelHeight - 16, (-projected.y * .5 + .5) * host!.clientHeight - panelHeight * .5));
    switchAssist.style.left = left + 'px'; switchAssist.style.top = top + 'px';
    switchAssist.style.right = 'auto'; switchAssist.style.bottom = 'auto';
  }, reducedMotion ? 40 : (window.innerWidth < 760 ? 900 : 1320));
  switchAssist.querySelector<HTMLElement>('.assist-title')!.textContent = item.name + ' switch';
  switchAssist.querySelector<HTMLElement>('.assist-copy')!.textContent = item.on
    ? 'This light is currently on. Would you like to switch it off?'
    : 'This light is currently off. Would you like to switch it on?';
  switchAssist.querySelector<HTMLButtonElement>('.assist-confirm')!.textContent = item.on ? 'Turn off' : 'Turn on';
}
switchAssist.querySelector('.assist-close')?.addEventListener('click', () => { switchAssist.classList.remove('is-visible'); pendingCircuit = null; });
switchAssist.querySelector('.assist-cancel')?.addEventListener('click', () => { switchAssist.classList.remove('is-visible'); pendingCircuit = null; });
switchAssist.querySelector('.assist-confirm')?.addEventListener('click', () => {
  if (!pendingCircuit) return;
  const selected = pendingCircuit;
  setCircuitState(selected, !selected.on);
  switchAssist.querySelector<HTMLElement>('.assist-copy')!.textContent = selected.name + ' is now ' + (selected.on ? 'on.' : 'off.');
  switchAssist.querySelector<HTMLButtonElement>('.assist-confirm')!.textContent = 'Change again';
  pendingCircuit = selected;
});

// A draggable glowing orb opens a radial switch menu.
const orb = document.createElement('div');
orb.className = 'switch-orb-wrap';
orb.hidden = true;
orb.innerHTML = '<div class="switch-orb-menu" aria-label="Lighting switches"></div><button class="switch-orb" type="button" aria-label="Open lighting switches" aria-expanded="false"><span class="orb-core"></span><span class="orb-ring"></span><span class="orb-hint">SWITCHES</span></button>';
host.append(orb);
const orbButton = orb.querySelector<HTMLButtonElement>('.switch-orb')!;
const orbMenu = orb.querySelector<HTMLDivElement>('.switch-orb-menu')!;
const radialItems: HTMLButtonElement[] = [];
function circuitsForRoom():Circuit[] {
 const all=[...circuitMap.values()];
 if(activeRoomKey==='bedroom')return all.filter(item=>['Bedroom ceiling','Bedside lamps','Bedroom cove','Wardrobe lights'].includes(item.name));
 if(activeRoomKey==='kitchen')return all.filter(item=>['Kitchen ceiling','Worktop lights','Island pendants','Cabinet glow'].includes(item.name));
 if(activeRoomKey==='bathroom')return all.filter(item=>item.name==='Bathroom');
 if(activeRoomKey==='utility')return all.filter(item=>item.name==='Power room');
 const otherRooms=new Set(['Bedroom ceiling','Bedside lamps','Bedroom cove','Wardrobe lights','Kitchen ceiling','Worktop lights','Island pendants','Cabinet glow','Bathroom','Power room']);
 return all.filter(item=>!otherRooms.has(item.name));
}
function syncRoomCircuitLights():void {
 const active=new Set(circuitsForRoom());
 for(const item of circuitMap.values())for(const light of item.lights){gsap.killTweensOf(light,'intensity');light.intensity=item.on&&active.has(item)?item.intensity:0;}
}
function updateOrbMenu():void {
 orbMenu.innerHTML='';
 radialItems.length=0;
 const items=circuitsForRoom();
 items.forEach((item,index)=>{
  const dot=document.createElement('button');
  const angle=items.length===1?-90:(index*360/items.length)-90;
  dot.type='button';dot.className='orb-dot';
  dot.style.setProperty('--dot-angle',angle+'deg');
  dot.style.setProperty('--dot-counter-angle',(-angle)+'deg');
  dot.innerHTML='<span class="orb-dot-core"></span><span class="orb-dot-label"></span>';
  dot.querySelector<HTMLElement>('.orb-dot-label')!.textContent=item.name;
  dot.setAttribute('aria-label',item.name+' switch');
  dot.classList.toggle('is-on',item.on);
  dot.addEventListener('click',(event)=>{event.stopPropagation();requestSwitchControl(item);orb.classList.remove('is-expanded');orbButton.setAttribute('aria-expanded','false');});
  orbMenu.append(dot);radialItems.push(dot);
 });
}
updateOrbMenu();
orbButton.addEventListener('click', () => {
  if (orb.classList.contains('is-dragging')) return;
  const expanded = orb.classList.toggle('is-expanded');
  orbButton.setAttribute('aria-expanded', String(expanded));
  orbButton.setAttribute('aria-label', expanded ? 'Collapse lighting switches' : 'Open lighting switches');
});
let orbDrag: {x:number;y:number;left:number;top:number}|null=null;
orbButton.addEventListener('pointerdown', (event) => {
  const rect=orb.getBoundingClientRect();
  orbDrag={x:event.clientX,y:event.clientY,left:rect.left,top:rect.top};
  orbButton.setPointerCapture(event.pointerId);
});
orbButton.addEventListener('pointermove', (event) => {
  if(!orbDrag) return;
  const dx=event.clientX-orbDrag.x, dy=event.clientY-orbDrag.y;
  if(Math.abs(dx)+Math.abs(dy)>5) orb.classList.add('is-dragging');
  if(orb.classList.contains('is-dragging')){
    const left=Math.max(8,Math.min(window.innerWidth-orb.offsetWidth-8,orbDrag.left+dx));
    const top=Math.max(8,Math.min(window.innerHeight-orb.offsetHeight-8,orbDrag.top+dy));
    orb.style.left=left+'px'; orb.style.top=top+'px'; orb.style.right='auto'; orb.style.bottom='auto';
  }
});
orbButton.addEventListener('pointerup',()=>{orbDrag=null; window.setTimeout(()=>orb.classList.remove('is-dragging'),80);});
orbButton.addEventListener('pointercancel',()=>{orbDrag=null; orb.classList.remove('is-dragging');});

// Push-to-talk voice assistant for the virtual smart home.
// It controls the existing Three.js circuits only; it never switches the TV off.
type VoiceRecognition = {
 lang: string; interimResults: boolean; maxAlternatives: number;
 onstart: (() => void) | null; onend: (() => void) | null;
 onerror: ((event: { error: string }) => void) | null;
 onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
 start(): void; stop(): void;
};
type VoiceWindow = Window & {
 SpeechRecognition?: new () => VoiceRecognition;
 webkitSpeechRecognition?: new () => VoiceRecognition;
};
const voiceAssistant = document.createElement('div');
voiceAssistant.className = 'voice-assistant';
voiceAssistant.innerHTML = '<button class="voice-mic" type="button" aria-label="Start voice control"><span class="voice-mic-icon">●</span><span class="voice-mic-label">VOICE</span></button><div class="voice-feedback" aria-live="polite"><b class="voice-status">VOICE CONTROL</b><span class="voice-message">Tap and say “turn on the bedroom lights”.</span></div>';
host.append(voiceAssistant);
const voiceButton = voiceAssistant.querySelector<HTMLButtonElement>('.voice-mic')!;
const voiceStatus = voiceAssistant.querySelector<HTMLElement>('.voice-status')!;
const voiceMessage = voiceAssistant.querySelector<HTMLElement>('.voice-message')!;
const Recognition = (window as VoiceWindow).SpeechRecognition || (window as VoiceWindow).webkitSpeechRecognition;
let voiceRecognition: VoiceRecognition | null = null;
let voiceListening = false;
function speakVoiceReply(message: string): void {
 voiceMessage.textContent = message;
 if ('speechSynthesis' in window) {
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.lang = 'en-NG'; utterance.rate = .96; utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
 }
}
function roomCircuitsForVoice(room: string): Circuit[] {
 const all = [...circuitMap.values()];
 const groups: Record<string,string[]> = {
  living: ['Cove','Wall accents','Pendant','Media wall','Chandelier','Sconces','Step lights','Floor lamp'],
  bedroom: ['Bedroom ceiling','Bedside lamps','Bedroom cove','Wardrobe lights'],
  kitchen: ['Kitchen ceiling','Worktop lights','Island pendants','Cabinet glow'],
  bathroom: ['Bathroom'],
  utility: ['Power room']
 };
 return all.filter(item => (groups[room] || []).includes(item.name));
}
function runVoiceCommand(raw: string): void {
 const command = raw.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 const wantsOff = /\b(off|switch off|turn off|shut down|extinguish)\b/.test(command);
 const wantsOn = /\b(on|switch on|turn on|light up|activate)\b/.test(command);
 if (!wantsOff && !wantsOn) { speakVoiceReply('I heard ' + raw + '. Please say turn on or turn off, followed by a room or light.'); return; }
 if (/\b(tv|television)\b/.test(command) && wantsOff && !/\b(tv light|television light|media wall)\b/.test(command)) {
  speakVoiceReply('The television stays on. I can control its ambient media wall lighting instead.');
  return;
 }
 const room = /\b(bedroom|bed room)\b/.test(command) ? 'bedroom'
  : /\b(kitchen)\b/.test(command) ? 'kitchen'
  : /\b(bathroom|bath room)\b/.test(command) ? 'bathroom'
  : /\b(power room|utility room|inverter room)\b/.test(command) ? 'utility'
  : /\b(living room|sitting room|lounge)\b/.test(command) ? 'living' : '';
 const allLights = /\b(all lights|every light|whole house|entire house)\b/.test(command);
 if (allLights) {
  circuitMap.forEach(item => { item.on = wantsOn; animateCircuit(item); updateCircuitButton(item); });
  updateOrbMenu(); syncRoomAtmosphere();
  speakVoiceReply(wantsOn ? 'All house lighting circuits are on.' : 'All house lighting circuits are off. The television remains on.');
  return;
 }
 const source = room ? roomCircuitsForVoice(room) : circuitsForRoom();
 if (!source.length) { speakVoiceReply('I cannot find lighting circuits for that room yet.'); return; }
 let target: Circuit | undefined;
 if (/\b(tv light|television light|media wall|tv backlight)\b/.test(command)) target = circuitMap.get('Media wall');
 else if (/\b(chandelier)\b/.test(command)) target = source.find(item => item.name === 'Chandelier');
 else if (/\b(cove)\b/.test(command)) target = source.find(item => /cove/i.test(item.name));
 else if (/\b(bedside|reading lamp)\b/.test(command)) target = source.find(item => item.name === 'Bedside lamps');
 else if (/\b(worktop|counter)\b/.test(command)) target = source.find(item => item.name === 'Worktop lights');
 else if (/\b(cabinet)\b/.test(command)) target = source.find(item => item.name === 'Cabinet glow');
 else if (/\b(pendant)\b/.test(command)) target = source.find(item => /pendant/i.test(item.name));
 else if (/\b(wardrobe)\b/.test(command)) target = source.find(item => item.name === 'Wardrobe lights');
 else if (/\b(floor lamp)\b/.test(command)) target = source.find(item => item.name === 'Floor lamp');
 else if (/\b(wall|sconce|accent)\b/.test(command)) target = source.find(item => /wall accents|sconces/i.test(item.name));
 if (target && !source.includes(target) && target.name !== 'Media wall') target = undefined;
 if (target) {
  target.on = wantsOn; animateCircuit(target); updateCircuitButton(target); updateOrbMenu(); syncRoomAtmosphere();
  speakVoiceReply(target.name + ' lights are now ' + (wantsOn ? 'on.' : 'off.'));
  return;
 }
 source.forEach(item => { item.on = wantsOn; animateCircuit(item); updateCircuitButton(item); });
 updateOrbMenu(); syncRoomAtmosphere();
 const roomLabel = room || (activeRoomKey === 'overview' ? 'living room' : activeRoomKey);
 speakVoiceReply('The ' + roomLabel + ' lights are now ' + (wantsOn ? 'on.' : 'off.'));
}
if (!Recognition) {
 voiceStatus.textContent = 'VOICE UNAVAILABLE';
 voiceMessage.textContent = 'Voice input is not supported in this browser. Use the lighting switches or try a supported Chrome browser.';
 voiceButton.disabled = true;
 voiceButton.setAttribute('aria-label','Voice input unavailable');
} else {
 voiceRecognition = new Recognition();
 voiceRecognition.lang = 'en-NG'; voiceRecognition.interimResults = false; voiceRecognition.maxAlternatives = 1;
 voiceRecognition.onstart = () => { voiceListening = true; voiceAssistant.classList.add('is-listening'); voiceStatus.textContent = 'LISTENING'; voiceMessage.textContent = 'Speak your lighting command…'; voiceButton.setAttribute('aria-label','Stop voice control'); };
 voiceRecognition.onend = () => { voiceListening = false; voiceAssistant.classList.remove('is-listening'); voiceStatus.textContent = 'VOICE CONTROL'; voiceButton.setAttribute('aria-label','Start voice control'); };
 voiceRecognition.onerror = event => { speakVoiceReply(event.error === 'not-allowed' ? 'Microphone permission was blocked. Allow microphone access in your browser settings.' : 'I could not hear that clearly. Tap the microphone and try again.'); };
 voiceRecognition.onresult = event => { const heard = event.results[0]?.[0]?.transcript || ''; voiceStatus.textContent = 'I HEARD'; voiceMessage.textContent = '“' + heard + '”'; if (heard) runVoiceCommand(heard); };
 voiceButton.addEventListener('click', () => {
  if (!voiceRecognition) return;
  if (voiceListening) { voiceRecognition.stop(); return; }
  try { window.speechSynthesis?.cancel(); voiceRecognition.start(); }
  catch { speakVoiceReply('Voice control could not start. Please try again.'); }
 });
}


// Room navigation is tucked behind one small sidebar handle.
const roomSidebarToggle=document.createElement('button');
roomSidebarToggle.className='room-sidebar-toggle'; roomSidebarToggle.type='button';
roomSidebarToggle.setAttribute('aria-expanded','false'); roomSidebarToggle.innerHTML='<span>⌂</span><small>ROOMS</small>';
roomSidebarToggle.hidden=true;
host.append(roomSidebarToggle);
const roomDock=document.querySelector<HTMLElement>('.room-dock');
function enterHouse(destination:ViewKey='overview'):void {
 if(!isExterior)return;
 isExterior=false;
 interiorObjects.forEach((object)=>{object.visible=true;});
 exterior.visible=true;
 hotspotsRoot!.style.display=''; orb.hidden=false; roomSidebarToggle.hidden=false;
 const dragHint=document.querySelector<HTMLElement>('.drag-hint'); if(dragHint)dragHint.style.display='';
 selectView(destination);
 const destinationView=views[destination];
 // Pass through the entry, then move to the room selected by the exterior sensor.
 gsap.killTweensOf(cameraTarget.position); gsap.killTweensOf(lookTarget.position);
 cameraTarget.position.set(0,7.5,29); lookTarget.position.set(0,4.2,0);
 const duration=reducedMotion?0:(window.innerWidth<760?1.5:1.9);
 const entry=gsap.timeline({onComplete:()=>{exterior.visible=false;syncRoomCircuitLights();}});
 entry.to(cameraTarget.position,{x:0,y:4.7,z:12.5,duration:duration*.4,ease:'power2.inOut'},0);
 entry.to(lookTarget.position,{x:0,y:3.6,z:1.2,duration:duration*.4,ease:'power2.inOut'},0);
 entry.to(cameraTarget.position,{x:destinationView.position[0],y:destinationView.position[1],z:destinationView.position[2],duration:duration*.6,ease:'power2.out'},duration*.4);
 entry.to(lookTarget.position,{x:destinationView.target[0],y:destinationView.target[1],z:destinationView.target[2],duration:duration*.6,ease:'power2.out'},duration*.4);
}
roomSidebarToggle.addEventListener('click',()=>{
  const open=roomDock?.classList.toggle('is-open') ?? false;
  roomSidebarToggle.classList.toggle('is-open',open);
  roomSidebarToggle.setAttribute('aria-expanded',String(open));
});
roomDock?.querySelectorAll<HTMLButtonElement>('[data-room]').forEach(button=>button.addEventListener('click',()=>{
  roomDock.classList.remove('is-open'); roomSidebarToggle.classList.remove('is-open');
  roomSidebarToggle.setAttribute('aria-expanded','false');
}));


/* Scroll-driven architectural journey: the pinned 3D scene follows the visitor's scroll. */
const journeyRooms: {key:ViewKey;label:string}[] = [
 {key:'overview',label:'LIVING ROOM'},
 {key:'bedroom',label:'BEDROOM'},
 {key:'kitchen',label:'KITCHEN'},
 {key:'bathroom',label:'BATHROOM'},
 {key:'utility',label:'POWER ROOM'},
 {key:'lighting',label:'LIGHTING DESIGN'}
];
const journeyTrack=document.querySelector<HTMLElement>('#journey-scroll');
let currentJourneyStep=-1;
const journeyProgressFill=document.querySelector<HTMLElement>('.journey-progress i');
const journeyCue=document.querySelector<HTMLElement>('.journey-cue');
function paintJourneyRoom(key:ViewKey):void {
 const item=views[key];
 content!.innerHTML=`<p class="content-eyebrow">${item.eyebrow}</p><h1 data-showcase-title aria-live="off">${item.title.replace('\\n','<br>')}</h1><p class="content-copy">${item.copy}</p><div class="content-actions"><a class="primary-action" href="${WA}" target="_blank" rel="noreferrer">Ask Chokyboi about this <span aria-hidden="true">↗</span></a><span class="response-note"><i></i> SCROLL TO EXPLORE</span></div>`;
 activeRoomKey=roomForView(key);
 updateOrbMenu();
 syncRoomCircuitLights();
 syncRoomAtmosphere();
 document.querySelectorAll<HTMLButtonElement>('[data-room]').forEach(button=>button.classList.toggle('is-active',button.dataset.room===key));
}
function setJourneyStep(step:number):void {
 if(step===currentJourneyStep)return;
 currentJourneyStep=step;
 if(step<0){
  isExterior=true; exterior.visible=true;
  scene.background = new THREE.Color('#07101f');
  if(scene.fog)scene.fog.color.set('#07101f');
  interiorObjects.forEach(object=>{object.visible=false;});
  hotspotsRoot!.style.display='none'; orb.hidden=true; roomSidebarToggle.hidden=true;
  content!.innerHTML='<p class="content-eyebrow">CHOKYBOI / THE ELECTRICAL HOME</p><h1 data-showcase-title>A home wired for the way you live.</h1><p class="content-copy">A considered glass residence. Scroll to step inside and explore the electrical work room by room.</p><div class="content-actions"><span class="response-note"><i></i> SCROLL TO ENTER</span></div>';
  setShowcasePhrases(['A home wired for the way you live.','Thoughtful spaces. Carefully powered.','Scroll to explore every room.']);
  return;
 }
 isExterior=false; exterior.visible=false;
 interiorObjects.forEach(object=>{object.visible=true;});
 hotspotsRoot!.style.display='';
 orb.hidden=false; roomSidebarToggle.hidden=false;
 const key=journeyRooms[step-1].key;
 paintJourneyRoom(key);
}
if(journeyTrack){
 gsap.set(cameraTarget.position,{x:0,y:7.5,z:29});
 gsap.set(lookTarget.position,{x:0,y:4.2,z:0});
 const journeyTimeline=gsap.timeline({
  defaults:{ease:'none'},
  scrollTrigger:{
   trigger:'#room',start:'top top',end:'bottom bottom',
   scrub:reducedMotion?true:(isMobile ? 0.45 : 0.6),invalidateOnRefresh:true,
   onLeave:()=>setJourneyStep(journeyRooms.length),
   onLeaveBack:()=>setJourneyStep(-1)
  }
 });
 const journeyStops=[{position:[0,3.35,8],target:[0,2.3,-2]},{position:[18,3.45,9.8],target:[18,2.25,-.35]},{position:[-18,3.25,8],target:[-18,2.2,-1]},{position:[0,3.25,-10],target:[0,2.2,-19]},{position:[18,3.25,-10],target:[18,2.2,-19]},{position:[0,3.1,7.1],target:[0,4.9,0]}] as const;
 journeyStops.forEach((stop,index)=>{
  journeyTimeline.to(cameraTarget.position,{x:stop.position[0],y:stop.position[1],z:stop.position[2],duration:1},index);
  journeyTimeline.to(lookTarget.position,{x:stop.target[0],y:stop.target[1],z:stop.target[2],duration:1},index);
 });
 journeyTimeline.eventCallback('onUpdate',()=>{
  const progress=journeyTimeline.progress();
  if(journeyProgressFill)journeyProgressFill.style.transform=`scaleX(${progress})`;
  const firstRoomBoundary=1/journeyRooms.length;
  const step=Math.min(journeyRooms.length,Math.max(1,Math.ceil(progress*journeyRooms.length-0.00001)));
  if(journeyCue){
   journeyCue.innerHTML=progress>.985?'JOURNEY COMPLETE <span>✓</span>':
    progress<firstRoomBoundary?'SCROLL TO ENTER THE HOME <span>↓</span>':
    `${String(step).padStart(2,'0')} / ${journeyRooms[step-1].label} <span>↓</span>`;
  }
  setJourneyStep(progress<firstRoomBoundary?-1:step);
 });
 setJourneyStep(-1);
 ScrollTrigger.refresh();
}

const allOffButton = document.querySelector<HTMLButtonElement>('#all-off');
allOffButton?.addEventListener('click', () => { for (const circuit of circuitMap.values()) { circuit.on = false; animateCircuit(circuit); updateCircuitButton(circuit); } allOffButton.classList.add('is-active'); allOffButton.setAttribute('aria-pressed', 'true'); gsap.fromTo(allOffButton, { scale: .96, y: 1 }, { scale: 1, y: 0, duration: reducedMotion ? 0 : .38, ease: 'back.out(1.7)', overwrite: 'auto' }); syncRoomAtmosphere(); showNightOverview(); });
syncRoomAtmosphere();

let pointerOrigin = { x: 0, y: 0 };
renderer.domElement.addEventListener('pointerdown', (event) => { pointerOrigin = { x: event.clientX, y: event.clientY }; dragging = { x: event.clientX, y: event.clientY }; renderer.domElement.setPointerCapture(event.pointerId); });
const exteriorRaycaster=new THREE.Raycaster();
const exteriorPointer=new THREE.Vector2();
const switchRaycaster = new THREE.Raycaster();
const switchPointer = new THREE.Vector2();
renderer.domElement.addEventListener('pointerup', (event) => {
  const moved = Math.hypot(event.clientX - pointerOrigin.x, event.clientY - pointerOrigin.y);
  if(moved<8&&isExterior){
    const rect=renderer.domElement.getBoundingClientRect();
    exteriorPointer.x=((event.clientX-rect.left)/rect.width)*2-1;
    exteriorPointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
    exteriorRaycaster.setFromCamera(exteriorPointer,camera);
    const sensorHit=exteriorRaycaster.intersectObjects(exteriorTargets,false)[0]?.object;
    if(sensorHit)enterHouse((sensorHit.userData.room as ViewKey|undefined)??'overview');
  }
  if(moved<8&&!isExterior&&interactiveSwitches.length){
    const rect = renderer.domElement.getBoundingClientRect();
    switchPointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    switchPointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    switchRaycaster.setFromCamera(switchPointer, camera);
    const hit = switchRaycaster.intersectObjects(interactiveSwitches, true)[0];
    const name = hit?.object.userData.circuitName as string | undefined;
    const target = name ? circuitMap.get(name) : undefined;
    if (target) requestSwitchControl(target);
  }
  dragging = null;
});
renderer.domElement.addEventListener('pointercancel', () => { dragging = null; });
renderer.domElement.addEventListener('pointermove', (event) => { if (!dragging) return; orbit.yaw += (event.clientX - dragging.x) * .004; orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + (event.clientY - dragging.y) * .003, -.42, .48); dragging = { x: event.clientX, y: event.clientY }; });
function resize(): void { const w = host!.clientWidth; const h = host!.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(window.devicePixelRatio,w<760?1.12:1.4)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 700 ? 63 : 51; camera.updateProjectionMatrix(); }
const observer = new ResizeObserver(resize); observer.observe(host); resize();
let lastRenderedAt=0;
const renderInterval=window.innerWidth<760?1000/30:1000/60;
const projectedHotspot=new THREE.Vector3();
renderer.setAnimationLoop((time=0)=>{
 if(time-lastRenderedAt<renderInterval)return; lastRenderedAt=time;
 if(isExterior)exteriorNightTexture.offset.x=(time*0.000002)%1;
 camera.position.copy(cameraTarget.position); camera.lookAt(lookTarget.position); camera.rotateY(orbit.yaw); camera.rotateX(orbit.pitch);
 if(!isExterior)for(const spot of hotspots){projectedHotspot.copy(spot.point).project(camera);const visible=projectedHotspot.z>-1&&projectedHotspot.z<1&&Math.abs(projectedHotspot.x)<1.18&&Math.abs(projectedHotspot.y)<1.14;spot.button.style.display=visible?'flex':'none';if(visible){spot.button.style.left=`${(projectedHotspot.x*.5+.5)*host!.clientWidth}px`;spot.button.style.top=`${(-projectedHotspot.y*.5+.5)*host!.clientHeight}px`;}}
 renderer.render(scene,camera);
});
window.addEventListener('beforeunload', () => { observer.disconnect(); renderer.dispose(); screenTexture.dispose(); exteriorNightTexture.dispose(); exteriorSkyPhotoMaterial.map?.dispose(); });