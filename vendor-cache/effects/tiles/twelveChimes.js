/* tiles/twelveChimes */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Twelve Chimes",func:"twelveChimes",namespace:"tiles",description:"Truncated hexagonal cells meet triangular enamel spacers. A radial fan opens along each of the twelve faces.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"fan width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileTwelveChimes",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

twelveChimes().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileTwelveChimes:{glsl:`#version 300 es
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

vec2 wrap2(vec2 p) {
    return fract(p + vec2(0.5)) - vec2(0.5);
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
    vec2 plane = p * 1.58 + 0.34 * travelAmount() * vec2(cos(t), sin(t));
    vec2 q = lattice6(plane);
    vec2 c = plane - q;
    float f = pulse(2.0 * t - 2.43 * c.x - c.y);
    float clip = plane6(rot(q, PI / 6.0)) - 0.5;
    float d = max(plane6(q) - 0.5, clip);
    float a = angleOf(q);
    float z = cell(12.0 * a / TAU);
    vec2 v = rot(q, -floor(a * 12.0 / TAU + 0.5) * TAU / 12.0);
    float turnWave = pulse(3.0 * t + 6.0 * a + 1.7 * c.y);
    float bend = 0.146 + 0.108 * travelAmount() * f;
    float petal = length((v - vec2(0.283 + 0.044 * travelAmount() * turnWave, 0.0)) * vec2(1.0, 1.93 - shape)) - bend * 0.57;
    float ink = abs(z) - 0.44;
    vec3 col = mix(vec3(0.039, 0.037, 0.124), vec3(0.41, 0.079, 0.16), f * v.x);
    vec3 shell = mix(vec3(0.19, 0.67, 0.81), vec3(1.0, 0.36, 0.23), pulse(6.0 * a + c.x));
    float w = px() * 1.46;
    col = mix(col, shell * (1.0 - 0.76 * relief * smoothstep(-0.078, 0.0, petal)), aa(petal, w));
    col += vec3(0.93, 0.74, 0.34) * (bell(191.0 * (petal - 0.013)) + 0.63 * bell(130.0 * (d + 0.033)) + 0.086 * bell(48.0 * ink));
    col += vec3(1.0, 0.59, 0.11) * (0.72 * bell(29.0 * length(q)) + 0.87 * bell(128.0 * (length(q) - 0.078 - 0.027 * f)));
    return mix(col, vec3(0.96, 0.74, 0.48) * (0.71 + 2.38 * clip), smoothstep(-w, w, clip)) * (1.0 - 0.73 * bell(192.0 * d));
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

fn wrap2(p: vec2f) -> vec2f {
    return fract(p + vec2f(0.5)) - vec2f(0.5);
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
    var plane: vec2f = p * 1.58 + 0.34 * travelAmount() * vec2f(cos(t), sin(t));
    var q: vec2f = lattice6(plane);
    var c: vec2f = plane - q;
    var f: f32 = pulse(2.0 * t - 2.43 * c.x - c.y);
    var clip: f32 = plane6(rot(q, PI / 6.0)) - 0.5;
    var d: f32 = max(plane6(q) - 0.5, clip);
    var a: f32 = angleOf(q);
    var z: f32 = cell(12.0 * a / TAU);
    var v: vec2f = rot(q, -floor(a * 12.0 / TAU + 0.5) * TAU / 12.0);
    var turnWave: f32 = pulse(3.0 * t + 6.0 * a + 1.7 * c.y);
    var bend: f32 = 0.146 + 0.108 * travelAmount() * f;
    var petal: f32 = length((v - vec2f(0.283 + 0.044 * travelAmount() * turnWave, 0.0)) * vec2f(1.0, 1.93 - shape)) - bend * 0.57;
    var ink: f32 = abs(z) - 0.44;
    var col: vec3f = mix(vec3f(0.039, 0.037, 0.124), vec3f(0.41, 0.079, 0.16), f * v.x);
    var shell: vec3f = mix(vec3f(0.19, 0.67, 0.81), vec3f(1.0, 0.36, 0.23), pulse(6.0 * a + c.x));
    var w: f32 = px() * 1.46;
    col = mix(col, shell * (1.0 - 0.76 * relief * smoothstep(-0.078, 0.0, petal)), aa(petal, w));
    col += vec3f(0.93, 0.74, 0.34) * (bell(191.0 * (petal - 0.013)) + 0.63 * bell(130.0 * (d + 0.033)) + 0.086 * bell(48.0 * ink));
    col += vec3f(1.0, 0.59, 0.11) * (0.72 * bell(29.0 * length(q)) + 0.87 * bell(128.0 * (length(q) - 0.078 - 0.027 * f)));
    return mix(col, vec3f(0.96, 0.74, 0.48) * (0.71 + 2.38 * clip), smoothstep(-w, w, clip)) * (1.0 - 0.73 * bell(192.0 * d));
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
`}},r=null;if(n&&Object.keys(i).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(i))n.shaders[a]={...t}}n&&r&&(n.help=r);var u="tiles/twelveChimes",p="tiles",v="twelveChimes",m=n;export{m as default,u as effectId,v as effectName,r as help,p as namespace};
