/* tiles/kilimHorns */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Kilim Horns",func:"kilimHorns",namespace:"tiles",description:"Stair-stepped lozenges fit a second set of lozenges in reverse. Mirrored hooks pull away from the centre and lock into the next row.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"horn length",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileKilimHorns",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

kilimHorns().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileKilimHorns:{glsl:`#version 300 es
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

float box2(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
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
    vec2 g = vec2(1.048, 1.091) * p;
    float w = px() * 1.091;
    float k = 2.0 * t;
    float dy = 0.123 * travelAmount() * sin(k + PI * g.x);
    vec2 v = g + vec2(0.087 * travelAmount() * sin(PI * g.y + k), dy);
    vec2 u = abs(wrap2(v));
    vec2 corner = vec2(0.5) - u;
    float h = 1.0 / 17.0;
    float terrace = (floor(u.x / h) + 0.5) * h;
    float lineX = (floor(u.y / h) + 0.5) * h;
    float cut = 0.5 - terrace - u.y;
    float stair = min(abs(cut), abs(0.5 - lineX - u.x));
    float alt = step(cut, 0.0);
    vec2 q = mix(u, corner, alt);
    float reach = 0.187 + 0.063 * shape + 0.033 * travelAmount() * sin(k + PI * alt);
    float horn = min(box2(q - vec2(reach * 0.5, 0.067), vec2(reach * 0.5, 0.028)), box2(q - vec2(reach, 0.114), vec2(0.028, 0.078)));
    horn = min(horn, box2(q - vec2(reach - 0.053, 0.153), vec2(0.077, 0.021)));
    float tileD = q.x + q.y;
    float tooth = abs(q.x - 0.079) + abs(q.y - 0.247) - 0.057;
    float mark = min(min(horn, tooth), abs(tileD - 0.412) - 0.016);
    vec3 red = vec3(0.752, 0.159, 0.091);
    vec3 black = vec3(0.091, 0.129, 0.148);
    vec3 wool = vec3(0.984, 0.865, 0.634);
    vec3 sun = vec3(0.996, 0.618, 0.158);
    vec3 col = mix(red, black, alt);
    col = mix(col, mix(wool, sun, alt), aa(mark, w));
    col = mix(col, mix(black, red, alt), aa(min(tileD - 0.089, tooth + 0.041), w));
    col = mix(col, mix(sun, wool, alt), aa(abs(tileD - 0.056) - 0.012, w));
    col = mix(col, wool, aa(stair - 0.013, w));
    float weft = pulse(TAU * v.y * 77.0) * pulse(56.0 * TAU * v.x);
    float pile = noise2(v * vec2(83.0, 63.0));
    col *= 0.991 + relief * ((0.319 * weft - 0.096) * (1.0 - smoothstep(0.003, 0.009, w)) + 0.491 * (pile - 0.5));
    return col * (1.0 - relief * 0.47 * bell(76.0 * mark));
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

fn box2(p: vec2f, b: vec2f) -> f32 {
    var q: vec2f = abs(p) - b;
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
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
    var g: vec2f = vec2f(1.048, 1.091) * p;
    var w: f32 = px() * 1.091;
    var k: f32 = 2.0 * t;
    var dy: f32 = 0.123 * travelAmount() * sin(k + PI * g.x);
    var v: vec2f = g + vec2f(0.087 * travelAmount() * sin(PI * g.y + k), dy);
    var u: vec2f = abs(wrap2(v));
    var corner: vec2f = vec2f(0.5) - u;
    var h: f32 = 1.0 / 17.0;
    var terrace: f32 = (floor(u.x / h) + 0.5) * h;
    var lineX: f32 = (floor(u.y / h) + 0.5) * h;
    var cut: f32 = 0.5 - terrace - u.y;
    var stair: f32 = min(abs(cut), abs(0.5 - lineX - u.x));
    var alt: f32 = step(cut, 0.0);
    var q: vec2f = mix(u, corner, alt);
    var reach: f32 = 0.187 + 0.063 * shape + 0.033 * travelAmount() * sin(k + PI * alt);
    var horn: f32 = min(box2(q - vec2f(reach * 0.5, 0.067), vec2f(reach * 0.5, 0.028)), box2(q - vec2f(reach, 0.114), vec2f(0.028, 0.078)));
    horn = min(horn, box2(q - vec2f(reach - 0.053, 0.153), vec2f(0.077, 0.021)));
    var tileD: f32 = q.x + q.y;
    var tooth: f32 = abs(q.x - 0.079) + abs(q.y - 0.247) - 0.057;
    var mark: f32 = min(min(horn, tooth), abs(tileD - 0.412) - 0.016);
    var red: vec3f = vec3f(0.752, 0.159, 0.091);
    var black: vec3f = vec3f(0.091, 0.129, 0.148);
    var wool: vec3f = vec3f(0.984, 0.865, 0.634);
    var sun: vec3f = vec3f(0.996, 0.618, 0.158);
    var col: vec3f = mix(red, black, alt);
    col = mix(col, mix(wool, sun, alt), aa(mark, w));
    col = mix(col, mix(black, red, alt), aa(min(tileD - 0.089, tooth + 0.041), w));
    col = mix(col, mix(sun, wool, alt), aa(abs(tileD - 0.056) - 0.012, w));
    col = mix(col, wool, aa(stair - 0.013, w));
    var weft: f32 = pulse(TAU * v.y * 77.0) * pulse(56.0 * TAU * v.x);
    var pile: f32 = noise2(v * vec2f(83.0, 63.0));
    col *= 0.991 + relief * ((0.319 * weft - 0.096) * (1.0 - smoothstep(0.003, 0.009, w)) + 0.491 * (pile - 0.5));
    return col * (1.0 - relief * 0.47 * bell(76.0 * mark));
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
`}},r=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(a))t.shaders[i]={...n}}t&&r&&(t.help=r);var u="tiles/kilimHorns",p="tiles",v="kilimHorns",h=t;export{h as default,u as effectId,v as effectName,r as help,p as namespace};
