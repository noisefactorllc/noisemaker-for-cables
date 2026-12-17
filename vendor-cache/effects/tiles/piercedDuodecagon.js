/* tiles/piercedDuodecagon */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Pierced Duodecagon",func:"piercedDuodecagon",namespace:"tiles",description:"Counter-rotating brass stars split into nested rings of triangles. Narrow ribs bridge each star to its six neighbours.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"aperture",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePiercedDuodecagon",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

piercedDuodecagon().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tilePiercedDuodecagon:{glsl:`#version 300 es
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

vec2 hexCell(vec2 point) {
    vec2 period = vec2(1.0, 1.73205081);
    vec2 a = wrap2(point / period) * period;
    vec2 b = wrap2(point / period - vec2(0.5)) * period;
    return mix(a, b, step(dot(b, b), dot(a, a)));
}

float hexRadius(vec2 point) {
    vec2 v = abs(point);
    return max(v.x, dot(v, vec2(0.5, 0.8660254)));
}

vec3 pattern(vec2 p, float t) {
    vec2 g = p * 1.277;
    vec2 q = hexCell(g);
    vec2 id = g - q;
    float w = px() * 1.277;
    float phi = 2.0 * t - 2.0943951 * (id.x + id.y / 1.7320508);
    float r = length(q);
    float a = angleOf(q);
    float gate = hexRadius(q);
    float pitch = 0.137 * travelAmount() * sin(phi + 9.4 * r);
    float edge = 0.5 - gate;
    float breath = travelAmount() * cos(t - dot(id, vec2(1.71, 1.37)));
    float opening = (0.021 + 0.056 * shape) * (1.0 + 0.43 * breath);
    float leafA = abs(r * sin(6.0 * (a + pitch))) * 0.77;
    float leafB = abs(r * sin(6.0 * (a - pitch)));
    float slit = min(max(leafA - opening, r - 0.44), max(leafB - 0.031, 0.237 - r));
    float star = r - 0.161 - 0.035 * breath - 0.057 * cos(12.0 * a + pitch * 14.0);
    float rail = min(abs(gate - 0.458), abs(r - 0.264));
    float d = max(max(min(star, slit), 0.018 - rail), 0.009 - edge);
    vec2 spoke = rot(q, -floor(a * 6.0 / TAU + 0.5) * PI / 3.0);
    float bead = abs(edge - 0.031) + 0.481 * abs(abs(spoke.y) - 0.136) - 0.027;
    d = min(d, bead);
    vec3 brass = vec3(0.541, 0.302, 0.123);
    vec3 glow = vec3(1.0, 0.692, 0.259);
    float halo = bell(r * 3.65) * (0.86 + 0.37 * travelAmount() * sin(phi + r * 31.0));
    vec3 amber = vec3(0.86, 0.191, 0.038) + glow * halo * (1.27 + 1.19 * breath);
    vec3 metal = brass * (0.31 + 0.37 * pulse(12.0 * a)) + vec3(0.061, 0.013, 0.029);
    metal += relief * glow * (0.68 * bell((d - 0.007) * 143.0) + 0.39 * bell((rail - 0.007) * 111.0));
    metal *= 1.0 - relief * 0.69 * bell(95.0 * edge);
    vec3 col = mix(metal, amber, aa(d, w * 2.37));
    float cap = r - 0.111 + 0.027 * breath + 0.014 * cos(12.0 * a + 2.67 * travelAmount() * sin(phi));
    col = mix(col, vec3(0.079, 0.34, 0.361) * (0.57 + relief * 0.92 * pulse(39.0 * q.x + 27.0 * q.y + sin(phi))), aa(cap, w));
    col = mix(col, glow, aa(abs(r - 0.061 - 0.014 * travelAmount() * sin(6.0 * a + phi)) - 0.011, w));
    return col + glow * relief * (0.209 * halo + 0.41 * bell(171.0 * cap));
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

fn hexCell(point: vec2f) -> vec2f {
    var period: vec2f = vec2f(1.0, 1.73205081);
    var a: vec2f = wrap2(point / period) * period;
    var b: vec2f = wrap2(point / period - vec2f(0.5)) * period;
    return mix(a, b, step(dot(b, b), dot(a, a)));
}

fn hexRadius(point: vec2f) -> f32 {
    var v: vec2f = abs(point);
    return max(v.x, dot(v, vec2f(0.5, 0.8660254)));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var g: vec2f = p * 1.277;
    var q: vec2f = hexCell(g);
    var id: vec2f = g - q;
    var w: f32 = px() * 1.277;
    var phi: f32 = 2.0 * t - 2.0943951 * (id.x + id.y / 1.7320508);
    var r: f32 = length(q);
    var a: f32 = angleOf(q);
    var gate: f32 = hexRadius(q);
    var pitch: f32 = 0.137 * travelAmount() * sin(phi + 9.4 * r);
    var edge: f32 = 0.5 - gate;
    var breath: f32 = travelAmount() * cos(t - dot(id, vec2f(1.71, 1.37)));
    var opening: f32 = (0.021 + 0.056 * shape) * (1.0 + 0.43 * breath);
    var leafA: f32 = abs(r * sin(6.0 * (a + pitch))) * 0.77;
    var leafB: f32 = abs(r * sin(6.0 * (a - pitch)));
    var slit: f32 = min(max(leafA - opening, r - 0.44), max(leafB - 0.031, 0.237 - r));
    var star: f32 = r - 0.161 - 0.035 * breath - 0.057 * cos(12.0 * a + pitch * 14.0);
    var rail: f32 = min(abs(gate - 0.458), abs(r - 0.264));
    var d: f32 = max(max(min(star, slit), 0.018 - rail), 0.009 - edge);
    var spoke: vec2f = rot(q, -floor(a * 6.0 / TAU + 0.5) * PI / 3.0);
    var bead: f32 = abs(edge - 0.031) + 0.481 * abs(abs(spoke.y) - 0.136) - 0.027;
    d = min(d, bead);
    var brass: vec3f = vec3f(0.541, 0.302, 0.123);
    var glow: vec3f = vec3f(1.0, 0.692, 0.259);
    var halo: f32 = bell(r * 3.65) * (0.86 + 0.37 * travelAmount() * sin(phi + r * 31.0));
    var amber: vec3f = vec3f(0.86, 0.191, 0.038) + glow * halo * (1.27 + 1.19 * breath);
    var metal: vec3f = brass * (0.31 + 0.37 * pulse(12.0 * a)) + vec3f(0.061, 0.013, 0.029);
    metal += relief * glow * (0.68 * bell((d - 0.007) * 143.0) + 0.39 * bell((rail - 0.007) * 111.0));
    metal *= 1.0 - relief * 0.69 * bell(95.0 * edge);
    var col: vec3f = mix(metal, amber, aa(d, w * 2.37));
    var cap: f32 = r - 0.111 + 0.027 * breath + 0.014 * cos(12.0 * a + 2.67 * travelAmount() * sin(phi));
    col = mix(col, vec3f(0.079, 0.34, 0.361) * (0.57 + relief * 0.92 * pulse(39.0 * q.x + 27.0 * q.y + sin(phi))), aa(cap, w));
    col = mix(col, glow, aa(abs(r - 0.061 - 0.014 * travelAmount() * sin(6.0 * a + phi)) - 0.011, w));
    return col + glow * relief * (0.209 * halo + 0.41 * bell(171.0 * cap));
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
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(i))t.shaders[a]={...n}}t&&r&&(t.help=r);var u="tiles/piercedDuodecagon",p="tiles",d="piercedDuodecagon",h=t;export{h as default,u as effectId,d as effectName,r as help,p as namespace};
