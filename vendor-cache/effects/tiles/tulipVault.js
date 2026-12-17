/* tiles/tulipVault */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Tulip Vault",func:"tulipVault",namespace:"tiles",description:"Six white stems climb a cobalt hexagon. Red tulips open from narrow buds while a second wreath turns beneath the leaves.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"flower length",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileTulipVault",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

tulipVault().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileTulipVault:{glsl:`#version 300 es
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
    float w = px() * 1.137;
    vec2 plane = p * 1.137;
    vec2 q = hexCell(plane);
    float r = length(q);
    float a = angleOf(q);
    vec2 id = plane - q;
    float timeV = 2.0 * t + TAU * (id.x + id.y / 1.73205081) / 3.0;
    float lift = travelAmount() * sin(timeV - 8.14 * r);
    float spin = 0.159 * lift + PI / 6.0;
    float s = cell((a + spin) * 6.0 / TAU) * PI / 3.0;
    vec2 v = r * vec2(cos(s), sin(s));
    vec3 ink = vec3(0.03, 0.13, 0.319);
    vec3 green = vec3(0.036, 0.551, 0.497);
    vec3 white = vec3(1.0, 0.943, 0.827);
    vec3 red = vec3(0.831, 0.171, 0.153);
    float edge = 0.5 - hexRadius(q);
    vec2 wedge = rot(q, -floor(6.0 * a / TAU + 0.5) * PI / 3.0);
    float spandrel = abs(wedge.y) + 0.487 - wedge.x - 0.134;
    float diamond = max(abs(spandrel + 0.047) - 0.011, edge - 0.11);
    float petal = r - 0.183 - 0.047 * cos(6.0 * a + 2.37 * lift);
    vec3 col = mix(ink, green, aa(petal, w));
    col = mix(col, white, aa(abs(petal) - 0.011, w));
    col = mix(col, green, aa(spandrel, w));
    col = mix(col, white, aa(diamond, w));
    float back = v.y - 0.046 * sin(17.21 * v.x + lift);
    float stalk = max(abs(back) - 0.011, v.x - 0.31);
    col = mix(col, white, aa(stalk, w));
    float leaf = (v.x - 0.263) * (v.x - 0.263) * 5.93 + abs(abs(v.y) - 0.099 + 0.037 * lift) - 0.033;
    col = mix(col, white, aa(leaf, w));
    col = mix(col, ink, aa(leaf + 0.023, w));
    vec2 bud = v - vec2(0.347 + 0.041 * shape, 0.0);
    float open = 0.066 + 0.023 * lift;
    float petals = max(length(bud * vec2(0.77, 1.0)) - open, bud.x - 0.068 - 0.039 * cos(97.0 * bud.y));
    col = mix(col, white, aa(petals - 0.008, w));
    col = mix(col, red, aa(petals, w));
    col += white * 0.63 * aa(petals, w) * bell(191.3 * bud.y);
    col = mix(col, white, aa(r - 0.087 - 0.021 * cos(6.0 * a + lift), w));
    col = mix(col, red, aa(r - 0.049, w));
    col += white * relief * (0.24 * bell(13.7 * (q.x + 0.183 * sin(timeV))) + 0.61 * bell(193.4 * (edge - 0.034)));
    col *= 1.0 - 0.63 * relief * bell(41.7 * edge);
    return mix(col, white * 0.81, aa(edge - 0.006, w));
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
    var w: f32 = px() * 1.137;
    var plane: vec2f = p * 1.137;
    var q: vec2f = hexCell(plane);
    var r: f32 = length(q);
    var a: f32 = angleOf(q);
    var id: vec2f = plane - q;
    var timeV: f32 = 2.0 * t + TAU * (id.x + id.y / 1.73205081) / 3.0;
    var lift: f32 = travelAmount() * sin(timeV - 8.14 * r);
    var spin: f32 = 0.159 * lift + PI / 6.0;
    var s: f32 = cell((a + spin) * 6.0 / TAU) * PI / 3.0;
    var v: vec2f = r * vec2f(cos(s), sin(s));
    var ink: vec3f = vec3f(0.03, 0.13, 0.319);
    var green: vec3f = vec3f(0.036, 0.551, 0.497);
    var white: vec3f = vec3f(1.0, 0.943, 0.827);
    var red: vec3f = vec3f(0.831, 0.171, 0.153);
    var edge: f32 = 0.5 - hexRadius(q);
    var wedge: vec2f = rot(q, -floor(6.0 * a / TAU + 0.5) * PI / 3.0);
    var spandrel: f32 = abs(wedge.y) + 0.487 - wedge.x - 0.134;
    var diamond: f32 = max(abs(spandrel + 0.047) - 0.011, edge - 0.11);
    var petal: f32 = r - 0.183 - 0.047 * cos(6.0 * a + 2.37 * lift);
    var col: vec3f = mix(ink, green, aa(petal, w));
    col = mix(col, white, aa(abs(petal) - 0.011, w));
    col = mix(col, green, aa(spandrel, w));
    col = mix(col, white, aa(diamond, w));
    var back: f32 = v.y - 0.046 * sin(17.21 * v.x + lift);
    var stalk: f32 = max(abs(back) - 0.011, v.x - 0.31);
    col = mix(col, white, aa(stalk, w));
    var leaf: f32 = (v.x - 0.263) * (v.x - 0.263) * 5.93 + abs(abs(v.y) - 0.099 + 0.037 * lift) - 0.033;
    col = mix(col, white, aa(leaf, w));
    col = mix(col, ink, aa(leaf + 0.023, w));
    var bud: vec2f = v - vec2f(0.347 + 0.041 * shape, 0.0);
    var open: f32 = 0.066 + 0.023 * lift;
    var petals: f32 = max(length(bud * vec2f(0.77, 1.0)) - open, bud.x - 0.068 - 0.039 * cos(97.0 * bud.y));
    col = mix(col, white, aa(petals - 0.008, w));
    col = mix(col, red, aa(petals, w));
    col += white * 0.63 * aa(petals, w) * bell(191.3 * bud.y);
    col = mix(col, white, aa(r - 0.087 - 0.021 * cos(6.0 * a + lift), w));
    col = mix(col, red, aa(r - 0.049, w));
    col += white * relief * (0.24 * bell(13.7 * (q.x + 0.183 * sin(timeV))) + 0.61 * bell(193.4 * (edge - 0.034)));
    col *= 1.0 - 0.63 * relief * bell(41.7 * edge);
    return mix(col, white * 0.81, aa(edge - 0.006, w));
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
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(i))t.shaders[a]={...n}}t&&r&&(t.help=r);var u="tiles/tulipVault",p="tiles",d="tulipVault",v=t;export{v as default,u as effectId,d as effectName,r as help,p as namespace};
