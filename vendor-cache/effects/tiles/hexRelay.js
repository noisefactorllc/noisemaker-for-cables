/* tiles/hexRelay */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Hex Relay",func:"hexRelay",namespace:"tiles",description:"A hexagonal Truchet network carries bright pulses between alternating three-way bends.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"ribbon gauge",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileHexRelay",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

hexRelay().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileHexRelay:{glsl:`#version 300 es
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
    vec2 v = p * 2.29 + 0.53 * travelAmount() * vec2(cos(t), sin(t));
    vec2 q = lattice6(v);
    vec2 center = v - q;
    float seed = hash21(ivec2(floor(center * 3.0 + vec2(0.5))));
    vec2 h = rot(q, step(0.5, seed) * PI / 3.0 - PI / 6.0);
    float idx = floor(3.0 * angleOf(h) / TAU + 0.5);
    vec2 u = rot(h, -idx * TAU / 3.0) - vec2(0.577350269, 0.0);
    float r = length(u);
    float d = abs(r - 0.288675135);
    float span = 0.077 + 0.077 * shape;
    float path = angleOf(u) * (1.0 - 2.0 * step(0.5, seed));
    float pulseArc = pulse(9.0 * path + 3.0 * t);
    float sparkle = pulse(18.0 * path - 4.0 * t);
    float w = 2.29 * px();
    vec3 surface = mix(vec3(0.051, 0.062, 0.103), vec3(0.072, 0.088, 0.144), seed);
    surface *= 1.0 - relief * 0.68 * bell(39.0 * (d - span));
    surface *= 0.38 + 0.62 * smoothstep(0.05, 0.093, length(q));
    surface += vec3(0.97, 0.57, 0.21) * bell(65.0 * (length(q) - 0.091));
    surface += vec3(0.33, 0.097, 0.25) * bell(48.0 * (d - span - 0.038));
    vec3 ribbon = mix(vec3(0.31, 0.16, 0.89), vec3(0.99, 0.15, 0.45), pulseArc);
    ribbon *= 0.39 + 0.61 * sqrt(max(0.0, 1.0 - d * d / (span * span)));
    ribbon += vec3(0.86, 0.91, 1.0) * relief * bell(117.0 * (d - 0.057)) * (0.24 + 0.47 * sparkle + 0.53 * pulse(t + v.x + 1.7 * v.y));
    return mix(surface, ribbon, aa(d - span, w));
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
    var v: vec2f = p * 2.29 + 0.53 * travelAmount() * vec2f(cos(t), sin(t));
    var q: vec2f = lattice6(v);
    var center: vec2f = v - q;
    var seed: f32 = hash21(vec2i(floor(center * 3.0 + vec2f(0.5))));
    var h: vec2f = rot(q, step(0.5, seed) * PI / 3.0 - PI / 6.0);
    var idx: f32 = floor(3.0 * angleOf(h) / TAU + 0.5);
    var u: vec2f = rot(h, -idx * TAU / 3.0) - vec2f(0.577350269, 0.0);
    var r: f32 = length(u);
    var d: f32 = abs(r - 0.288675135);
    var span: f32 = 0.077 + 0.077 * shape;
    var path: f32 = angleOf(u) * (1.0 - 2.0 * step(0.5, seed));
    var pulseArc: f32 = pulse(9.0 * path + 3.0 * t);
    var sparkle: f32 = pulse(18.0 * path - 4.0 * t);
    var w: f32 = 2.29 * px();
    var surface: vec3f = mix(vec3f(0.051, 0.062, 0.103), vec3f(0.072, 0.088, 0.144), seed);
    surface *= 1.0 - relief * 0.68 * bell(39.0 * (d - span));
    surface *= 0.38 + 0.62 * smoothstep(0.05, 0.093, length(q));
    surface += vec3f(0.97, 0.57, 0.21) * bell(65.0 * (length(q) - 0.091));
    surface += vec3f(0.33, 0.097, 0.25) * bell(48.0 * (d - span - 0.038));
    var ribbon: vec3f = mix(vec3f(0.31, 0.16, 0.89), vec3f(0.99, 0.15, 0.45), pulseArc);
    ribbon *= 0.39 + 0.61 * sqrt(max(0.0, 1.0 - d * d / (span * span)));
    ribbon += vec3f(0.86, 0.91, 1.0) * relief * bell(117.0 * (d - 0.057)) * (0.24 + 0.47 * sparkle + 0.53 * pulse(t + v.x + 1.7 * v.y));
    return mix(surface, ribbon, aa(d - span, w));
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
`}},i=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(r))t.shaders[a]={...n}}t&&i&&(t.help=i);var c="tiles/hexRelay",p="tiles",v="hexRelay",h=t;export{h as default,c as effectId,v as effectName,i as help,p as namespace};
