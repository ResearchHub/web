import {
  Color,
  Mesh,
  OrthographicCamera,
  Raycaster,
  Scene as Stage,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three';
import { molecularModel, Part } from './model';
import { clamp01, play, type HeroStart, type Scene } from './scene';

// A slow inspection of a single site. The warm highlight is the question
// being asked. The strand stays intact throughout, regardless of interaction.
const VERTEX = `
  attribute vec4 detail;
  varying vec3 vNormal, vPoint;
  varying vec4 vDetail;
  void main(){
    vNormal = normalMatrix * normal;
    vDetail = detail;
    vPoint = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`;

const FRAGMENT = `
  varying vec3 vNormal, vPoint;
  varying vec4 vDetail;
  uniform vec3 ink, blue, copper, paper;
  uniform float focus, light, picked, phase;
  void main(){
    vec3 n = normalize(vNormal);
    float part = vDetail.x;
    bool dna = part < 1.5;
    bool rung = part > .5 && dna;
    float partner = step(2.5,part);
    vec3 pigment = mix(blue, copper, partner);
    if(dna) pigment = mix(blue,ink,.48);
    if(rung) pigment = mix(blue,paper,.64);
    float sky = dot(n,normalize(vec3(-.54,.85,.44)));
    float shine = max(0.,dot(n,normalize(vec3(-.36,.6,.82))));
    float rim = pow(1.-abs(n.z),2.);
    float occlusion = mix(.19,1.,vDetail.y);
    float tone = smoothstep(-.8,1.,sky)*occlusion;
    vec3 shadow = pigment * vec3(.36,.32,.35);
    vec3 face = mix(pigment*1.39, paper, .22);
    vec3 color = mix(shadow,face, tone);
    color += paper * (pow(shine,16.)*.31 + pow(shine,70.)*.26 + rim*.26) * occlusion;
    color += vec3(.14,.11,.08) * max(-sky,0.) * occlusion;
    // A narrow, bright edge keeps the turns legible against one another.
    color += smoothstep(.86,.99,abs(vDetail.z)) * .18 * occlusion;

    float activePart = 1.-step(.4,abs(part-picked));
    if(dna){
      float d = abs(vPoint.x-focus);
      float heat = exp(-d*d*4.6) * light;
      color = mix(color, copper * 1.47 + paper * (.24 + .36*tone),heat);
    }else{
      // A reflected band follows the selected ribbon to the junction.
      float path = part < 2.5 ? vDetail.w : 1.-vDetail.w;
      float band = 1. - smoothstep(0.,.19,abs(path - phase));
      color += activePart * light * (pigment * .31 + .08);
      color += (paper*.32 + pigment*.32) * band * (.21 + activePart);

      color = mix(color, color*vec3(.70,.74,.81), (1.-activePart)*step(1.5,picked)*.7);
    }
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))))-.5;
    color += grain*.047;
    gl_FragColor = vec4(color, 1.);
  }`;

export const createHero: HeroStart = (canvas, options) => {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const stage = new Stage();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  camera.position.z = 20;
  const color = (name: string) => ({ value: new Color(name).convertLinearToSRGB() });
  const uniforms = {
    ink: color(options.text),
    blue: color(options.ink2),
    copper: color(options.accent),
    paper: color(options.ground),
    focus: { value: 0 },
    light: { value: 1 },
    picked: { value: -1 },
    phase: { value: 0 },
  };
  const material = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms });
  const model = new Mesh(molecularModel(), material);
  stage.add(model);

  const ray = new Raycaster();
  const cursor = new Vector2();
  let age = 0,
    sweep = 0,
    width = 1,
    height = 1,
    turn = 0;
  let picked = -1,
    point = 0,
    linger = 0;
  const clear = () => {
    canvas.style.cursor = '';
    if (picked !== -1) linger = 0.85;
    picked = -1;
  };
  const scene: Scene = {
    stillAt: 4.1,
    resize(w, h) {
      width = w;
      height = h;
      // play() has already sized the backing store for the device.
      renderer.setSize(canvas.width, canvas.height, false);
      const narrow = window.innerWidth < 768;
      const scale = narrow ? Math.min(h / 6.4, w / 7.4) : Math.min(w / 8.22, h / 7.7, 164);
      turn = narrow ? 0.29 : 0.93;
      const cx = narrow ? 0.51 : 0.6;
      const cy = narrow ? 0.52 : 0.54;
      camera.left = (-cx * w) / scale;
      camera.right = ((1 - cx) * w) / scale;
      camera.top = (cy * h) / scale;
      camera.bottom = ((cy - 1) * h) / scale;
      camera.updateProjectionMatrix();
    },
    pointer(x, y) {
      cursor.set((2 * x) / width - 1, 1 - (2 * y) / height);
      ray.setFromCamera(cursor, camera);
      const hit = ray.intersectObject(model, false)[0];
      if (!hit?.face) {
        if (picked !== -1) clear();
        return;
      }
      canvas.style.cursor = 'pointer';
      const next = model.geometry.getAttribute('detail').getX(hit.face.a);
      if (next !== picked) sweep = 0;
      picked = next;
      point = picked < Part.Fanzor ? model.worldToLocal(hit.point).x : 0;
      linger = 1;
    },
    pointerOut: clear,
    step(dt) {
      age += dt;
      sweep += dt;
      const follow = 1 - Math.exp(-dt * 9);
      if (picked < 0) linger = Math.max(0, linger - dt);
      // The guide searches along the strand, then rests at the junction.
      const search = Math.sin(age * 0.68 + 0.2);
      const target = 2.95 * search * search * search;
      const glow = clamp01(1 - Math.abs(target) * 0.36);
      const select = picked >= 0 || linger > 0;
      uniforms.focus.value += ((select ? point : target) - uniforms.focus.value) * follow;
      uniforms.light.value += ((select ? 1 : 0.27 + 0.73 * glow) - uniforms.light.value) * follow;
      if (picked >= 0 || !select) uniforms.picked.value = picked;
      uniforms.phase.value = select ? Math.min(1.3, sweep * 1.2) : (age % 4) / 2.7;
    },
    draw() {
      model.rotation.set(
        0.18 + 0.44 * Math.sin(age * 0.53 + 0.2),
        0.13 * Math.sin(age * 0.41),
        turn + 0.06 * Math.cos(age * 0.39),
        'ZXY'
      );
      renderer.render(stage, camera);
    },
    dispose() {
      model.geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
  return play(canvas, scene, options);
};
