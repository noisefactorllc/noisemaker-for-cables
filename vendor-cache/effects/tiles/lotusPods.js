/* tiles/lotusPods */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Lotus Pods",func:"lotusPods",namespace:"tiles",description:"Nested hexagonal lattices rotate inside scalloped discs. Enlarge the seeds inside their recessed green cups.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"seed size",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileLotusPods",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

lotusPods().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileLotusPods:{glsl:`#version 300 es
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
    vec2 q = rot(p, 0.18) * 1.54 + travelAmount() * vec2(0.36 * sin(t), 0.26 * cos(t));
    vec4 h = honey(q);
    float seed = hash21(ivec2(floor(h.zw)));
    float bob = travelAmount() * sin(2.0 * t + 4.0 * seed + h.z);
    vec2 u = rot(h.xy, seed * 5.0 + 0.61 * bob);
    float r = length(u) * (1.0 + 0.038 * cos(7.0 * angleOf(u)) + 0.041 * bob);
    vec4 f = honey(u * (5.41 + 0.15 * bob));
    float bean = hash21(ivec2(floor(f.zw + 4.0 * h.zw)));
    float hole = length(f.xy);
    float cap = 0.096 + 0.184 * shape + 0.054 * bean + 0.025 * travelAmount() * cos(t * 3.0 + bean * 6.0);
    float spokes = pulse(12.0 * angleOf(u) + 0.18 * noise2(u * 41.0));
    float raised = smoothstep(0.29, 0.446, r);
    vec3 col = mix(vec3(0.75, 0.81, 0.26), vec3(0.14, 0.33, 0.105), raised);
    col *= 0.59 + 0.22 * noise2(q * 58.0) + 0.43 * h.y + 0.20 * seed + 0.082 * spokes;
    vec3 pit = vec3(0.034, 0.067, 0.049) + relief * vec3(0.55, 0.64, 0.15) * bell((hole - 0.375) * 30.0);
    vec3 fruit = mix(vec3(0.20, 0.29, 0.037), vec3(0.68, 0.49, 0.19), bean);
    fruit += relief * vec3(0.94, 0.89, 0.56) * bell(length(f.xy + vec2(-0.042, 0.092)) * 19.0);
    pit = mix(pit, fruit, aa(hole - cap, px() * 7.0));
    pit *= 0.93 + 0.37 * f.y;
    col = mix(col, pit, aa(hole - 0.36, px() * 8.0) * aa(length(u - f.xy * 0.18) - 0.34, 0.006));
    col += relief * vec3(0.55, 0.71, 0.33) * bell((r - 0.368) * 81.0) * (h.y + 0.5);
    col += vec3(0.57, 0.71, 0.11) * relief * bell((r - 0.415) * 88.0) * (0.46 + 0.32 * spokes);
    vec3 water = vec3(0.018, 0.12, 0.13) * (0.61 + noise2(q * 10.0));
    col = mix(col, col * vec3(0.19, 0.86, 1.07), 0.71 * pulse(q.y * 1.89 + q.x + travelAmount() * cos(t)));
    water += vec3(0.14, 0.33, 0.26) * bell((r - 0.476) * 115.0);
    return mix(water, col, aa(r - 0.444, px() * 1.5));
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
    var q: vec2f = rot(p, 0.18) * 1.54 + travelAmount() * vec2f(0.36 * sin(t), 0.26 * cos(t));
    var h: vec4f = honey(q);
    var seed: f32 = hash21(vec2i(floor(h.zw)));
    var bob: f32 = travelAmount() * sin(2.0 * t + 4.0 * seed + h.z);
    var u: vec2f = rot(h.xy, seed * 5.0 + 0.61 * bob);
    var r: f32 = length(u) * (1.0 + 0.038 * cos(7.0 * angleOf(u)) + 0.041 * bob);
    var f: vec4f = honey(u * (5.41 + 0.15 * bob));
    var bean: f32 = hash21(vec2i(floor(f.zw + 4.0 * h.zw)));
    var hole: f32 = length(f.xy);
    var cap: f32 = 0.096 + 0.184 * shape + 0.054 * bean + 0.025 * travelAmount() * cos(t * 3.0 + bean * 6.0);
    var spokes: f32 = pulse(12.0 * angleOf(u) + 0.18 * noise2(u * 41.0));
    var raised: f32 = smoothstep(0.29, 0.446, r);
    var col: vec3f = mix(vec3f(0.75, 0.81, 0.26), vec3f(0.14, 0.33, 0.105), raised);
    col *= 0.59 + 0.22 * noise2(q * 58.0) + 0.43 * h.y + 0.20 * seed + 0.082 * spokes;
    var pit: vec3f = vec3f(0.034, 0.067, 0.049) + relief * vec3f(0.55, 0.64, 0.15) * bell((hole - 0.375) * 30.0);
    var fruit: vec3f = mix(vec3f(0.20, 0.29, 0.037), vec3f(0.68, 0.49, 0.19), bean);
    fruit += relief * vec3f(0.94, 0.89, 0.56) * bell(length(f.xy + vec2f(-0.042, 0.092)) * 19.0);
    pit = mix(pit, fruit, aa(hole - cap, px() * 7.0));
    pit *= 0.93 + 0.37 * f.y;
    col = mix(col, pit, aa(hole - 0.36, px() * 8.0) * aa(length(u - f.xy * 0.18) - 0.34, 0.006));
    col += relief * vec3f(0.55, 0.71, 0.33) * bell((r - 0.368) * 81.0) * (h.y + 0.5);
    col += vec3f(0.57, 0.71, 0.11) * relief * bell((r - 0.415) * 88.0) * (0.46 + 0.32 * spokes);
    var water: vec3f = vec3f(0.018, 0.12, 0.13) * (0.61 + noise2(q * 10.0));
    col = mix(col, col * vec3f(0.19, 0.86, 1.07), 0.71 * pulse(q.y * 1.89 + q.x + travelAmount() * cos(t)));
    water += vec3f(0.14, 0.33, 0.26) * bell((r - 0.476) * 115.0);
    return mix(water, col, aa(r - 0.444, px() * 1.5));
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
`}},r=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(a))t.shaders[i]={...n}}t&&r&&(t.help=r);var u="tiles/lotusPods",p="tiles",v="lotusPods",h=t;export{h as default,u as effectId,v as effectName,r as help,p as namespace};
