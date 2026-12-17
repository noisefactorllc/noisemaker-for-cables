/* tiles/fibonacciRain */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Fibonacci Rain",func:"fibonacciRain",namespace:"tiles",description:"Two golden partitions meet in a woven screen of translucent color. Long and short slats rise in different rhythms.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"spacer width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileFibonacciRain",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

fibonacciRain().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileFibonacciRain:{glsl:`#version 300 es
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

float hash21(ivec2 id) {
    uint x = uint(id.x) * 1597334677u + uint(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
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
    vec2 x = 5.37 * p + travelAmount() * vec2(sin(t), 1.41 * cos(t));
    vec2 n = floor(x * 0.723606798);
    vec2 lo = n + 0.618033989 * floor(0.618033989 * n);
    vec2 next = n + vec2(1.0);
    vec2 hi = next + 0.618033989 * floor(0.618033989 * next);
    if (hi.x <= x.x) { n.x += 1.0; }
    if (hi.y <= x.y) { n.y += 1.0; }
    next = n + vec2(1.0);
    lo = n + 0.618033989 * floor(0.618033989 * n);
    hi = next + 0.618033989 * floor(0.618033989 * next);
    vec2 span = hi - lo;
    vec2 q = (x - lo) / span - vec2(0.5);
    float id = hash21(ivec2(floor(n)));
    float lift = pulse(t * 2.0 + n.x * 1.94 + n.y * 0.63);
    vec2 center = q * span;
    center.y += 0.139 * travelAmount() * (lift - 0.5);
    vec2 extent = span * 0.5 - vec2(0.079 + 0.066 * shape);
    float d = box2(center, extent);
    float rim = box2(center, extent - vec2(0.095));
    vec3 dye = mix(vec3(0.48, 0.13, 0.25), vec3(1.0, 0.61, 0.12), id);
    if (span.x > 1.3) { dye = mix(vec3(0.05, 0.09, 0.27), vec3(0.05, 0.7, 0.71), id); }
    float reed = q.x + 0.21 * q.y + 0.12 * travelAmount() * lift;
    if (span.y > 1.3) { reed = q.y + 0.21 * q.x - 0.12 * travelAmount() * lift; }
    vec3 pane = dye * (0.63 + 0.12 * cos(reed * 39.0) + 0.5 * lift);
    pane += vec3(1.0, 0.97, 0.8) * relief * (0.41 * bell(43.0 * rim) + 0.32 * bell(15.0 * (reed - 0.28 + 0.53 * lift)));
    pane += vec3(0.36, 0.31, 0.24) * bell(32.0 * (abs(rim) - 0.12)) * lift;
    pane *= 1.0 - relief * 0.72 * aa(rim, px() * 6.1) * smoothstep(0.09, 0.53, abs(q.y));
    return mix(vec3(0.052, 0.034, 0.067), pane, aa(d, px() * 4.0));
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

fn hash21(id: vec2i) -> f32 {
    var x: u32 = u32(id.x) * 1597334677u + u32(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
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
    var x: vec2f = 5.37 * p + travelAmount() * vec2f(sin(t), 1.41 * cos(t));
    var n: vec2f = floor(x * 0.723606798);
    var lo: vec2f = n + 0.618033989 * floor(0.618033989 * n);
    var next: vec2f = n + vec2f(1.0);
    var hi: vec2f = next + 0.618033989 * floor(0.618033989 * next);
    if (hi.x <= x.x) { n.x += 1.0; }
    if (hi.y <= x.y) { n.y += 1.0; }
    next = n + vec2f(1.0);
    lo = n + 0.618033989 * floor(0.618033989 * n);
    hi = next + 0.618033989 * floor(0.618033989 * next);
    var span: vec2f = hi - lo;
    var q: vec2f = (x - lo) / span - vec2f(0.5);
    var id: f32 = hash21(vec2i(floor(n)));
    var lift: f32 = pulse(t * 2.0 + n.x * 1.94 + n.y * 0.63);
    var center: vec2f = q * span;
    center.y += 0.139 * travelAmount() * (lift - 0.5);
    var extent: vec2f = span * 0.5 - vec2f(0.079 + 0.066 * shape);
    var d: f32 = box2(center, extent);
    var rim: f32 = box2(center, extent - vec2f(0.095));
    var dye: vec3f = mix(vec3f(0.48, 0.13, 0.25), vec3f(1.0, 0.61, 0.12), id);
    if (span.x > 1.3) { dye = mix(vec3f(0.05, 0.09, 0.27), vec3f(0.05, 0.7, 0.71), id); }
    var reed: f32 = q.x + 0.21 * q.y + 0.12 * travelAmount() * lift;
    if (span.y > 1.3) { reed = q.y + 0.21 * q.x - 0.12 * travelAmount() * lift; }
    var pane: vec3f = dye * (0.63 + 0.12 * cos(reed * 39.0) + 0.5 * lift);
    pane += vec3f(1.0, 0.97, 0.8) * relief * (0.41 * bell(43.0 * rim) + 0.32 * bell(15.0 * (reed - 0.28 + 0.53 * lift)));
    pane += vec3f(0.36, 0.31, 0.24) * bell(32.0 * (abs(rim) - 0.12)) * lift;
    pane *= 1.0 - relief * 0.72 * aa(rim, px() * 6.1) * smoothstep(0.09, 0.53, abs(q.y));
    return mix(vec3f(0.052, 0.034, 0.067), pane, aa(d, px() * 4.0));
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
`}},r=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(a))t.shaders[i]={...n}}t&&r&&(t.help=r);var u="tiles/fibonacciRain",p="tiles",m="fibonacciRain",h=t;export{h as default,u as effectId,m as effectName,r as help,p as namespace};
