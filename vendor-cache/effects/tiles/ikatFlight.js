/* tiles/ikatFlight */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Ikat Flight",func:"ikatFlight",namespace:"tiles",description:"Broken diamonds run along dyed silk warps. The colour moves by different amounts in each thread, feathering the tips of the chevrons.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"dye spread",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileIkatFlight",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

ikatFlight().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileIkatFlight:{glsl:`#version 300 es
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
    vec2 g = vec2(1.327, 0.853) * p;
    float w = px() * 1.327;
    float fold = cos(PI * g.x + 2.0 * t + 0.341 * travelAmount() * sin(PI * g.y + t));
    float x = g.x + 0.043 * travelAmount() * sin(2.0 * t + PI * g.y);
    float yarn = floor(53.0 * x);
    float slot = yarn - floor(yarn / 106.0) * 106.0;
    float nextSlot = slot + 1.0 - 106.0 * step(105.5, slot + 1.0);
    float fuzz = smoothstep(0.161, 0.839, fract(53.0 * x));
    float bleed = mix(hash21(ivec2(floor(vec2(slot, 1.0)))), hash21(ivec2(floor(vec2(nextSlot, 1.0)))), fuzz) - 0.5;
    float stagger = (0.017 + shape * 0.087) * bleed;
    float y = g.y + stagger + 0.165 * travelAmount() * fold;
    vec2 q = wrap2(vec2(x, y));
    float d = abs(q.x) + abs(q.y);
    float flare = 0.039 * travelAmount() * sin(3.0 * t - d * TAU);
    float border = abs(d - 0.5) - 0.129 - 0.037 * shape - flare;
    float drop = abs(abs(q.x) - 0.245) + 0.537 * abs(abs(q.y) - 0.245 + 0.054 * travelAmount() * cos(2.0 * t));
    vec3 dark = vec3(0.078, 0.097, 0.193);
    vec3 red = vec3(0.733, 0.123, 0.178);
    vec3 gold = vec3(0.934, 0.567, 0.153);
    vec3 cream = vec3(1.0, 0.909, 0.707);
    vec3 col = mix(red, dark, aa(border, w));
    col = mix(col, cream, aa(abs(border) - 0.028, w));
    col = mix(col, gold, aa(min(abs(border + 0.069) - 0.016, drop - 0.099), w));
    col = mix(col, cream, aa(min(abs(d - 0.163), abs(d - 0.837)) - 0.023, w));
    col = mix(col, dark, aa(min(min(d, 1.0 - d) - 0.094, drop - 0.047), w));
    float satin = pulse(TAU * 53.0 * x) * (1.0 - smoothstep(0.002, 0.009, w));
    float loopY = pulse(TAU * 91.0 * y + PI * yarn) * (1.0 - smoothstep(0.002, 0.007, w));
    return col * (1.0 + relief * (0.172 * fold + 0.26 * bleed + 0.351 * (satin - loopY))) + cream * relief * 0.137 * bell(6.4 * (fold - 0.81));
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
    var g: vec2f = vec2f(1.327, 0.853) * p;
    var w: f32 = px() * 1.327;
    var fold: f32 = cos(PI * g.x + 2.0 * t + 0.341 * travelAmount() * sin(PI * g.y + t));
    var x: f32 = g.x + 0.043 * travelAmount() * sin(2.0 * t + PI * g.y);
    var yarn: f32 = floor(53.0 * x);
    var slot: f32 = yarn - floor(yarn / 106.0) * 106.0;
    var nextSlot: f32 = slot + 1.0 - 106.0 * step(105.5, slot + 1.0);
    var fuzz: f32 = smoothstep(0.161, 0.839, fract(53.0 * x));
    var bleed: f32 = mix(hash21(vec2i(floor(vec2f(slot, 1.0)))), hash21(vec2i(floor(vec2f(nextSlot, 1.0)))), fuzz) - 0.5;
    var stagger: f32 = (0.017 + shape * 0.087) * bleed;
    var y: f32 = g.y + stagger + 0.165 * travelAmount() * fold;
    var q: vec2f = wrap2(vec2f(x, y));
    var d: f32 = abs(q.x) + abs(q.y);
    var flare: f32 = 0.039 * travelAmount() * sin(3.0 * t - d * TAU);
    var border: f32 = abs(d - 0.5) - 0.129 - 0.037 * shape - flare;
    var drop: f32 = abs(abs(q.x) - 0.245) + 0.537 * abs(abs(q.y) - 0.245 + 0.054 * travelAmount() * cos(2.0 * t));
    var dark: vec3f = vec3f(0.078, 0.097, 0.193);
    var red: vec3f = vec3f(0.733, 0.123, 0.178);
    var gold: vec3f = vec3f(0.934, 0.567, 0.153);
    var cream: vec3f = vec3f(1.0, 0.909, 0.707);
    var col: vec3f = mix(red, dark, aa(border, w));
    col = mix(col, cream, aa(abs(border) - 0.028, w));
    col = mix(col, gold, aa(min(abs(border + 0.069) - 0.016, drop - 0.099), w));
    col = mix(col, cream, aa(min(abs(d - 0.163), abs(d - 0.837)) - 0.023, w));
    col = mix(col, dark, aa(min(min(d, 1.0 - d) - 0.094, drop - 0.047), w));
    var satin: f32 = pulse(TAU * 53.0 * x) * (1.0 - smoothstep(0.002, 0.009, w));
    var loopY: f32 = pulse(TAU * 91.0 * y + PI * yarn) * (1.0 - smoothstep(0.002, 0.007, w));
    return col * (1.0 + relief * (0.172 * fold + 0.26 * bleed + 0.351 * (satin - loopY))) + cream * relief * 0.137 * bell(6.4 * (fold - 0.81));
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
`}},i=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(r))n.shaders[a]={...t}}n&&i&&(n.help=i);var c="tiles/ikatFlight",p="tiles",d="ikatFlight",m=n;export{m as default,c as effectId,d as effectName,i as help,p as namespace};
