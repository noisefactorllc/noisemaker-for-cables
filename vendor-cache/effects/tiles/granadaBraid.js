/* tiles/granadaBraid */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Granada Braid",func:"granadaBraid",namespace:"tiles",description:"Lapis and ochre straps alternate above and below one another around a jade octagon. Alternating mitres expand as the inner rosette turns.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"strap width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileGranadaBraid",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

granadaBraid().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileGranadaBraid:{glsl:`#version 300 es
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

vec3 pattern(vec2 p, float t) {
    float w = px() * 1.419;
    vec2 base = 1.419 * p;
    float sway = 0.042 * travelAmount();
    vec2 g = base + sway * vec2(cos(PI * base.y + 2.0 * t), sin(PI * base.x + 2.0 * t));
    vec2 q = wrap2(g);
    vec2 corner = wrap2(g - vec2(0.5));
    vec2 v = abs(q);
    float a = angleOf(q);
    float r = length(q);
    float rise = 0.047 * travelAmount() * sin(2.0 * t);
    float b = 0.022 + 0.038 * shape;
    // Reserve the full width of the braid before folding across a cell.
    float draw = (0.348 - b) - 0.023 * (1.0 + travelAmount() * cos(2.0 * t));
    float outer = max(v.x, v.y) - 0.336 - rise;
    float inner = (v.x + v.y) * 0.70710678 - draw;
    float top = step(0.0, sin(4.0 * a));
    float bandA = abs(outer);
    float bandB = abs(inner);
    float depth = mix(smoothstep(b, b + w, bandA), 1.0 - smoothstep(b, b + w, bandB), top);
    float nearest = min(bandA, bandB);
    float d = mix(bandA, bandB, depth);
    vec3 ink = vec3(0.039, 0.096, 0.113);
    vec3 ivory = vec3(1.0, 0.871, 0.617);
    float clover = length(corner) - 0.159 - 0.047 * cos(4.0 * angleOf(corner) + 1.73 * travelAmount() * cos(3.0 * t));
    float well = max(outer, inner);
    float petal = r - 0.131 - 0.063 * cos(8.0 * a + 3.0 * t + 1.39 * travelAmount() * sin(2.0 * t + r * 14.4));
    vec3 col = mix(ink, vec3(0.071, 0.538, 0.449), aa(min(well, clover), w));
    col = mix(col, ivory, aa(min(abs(petal), abs(clover)) - 0.011, w));
    col = mix(col, vec3(0.921, 0.447, 0.118), aa(length(corner) - 0.061, w));
    col = mix(col, ink, aa(petal + 0.027, w));
    vec3 strap = mix(vec3(0.093, 0.311, 0.587), vec3(0.939, 0.483, 0.121), depth);
    strap = mix(strap, ivory, aa(abs(d - b * 0.68) - 0.008, w));
    float under = mix(bandB, bandA, top);
    float over = mix(bandA, bandB, top);
    strap *= 1.0 - relief * 0.76 * aa(under - b, w) * bell(46.3 * (over - b)) * smoothstep(b, b + 0.011, over);
    strap += relief * ivory * (0.33 * bell(167.3 * d) + 0.16 * pulse(24.0 * a - 3.0 * t));
    col = mix(col, ink, aa(nearest - b - 0.009, w));
    col *= 1.0 - 0.41 * relief * bell(42.4 * (nearest - b - 0.017));
    return mix(col, strap, aa(nearest - b, w));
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

fn pattern(p: vec2f, t: f32) -> vec3f {
    var w: f32 = px() * 1.419;
    var base: vec2f = 1.419 * p;
    var sway: f32 = 0.042 * travelAmount();
    var g: vec2f = base + sway * vec2f(cos(PI * base.y + 2.0 * t), sin(PI * base.x + 2.0 * t));
    var q: vec2f = wrap2(g);
    var corner: vec2f = wrap2(g - vec2f(0.5));
    var v: vec2f = abs(q);
    var a: f32 = angleOf(q);
    var r: f32 = length(q);
    var rise: f32 = 0.047 * travelAmount() * sin(2.0 * t);
    var b: f32 = 0.022 + 0.038 * shape;
    // Reserve the full width of the braid before folding across a cell.
    var draw: f32 = (0.348 - b) - 0.023 * (1.0 + travelAmount() * cos(2.0 * t));
    var outer: f32 = max(v.x, v.y) - 0.336 - rise;
    var inner: f32 = (v.x + v.y) * 0.70710678 - draw;
    var top: f32 = step(0.0, sin(4.0 * a));
    var bandA: f32 = abs(outer);
    var bandB: f32 = abs(inner);
    var depth: f32 = mix(smoothstep(b, b + w, bandA), 1.0 - smoothstep(b, b + w, bandB), top);
    var nearest: f32 = min(bandA, bandB);
    var d: f32 = mix(bandA, bandB, depth);
    var ink: vec3f = vec3f(0.039, 0.096, 0.113);
    var ivory: vec3f = vec3f(1.0, 0.871, 0.617);
    var clover: f32 = length(corner) - 0.159 - 0.047 * cos(4.0 * angleOf(corner) + 1.73 * travelAmount() * cos(3.0 * t));
    var well: f32 = max(outer, inner);
    var petal: f32 = r - 0.131 - 0.063 * cos(8.0 * a + 3.0 * t + 1.39 * travelAmount() * sin(2.0 * t + r * 14.4));
    var col: vec3f = mix(ink, vec3f(0.071, 0.538, 0.449), aa(min(well, clover), w));
    col = mix(col, ivory, aa(min(abs(petal), abs(clover)) - 0.011, w));
    col = mix(col, vec3f(0.921, 0.447, 0.118), aa(length(corner) - 0.061, w));
    col = mix(col, ink, aa(petal + 0.027, w));
    var strap: vec3f = mix(vec3f(0.093, 0.311, 0.587), vec3f(0.939, 0.483, 0.121), depth);
    strap = mix(strap, ivory, aa(abs(d - b * 0.68) - 0.008, w));
    var under: f32 = mix(bandB, bandA, top);
    var over: f32 = mix(bandA, bandB, top);
    strap *= 1.0 - relief * 0.76 * aa(under - b, w) * bell(46.3 * (over - b)) * smoothstep(b, b + 0.011, over);
    strap += relief * ivory * (0.33 * bell(167.3 * d) + 0.16 * pulse(24.0 * a - 3.0 * t));
    col = mix(col, ink, aa(nearest - b - 0.009, w));
    col *= 1.0 - 0.41 * relief * bell(42.4 * (nearest - b - 0.017));
    return mix(col, strap, aa(nearest - b, w));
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
`}},i=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(r))t.shaders[o]={...n}}t&&i&&(t.help=i);var u="tiles/granadaBraid",p="tiles",d="granadaBraid",v=t;export{v as default,u as effectId,d as effectName,i as help,p as namespace};
