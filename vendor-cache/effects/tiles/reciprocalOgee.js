/* tiles/reciprocalOgee */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Reciprocal Ogee",func:"reciprocalOgee",namespace:"tiles",description:"The waist of each pointed arch becomes two shoulders in the opposite colour. Slender gold outlines slide along the changing curvature.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"waist pinch",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileReciprocalOgee",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

reciprocalOgee().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileReciprocalOgee:{glsl:`#version 300 es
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
    float w = px() * 1.371;
    vec2 g = p * vec2(1.269, 0.694);
    float pinch = (0.151 + 0.196 * shape) + 0.078 * travelAmount() * sin(2.0 * t);
    float slide = 0.096 * travelAmount() * cos(TAU * g.x - 2.0 * t);
    float y = g.y + slide;
    float leaf = 0.5 + pinch * sin(PI * y);
    float shift = 0.067 * travelAmount() * sin(TAU * y + 3.0 * t);
    float x = cell(g.x * 0.5 + shift) * 2.0;
    float odd = step(leaf, abs(x));
    float side = mix(leaf, 1.0 - leaf, odd);
    float u = mix(abs(x), 1.0 - abs(x), odd);
    float v = cell(0.5 * (y - 0.5 - odd)) * 2.0;
    float cut = side - u;
    float angleV = atan(v, u + 0.000001);
    float flourish = length(vec2(u * 1.361, v)) - 0.476 - 0.124 * cos(6.0 * angleV + 0.861 * travelAmount() * sin(t * 2.0));
    float feather = abs(v) - 0.713 + 0.641 * u + 0.023 * travelAmount() * sin(17.43 * u + 3.0 * t);
    vec3 dark = vec3(0.076, 0.107, 0.143);
    vec3 gold = vec3(0.979, 0.698, 0.301);
    vec3 plum = vec3(0.544, 0.084, 0.212);
    vec3 jade = vec3(0.091, 0.443, 0.403);
    vec3 col = mix(plum, jade, odd);
    col *= 0.711 + 0.313 * pulse(38.7 * cut);
    col = mix(col, dark, aa(flourish, w));
    col = mix(col, gold, aa(abs(flourish) - 0.029, w * 1.71));
    col = mix(col, gold, aa(min(abs(feather), abs(cut - 0.071)) - 0.014, w));
    float quill = abs(cell(7.0 * abs(v) - 2.17 * u + 0.141 * sin(17.31 * u + 2.0 * t))) - 0.116;
    col = mix(col, mix(jade, plum, odd), aa(quill, 5.0 * w) * aa(flourish + 0.091, w));
    col = mix(col, gold, aa(u - 0.017, w) * aa(feather, w));
    col = mix(col, gold, aa(abs(flourish + 0.069) - 0.009, w * 1.7));
    col += relief * gold * (0.467 * bell(83.0 * (cut - 0.041)) + 0.193 * pulse(4.1 * v + sin(2.0 * t)));
    return mix(col, dark, aa(cut - 0.022, w));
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
    var w: f32 = px() * 1.371;
    var g: vec2f = p * vec2f(1.269, 0.694);
    var pinch: f32 = (0.151 + 0.196 * shape) + 0.078 * travelAmount() * sin(2.0 * t);
    var slide: f32 = 0.096 * travelAmount() * cos(TAU * g.x - 2.0 * t);
    var y: f32 = g.y + slide;
    var leaf: f32 = 0.5 + pinch * sin(PI * y);
    var shift: f32 = 0.067 * travelAmount() * sin(TAU * y + 3.0 * t);
    var x: f32 = cell(g.x * 0.5 + shift) * 2.0;
    var odd: f32 = step(leaf, abs(x));
    var side: f32 = mix(leaf, 1.0 - leaf, odd);
    var u: f32 = mix(abs(x), 1.0 - abs(x), odd);
    var v: f32 = cell(0.5 * (y - 0.5 - odd)) * 2.0;
    var cut: f32 = side - u;
    var angleV: f32 = atan2(v, u + 0.000001);
    var flourish: f32 = length(vec2f(u * 1.361, v)) - 0.476 - 0.124 * cos(6.0 * angleV + 0.861 * travelAmount() * sin(t * 2.0));
    var feather: f32 = abs(v) - 0.713 + 0.641 * u + 0.023 * travelAmount() * sin(17.43 * u + 3.0 * t);
    var dark: vec3f = vec3f(0.076, 0.107, 0.143);
    var gold: vec3f = vec3f(0.979, 0.698, 0.301);
    var plum: vec3f = vec3f(0.544, 0.084, 0.212);
    var jade: vec3f = vec3f(0.091, 0.443, 0.403);
    var col: vec3f = mix(plum, jade, odd);
    col *= 0.711 + 0.313 * pulse(38.7 * cut);
    col = mix(col, dark, aa(flourish, w));
    col = mix(col, gold, aa(abs(flourish) - 0.029, w * 1.71));
    col = mix(col, gold, aa(min(abs(feather), abs(cut - 0.071)) - 0.014, w));
    var quill: f32 = abs(cell(7.0 * abs(v) - 2.17 * u + 0.141 * sin(17.31 * u + 2.0 * t))) - 0.116;
    col = mix(col, mix(jade, plum, odd), aa(quill, 5.0 * w) * aa(flourish + 0.091, w));
    col = mix(col, gold, aa(u - 0.017, w) * aa(feather, w));
    col = mix(col, gold, aa(abs(flourish + 0.069) - 0.009, w * 1.7));
    col += relief * gold * (0.467 * bell(83.0 * (cut - 0.041)) + 0.193 * pulse(4.1 * v + sin(2.0 * t)));
    return mix(col, dark, aa(cut - 0.022, w));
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
`}},r=null;if(n&&Object.keys(i).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(i))n.shaders[a]={...t}}n&&r&&(n.help=r);var c="tiles/reciprocalOgee",p="tiles",d="reciprocalOgee",m=n;export{m as default,c as effectId,d as effectName,r as help,p as namespace};
