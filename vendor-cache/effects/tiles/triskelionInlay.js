/* tiles/triskelionInlay */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Triskelion Inlay",func:"triskelionInlay",namespace:"tiles",description:"Three curls share a hexagonal cell. Their tips wind into a single point as neighbouring cells unwind, opening a ring of triangular inlays.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"spiral pitch",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileTriskelionInlay",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

triskelionInlay().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileTriskelionInlay:{glsl:`#version 300 es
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
    vec2 g = p * 1.354;
    vec2 q = hexCell(g);
    vec2 id = g - q;
    float w = px() * 1.354;
    float r = length(q);
    float a = angleOf(q);
    float rim = 0.5 - hexRadius(q);
    float order = TAU * 2.0 * id.x / 3.0;
    float twist = 2.0 * t + order;
    float depth = max(0.0, 1.0 - 2.0 * r);
    float offset = depth * (1.81 + 3.24 * shape + 1.79 * travelAmount() * sin(twist));
    float theta = (a + offset + order) * 3.0 / TAU;
    float n = floor(theta + 0.5);
    float u = cell(theta);
    float d = (0.5 - abs(u)) * r * 2.0943951 * inversesqrt(1.0 + 37.3 * r * r);
    vec3 ivory = vec3(1.0, 0.887, 0.647);
    vec3 green = vec3(0.049, 0.422, 0.374);
    vec3 coral = vec3(0.852, 0.247, 0.149);
    vec3 blue = vec3(0.077, 0.136, 0.197);
    float choose = 3.0 * fract(n / 3.0);
    vec3 col = mix(mix(blue, green, step(0.5, choose)), coral, step(1.5, choose));
    col *= 0.817 + 0.32 * u;
    float tip = abs(u) * 0.454 + abs(r - 0.389) * 0.924 - 0.081;
    col = mix(col, ivory, aa(min(abs(d - 0.034) - 0.009, abs(tip) - 0.011), w * 1.11) * smoothstep(0.09, 0.171, r));
    float lozenge = max(abs(u) - 0.091, abs(cell(r * 10.0 - 0.47 * travelAmount() * cos(twist))) - 0.186);
    col = mix(col, ivory, aa(lozenge, w * 7.0) * aa(r - 0.277, w) * smoothstep(0.061, 0.111, r));
    float seam = min(rim, d);
    col = mix(col, ivory, aa(abs(r - 0.061) - 0.009, w) * smoothstep(0.007, 0.021, d));
    col *= 1.0 - 0.6 * relief * bell(97.0 * seam);
    col += ivory * relief * 0.41 * bell(166.1 * (seam - 0.016));
    return mix(col, blue * 0.49, aa(seam - 0.006, w));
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
    var g: vec2f = p * 1.354;
    var q: vec2f = hexCell(g);
    var id: vec2f = g - q;
    var w: f32 = px() * 1.354;
    var r: f32 = length(q);
    var a: f32 = angleOf(q);
    var rim: f32 = 0.5 - hexRadius(q);
    var order: f32 = TAU * 2.0 * id.x / 3.0;
    var twist: f32 = 2.0 * t + order;
    var depth: f32 = max(0.0, 1.0 - 2.0 * r);
    var offset: f32 = depth * (1.81 + 3.24 * shape + 1.79 * travelAmount() * sin(twist));
    var theta: f32 = (a + offset + order) * 3.0 / TAU;
    var n: f32 = floor(theta + 0.5);
    var u: f32 = cell(theta);
    var d: f32 = (0.5 - abs(u)) * r * 2.0943951 * inverseSqrt(1.0 + 37.3 * r * r);
    var ivory: vec3f = vec3f(1.0, 0.887, 0.647);
    var green: vec3f = vec3f(0.049, 0.422, 0.374);
    var coral: vec3f = vec3f(0.852, 0.247, 0.149);
    var blue: vec3f = vec3f(0.077, 0.136, 0.197);
    var choose: f32 = 3.0 * fract(n / 3.0);
    var col: vec3f = mix(mix(blue, green, step(0.5, choose)), coral, step(1.5, choose));
    col *= 0.817 + 0.32 * u;
    var tip: f32 = abs(u) * 0.454 + abs(r - 0.389) * 0.924 - 0.081;
    col = mix(col, ivory, aa(min(abs(d - 0.034) - 0.009, abs(tip) - 0.011), w * 1.11) * smoothstep(0.09, 0.171, r));
    var lozenge: f32 = max(abs(u) - 0.091, abs(cell(r * 10.0 - 0.47 * travelAmount() * cos(twist))) - 0.186);
    col = mix(col, ivory, aa(lozenge, w * 7.0) * aa(r - 0.277, w) * smoothstep(0.061, 0.111, r));
    var seam: f32 = min(rim, d);
    col = mix(col, ivory, aa(abs(r - 0.061) - 0.009, w) * smoothstep(0.007, 0.021, d));
    col *= 1.0 - 0.6 * relief * bell(97.0 * seam);
    col += ivory * relief * 0.41 * bell(166.1 * (seam - 0.016));
    return mix(col, blue * 0.49, aa(seam - 0.006, w));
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
`}},a=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&a&&(t.help=a);var u="tiles/triskelionInlay",p="tiles",m="triskelionInlay",v=t;export{v as default,u as effectId,m as effectName,a as help,p as namespace};
