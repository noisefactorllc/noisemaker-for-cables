/* tiles/saltPans */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Salt Pans",func:"saltPans",namespace:"tiles",description:"Rose, ochre and turquoise evaporation ponds reflect the sun between raised salt banks. Adjust the width of the banks.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"bank width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileSaltPans",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

saltPans().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileSaltPans:{glsl:`#version 300 es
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

float pulse(float a) {
    return 0.5 + 0.5 * cos(a);
}

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

vec3 pattern(vec2 p, float t) {
    vec2 q = rot(p, -0.25) * vec2(1.21, 1.57) + travelAmount() * vec2(0.36 * sin(t), 0.48 * cos(t));
    q += vec2(0.093 * sin(2.83 * q.y + travelAmount() * 0.48 * cos(t)), 0.15 * q.x + 0.049 * travelAmount() * sin(2.01 * q.x + t));
    vec2 id = floor(q);
    vec2 f = fract(q);
    float seed = hash21(ivec2(floor(id)));
    float key = hash21(ivec2(floor(id + vec2(19.0))));
    vec2 bars = vec2(1.0 + floor(seed * 3.0), 1.0 + floor(key * 3.0));
    vec2 v = f * bars;
    vec2 sub = floor(v) + id * 3.0;
    vec2 u = fract(v) - vec2(0.5);
    vec2 d = (vec2(0.5) - abs(u)) / bars;
    float edge = min(d.x, d.y);
    float w = 0.003 + shape * 0.026;
    float brine = hash21(ivec2(floor(sub)));
    float film = fbm(q * 9.7);
    float gloss = pulse(1.8 * q.x + 3.2 * q.y + 0.55 * film + travelAmount() * 3.63 * sin(t));
    vec3 salt = mix(vec3(0.19, 0.046, 0.097), vec3(0.97, 0.47, 0.41), smoothstep(0.07, 0.46, brine));
    salt = mix(salt, vec3(0.84, 0.65, 0.23), smoothstep(0.46, 0.551, brine));
    salt = mix(salt, vec3(0.034, 0.53, 0.51), smoothstep(0.58, 0.72, brine));
    float crystal = bell((edge - w - 0.036 - 0.024 * film) * 47.0);
    salt += vec3(0.47, 0.64, 0.58) * crystal * (0.29 + 0.44 * film);
    salt *= 0.62 + 0.31 * film + 0.12 * gloss;
    salt += vec3(0.96, 0.81, 0.65) * relief * 0.43 * pow(gloss, 9.0);
    salt *= 1.0 - relief * 0.8 * bell((edge - w) * 56.0);
    vec3 bank = vec3(0.97, 0.88, 0.72) * (0.76 + 0.25 * noise2(q * 74.0));
    bank *= 0.81 + 0.18 * step(d.x, d.y);
    bank *= 1.0 - relief * 0.53 * bell((edge - w) * 108.0);
    return mix(bank, salt, smoothstep(w, w + px() * 3.0, edge));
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

fn pulse(a: f32) -> f32 {
    return 0.5 + 0.5 * cos(a);
}

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var q: vec2f = rot(p, -0.25) * vec2f(1.21, 1.57) + travelAmount() * vec2f(0.36 * sin(t), 0.48 * cos(t));
    q += vec2f(0.093 * sin(2.83 * q.y + travelAmount() * 0.48 * cos(t)), 0.15 * q.x + 0.049 * travelAmount() * sin(2.01 * q.x + t));
    var id: vec2f = floor(q);
    var f: vec2f = fract(q);
    var seed: f32 = hash21(vec2i(floor(id)));
    var key: f32 = hash21(vec2i(floor(id + vec2f(19.0))));
    var bars: vec2f = vec2f(1.0 + floor(seed * 3.0), 1.0 + floor(key * 3.0));
    var v: vec2f = f * bars;
    var sub: vec2f = floor(v) + id * 3.0;
    var u: vec2f = fract(v) - vec2f(0.5);
    var d: vec2f = (vec2f(0.5) - abs(u)) / bars;
    var edge: f32 = min(d.x, d.y);
    var w: f32 = 0.003 + shape * 0.026;
    var brine: f32 = hash21(vec2i(floor(sub)));
    var film: f32 = fbm(q * 9.7);
    var gloss: f32 = pulse(1.8 * q.x + 3.2 * q.y + 0.55 * film + travelAmount() * 3.63 * sin(t));
    var salt: vec3f = mix(vec3f(0.19, 0.046, 0.097), vec3f(0.97, 0.47, 0.41), smoothstep(0.07, 0.46, brine));
    salt = mix(salt, vec3f(0.84, 0.65, 0.23), smoothstep(0.46, 0.551, brine));
    salt = mix(salt, vec3f(0.034, 0.53, 0.51), smoothstep(0.58, 0.72, brine));
    var crystal: f32 = bell((edge - w - 0.036 - 0.024 * film) * 47.0);
    salt += vec3f(0.47, 0.64, 0.58) * crystal * (0.29 + 0.44 * film);
    salt *= 0.62 + 0.31 * film + 0.12 * gloss;
    salt += vec3f(0.96, 0.81, 0.65) * relief * 0.43 * pow(gloss, 9.0);
    salt *= 1.0 - relief * 0.8 * bell((edge - w) * 56.0);
    var bank: vec3f = vec3f(0.97, 0.88, 0.72) * (0.76 + 0.25 * noise2(q * 74.0));
    bank *= 0.81 + 0.18 * step(d.x, d.y);
    bank *= 1.0 - relief * 0.53 * bell((edge - w) * 108.0);
    return mix(bank, salt, smoothstep(w, w + px() * 3.0, edge));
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
`}},r=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(a))t.shaders[i]={...n}}t&&r&&(t.help=r);var c="tiles/saltPans",v="tiles",p="saltPans",h=t;export{h as default,c as effectId,p as effectName,r as help,v as namespace};
