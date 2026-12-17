/* tiles/reefKnot */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Reef Knot",func:"reefKnot",namespace:"tiles",description:"Sea-green and ivory cords exchange places in a continuous knot. Twisted strands chase each crossing as the loops draw tight.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"cord thickness",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileReefKnot",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

reefKnot().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileReefKnot:{glsl:`#version 300 es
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

vec3 braidCord(vec3 tint, float s, float w, float v, float t) {
    float ply = pulse(9.1 * s + 9.0 * TAU * v - 4.0 * t);
    vec3 cord = mix(tint, vec3(0.061, 0.119, 0.161), aa(abs(abs(s) - 0.68) - 0.079, w));
    cord *= 1.0 - relief * (0.53 * min(1.0, s * s) + 0.274 * ply);
    return cord + relief * vec3(0.42, 0.456, 0.331) * bell(5.4 * (s + 0.36));
}

vec3 pattern(vec2 p, float t) {
    float w = px() * 1.298;
    vec2 g = rot(p, 0.78539816) * 1.298;
    float stretch = 0.207 + 0.109 * travelAmount() * sin(2.0 * t);
    float reach = 0.118 * travelAmount() * sin(t * 2.0 + 1.03);
    float x = g.x + reach * cos(TAU * g.y);
    float y = g.y + reach * sin(TAU * x);
    float warp = cell(x - stretch * sin(TAU * y));
    float weft = cell(y + stretch * sin(TAU * x));
    float vx = TAU * stretch * cos(TAU * y);
    float vy = TAU * stretch * cos(TAU * x);
    float dx = warp * inversesqrt(1.0 + vx * vx);
    float dy = weft * inversesqrt(1.0 + vy * vy);
    float radius = 0.058 + 0.079 * shape;
    float ix = floor(x - stretch * sin(TAU * y) + 0.5);
    float iy = floor(y + stretch * sin(TAU * x) + 0.5);
    float over = 2.0 * fract(0.5 * (ix + iy));
    vec3 dark = vec3(0.061, 0.119, 0.161);
    vec3 cream = vec3(0.989, 0.851, 0.61);
    vec3 first = braidCord(vec3(0.04, 0.589, 0.531), dx / radius, w / radius, y, t);
    vec3 second = braidCord(cream, dy / radius, w / radius, x, t);
    float a = aa(abs(dx) - radius, w);
    float b = aa(abs(dy) - radius, w);
    float shadowA = relief * 0.871 * bell(29.0 * (abs(dx) - radius)) * aa(abs(dx) - radius - 0.078, 0.017);
    float shadowB = relief * 0.871 * bell(29.0 * (abs(dy) - radius)) * aa(abs(dy) - radius - 0.078, 0.017);
    vec3 back = mix(dark, vec3(0.478, 0.151, 0.073), pulse(TAU * x) * pulse(TAU * y));
    // Both cords shade the ground. Only their mutual shadow changes order.
    vec3 ground = back * (1.0 - shadowA) * (1.0 - shadowB);
    vec3 above = mix(mix(ground, first * (1.0 - shadowB), a), second, b);
    vec3 below = mix(mix(ground, second * (1.0 - shadowA), b), first, a);
    return mix(above, below, over);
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

fn braidCord(tint: vec3f, s: f32, w: f32, v: f32, t: f32) -> vec3f {
    var ply: f32 = pulse(9.1 * s + 9.0 * TAU * v - 4.0 * t);
    var cord: vec3f = mix(tint, vec3f(0.061, 0.119, 0.161), aa(abs(abs(s) - 0.68) - 0.079, w));
    cord *= 1.0 - relief * (0.53 * min(1.0, s * s) + 0.274 * ply);
    return cord + relief * vec3f(0.42, 0.456, 0.331) * bell(5.4 * (s + 0.36));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var w: f32 = px() * 1.298;
    var g: vec2f = rot(p, 0.78539816) * 1.298;
    var stretch: f32 = 0.207 + 0.109 * travelAmount() * sin(2.0 * t);
    var reach: f32 = 0.118 * travelAmount() * sin(t * 2.0 + 1.03);
    var x: f32 = g.x + reach * cos(TAU * g.y);
    var y: f32 = g.y + reach * sin(TAU * x);
    var warp: f32 = cell(x - stretch * sin(TAU * y));
    var weft: f32 = cell(y + stretch * sin(TAU * x));
    var vx: f32 = TAU * stretch * cos(TAU * y);
    var vy: f32 = TAU * stretch * cos(TAU * x);
    var dx: f32 = warp * inverseSqrt(1.0 + vx * vx);
    var dy: f32 = weft * inverseSqrt(1.0 + vy * vy);
    var radius: f32 = 0.058 + 0.079 * shape;
    var ix: f32 = floor(x - stretch * sin(TAU * y) + 0.5);
    var iy: f32 = floor(y + stretch * sin(TAU * x) + 0.5);
    var over: f32 = 2.0 * fract(0.5 * (ix + iy));
    var dark: vec3f = vec3f(0.061, 0.119, 0.161);
    var cream: vec3f = vec3f(0.989, 0.851, 0.61);
    var first: vec3f = braidCord(vec3f(0.04, 0.589, 0.531), dx / radius, w / radius, y, t);
    var second: vec3f = braidCord(cream, dy / radius, w / radius, x, t);
    var a: f32 = aa(abs(dx) - radius, w);
    var b: f32 = aa(abs(dy) - radius, w);
    var shadowA: f32 = relief * 0.871 * bell(29.0 * (abs(dx) - radius)) * aa(abs(dx) - radius - 0.078, 0.017);
    var shadowB: f32 = relief * 0.871 * bell(29.0 * (abs(dy) - radius)) * aa(abs(dy) - radius - 0.078, 0.017);
    var back: vec3f = mix(dark, vec3f(0.478, 0.151, 0.073), pulse(TAU * x) * pulse(TAU * y));
    // Both cords shade the ground. Only their mutual shadow changes order.
    var ground: vec3f = back * (1.0 - shadowA) * (1.0 - shadowB);
    var above: vec3f = mix(mix(ground, first * (1.0 - shadowB), a), second, b);
    var below: vec3f = mix(mix(ground, second * (1.0 - shadowA), b), first, a);
    return mix(above, below, over);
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
`}},i=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(r))n.shaders[a]={...t}}n&&i&&(n.help=i);var u="tiles/reefKnot",d="tiles",p="reefKnot",h=n;export{h as default,u as effectId,p as effectName,i as help,d as namespace};
