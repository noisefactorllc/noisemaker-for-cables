/* tiles/radialPress */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Radial Press",func:"radialPress",namespace:"tiles",description:"Straight rows become concentric rings of trapezoids under a logarithmic projection. Each ring slides against its neighbor.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"key width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileRadialPress",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

radialPress().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileRadialPress:{glsl:`#version 300 es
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
    vec2 x = 1.14 * p + 0.23 * travelAmount() * vec2(cos(t), sin(t));
    float radius = max(length(x), px());
    float u = 3.12 * log(radius);
    float row = floor(u);
    float side = cos(PI * row);
    vec2 tilePos = vec2(28.0 * angleOf(x) / TAU + 4.0 * side * t / TAU + 0.71 * row + travelAmount() * 1.18 * sin(t + row), u);
    vec2 q = fract(tilePos) - vec2(0.5);
    float key = 0.255 + 0.15 * shape;
    float d = box2(q, vec2(key, 0.421)) - 0.038;
    float w = 3.2 * px() / radius;
    float parity = pulse(PI * floor(tilePos.x) + row * PI);
    vec3 base = mix(vec3(0.87, 0.31, 0.059), vec3(0.96, 0.86, 0.54), parity);
    if (side < 0.0) { base = mix(vec3(0.092, 0.49, 0.48), vec3(0.06, 0.17, 0.32), parity); }
    vec3 col = base * (0.87 + 0.13 * cos(t + 5.0 * q.y));
    col *= 1.0 - 0.82 * relief * bell(23.0 * (d + 0.046));
    col += vec3(0.71, 0.66, 0.5) * bell(51.0 * (d + 0.098)) * relief;
    float pin = length(q * vec2(1.0, 1.27)) - 0.109 + 0.029 * cos(t + row);
    col += relief * vec3(0.72, 0.61, 0.53) * bell(74.0 * (pin - 0.027));
    col = mix(col, base.bgr * (0.35 + 0.37 * pulse(t + row)), aa(pin, w));
    vec3 background = vec3(0.034, 0.041, 0.082) + vec3(0.91, 0.62, 0.23) * bell(83.0 * (radius - 0.134));
    return mix(background, col, aa(d, w) * smoothstep(max(0.143, 12.0 * px()), max(0.19, 41.0 * px()), radius));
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
    var x: vec2f = 1.14 * p + 0.23 * travelAmount() * vec2f(cos(t), sin(t));
    var radius: f32 = max(length(x), px());
    var u: f32 = 3.12 * log(radius);
    var row: f32 = floor(u);
    var side: f32 = cos(PI * row);
    var tilePos: vec2f = vec2f(28.0 * angleOf(x) / TAU + 4.0 * side * t / TAU + 0.71 * row + travelAmount() * 1.18 * sin(t + row), u);
    var q: vec2f = fract(tilePos) - vec2f(0.5);
    var key: f32 = 0.255 + 0.15 * shape;
    var d: f32 = box2(q, vec2f(key, 0.421)) - 0.038;
    var w: f32 = 3.2 * px() / radius;
    var parity: f32 = pulse(PI * floor(tilePos.x) + row * PI);
    var base: vec3f = mix(vec3f(0.87, 0.31, 0.059), vec3f(0.96, 0.86, 0.54), parity);
    if (side < 0.0) { base = mix(vec3f(0.092, 0.49, 0.48), vec3f(0.06, 0.17, 0.32), parity); }
    var col: vec3f = base * (0.87 + 0.13 * cos(t + 5.0 * q.y));
    col *= 1.0 - 0.82 * relief * bell(23.0 * (d + 0.046));
    col += vec3f(0.71, 0.66, 0.5) * bell(51.0 * (d + 0.098)) * relief;
    var pin: f32 = length(q * vec2f(1.0, 1.27)) - 0.109 + 0.029 * cos(t + row);
    col += relief * vec3f(0.72, 0.61, 0.53) * bell(74.0 * (pin - 0.027));
    col = mix(col, base.bgr * (0.35 + 0.37 * pulse(t + row)), aa(pin, w));
    var background: vec3f = vec3f(0.034, 0.041, 0.082) + vec3f(0.91, 0.62, 0.23) * bell(83.0 * (radius - 0.134));
    return mix(background, col, aa(d, w) * smoothstep(max(0.143, 12.0 * px()), max(0.19, 41.0 * px()), radius));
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
`}},r=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(a))n.shaders[i]={...t}}n&&r&&(n.help=r);var u="tiles/radialPress",p="tiles",m="radialPress",d=n;export{d as default,u as effectId,m as effectName,r as help,p as namespace};
