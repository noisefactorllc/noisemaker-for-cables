/* tiles/porcelainFret */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Porcelain Fret",func:"porcelainFret",namespace:"tiles",description:"Interlocking enamel keys make a continuous meander. The elbows extend and retract in alternating bands, sending a second line through each channel.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"channel width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePorcelainFret",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

porcelainFret().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tilePorcelainFret:{glsl:`#version 300 es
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

const float PI = 3.14159265359;
float px() {
    return 2.0 / (fullResolution.y * zoom);
}

vec2 rot(vec2 p, float a) {
    return cos(a) * p + sin(a) * vec2(-p.y, p.x);
}

float cell(float x) {
    return fract(x + 0.5) - 0.5;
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

float seg(vec2 p, vec2 a, vec2 b) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / max(0.0000001, dot(d, d)), 0.0, 1.0));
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

vec3 pattern(vec2 p, float t) {
    vec2 g = p * 1.273;
    float w = px() * 1.273;
    float row = floor(g.y + 0.5);
    float odd = 2.0 * fract(row * 0.5);
    float k = 2.0 * t + PI * row;
    float x = g.x + 0.239 * travelAmount() * sin(k) + 0.5 * odd;
    vec2 q = vec2(cell(x), cell(g.y) * (1.0 - 2.0 * odd));
    float elbow = 0.129 + 0.059 * travelAmount() * sin(k + 1.27 + PI * floor(x + 0.5));
    float gauge = 0.031 + 0.034 * shape;
    vec2 v = vec2(abs(q.x), q.y);
    vec2 a = vec2(0.089, 0.343);
    vec2 b = vec2(0.089, -elbow);
    vec2 c = vec2(0.247, -elbow);
    vec2 d = vec2(0.247, elbow);
    vec2 e = vec2(0.406, elbow);
    vec2 f = vec2(0.406, -0.343);
    float da = min(seg(v, vec2(0.511, a.y), a), seg(v, a, b));
    float db = min(seg(v, b, c), seg(v, c, d));
    float dc = min(seg(v, d, e), seg(v, e, f));
    float dd = seg(v, f, vec2(0.0, f.y));
    float dist = min(min(da, db), min(dc, dd));
    float rail = abs(abs(q.y) - 0.461);
    float edge = min(dist - gauge, rail - 0.016);
    vec3 glaze = vec3(0.95, 0.941, 0.847);
    vec3 cobalt = vec3(0.031, 0.167, 0.347);
    vec3 blue = vec3(0.076, 0.496, 0.617);
    float wash = noise2(vec2(x, g.y) * 8.63);
    vec3 enamel = mix(cobalt, blue, 0.489 * wash + 0.42 * pulse(k + 5.07 * x));
    vec3 col = mix(glaze, enamel, aa(edge, w));
    col = mix(col, vec3(0.836, 0.561, 0.269), aa(dist - gauge * 0.271, w));
    col *= 1.0 - 0.63 * relief * bell(99.7 * (edge - 0.007));
    col += glaze * relief * (0.394 * bell(137.4 * (edge + 0.012)) + 0.213 * bell(11.3 * sin(2.72 * g.x + 1.89 * g.y - t)));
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

const PI: f32 = 3.14159265359;
fn px() -> f32 {
    return 2.0 / (fullResolution.y * zoom);
}

fn rot(p: vec2f, a: f32) -> vec2f {
    return cos(a) * p + sin(a) * vec2f(-p.y, p.x);
}

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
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

fn seg(p: vec2f, a: vec2f, b: vec2f) -> f32 {
    var d: vec2f = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / max(0.0000001, dot(d, d)), 0.0, 1.0));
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

fn pattern(p: vec2f, t: f32) -> vec3f {
    var g: vec2f = p * 1.273;
    var w: f32 = px() * 1.273;
    var row: f32 = floor(g.y + 0.5);
    var odd: f32 = 2.0 * fract(row * 0.5);
    var k: f32 = 2.0 * t + PI * row;
    var x: f32 = g.x + 0.239 * travelAmount() * sin(k) + 0.5 * odd;
    var q: vec2f = vec2f(cell(x), cell(g.y) * (1.0 - 2.0 * odd));
    var elbow: f32 = 0.129 + 0.059 * travelAmount() * sin(k + 1.27 + PI * floor(x + 0.5));
    var gauge: f32 = 0.031 + 0.034 * shape;
    var v: vec2f = vec2f(abs(q.x), q.y);
    var a: vec2f = vec2f(0.089, 0.343);
    var b: vec2f = vec2f(0.089, -elbow);
    var c: vec2f = vec2f(0.247, -elbow);
    var d: vec2f = vec2f(0.247, elbow);
    var e: vec2f = vec2f(0.406, elbow);
    var f: vec2f = vec2f(0.406, -0.343);
    var da: f32 = min(seg(v, vec2f(0.511, a.y), a), seg(v, a, b));
    var db: f32 = min(seg(v, b, c), seg(v, c, d));
    var dc: f32 = min(seg(v, d, e), seg(v, e, f));
    var dd: f32 = seg(v, f, vec2f(0.0, f.y));
    var dist: f32 = min(min(da, db), min(dc, dd));
    var rail: f32 = abs(abs(q.y) - 0.461);
    var edge: f32 = min(dist - gauge, rail - 0.016);
    var glaze: vec3f = vec3f(0.95, 0.941, 0.847);
    var cobalt: vec3f = vec3f(0.031, 0.167, 0.347);
    var blue: vec3f = vec3f(0.076, 0.496, 0.617);
    var wash: f32 = noise2(vec2f(x, g.y) * 8.63);
    var enamel: vec3f = mix(cobalt, blue, 0.489 * wash + 0.42 * pulse(k + 5.07 * x));
    var col: vec3f = mix(glaze, enamel, aa(edge, w));
    col = mix(col, vec3f(0.836, 0.561, 0.269), aa(dist - gauge * 0.271, w));
    col *= 1.0 - 0.63 * relief * bell(99.7 * (edge - 0.007));
    col += glaze * relief * (0.394 * bell(137.4 * (edge + 0.012)) + 0.213 * bell(11.3 * sin(2.72 * g.x + 1.89 * g.y - t)));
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
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(i))t.shaders[a]={...n}}t&&r&&(t.help=r);var u="tiles/porcelainFret",v="tiles",d="porcelainFret",p=t;export{p as default,u as effectId,d as effectName,r as help,v as namespace};
