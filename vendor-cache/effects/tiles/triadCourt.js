/* tiles/triadCourt */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Triad Court",func:"triadCourt",namespace:"tiles",description:"Hexagons meet point to point around triangular gaps. Recessed blue hexagons shift below a moving ledge.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"hexagon opening",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileTriadCourt",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

triadCourt().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileTriadCourt:{glsl:`#version 300 es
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

float aa(float dist, float width) {
    float w = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

vec2 lattice6(vec2 p) {
    vec2 step6 = vec2(1.0, 1.732050808);
    vec2 a = wrap2(p / step6) * step6;
    vec2 b = wrap2(p / step6 - vec2(0.5)) * step6;
    if (dot(a, a) < dot(b, b)) { return a; }
    return b;
}

float plane6(vec2 p) {
    vec2 v = abs(p);
    return max(v.x, dot(v, vec2(0.5, 0.866025404)));
}

vec3 pattern(vec2 p, float t) {
    vec2 x = 2.37 * p + 0.27 * travelAmount() * vec2(cos(t), sin(t));
    vec2 q = lattice6(x);
    vec2 id = x - q;
    float d = plane6(rot(q, PI / 6.0)) - 0.433012702;
    float rim = 0.192 + 0.13 * shape + 0.067 * travelAmount() * cos(t + 1.2 * id.y - 1.7 * id.x);
    vec2 drift = vec2(cos(t), sin(t)) * travelAmount();
    float w = px() * 2.2;
    float basin = d + 0.433012702 - rim;
    float castEdge = plane6(rot(q + 0.164 * drift, PI / 6.0)) - rim;
    float wave = cos(27.0 * length(q + drift * 0.14) - 4.0 * t);
    vec3 water = mix(vec3(0.035, 0.15, 0.29), vec3(0.04, 0.56, 0.68), 0.64 + wave * 0.33);
    water *= 1.0 - 0.88 * relief * smoothstep(-0.041, 0.02, castEdge);
    vec3 sand = vec3(0.98, 0.78, 0.51) * (0.78 + 0.12 * cos(id.x * 1.57 + id.y) + 0.11 * noise2(x * 41.0));
    sand *= 1.0 - 0.56 * bell(92.0 * (basin - 0.026)) - 0.19 * bell(59.0 * (d + 0.017));
    vec3 tileColor = mix(sand, water, aa(basin, w));
    vec3 small = vec3(0.67, 0.136, 0.076) * (0.47 + 0.65 * smoothstep(0.0, 0.074, d));
    small *= 0.81 + 0.27 * pulse(2.0 * t + 4.2 * x.x + 0.73 * x.y);
    small += vec3(1.0, 0.79, 0.51) * bell(99.0 * (d - 0.057));
    return mix(small, tileColor, aa(d, w)) * (1.0 - 0.67 * bell(169.0 * d));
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

fn aa(dist: f32, width: f32) -> f32 {
    var w: f32 = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn lattice6(p: vec2f) -> vec2f {
    var step6: vec2f = vec2f(1.0, 1.732050808);
    var a: vec2f = wrap2(p / step6) * step6;
    var b: vec2f = wrap2(p / step6 - vec2f(0.5)) * step6;
    if (dot(a, a) < dot(b, b)) { return a; }
    return b;
}

fn plane6(p: vec2f) -> f32 {
    var v: vec2f = abs(p);
    return max(v.x, dot(v, vec2f(0.5, 0.866025404)));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var x: vec2f = 2.37 * p + 0.27 * travelAmount() * vec2f(cos(t), sin(t));
    var q: vec2f = lattice6(x);
    var id: vec2f = x - q;
    var d: f32 = plane6(rot(q, PI / 6.0)) - 0.433012702;
    var rim: f32 = 0.192 + 0.13 * shape + 0.067 * travelAmount() * cos(t + 1.2 * id.y - 1.7 * id.x);
    var drift: vec2f = vec2f(cos(t), sin(t)) * travelAmount();
    var w: f32 = px() * 2.2;
    var basin: f32 = d + 0.433012702 - rim;
    var castEdge: f32 = plane6(rot(q + 0.164 * drift, PI / 6.0)) - rim;
    var wave: f32 = cos(27.0 * length(q + drift * 0.14) - 4.0 * t);
    var water: vec3f = mix(vec3f(0.035, 0.15, 0.29), vec3f(0.04, 0.56, 0.68), 0.64 + wave * 0.33);
    water *= 1.0 - 0.88 * relief * smoothstep(-0.041, 0.02, castEdge);
    var sand: vec3f = vec3f(0.98, 0.78, 0.51) * (0.78 + 0.12 * cos(id.x * 1.57 + id.y) + 0.11 * noise2(x * 41.0));
    sand *= 1.0 - 0.56 * bell(92.0 * (basin - 0.026)) - 0.19 * bell(59.0 * (d + 0.017));
    var tileColor: vec3f = mix(sand, water, aa(basin, w));
    var small: vec3f = vec3f(0.67, 0.136, 0.076) * (0.47 + 0.65 * smoothstep(0.0, 0.074, d));
    small *= 0.81 + 0.27 * pulse(2.0 * t + 4.2 * x.x + 0.73 * x.y);
    small += vec3f(1.0, 0.79, 0.51) * bell(99.0 * (d - 0.057));
    return mix(small, tileColor, aa(d, w)) * (1.0 - 0.67 * bell(169.0 * d));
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
`}},r=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(a))n.shaders[i]={...t}}n&&r&&(n.help=r);var c="tiles/triadCourt",p="tiles",v="triadCourt",d=n;export{d as default,c as effectId,v as effectName,r as help,p as namespace};
