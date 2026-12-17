/* tiles/abaloneSteps */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Abalone Steps",func:"abaloneSteps",namespace:"tiles",description:"Pearlescent terraces slide through pink and sea green as the light moves. Broaden the ripples in the shell.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"terrace width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileAbaloneSteps",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

abaloneSteps().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileAbaloneSteps:{glsl:`#version 300 es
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
    vec2 q = rot(p, -0.38) * 2.7 + travelAmount() * vec2(0.33 * sin(t), 0.48 * cos(t));
    float fold = q.y + 0.31 * fbm(q * 1.6) + 0.46 * sin(q.x + 0.32 * q.y + travelAmount() * sin(t + 0.35 * q.y)) + 0.091 * sin(5.4 * q.x + 1.8 * q.y);
    float level = fold * (3.8 - 2.6 * shape);
    float k = floor(level);
    float v = fract(level);
    float chip = noise2(vec2(q.x * 2.0, k));
    float flake = pulse(q.x * 6.3 + fold * 2.1 + chip * 5.7);
    float flash = travelAmount() * (1.83 * sin(t * 2.0 + q.x * 0.6) + 0.86 * cos(t + q.y * 0.74)) + 0.45 * q.y;
    float tint = 4.9 * chip + 0.42 * v + 0.44 * q.x + flash + 0.26 * noise2(q * 15.0);
    vec3 col = vec3(0.60, 0.64, 0.67) + vec3(0.29, 0.22, 0.19) * cos(vec3(0.2, 2.8, 4.04) + vec3(tint));
    float jade = smoothstep(0.21, 0.62, noise2(q * 0.75));
    col *= mix(vec3(0.16, 0.28, 0.43), vec3(1.0, 0.99, 1.0), jade);
    col *= 0.74 + 0.21 * v + 0.12 * flake + 0.071 * pulse(25.0 * level + 1.1 * flake) - relief * 0.78 * bell(v * 9.0);
    col += relief * vec3(0.99, 0.94, 0.75) * (0.52 * bell(20.0 * (1.0 - v)) + 0.34 * bell((sin(tint + v) - 0.81) * 6.0));
    col += vec3(0.72, 0.95, 0.91) * relief * flake * bell((v - 0.82) * 38.0) * 0.28;
    return col;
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
    var q: vec2f = rot(p, -0.38) * 2.7 + travelAmount() * vec2f(0.33 * sin(t), 0.48 * cos(t));
    var fold: f32 = q.y + 0.31 * fbm(q * 1.6) + 0.46 * sin(q.x + 0.32 * q.y + travelAmount() * sin(t + 0.35 * q.y)) + 0.091 * sin(5.4 * q.x + 1.8 * q.y);
    var level: f32 = fold * (3.8 - 2.6 * shape);
    var k: f32 = floor(level);
    var v: f32 = fract(level);
    var chip: f32 = noise2(vec2f(q.x * 2.0, k));
    var flake: f32 = pulse(q.x * 6.3 + fold * 2.1 + chip * 5.7);
    var flash: f32 = travelAmount() * (1.83 * sin(t * 2.0 + q.x * 0.6) + 0.86 * cos(t + q.y * 0.74)) + 0.45 * q.y;
    var tint: f32 = 4.9 * chip + 0.42 * v + 0.44 * q.x + flash + 0.26 * noise2(q * 15.0);
    var col: vec3f = vec3f(0.60, 0.64, 0.67) + vec3f(0.29, 0.22, 0.19) * cos(vec3f(0.2, 2.8, 4.04) + vec3f(tint));
    var jade: f32 = smoothstep(0.21, 0.62, noise2(q * 0.75));
    col *= mix(vec3f(0.16, 0.28, 0.43), vec3f(1.0, 0.99, 1.0), jade);
    col *= 0.74 + 0.21 * v + 0.12 * flake + 0.071 * pulse(25.0 * level + 1.1 * flake) - relief * 0.78 * bell(v * 9.0);
    col += relief * vec3f(0.99, 0.94, 0.75) * (0.52 * bell(20.0 * (1.0 - v)) + 0.34 * bell((sin(tint + v) - 0.81) * 6.0));
    col += vec3f(0.72, 0.95, 0.91) * relief * flake * bell((v - 0.82) * 38.0) * 0.28;
    return col;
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
`}},r=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(a))t.shaders[i]={...n}}t&&r&&(t.help=r);var c="tiles/abaloneSteps",p="tiles",v="abaloneSteps",h=t;export{h as default,c as effectId,v as effectName,r as help,p as namespace};
