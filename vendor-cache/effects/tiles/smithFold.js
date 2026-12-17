/* tiles/smithFold */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Smith Fold",func:"smithFold",namespace:"tiles",description:"A diagonal divides each cell. Four turns of a bicolored triangle form zigzags, lozenges and opposing stepped bands.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"fold depth",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileSmithFold",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

smithFold().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileSmithFold:{glsl:`#version 300 es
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
    vec2 v = rot(p, 0.785398163 + travelAmount() * 0.087 * cos(t)) * 3.13 + 0.48 * travelAmount() * vec2(cos(t), sin(t));
    vec2 n = floor(v);
    vec2 q = fract(v) - vec2(0.5);
    float key = floor(4.0 * hash21(ivec2(floor(n))));
    vec2 s = rot(q, key * TAU * 0.25);
    float side = s.x + s.y;
    float g = smoothstep(-px() * 3.4, px() * 3.4, side);
    float f = pulse(2.0 * t + v.x - 0.88 * v.y);
    float slice = 0.073 + 0.27 * shape + 0.142 * travelAmount() * f;
    float stripe = abs(cell((s.y + s.x) * 3.0 - 2.0 * t / TAU));
    vec3 light = mix(vec3(1.0, 0.81, 0.52), vec3(1.0, 0.43, 0.16), travelAmount() * f);
    vec3 ink = mix(vec3(0.024, 0.039, 0.157), vec3(0.089, 0.26, 0.49), pulse(0.92 * n.y + t));
    vec3 col = mix(light, ink, g);
    float height = abs(side);
    float slope = smoothstep(-slice - 0.042, 0.0, side) * (1.0 - g);
    col *= 1.0 - relief * 0.91 * slope;
    col += vec3(0.36, 0.61, 0.68) * g * aa(stripe - 0.047, px() * 5.1) * travelAmount();
    col = mix(col, vec3(0.85, 0.084, 0.077), aa(abs(height - 0.124) - 0.034 * shape, px() * 3.2));
    col *= 0.77 + 0.19 * smoothstep(0.0, 0.71, height) + 0.17 * f;
    col += vec3(0.51, 0.31, 0.25) * relief * bell(61.0 * (side + 0.029));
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
    var v: vec2f = rot(p, 0.785398163 + travelAmount() * 0.087 * cos(t)) * 3.13 + 0.48 * travelAmount() * vec2f(cos(t), sin(t));
    var n: vec2f = floor(v);
    var q: vec2f = fract(v) - vec2f(0.5);
    var key: f32 = floor(4.0 * hash21(vec2i(floor(n))));
    var s: vec2f = rot(q, key * TAU * 0.25);
    var side: f32 = s.x + s.y;
    var g: f32 = smoothstep(-px() * 3.4, px() * 3.4, side);
    var f: f32 = pulse(2.0 * t + v.x - 0.88 * v.y);
    var slice: f32 = 0.073 + 0.27 * shape + 0.142 * travelAmount() * f;
    var stripe: f32 = abs(cell((s.y + s.x) * 3.0 - 2.0 * t / TAU));
    var light: vec3f = mix(vec3f(1.0, 0.81, 0.52), vec3f(1.0, 0.43, 0.16), travelAmount() * f);
    var ink: vec3f = mix(vec3f(0.024, 0.039, 0.157), vec3f(0.089, 0.26, 0.49), pulse(0.92 * n.y + t));
    var col: vec3f = mix(light, ink, g);
    var height: f32 = abs(side);
    var slope: f32 = smoothstep(-slice - 0.042, 0.0, side) * (1.0 - g);
    col *= 1.0 - relief * 0.91 * slope;
    col += vec3f(0.36, 0.61, 0.68) * g * aa(stripe - 0.047, px() * 5.1) * travelAmount();
    col = mix(col, vec3f(0.85, 0.084, 0.077), aa(abs(height - 0.124) - 0.034 * shape, px() * 3.2));
    col *= 0.77 + 0.19 * smoothstep(0.0, 0.71, height) + 0.17 * f;
    col += vec3f(0.51, 0.31, 0.25) * relief * bell(61.0 * (side + 0.029));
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
`}},a=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(r))n.shaders[i]={...t}}n&&a&&(n.help=a);var c="tiles/smithFold",p="tiles",h="smithFold",m=n;export{m as default,c as effectId,h as effectName,a as help,p as namespace};
