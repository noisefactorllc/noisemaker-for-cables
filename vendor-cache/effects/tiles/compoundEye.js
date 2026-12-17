/* tiles/compoundEye */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Compound Eye",func:"compoundEye",namespace:"tiles",description:"Faceted lenses reflect a travelling strip of light across a domed insect eye. Change the distance between their rims.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"lens spacing",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileCompoundEye",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

compoundEye().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileCompoundEye:{glsl:`#version 300 es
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
    vec2 dome = p + travelAmount() * vec2(0.22 * sin(t), 0.184 * cos(2.0 * t));
    float curvature = dot(dome, dome);
    vec2 q = p * (3.61 + 0.93 * curvature / (1.0 + 0.114 * curvature)) + travelAmount() * vec2(0.48 * sin(t), 0.65 * cos(t));
    vec4 h = honey(q);
    float d = hexRad(h.xy);
    float r = length(h.xy);
    float seed = hash21(ivec2(floor(h.zw)));
    vec2 eye = p + travelAmount() * vec2(0.89 * cos(t), 0.64 * sin(2.0 * t));
    float tint = pulse(length(eye) * 2.37 + seed * 0.81);
    vec2 glint = eye * 0.18 + h.xy;
    float sheen = bell(16.0 * (glint.x - 0.36 * glint.y)) * bell(4.9 * glint.y);
    float rim = 0.487 - 0.11 * shape;
    vec3 iris = mix(vec3(0.07, 0.15, 0.36), vec3(0.91, 0.26, 0.048), tint);
    iris *= 0.29 + 0.59 * smoothstep(0.09, rim, r) + 0.25 * seed;
    iris += vec3(0.35, 0.11, 0.04) * bell((r - rim * 0.74) * 32.0);
    iris += relief * (vec3(0.88, 1.1, 1.28) * sheen + vec3(0.48, 0.74, 0.67) * bell(length(glint - vec2(0.22, -0.1)) * 16.0));
    iris += relief * vec3(0.92, 0.61, 0.21) * bell((d - rim + 0.022) * 72.0) * (0.51 + h.y);
    float point = length(glint + vec2(0.073, -0.153));
    iris += vec3(0.81, 0.93, 0.97) * relief * bell(26.0 * point);
    iris *= 0.62 + 0.51 * smoothstep(-rim, rim, h.y);
    return mix(vec3(0.033, 0.022, 0.041) + vec3(0.28, 0.36, 0.48) * relief * bell((d - rim - 0.029) * 100.0), iris, aa(d - rim, px() * (3.41 + 0.99 * min(curvature, 8.0))));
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
    var dome: vec2f = p + travelAmount() * vec2f(0.22 * sin(t), 0.184 * cos(2.0 * t));
    var curvature: f32 = dot(dome, dome);
    var q: vec2f = p * (3.61 + 0.93 * curvature / (1.0 + 0.114 * curvature)) + travelAmount() * vec2f(0.48 * sin(t), 0.65 * cos(t));
    var h: vec4f = honey(q);
    var d: f32 = hexRad(h.xy);
    var r: f32 = length(h.xy);
    var seed: f32 = hash21(vec2i(floor(h.zw)));
    var eye: vec2f = p + travelAmount() * vec2f(0.89 * cos(t), 0.64 * sin(2.0 * t));
    var tint: f32 = pulse(length(eye) * 2.37 + seed * 0.81);
    var glint: vec2f = eye * 0.18 + h.xy;
    var sheen: f32 = bell(16.0 * (glint.x - 0.36 * glint.y)) * bell(4.9 * glint.y);
    var rim: f32 = 0.487 - 0.11 * shape;
    var iris: vec3f = mix(vec3f(0.07, 0.15, 0.36), vec3f(0.91, 0.26, 0.048), tint);
    iris *= 0.29 + 0.59 * smoothstep(0.09, rim, r) + 0.25 * seed;
    iris += vec3f(0.35, 0.11, 0.04) * bell((r - rim * 0.74) * 32.0);
    iris += relief * (vec3f(0.88, 1.1, 1.28) * sheen + vec3f(0.48, 0.74, 0.67) * bell(length(glint - vec2f(0.22, -0.1)) * 16.0));
    iris += relief * vec3f(0.92, 0.61, 0.21) * bell((d - rim + 0.022) * 72.0) * (0.51 + h.y);
    var point: f32 = length(glint + vec2f(0.073, -0.153));
    iris += vec3f(0.81, 0.93, 0.97) * relief * bell(26.0 * point);
    iris *= 0.62 + 0.51 * smoothstep(-rim, rim, h.y);
    return mix(vec3f(0.033, 0.022, 0.041) + vec3f(0.28, 0.36, 0.48) * relief * bell((d - rim - 0.029) * 100.0), iris, aa(d - rim, px() * (3.41 + 0.99 * min(curvature, 8.0))));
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
`}},a=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(r))t.shaders[o]={...n}}t&&a&&(t.help=a);var c="tiles/compoundEye",p="tiles",v="compoundEye",h=t;export{h as default,c as effectId,v as effectName,a as help,p as namespace};
