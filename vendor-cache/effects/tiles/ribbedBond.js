/* tiles/ribbedBond */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Ribbed Bond",func:"ribbedBond",namespace:"tiles",description:"Staggered, corrugated bars slide past one another beneath crossing shadows. Set the gap between rows.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"row spacing",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileRibbedBond",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

ribbedBond().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileRibbedBond:{glsl:`#version 300 es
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

float hash21(ivec2 id) {
    uint x = uint(id.x) * 1597334677u + uint(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

float noise2(vec2 p) {
    ivec2 a = ivec2(floor(p));
    vec2 f = fract(p);
    vec2 u = f * f * (vec2(3.0) - 2.0 * f);
    float b = mix(hash21(a), hash21(a + ivec2(1, 0)), u.x);
    float c = mix(hash21(a + ivec2(0, 1)), hash21(a + ivec2(1)), u.x);
    return mix(b, c, u.y);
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
    vec2 q = rot(p, -0.31) * vec2(1.55, 5.75) + travelAmount() * vec2(0.53 * sin(t), 0.88 * cos(t));
    float lane = 0.03 + 0.19 * shape;
    float row = floor(q.y);
    float shift = 0.5 * row + 0.33 * travelAmount() * sin(2.0 * t + PI * row + 0.21 * row);
    vec2 v = vec2(q.x + shift, q.y);
    vec2 u = fract(v) - vec2(0.5);
    vec2 id = floor(v);
    float seed = hash21(ivec2(floor(id)));
    float height = 0.61 + 0.32 * sin(seed * TAU + row);
    float d = max((abs(u.x) - 0.477) * 3.5, abs(u.y) - 0.493 + lane);
    float w = px() * 4.9;
    vec3 roof = mix(vec3(0.84, 0.28, 0.103), vec3(0.96, 0.62, 0.17), seed * 1.8);
    roof = mix(roof, vec3(0.067, 0.43, 0.49), smoothstep(0.32, 0.44, seed));
    roof = mix(roof, vec3(0.78, 0.78, 0.71), smoothstep(0.69, 0.74, seed));
    float rib = pulse(u.x * TAU * 17.0 + 0.67 * u.y);
    float rim = bell((d + 0.035) * 72.0);
    roof *= 0.61 + relief * (0.31 * rib + 0.18 * height + 0.26 * rim) + 0.13 * noise2(q * 38.0);
    roof += vec3(0.79, 0.93, 1.0) * relief * 0.6 * bell((u.y + lane - 0.42) * 54.0);
    roof *= 1.0 - 0.73 * aa(d + 0.008, w) * bell((abs(u.x) - 0.446) * 144.0);
    roof *= 0.59 + 0.41 * smoothstep(-0.48 + lane, -0.32 + lane, u.y);
    roof += vec3(0.81, 0.85, 0.89) * relief * 0.28 * bell((u.x + 0.42) * 142.0);
    float reflection = pulse(1.58 * q.x + 0.83 * row + travelAmount() * 2.16 * cos(t));
    roof += vec3(0.53, 0.73, 0.77) * relief * pow(reflection, 6.0) * rib * 0.37;
    float footing = box2((u + vec2(-0.012, height * lane)) * vec2(3.5, 1.0), vec2(1.67, 0.49 - lane));
    vec3 dock = vec3(0.118, 0.143, 0.165) * (1.0 - 0.88 * relief * aa(footing, 0.026));
    float shaft = cell((q.x + 0.083 * q.y) * 0.36 + travelAmount() * 0.45 * sin(t * 2.0));
    float penumbra = bell(28.0 * shaft) + 0.43 * bell((abs(shaft) - 0.12) * 67.0);
    return mix(dock, roof, aa(d, w)) * (1.0 - 0.58 * relief * penumbra);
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

fn hash21(id: vec2i) -> f32 {
    var x: u32 = u32(id.x) * 1597334677u + u32(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

fn noise2(p: vec2f) -> f32 {
    let a = vec2i(floor(p));
    var f: vec2f = fract(p);
    var u: vec2f = f * f * (vec2f(3.0) - 2.0 * f);
    var b: f32 = mix(hash21(a), hash21(a + vec2i(1, 0)), u.x);
    var c: f32 = mix(hash21(a + vec2i(0, 1)), hash21(a + vec2i(1)), u.x);
    return mix(b, c, u.y);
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
    var q: vec2f = rot(p, -0.31) * vec2f(1.55, 5.75) + travelAmount() * vec2f(0.53 * sin(t), 0.88 * cos(t));
    var lane: f32 = 0.03 + 0.19 * shape;
    var row: f32 = floor(q.y);
    var shift: f32 = 0.5 * row + 0.33 * travelAmount() * sin(2.0 * t + PI * row + 0.21 * row);
    var v: vec2f = vec2f(q.x + shift, q.y);
    var u: vec2f = fract(v) - vec2f(0.5);
    var id: vec2f = floor(v);
    var seed: f32 = hash21(vec2i(floor(id)));
    var height: f32 = 0.61 + 0.32 * sin(seed * TAU + row);
    var d: f32 = max((abs(u.x) - 0.477) * 3.5, abs(u.y) - 0.493 + lane);
    var w: f32 = px() * 4.9;
    var roof: vec3f = mix(vec3f(0.84, 0.28, 0.103), vec3f(0.96, 0.62, 0.17), seed * 1.8);
    roof = mix(roof, vec3f(0.067, 0.43, 0.49), smoothstep(0.32, 0.44, seed));
    roof = mix(roof, vec3f(0.78, 0.78, 0.71), smoothstep(0.69, 0.74, seed));
    var rib: f32 = pulse(u.x * TAU * 17.0 + 0.67 * u.y);
    var rim: f32 = bell((d + 0.035) * 72.0);
    roof *= 0.61 + relief * (0.31 * rib + 0.18 * height + 0.26 * rim) + 0.13 * noise2(q * 38.0);
    roof += vec3f(0.79, 0.93, 1.0) * relief * 0.6 * bell((u.y + lane - 0.42) * 54.0);
    roof *= 1.0 - 0.73 * aa(d + 0.008, w) * bell((abs(u.x) - 0.446) * 144.0);
    roof *= 0.59 + 0.41 * smoothstep(-0.48 + lane, -0.32 + lane, u.y);
    roof += vec3f(0.81, 0.85, 0.89) * relief * 0.28 * bell((u.x + 0.42) * 142.0);
    var reflection: f32 = pulse(1.58 * q.x + 0.83 * row + travelAmount() * 2.16 * cos(t));
    roof += vec3f(0.53, 0.73, 0.77) * relief * pow(reflection, 6.0) * rib * 0.37;
    var footing: f32 = box2((u + vec2f(-0.012, height * lane)) * vec2f(3.5, 1.0), vec2f(1.67, 0.49 - lane));
    var dock: vec3f = vec3f(0.118, 0.143, 0.165) * (1.0 - 0.88 * relief * aa(footing, 0.026));
    var shaft: f32 = cell((q.x + 0.083 * q.y) * 0.36 + travelAmount() * 0.45 * sin(t * 2.0));
    var penumbra: f32 = bell(28.0 * shaft) + 0.43 * bell((abs(shaft) - 0.12) * 67.0);
    return mix(dock, roof, aa(d, w)) * (1.0 - 0.58 * relief * penumbra);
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
`}},a=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&a&&(t.help=a);var c="tiles/ribbedBond",p="tiles",h="ribbedBond",v=t;export{v as default,c as effectId,h as effectName,a as help,p as namespace};
