/* tiles/columnarTide */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Columnar Tide",func:"columnarTide",namespace:"tiles",description:"Tidal bands sweep through a distorted hexagonal basalt tiling. Adjust the level of the sea.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"sea level",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileColumnarTide",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

columnarTide().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileColumnarTide:{glsl:`#version 300 es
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

float noise2(vec2 p) {
    ivec2 a = ivec2(floor(p));
    vec2 f = fract(p);
    vec2 u = f * f * (vec2(3.0) - 2.0 * f);
    float b = mix(hash21(a), hash21(a + ivec2(1, 0)), u.x);
    float c = mix(hash21(a + ivec2(0, 1)), hash21(a + ivec2(1)), u.x);
    return mix(b, c, u.y);
}

float fbm(vec2 p) {
    vec2 q = p;
    float value = 0.0;
    float scale = 0.5333333;
    for (int i = 0; i < 4; i++) {
        value += scale * noise2(q);
        q = vec2(q.x * 1.72 - q.y * 1.13, q.x * 1.13 + q.y * 1.72) + vec2(8.4, 4.6);
        scale *= 0.5;
    }
    return value;
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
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

vec4 honey(vec2 q) {
    vec2 v = q * vec2(1.0, 0.57735027);
    vec2 a = wrap2(v) * vec2(1.0, 1.73205081);
    vec2 b = wrap2(v - vec2(0.5)) * vec2(1.0, 1.73205081);
    vec2 u = a;
    if (dot(b, b) < dot(a, a)) {
        u = b;
    }
    return vec4(u, floor((q - u) * vec2(2.0, 1.15470054) + vec2(0.5)));
}
float hexRad(vec2 v) {
    return max(abs(v.x), dot(abs(v), vec2(0.5, 0.8660254)));
}

vec3 pattern(vec2 p, float t) {
    vec2 q = rot(p, 0.25) * vec2(3.37, 4.76) + travelAmount() * vec2(0.29 * sin(t), 0.32 * cos(t));
    q += 0.136 * vec2(noise2(q * 1.7), noise2(q * 1.5 + vec2(9.0)));
    vec4 h = honey(q);
    float k = hash21(ivec2(floor(h.zw)));
    float d = 0.5 - hexRad(h.xy);
    float grit = fbm(q * 12.0);
    float tide = 0.45 * sin(0.92 * q.y + 0.3 * q.x + travelAmount() * 2.74 * cos(t)) + 0.22 * travelAmount() * cos(q.x + 3.0 * t);
    float height = 0.84 * k + 0.33 * grit + min(d * 3.7, 0.16) - 0.31 - shape + tide;
    vec3 stone = mix(vec3(0.064, 0.088, 0.126), vec3(0.59, 0.46, 0.35), 0.48 * k + grit * 0.47);
    stone *= 0.29 + 0.79 * smoothstep(0.005, 0.113, d) + 0.15 * noise2(q * 41.0);
    stone += relief * vec3(0.81, 0.86, 0.89) * bell((d - 0.053) * 43.0) * max(0.0, h.y - h.x + 0.08);
    float face = 0.5 - hexRad(h.xy + vec2(0.0, 0.047 + 0.049 * k));
    stone *= 1.0 - 0.68 * relief * aa(face, 0.022);
    float wet = bell((height - 0.086) * 8.0);
    stone += vec3(0.42, 0.67, 0.75) * relief * wet * (0.24 + 0.58 * bell((grit - 0.71) * 14.0));
    vec3 water = mix(vec3(0.008, 0.095, 0.132), vec3(0.09, 0.46, 0.49), smoothstep(-0.71, 0.02, height));
    float foam = noise2(q * 7.0 + travelAmount() * vec2(cos(3.0 * t), sin(3.0 * t)));
    water *= 1.0 - 0.52 * relief * bell((d - 0.033) * 29.0);
    water += vec3(0.84, 0.89, 0.83) * bell((height + 0.083) * 11.0) * foam;
    return mix(water, stone * (0.73 + 0.28 * smoothstep(0.0, 0.21, height)), smoothstep(-0.041, 0.033, height));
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

fn noise2(p: vec2f) -> f32 {
    let a = vec2i(floor(p));
    var f: vec2f = fract(p);
    var u: vec2f = f * f * (vec2f(3.0) - 2.0 * f);
    var b: f32 = mix(hash21(a), hash21(a + vec2i(1, 0)), u.x);
    var c: f32 = mix(hash21(a + vec2i(0, 1)), hash21(a + vec2i(1)), u.x);
    return mix(b, c, u.y);
}

fn fbm(p: vec2f) -> f32 {
    var q: vec2f = p;
    var value: f32 = 0.0;
    var scale: f32 = 0.5333333;
    for (var i: i32 = 0; i < 4; i++) {
        value += scale * noise2(q);
        q = vec2f(q.x * 1.72 - q.y * 1.13, q.x * 1.13 + q.y * 1.72) + vec2f(8.4, 4.6);
        scale *= 0.5;
    }
    return value;
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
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

fn honey(q: vec2f) -> vec4f {
    var v: vec2f = q * vec2f(1.0, 0.57735027);
    var a: vec2f = wrap2(v) * vec2f(1.0, 1.73205081);
    var b: vec2f = wrap2(v - vec2f(0.5)) * vec2f(1.0, 1.73205081);
    var u: vec2f = a;
    if (dot(b, b) < dot(a, a)) {
        u = b;
    }
    return vec4f(u, floor((q - u) * vec2f(2.0, 1.15470054) + vec2f(0.5)));
}
fn hexRad(v: vec2f) -> f32 {
    return max(abs(v.x), dot(abs(v), vec2f(0.5, 0.8660254)));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var q: vec2f = rot(p, 0.25) * vec2f(3.37, 4.76) + travelAmount() * vec2f(0.29 * sin(t), 0.32 * cos(t));
    q += 0.136 * vec2f(noise2(q * 1.7), noise2(q * 1.5 + vec2f(9.0)));
    var h: vec4f = honey(q);
    var k: f32 = hash21(vec2i(floor(h.zw)));
    var d: f32 = 0.5 - hexRad(h.xy);
    var grit: f32 = fbm(q * 12.0);
    var tide: f32 = 0.45 * sin(0.92 * q.y + 0.3 * q.x + travelAmount() * 2.74 * cos(t)) + 0.22 * travelAmount() * cos(q.x + 3.0 * t);
    var height: f32 = 0.84 * k + 0.33 * grit + min(d * 3.7, 0.16) - 0.31 - shape + tide;
    var stone: vec3f = mix(vec3f(0.064, 0.088, 0.126), vec3f(0.59, 0.46, 0.35), 0.48 * k + grit * 0.47);
    stone *= 0.29 + 0.79 * smoothstep(0.005, 0.113, d) + 0.15 * noise2(q * 41.0);
    stone += relief * vec3f(0.81, 0.86, 0.89) * bell((d - 0.053) * 43.0) * max(0.0, h.y - h.x + 0.08);
    var face: f32 = 0.5 - hexRad(h.xy + vec2f(0.0, 0.047 + 0.049 * k));
    stone *= 1.0 - 0.68 * relief * aa(face, 0.022);
    var wet: f32 = bell((height - 0.086) * 8.0);
    stone += vec3f(0.42, 0.67, 0.75) * relief * wet * (0.24 + 0.58 * bell((grit - 0.71) * 14.0));
    var water: vec3f = mix(vec3f(0.008, 0.095, 0.132), vec3f(0.09, 0.46, 0.49), smoothstep(-0.71, 0.02, height));
    var foam: f32 = noise2(q * 7.0 + travelAmount() * vec2f(cos(3.0 * t), sin(3.0 * t)));
    water *= 1.0 - 0.52 * relief * bell((d - 0.033) * 29.0);
    water += vec3f(0.84, 0.89, 0.83) * bell((height + 0.083) * 11.0) * foam;
    return mix(water, stone * (0.73 + 0.28 * smoothstep(0.0, 0.21, height)), smoothstep(-0.041, 0.033, height));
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
`}},r=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(a))n.shaders[i]={...t}}n&&r&&(n.help=r);var u="tiles/columnarTide",v="tiles",h="columnarTide",p=n;export{p as default,u as effectId,h as effectName,r as help,v as namespace};
