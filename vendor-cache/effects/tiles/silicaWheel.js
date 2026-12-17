/* tiles/silicaWheel */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Silica Wheel",func:"silicaWheel",namespace:"tiles",description:"Diatom-like wheels rotate across a triangular lattice. Adjust the inner discs at the centre of the perforated fans.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"disc diameter",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileSilicaWheel",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

silicaWheel().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileSilicaWheel:{glsl:`#version 300 es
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

vec2 wrap2(vec2 p) {
    return fract(p + vec2(0.5)) - vec2(0.5);
}

float hash21(ivec2 id) {
    uint x = uint(id.x) * 1597334677u + uint(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

float noise2(vec2 p) {
    ivec2 a = ivec2(floor(p));
    vec2 f = fract(p);
    vec2 u = f * f * (vec2(3.0) - 2.0 * f);
    float b = mix(hash21(a), hash21(a + ivec2(1, 0)), u.x);
    float c = mix(hash21(a + ivec2(0, 1)), hash21(a + ivec2(1)), u.x);
    return mix(b, c, u.y);
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float pulse(float a) {
    return 0.5 + 0.5 * cos(a);
}

float angleOf(vec2 p) {
    return atan(p.y, p.x + 0.0000001);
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

vec4 honey(vec2 q) {
    vec2 v = q * vec2(1.0, 0.57735027);
    vec2 a = wrap2(v) * vec2(1.0, 1.73205081);
    vec2 b = wrap2(v - vec2(0.5)) * vec2(1.0, 1.73205081);
    vec2 u = a;
    if (dot(b, b) < dot(a, a)) {
        u = b;
    }
    return vec4(u, floor((q - u) * vec2(2.0, 1.15470054) + vec2(0.5)));
}
float hexRad(vec2 v) {
    return max(abs(v.x), dot(abs(v), vec2(0.5, 0.8660254)));
}

vec3 pattern(vec2 p, float t) {
    vec2 q = rot(p, 0.24) * 2.16 + travelAmount() * vec2(0.62 * sin(t), 0.28 * cos(2.0 * t));
    vec4 h = honey(q);
    float seed = hash21(ivec2(floor(h.zw)));
    float wave = sin(t * 2.0 + h.z * 0.78 + h.w * 1.2);
    vec2 u = rot(h.xy, seed * 2.4 + travelAmount() * (wave * 0.24 + sin(t + seed * 4.0) * 0.46));
    float w = px() * 1.8;
    float r = length(u);
    float a = angleOf(u);
    float spokes = 6.0 + floor(seed * 4.0);
    float rib = a * spokes;
    float lens = 0.056 + shape * 0.164 + 0.033 * travelAmount() * wave;
    float poreRing = floor((r - lens) * 25.0);
    float theta = a * spokes * (3.0 + max(0.0, poreRing)) / TAU;
    vec2 pore = vec2(cell(theta + 0.5 * poreRing), cell((r - lens) * 25.0 - 0.5));
    float hole = aa(length(pore) - 0.323, w * 24.0);
    float spoke = bell(sin(rib) * 13.0);
    float halo = bell((r - 0.46) * 80.0);
    float shore = aa(r - 0.457, w);
    float shell = (0.24 + 0.44 * pulse(rib) + 0.18 * spoke) * (1.0 - 0.73 * hole);
    float seal = 0.18 + 0.28 * pulse(rib) * smoothstep(0.0, lens, r) + 0.5 * bell(95.0 * (r - lens));
    float light = 0.5 + travelAmount() * 0.39 * sin(q.y * 2.2 + q.x - 3.0 * t);
    float inner = r / lens;
    float jewel = 0.52 * bell((inner - 0.57) * 19.0) * pulse(2.0 * rib) + 0.61 * bell(17.0 * inner);
    float star = smoothstep(0.24, 0.33, inner - 0.39 * pow(pulse(rib), 6.0));
    float s = mix((seal + jewel) * star, shell, smoothstep(lens, lens + 0.014, r));
    s += 0.48 * bell((r - 0.424) * 160.0) + halo * (0.59 + 0.45 * pulse(10.0 * rib)) + 0.6 * bell((r - lens) * 155.0);
    vec3 dye = mix(vec3(0.39, 0.72, 0.97), vec3(1.0, 0.69, 0.36), smoothstep(0.16, 1.1, seed + 0.22 * cos(rib)));
    vec3 col = vec3(0.009, 0.047, 0.078) + dye * (0.05 * halo + 0.03 * noise2(q * 41.0));
    dye = mix(dye, vec3(0.74, 0.83, 1.0), 0.37 * pulse(rib + 0.71) * pulse(q.y * 0.53 + q.x));
    col += dye * s * shore * (0.57 + light * 0.73);
    col += relief * vec3(0.74, 0.93, 1.0) * shore * (0.33 * pulse(2.0 * a + travelAmount() * wave * 2.0) * s * s + 0.37 * spoke * halo);
    return col;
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

fn wrap2(p: vec2f) -> vec2f {
    return fract(p + vec2f(0.5)) - vec2f(0.5);
}

fn hash21(id: vec2i) -> f32 {
    var x: u32 = u32(id.x) * 1597334677u + u32(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

fn noise2(p: vec2f) -> f32 {
    let a = vec2i(floor(p));
    var f: vec2f = fract(p);
    var u: vec2f = f * f * (vec2f(3.0) - 2.0 * f);
    var b: f32 = mix(hash21(a), hash21(a + vec2i(1, 0)), u.x);
    var c: f32 = mix(hash21(a + vec2i(0, 1)), hash21(a + vec2i(1)), u.x);
    return mix(b, c, u.y);
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn pulse(a: f32) -> f32 {
    return 0.5 + 0.5 * cos(a);
}

fn angleOf(p: vec2f) -> f32 {
    return atan2(p.y, p.x + 0.0000001);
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

fn honey(q: vec2f) -> vec4f {
    var v: vec2f = q * vec2f(1.0, 0.57735027);
    var a: vec2f = wrap2(v) * vec2f(1.0, 1.73205081);
    var b: vec2f = wrap2(v - vec2f(0.5)) * vec2f(1.0, 1.73205081);
    var u: vec2f = a;
    if (dot(b, b) < dot(a, a)) {
        u = b;
    }
    return vec4f(u, floor((q - u) * vec2f(2.0, 1.15470054) + vec2f(0.5)));
}
fn hexRad(v: vec2f) -> f32 {
    return max(abs(v.x), dot(abs(v), vec2f(0.5, 0.8660254)));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var q: vec2f = rot(p, 0.24) * 2.16 + travelAmount() * vec2f(0.62 * sin(t), 0.28 * cos(2.0 * t));
    var h: vec4f = honey(q);
    var seed: f32 = hash21(vec2i(floor(h.zw)));
    var wave: f32 = sin(t * 2.0 + h.z * 0.78 + h.w * 1.2);
    var u: vec2f = rot(h.xy, seed * 2.4 + travelAmount() * (wave * 0.24 + sin(t + seed * 4.0) * 0.46));
    var w: f32 = px() * 1.8;
    var r: f32 = length(u);
    var a: f32 = angleOf(u);
    var spokes: f32 = 6.0 + floor(seed * 4.0);
    var rib: f32 = a * spokes;
    var lens: f32 = 0.056 + shape * 0.164 + 0.033 * travelAmount() * wave;
    var poreRing: f32 = floor((r - lens) * 25.0);
    var theta: f32 = a * spokes * (3.0 + max(0.0, poreRing)) / TAU;
    var pore: vec2f = vec2f(cell(theta + 0.5 * poreRing), cell((r - lens) * 25.0 - 0.5));
    var hole: f32 = aa(length(pore) - 0.323, w * 24.0);
    var spoke: f32 = bell(sin(rib) * 13.0);
    var halo: f32 = bell((r - 0.46) * 80.0);
    var shore: f32 = aa(r - 0.457, w);
    var shell: f32 = (0.24 + 0.44 * pulse(rib) + 0.18 * spoke) * (1.0 - 0.73 * hole);
    var seal: f32 = 0.18 + 0.28 * pulse(rib) * smoothstep(0.0, lens, r) + 0.5 * bell(95.0 * (r - lens));
    var light: f32 = 0.5 + travelAmount() * 0.39 * sin(q.y * 2.2 + q.x - 3.0 * t);
    var inner: f32 = r / lens;
    var jewel: f32 = 0.52 * bell((inner - 0.57) * 19.0) * pulse(2.0 * rib) + 0.61 * bell(17.0 * inner);
    var star: f32 = smoothstep(0.24, 0.33, inner - 0.39 * pow(pulse(rib), 6.0));
    var s: f32 = mix((seal + jewel) * star, shell, smoothstep(lens, lens + 0.014, r));
    s += 0.48 * bell((r - 0.424) * 160.0) + halo * (0.59 + 0.45 * pulse(10.0 * rib)) + 0.6 * bell((r - lens) * 155.0);
    var dye: vec3f = mix(vec3f(0.39, 0.72, 0.97), vec3f(1.0, 0.69, 0.36), smoothstep(0.16, 1.1, seed + 0.22 * cos(rib)));
    var col: vec3f = vec3f(0.009, 0.047, 0.078) + dye * (0.05 * halo + 0.03 * noise2(q * 41.0));
    dye = mix(dye, vec3f(0.74, 0.83, 1.0), 0.37 * pulse(rib + 0.71) * pulse(q.y * 0.53 + q.x));
    col += dye * s * shore * (0.57 + light * 0.73);
    col += relief * vec3f(0.74, 0.93, 1.0) * shore * (0.33 * pulse(2.0 * a + travelAmount() * wave * 2.0) * s * s + 0.37 * spoke * halo);
    return col;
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
`}},i=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(r))t.shaders[a]={...n}}t&&i&&(t.help=i);var c="tiles/silicaWheel",p="tiles",h="silicaWheel",v=t;export{v as default,c as effectId,h as effectName,i as help,p as namespace};
