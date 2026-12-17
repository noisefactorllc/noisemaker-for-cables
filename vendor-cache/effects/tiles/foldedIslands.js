/* tiles/foldedIslands */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Folded Islands",func:"foldedIslands",namespace:"tiles",description:"Rhombi read as cubes above recessed inlays. Mirrored panels flip in a diagonal wave.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"panel span",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileFoldedIslands",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

foldedIslands().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileFoldedIslands:{glsl:`#version 300 es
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
    vec2 x = rot(p, PI * 0.5) * 1.61 + travelAmount() * vec2(0.31 * cos(t), 0.22 * sin(t));
    vec2 q = lattice6(x);
    vec2 ctr = x - q;
    q = rot(q, -PI / 6.0);
    float turn = floor(3.0 * angleOf(q) / TAU + 0.5);
    vec2 local = rot(q, -turn * TAU / 3.0);
    vec2 st = vec2(0.866025404 * local.x + 0.5 * local.y, 0.866025404 * local.x - 0.5 * local.y) * 2.0 - vec2(0.5);
    float key = pulse(1.84 * ctr.y + 3.1 * ctr.x - t);
    float flip = 0.25 * (1.0 + cos(2.0 * t - 1.86 * ctr.y));
    float halfSide = 0.209 + 0.134 * shape;
    float d = box2(st, vec2(halfSide));
    float edge = box2(st, vec2(0.494));
    vec3 wall = mix(vec3(0.14, 0.18, 0.39), vec3(0.37, 0.21, 0.63), step(0.1, turn));
    if (abs(turn) < 0.1) { wall = vec3(0.88, 0.67, 0.96); }
    float height = 0.26 * travelAmount() * (key - 0.5);
    float roof = box2(st - vec2(height), vec2(halfSide * (0.86 - travelAmount() * flip)));
    vec3 panel = mix(vec3(0.03, 0.57, 0.76), vec3(1.0, 0.39, 0.35), key);
    panel *= 0.37 + 0.47 * step(0.0, st.x - st.y + height) + 0.15 * turn;
    float w = px() * 3.7;
    vec3 col = mix(wall, vec3(0.051, 0.029, 0.14), aa(d, w));
    float shade = box2(st - vec2(height * 0.37, height * 0.56), vec2(halfSide * (0.86 - travelAmount() * flip)));
    col *= 1.0 - 0.7 * relief * aa(shade - 0.03, w * 1.4);
    col = mix(col, panel, aa(roof, w));
    col += relief * vec3(0.52, 0.78, 1.0) * (bell(67.0 * (d - 0.021)) + 0.61 * bell(58.0 * (roof + 0.036)));
    return col * (1.0 - 0.82 * bell(77.0 * edge));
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
    var x: vec2f = rot(p, PI * 0.5) * 1.61 + travelAmount() * vec2f(0.31 * cos(t), 0.22 * sin(t));
    var q: vec2f = lattice6(x);
    var ctr: vec2f = x - q;
    q = rot(q, -PI / 6.0);
    var turn: f32 = floor(3.0 * angleOf(q) / TAU + 0.5);
    var local: vec2f = rot(q, -turn * TAU / 3.0);
    var st: vec2f = vec2f(0.866025404 * local.x + 0.5 * local.y, 0.866025404 * local.x - 0.5 * local.y) * 2.0 - vec2f(0.5);
    var key: f32 = pulse(1.84 * ctr.y + 3.1 * ctr.x - t);
    var flip: f32 = 0.25 * (1.0 + cos(2.0 * t - 1.86 * ctr.y));
    var halfSide: f32 = 0.209 + 0.134 * shape;
    var d: f32 = box2(st, vec2f(halfSide));
    var edge: f32 = box2(st, vec2f(0.494));
    var wall: vec3f = mix(vec3f(0.14, 0.18, 0.39), vec3f(0.37, 0.21, 0.63), step(0.1, turn));
    if (abs(turn) < 0.1) { wall = vec3f(0.88, 0.67, 0.96); }
    var height: f32 = 0.26 * travelAmount() * (key - 0.5);
    var roof: f32 = box2(st - vec2f(height), vec2f(halfSide * (0.86 - travelAmount() * flip)));
    var panel: vec3f = mix(vec3f(0.03, 0.57, 0.76), vec3f(1.0, 0.39, 0.35), key);
    panel *= 0.37 + 0.47 * step(0.0, st.x - st.y + height) + 0.15 * turn;
    var w: f32 = px() * 3.7;
    var col: vec3f = mix(wall, vec3f(0.051, 0.029, 0.14), aa(d, w));
    var shade: f32 = box2(st - vec2f(height * 0.37, height * 0.56), vec2f(halfSide * (0.86 - travelAmount() * flip)));
    col *= 1.0 - 0.7 * relief * aa(shade - 0.03, w * 1.4);
    col = mix(col, panel, aa(roof, w));
    col += relief * vec3f(0.52, 0.78, 1.0) * (bell(67.0 * (d - 0.021)) + 0.61 * bell(58.0 * (roof + 0.036)));
    return col * (1.0 - 0.82 * bell(77.0 * edge));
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
`}},r=null;if(n&&Object.keys(i).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(i))n.shaders[a]={...t}}n&&r&&(n.help=r);var u="tiles/foldedIslands",p="tiles",v="foldedIslands",d=n;export{d as default,u as effectId,v as effectName,r as help,p as namespace};
