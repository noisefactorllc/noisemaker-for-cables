/* tiles/steppedGables */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Stepped Gables",func:"steppedGables",namespace:"tiles",description:"Stepped arches interlock in alternating rows of jade and warm brass. Change the rise of the stair profile.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"step rise",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileSteppedGables",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

steppedGables().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileSteppedGables:{glsl:`#version 300 es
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
    vec2 q = p * vec2(2.26, 3.76) + travelAmount() * vec2(0.27 * sin(t), 0.42 * cos(t));
    float x = cell(q.x);
    float w = px() * 2.85;
    float k = floor(abs(x) * 10.0);
    float rise = 0.081 + 0.175 * shape + 0.052 * travelAmount() * sin(t + 0.58 * floor(q.x + 0.5));
    float shift = 0.163 * travelAmount() * sin(t * 2.0 + floor(q.x + 0.5) * 1.32);
    float y = q.y + k * rise + shift;
    float edge = min(0.5 - abs(x), 0.55 * abs(cell(y)));
    float v = fract(y);
    float tier = fract(floor(y) * 0.5) * 2.0;
    float tone = pulse(q.x * 1.8 + travelAmount() * 2.18 * sin(t) + k * 0.58 + q.y * 0.71);
    vec3 tileColor = mix(vec3(0.041, 0.25, 0.259), vec3(0.56, 0.26, 0.103), tier);
    tileColor *= 0.64 + 0.53 * tone + 0.27 * v + 0.16 * noise2(q * 30.0);
    tileColor += vec3(0.73, 0.43, 0.17) * aa(abs(v - 0.77) - 0.076, w);
    float bevel = min(fract(abs(x) * 10.0) * 0.22, abs(cell(y - 0.05)));
    tileColor *= 1.0 - 0.62 * relief * bell((v - 0.653) * 24.0);
    tileColor += relief * vec3(0.89, 0.72, 0.49) * bell((bevel - 0.013) * 157.0) * tone;
    tileColor += vec3(0.71, 0.91, 0.86) * relief * bell((edge - 0.031) * 89.0);
    tileColor *= 1.0 - relief * 0.89 * bell((v - 0.96) * 6.0);
    tileColor *= 0.65 + 0.35 * smoothstep(0.0, 0.39, fract(abs(x) * 10.0));
    return mix(vec3(0.024, 0.039, 0.045), tileColor, smoothstep(0.007, 0.012 + w, edge));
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
    var q: vec2f = p * vec2f(2.26, 3.76) + travelAmount() * vec2f(0.27 * sin(t), 0.42 * cos(t));
    var x: f32 = cell(q.x);
    var w: f32 = px() * 2.85;
    var k: f32 = floor(abs(x) * 10.0);
    var rise: f32 = 0.081 + 0.175 * shape + 0.052 * travelAmount() * sin(t + 0.58 * floor(q.x + 0.5));
    var shift: f32 = 0.163 * travelAmount() * sin(t * 2.0 + floor(q.x + 0.5) * 1.32);
    var y: f32 = q.y + k * rise + shift;
    var edge: f32 = min(0.5 - abs(x), 0.55 * abs(cell(y)));
    var v: f32 = fract(y);
    var tier: f32 = fract(floor(y) * 0.5) * 2.0;
    var tone: f32 = pulse(q.x * 1.8 + travelAmount() * 2.18 * sin(t) + k * 0.58 + q.y * 0.71);
    var tileColor: vec3f = mix(vec3f(0.041, 0.25, 0.259), vec3f(0.56, 0.26, 0.103), tier);
    tileColor *= 0.64 + 0.53 * tone + 0.27 * v + 0.16 * noise2(q * 30.0);
    tileColor += vec3f(0.73, 0.43, 0.17) * aa(abs(v - 0.77) - 0.076, w);
    var bevel: f32 = min(fract(abs(x) * 10.0) * 0.22, abs(cell(y - 0.05)));
    tileColor *= 1.0 - 0.62 * relief * bell((v - 0.653) * 24.0);
    tileColor += relief * vec3f(0.89, 0.72, 0.49) * bell((bevel - 0.013) * 157.0) * tone;
    tileColor += vec3f(0.71, 0.91, 0.86) * relief * bell((edge - 0.031) * 89.0);
    tileColor *= 1.0 - relief * 0.89 * bell((v - 0.96) * 6.0);
    tileColor *= 0.65 + 0.35 * smoothstep(0.0, 0.39, fract(abs(x) * 10.0));
    return mix(vec3f(0.024, 0.039, 0.045), tileColor, smoothstep(0.007, 0.012 + w, edge));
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
`}},a=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(r))n.shaders[i]={...t}}n&&a&&(n.help=a);var c="tiles/steppedGables",p="tiles",h="steppedGables",m=n;export{m as default,c as effectId,h as effectName,a as help,p as namespace};
