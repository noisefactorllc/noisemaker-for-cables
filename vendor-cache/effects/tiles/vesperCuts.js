/* tiles/vesperCuts */
var t=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var a=new t({name:"Vesper Cuts",func:"vesperCuts",namespace:"tiles",description:"Pale birds follow a drifting arc through a field of diving bats. Adjust the scallops along their shared wing edges.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"wing scallops",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileVesperCuts",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

vesperCuts().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileVesperCuts:{glsl:`#version 300 es
precision highp float;
precision highp int;

uniform vec2 fullResolution;
uniform vec2 tileOffset;
uniform float time;
uniform float zoom;
uniform float angle;
uniform float phase;
uniform float shape;
uniform float relief;
uniform float motion;
uniform float hue;
out vec4 fragColor;

const float TAU = 6.28318530718;

float px() {
    return 2.0 / (fullResolution.y * zoom);
}

vec2 rot(vec2 p, float a) {
    return cos(a) * p + sin(a) * vec2(-p.y, p.x);
}

float cell(float x) {
    return fract(x + 0.5) - 0.5;
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float pulse(float a) {
    return 0.5 + 0.5 * cos(a);
}

float aa(float dist, float width) {
    float w = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

float vesperBand(float column, float spread) {
    float r = column / spread;
    float density = exp(-0.5 * r * r);
    float ramp = clamp((0.714 - density) / 0.579, 0.0, 1.0);
    return mix(ramp, ramp * ramp * (3.0 - 2.0 * ramp), 0.27);
}

vec3 pattern(vec2 p, float t) {
    vec2 localPoint = rot(p, 0.049 + 0.067 * travelAmount() * sin(2.0 * t));
    float bend = 0.391 + 0.098 * travelAmount() * sin(t);
    float centre = -0.182 + 0.131 * travelAmount() * cos(t);
    float hyperX = 0.569 * (localPoint.x - centre) + sinh(bend);
    float hyperY = sinh(0.81 * localPoint.y);
    float hyperZ = sqrt(1.0 + hyperX * hyperX + hyperY * hyperY);
    float normalArc = asinh(cosh(bend) * hyperX - sinh(bend) * hyperZ);
    float alongArc = asinh(hyperY / cosh(normalArc));
    vec2 plane = vec2(2.71 * normalArc, 2.67 * alongArc);
    float x = abs(cell(plane.x));
    float b = 0.5 - x;
    float wing = floor(plane.x * 2.0) * 0.5 + 0.25;
    float spread = 0.789 + 0.069 * travelAmount() * cos(2.0 * t);
    float stage = vesperBand(wing, spread);
    float birdStage = vesperBand(floor(plane.x + 0.5), spread);
    float batStage = vesperBand(floor(plane.x) + 0.5, spread);
    float feathers = 1.0 - birdStage;
    float membrane = batStage;
    float w = 0.54 * max(fwidth(plane.x), fwidth(plane.y));
    float stroke = 0.077 * sin(2.0 * t + 1.41 * plane.x);
    float lift = travelAmount() * (stroke * sin(TAU * x) + 0.151 * cos(t + 0.57 * plane.x));
    float y = plane.y - lift;
    float head = 0.175 * bell(15.0 * x) + 0.126 * max(0.0, 1.0 - x * 23.0);
    float sweep = 0.251 * smoothstep(0.071, 0.39, x) - 0.181 * smoothstep(0.39, 0.5, x);
    float birdTop = 0.113 + head + sweep;
    float tail = 0.239 * bell(x * 17.0) + 0.149 * bell((x - 0.045) * 67.0);
    float birdBottom = -0.133 - tail + 0.204 * smoothstep(0.21, 0.5, x) - 0.055 * pow(pulse(TAU * x * 7.0), 3.0);
    float ears = max(0.0, 1.0 - abs(b - 0.059) * 27.0);
    float batTop = 0.179 + 0.072 * smoothstep(0.0, 0.124, b) - 0.221 * ears;
    batTop += -0.283 * smoothstep(0.12, 0.307, b) + 0.445 * smoothstep(0.303, 0.5, b);
    float scallop = abs(cell((b - 0.021) * 6.53)) * 2.0;
    float web = (0.127 + 0.139 * shape) * (1.0 - sqrt(max(0.0, 1.0 - scallop * scallop)));
    float batBottom = 0.068 - 0.389 * smoothstep(0.0, 0.151, b) - 0.136 * smoothstep(0.301, 0.5, b) + web;
    float endLock = smoothstep(0.0, 0.048, min(x, b));
    float hi = mix(birdTop, batTop, stage * endLock);
    float lo = min(hi - 0.043, mix(birdBottom, batBottom, stage * endLock));
    float middle = 0.5 * (lo + hi);
    float avian = cell(y - middle) + middle;
    float nocturne = cell(y - middle - 0.5) + middle + 0.5;
    float edge = (hi - lo) * 0.5 - abs(avian - middle);
    vec3 ink = vec3(0.034, 0.031, 0.087);
    vec3 gold = vec3(0.995, 0.686, 0.229);
    vec3 ivory = vec3(0.978, 0.879, 0.663);
    vec3 teal = vec3(0.086, 0.29, 0.342);
    vec3 coral = vec3(0.946, 0.243, 0.125);
    vec3 bird = mix(ivory, gold, 0.81 * smoothstep(0.14, 0.91, birdStage));
    float distanceToTip = hi - avian;
    float plume = abs(cell((x - 0.38 * avian) * 8.2)) * 0.122;
    float fan = clamp((avian - lo) / max(hi - lo, 0.025), 0.0, 1.0);
    float goldLine = abs(fan - 0.17) * max(hi - lo, 0.025);
    bird = mix(bird, mix(teal, ivory, birdStage), aa(goldLine - 0.011, w) * smoothstep(0.057, 0.123, x));
    bird *= 0.77 + 0.19 * fan + 0.12 * bell(plume * 32.0);
    float wingMask = max(0.073 - x, 0.067 - distanceToTip);
    float plumeCut = max(wingMask, plume - 0.019);
    bird = mix(bird, mix(teal, coral, birdStage), aa(plumeCut + 0.012 * (1.0 - feathers), w));
    float mantle = max(0.076 - x, abs(distanceToTip - 0.041) - 0.013);
    bird = mix(bird, coral, aa(mantle + 0.036 * (1.0 - feathers), w));
    float body = length(vec2(3.17 * x, avian - 0.035)) - 0.258;
    float crown = length(vec2(x, 0.84 * (avian - 0.195))) - 0.069;
    body = min(body, crown);
    bird = mix(bird, teal, aa(body + 0.29 * (1.0 - feathers), w));
    float beak = max(x - 0.047, 0.285 - avian);
    bird = mix(bird, coral, aa(beak + 0.078 * (1.0 - feathers), w));
    float eye = length(vec2(x - 0.035, avian - 0.206));
    bird = mix(bird, ivory, aa(eye - 0.022 + 0.045 * (1.0 - feathers), w));
    float spine = max(0.007 - x, abs(avian + 0.062) - 0.11);
    bird = mix(bird, ivory, aa(max(spine, x - 0.024) + 0.027 * (1.0 - feathers), w));
    bird += ivory * 0.21 * relief * feathers * bell((edge - 0.038) * 47.0);
    vec3 bat = ink + vec3(0.156, 0.048, 0.136) * membrane;
    float stretch = 1.0 - hi + lo;
    float wingV = clamp((nocturne - hi) / max(0.035, stretch), 0.0, 1.0);
    float lining = abs(wingV - 0.875) * stretch;
    vec3 filigree = mix(vec3(0.059, 0.38, 0.46), vec3(0.92, 0.41, 0.112), membrane);
    bat = mix(bat, filigree, aa(lining - 0.012, w) * smoothstep(0.047, 0.112, b));
    float crest = abs(nocturne - hi - 0.069);
    float outline = max(0.093 - b, crest - 0.017);
    bat = mix(bat, mix(teal, gold, membrane), aa(outline + 0.012 * (1.0 - membrane), w));
    float ray = abs(cell((b - 0.24) * 7.62 / (0.72 + wingV))) * 0.148;
    float vein = max(max(0.091 - b, ray - 0.018), 0.093 - (nocturne - hi));
    bat += filigree * 0.46 * relief * bell(ray * 31.0) * smoothstep(0.078, 0.139, b);
    bat = mix(bat, filigree, aa(vein + 0.009 * (1.0 - membrane), w));
    float muzzle = length(vec2(2.23 * b, nocturne - 0.43)) - 0.261;
    bat = mix(bat, ink, aa(muzzle + 0.282 * (1.0 - membrane), w));
    float glare = length(vec2(b - 0.043, nocturne - 0.282 - 0.61 * b));
    bat = mix(bat, gold, aa(glare - 0.028 + 0.05 * (1.0 - membrane), w));
    float fang = max(b - 0.028, abs(nocturne - 0.229) - 0.021 + 0.41 * b);
    bat = mix(bat, coral, aa(fang + 0.059 * (1.0 - membrane), w));
    bat += gold * relief * membrane * 0.41 * bell((edge + 0.034) * 64.0);
    // The same contour encloses both flocks, even at the steep wing tips.
    float localWidth = max(w, 0.5 * fwidth(edge));
    vec3 col = mix(bat, bird, aa(-edge, localWidth));
    return mix(col, ink, aa(abs(edge) - 0.007, localWidth) * min(1.0, 0.014 / localWidth));
}

void main() {
    vec2 p = (2.0 * (gl_FragCoord.xy + tileOffset) - fullResolution) / (fullResolution.y * zoom);
    float t = TAU * fract(time + phase);
    if (motion == 0.0) { t = TAU * fract(phase); }
    vec3 color = pattern(rot(p, -angle * TAU), t);
    // Rotate chroma around the neutral axis without changing the grays.
    vec3 axis = vec3(0.57735026919);
    float a = TAU * hue;
    vec3 shifted = color * cos(a) + cross(axis, color) * sin(a) + axis * dot(axis, color) * (1.0 - cos(a));
    fragColor = vec4(clamp(shifted, vec3(0.0), vec3(1.0)), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> fullResolution: vec2f;
@group(0) @binding(1) var<uniform> time: f32;
@group(0) @binding(2) var<uniform> zoom: f32;
@group(0) @binding(3) var<uniform> angle: f32;
@group(0) @binding(4) var<uniform> phase: f32;
@group(0) @binding(5) var<uniform> shape: f32;
@group(0) @binding(6) var<uniform> relief: f32;
@group(0) @binding(7) var<uniform> motion: f32;
@group(0) @binding(8) var<uniform> hue: f32;
@group(0) @binding(9) var<uniform> tileOffset: vec2f;

const TAU: f32 = 6.28318530718;

fn px() -> f32 {
    return 2.0 / (fullResolution.y * zoom);
}

fn rot(p: vec2f, a: f32) -> vec2f {
    return cos(a) * p + sin(a) * vec2f(-p.y, p.x);
}

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn pulse(a: f32) -> f32 {
    return 0.5 + 0.5 * cos(a);
}

fn aa(dist: f32, width: f32) -> f32 {
    var w: f32 = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn vesperBand(column: f32, spread: f32) -> f32 {
    var r: f32 = column / spread;
    var density: f32 = exp(-0.5 * r * r);
    var ramp: f32 = clamp((0.714 - density) / 0.579, 0.0, 1.0);
    return mix(ramp, ramp * ramp * (3.0 - 2.0 * ramp), 0.27);
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var localPoint: vec2f = rot(p, 0.049 + 0.067 * travelAmount() * sin(2.0 * t));
    var bend: f32 = 0.391 + 0.098 * travelAmount() * sin(t);
    var centre: f32 = -0.182 + 0.131 * travelAmount() * cos(t);
    var hyperX: f32 = 0.569 * (localPoint.x - centre) + sinh(bend);
    var hyperY: f32 = sinh(0.81 * localPoint.y);
    var hyperZ: f32 = sqrt(1.0 + hyperX * hyperX + hyperY * hyperY);
    var normalArc: f32 = asinh(cosh(bend) * hyperX - sinh(bend) * hyperZ);
    var alongArc: f32 = asinh(hyperY / cosh(normalArc));
    var plane: vec2f = vec2f(2.71 * normalArc, 2.67 * alongArc);
    var x: f32 = abs(cell(plane.x));
    var b: f32 = 0.5 - x;
    var wing: f32 = floor(plane.x * 2.0) * 0.5 + 0.25;
    var spread: f32 = 0.789 + 0.069 * travelAmount() * cos(2.0 * t);
    var stage: f32 = vesperBand(wing, spread);
    var birdStage: f32 = vesperBand(floor(plane.x + 0.5), spread);
    var batStage: f32 = vesperBand(floor(plane.x) + 0.5, spread);
    var feathers: f32 = 1.0 - birdStage;
    var membrane: f32 = batStage;
    var w: f32 = 0.54 * max(fwidth(plane.x), fwidth(plane.y));
    var stroke: f32 = 0.077 * sin(2.0 * t + 1.41 * plane.x);
    var lift: f32 = travelAmount() * (stroke * sin(TAU * x) + 0.151 * cos(t + 0.57 * plane.x));
    var y: f32 = plane.y - lift;
    var head: f32 = 0.175 * bell(15.0 * x) + 0.126 * max(0.0, 1.0 - x * 23.0);
    var sweep: f32 = 0.251 * smoothstep(0.071, 0.39, x) - 0.181 * smoothstep(0.39, 0.5, x);
    var birdTop: f32 = 0.113 + head + sweep;
    var tail: f32 = 0.239 * bell(x * 17.0) + 0.149 * bell((x - 0.045) * 67.0);
    var birdBottom: f32 = -0.133 - tail + 0.204 * smoothstep(0.21, 0.5, x) - 0.055 * pow(pulse(TAU * x * 7.0), 3.0);
    var ears: f32 = max(0.0, 1.0 - abs(b - 0.059) * 27.0);
    var batTop: f32 = 0.179 + 0.072 * smoothstep(0.0, 0.124, b) - 0.221 * ears;
    batTop += -0.283 * smoothstep(0.12, 0.307, b) + 0.445 * smoothstep(0.303, 0.5, b);
    var scallop: f32 = abs(cell((b - 0.021) * 6.53)) * 2.0;
    var web: f32 = (0.127 + 0.139 * shape) * (1.0 - sqrt(max(0.0, 1.0 - scallop * scallop)));
    var batBottom: f32 = 0.068 - 0.389 * smoothstep(0.0, 0.151, b) - 0.136 * smoothstep(0.301, 0.5, b) + web;
    var endLock: f32 = smoothstep(0.0, 0.048, min(x, b));
    var hi: f32 = mix(birdTop, batTop, stage * endLock);
    var lo: f32 = min(hi - 0.043, mix(birdBottom, batBottom, stage * endLock));
    var middle: f32 = 0.5 * (lo + hi);
    var avian: f32 = cell(y - middle) + middle;
    var nocturne: f32 = cell(y - middle - 0.5) + middle + 0.5;
    var edge: f32 = (hi - lo) * 0.5 - abs(avian - middle);
    var ink: vec3f = vec3f(0.034, 0.031, 0.087);
    var gold: vec3f = vec3f(0.995, 0.686, 0.229);
    var ivory: vec3f = vec3f(0.978, 0.879, 0.663);
    var teal: vec3f = vec3f(0.086, 0.29, 0.342);
    var coral: vec3f = vec3f(0.946, 0.243, 0.125);
    var bird: vec3f = mix(ivory, gold, 0.81 * smoothstep(0.14, 0.91, birdStage));
    var distanceToTip: f32 = hi - avian;
    var plume: f32 = abs(cell((x - 0.38 * avian) * 8.2)) * 0.122;
    var fan: f32 = clamp((avian - lo) / max(hi - lo, 0.025), 0.0, 1.0);
    var goldLine: f32 = abs(fan - 0.17) * max(hi - lo, 0.025);
    bird = mix(bird, mix(teal, ivory, birdStage), aa(goldLine - 0.011, w) * smoothstep(0.057, 0.123, x));
    bird *= 0.77 + 0.19 * fan + 0.12 * bell(plume * 32.0);
    var wingMask: f32 = max(0.073 - x, 0.067 - distanceToTip);
    var plumeCut: f32 = max(wingMask, plume - 0.019);
    bird = mix(bird, mix(teal, coral, birdStage), aa(plumeCut + 0.012 * (1.0 - feathers), w));
    var mantle: f32 = max(0.076 - x, abs(distanceToTip - 0.041) - 0.013);
    bird = mix(bird, coral, aa(mantle + 0.036 * (1.0 - feathers), w));
    var body: f32 = length(vec2f(3.17 * x, avian - 0.035)) - 0.258;
    var crown: f32 = length(vec2f(x, 0.84 * (avian - 0.195))) - 0.069;
    body = min(body, crown);
    bird = mix(bird, teal, aa(body + 0.29 * (1.0 - feathers), w));
    var beak: f32 = max(x - 0.047, 0.285 - avian);
    bird = mix(bird, coral, aa(beak + 0.078 * (1.0 - feathers), w));
    var eye: f32 = length(vec2f(x - 0.035, avian - 0.206));
    bird = mix(bird, ivory, aa(eye - 0.022 + 0.045 * (1.0 - feathers), w));
    var spine: f32 = max(0.007 - x, abs(avian + 0.062) - 0.11);
    bird = mix(bird, ivory, aa(max(spine, x - 0.024) + 0.027 * (1.0 - feathers), w));
    bird += ivory * 0.21 * relief * feathers * bell((edge - 0.038) * 47.0);
    var bat: vec3f = ink + vec3f(0.156, 0.048, 0.136) * membrane;
    var stretch: f32 = 1.0 - hi + lo;
    var wingV: f32 = clamp((nocturne - hi) / max(0.035, stretch), 0.0, 1.0);
    var lining: f32 = abs(wingV - 0.875) * stretch;
    var filigree: vec3f = mix(vec3f(0.059, 0.38, 0.46), vec3f(0.92, 0.41, 0.112), membrane);
    bat = mix(bat, filigree, aa(lining - 0.012, w) * smoothstep(0.047, 0.112, b));
    var crest: f32 = abs(nocturne - hi - 0.069);
    var outline: f32 = max(0.093 - b, crest - 0.017);
    bat = mix(bat, mix(teal, gold, membrane), aa(outline + 0.012 * (1.0 - membrane), w));
    var ray: f32 = abs(cell((b - 0.24) * 7.62 / (0.72 + wingV))) * 0.148;
    var vein: f32 = max(max(0.091 - b, ray - 0.018), 0.093 - (nocturne - hi));
    bat += filigree * 0.46 * relief * bell(ray * 31.0) * smoothstep(0.078, 0.139, b);
    bat = mix(bat, filigree, aa(vein + 0.009 * (1.0 - membrane), w));
    var muzzle: f32 = length(vec2f(2.23 * b, nocturne - 0.43)) - 0.261;
    bat = mix(bat, ink, aa(muzzle + 0.282 * (1.0 - membrane), w));
    var glare: f32 = length(vec2f(b - 0.043, nocturne - 0.282 - 0.61 * b));
    bat = mix(bat, gold, aa(glare - 0.028 + 0.05 * (1.0 - membrane), w));
    var fang: f32 = max(b - 0.028, abs(nocturne - 0.229) - 0.021 + 0.41 * b);
    bat = mix(bat, coral, aa(fang + 0.059 * (1.0 - membrane), w));
    bat += gold * relief * membrane * 0.41 * bell((edge + 0.034) * 64.0);
    // The same contour encloses both flocks, even at the steep wing tips.
    var localWidth: f32 = max(w, 0.5 * fwidth(edge));
    var col: vec3f = mix(bat, bird, aa(-edge, localWidth));
    return mix(col, ink, aa(abs(edge) - 0.007, localWidth) * min(1.0, 0.014 / localWidth));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * (position.xy + tileOffset) - fullResolution) / (fullResolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    if (motion == 0.0) { t = TAU * fract(phase); }
    var color: vec3f = pattern(rot(p, -angle * TAU), t);
    // Rotate chroma around the neutral axis without changing the grays.
    var axis: vec3f = vec3f(0.57735026919);
    var a: f32 = TAU * hue;
    var shifted: vec3f = color * cos(a) + cross(axis, color) * sin(a) + axis * dot(axis, color) * (1.0 - cos(a));
    return vec4f(clamp(shifted, vec3f(0.0), vec3f(1.0)), 1.0);
}
`}},r=null;if(a&&Object.keys(i).length>0){a.shaders||(a.shaders={});for(let[o,n]of Object.entries(i))a.shaders[o]={...n}}a&&r&&(a.help=r);var m="tiles/vesperCuts",p="tiles",u="vesperCuts",d=a;export{d as default,m as effectId,u as effectName,r as help,p as namespace};
