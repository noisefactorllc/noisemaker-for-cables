/* tiles/copperCross */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Copper Cross",func:"copperCross",namespace:"tiles",description:"Paired squares form eight-point stars among turquoise cross pieces. Petals turn under a copper glaze.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"star inset",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileCopperCross",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

copperCross().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileCopperCross:{glsl:`#version 300 es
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
    vec2 grid = p * 1.119;
    vec2 q = wrap2(grid);
    vec2 crossUV = wrap2(grid - vec2(0.5));
    float w = px() * 1.119;
    vec2 id = floor(grid + vec2(0.5));
    float turn = 2.0 * t + PI * (id.x + id.y);
    float swell = 0.031 * travelAmount() * sin(turn);
    float size = 0.278 + 0.041 * shape + swell;
    float a = angleOf(q);
    float r = length(q);
    float d = min(max(abs(q.x), abs(q.y)), 0.70710678 * (abs(q.x) + abs(q.y))) - size;
    float vine = 8.0 * a + 4.61 * travelAmount() * cos(turn - 8.07 * r);
    float lobe = length(vec2((r - 0.171) * 0.294, r * sin(vine * 0.5))) - 0.059;
    float seed = r - 0.073 - 0.021 * cos(vine);
    vec3 cobalt = vec3(0.063, 0.138, 0.281);
    vec3 teal = vec3(0.137, 0.637, 0.631);
    vec3 white = vec3(0.918, 0.835, 0.693);
    vec3 copper = vec3(0.859, 0.434, 0.161);
    float ra = length(crossUV);
    float scroll = ra - 0.181 - 0.067 * cos(4.0 * angleOf(crossUV) + 2.93 * travelAmount() * sin(2.0 * t));
    vec3 glaze = mix(teal, cobalt, 0.42 * pulse(31.7 * ra));
    glaze = mix(glaze, white, aa(abs(scroll) - 0.014, w));
    glaze = mix(glaze, cobalt, aa(abs(scroll + 0.046) - 0.016, w));
    glaze = mix(glaze, copper, aa(ra - 0.081, w));
    glaze = mix(glaze, white, aa(ra - 0.037, w));
    vec3 star = mix(white, cobalt, aa(lobe - 0.011, w));
    star = mix(star, teal, aa(lobe + 0.011, w));
    star = mix(star, copper, aa(seed, w));
    star = mix(star, cobalt, aa(r - 0.047, w));
    star = mix(star, cobalt, aa(abs(d + 0.061) - 0.011, w));
    vec3 col = mix(glaze, star, aa(d, w));
    float filigree = bell(14.1 * cell(a * 32.0 / TAU + 0.291 * sin(r * 37.1)));
    col = mix(col, copper, aa(abs(d + 0.033) - 0.017, w) * (0.61 + 0.39 * filigree));
    float glint = pulse(4.31 * grid.x + 3.27 * sin(2.0 * t) + 2.37 * r);
    float craquelure = noise2(grid * 39.0);
    col *= 0.922 + 0.112 * craquelure;
    col *= 1.0 - 0.19 * relief * bell(41.0 * (d - 0.053));
    col *= 1.0 - 0.49 * relief * bell(53.3 * d);
    col += white * relief * (0.069 * glint + 0.36 * bell(137.31 * (d + 0.021)));
    return mix(col, cobalt * 0.39, aa(abs(d) - 0.009, w));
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
    var grid: vec2f = p * 1.119;
    var q: vec2f = wrap2(grid);
    var crossUV: vec2f = wrap2(grid - vec2f(0.5));
    var w: f32 = px() * 1.119;
    var id: vec2f = floor(grid + vec2f(0.5));
    var turn: f32 = 2.0 * t + PI * (id.x + id.y);
    var swell: f32 = 0.031 * travelAmount() * sin(turn);
    var size: f32 = 0.278 + 0.041 * shape + swell;
    var a: f32 = angleOf(q);
    var r: f32 = length(q);
    var d: f32 = min(max(abs(q.x), abs(q.y)), 0.70710678 * (abs(q.x) + abs(q.y))) - size;
    var vine: f32 = 8.0 * a + 4.61 * travelAmount() * cos(turn - 8.07 * r);
    var lobe: f32 = length(vec2f((r - 0.171) * 0.294, r * sin(vine * 0.5))) - 0.059;
    var seed: f32 = r - 0.073 - 0.021 * cos(vine);
    var cobalt: vec3f = vec3f(0.063, 0.138, 0.281);
    var teal: vec3f = vec3f(0.137, 0.637, 0.631);
    var white: vec3f = vec3f(0.918, 0.835, 0.693);
    var copper: vec3f = vec3f(0.859, 0.434, 0.161);
    var ra: f32 = length(crossUV);
    var scroll: f32 = ra - 0.181 - 0.067 * cos(4.0 * angleOf(crossUV) + 2.93 * travelAmount() * sin(2.0 * t));
    var glaze: vec3f = mix(teal, cobalt, 0.42 * pulse(31.7 * ra));
    glaze = mix(glaze, white, aa(abs(scroll) - 0.014, w));
    glaze = mix(glaze, cobalt, aa(abs(scroll + 0.046) - 0.016, w));
    glaze = mix(glaze, copper, aa(ra - 0.081, w));
    glaze = mix(glaze, white, aa(ra - 0.037, w));
    var star: vec3f = mix(white, cobalt, aa(lobe - 0.011, w));
    star = mix(star, teal, aa(lobe + 0.011, w));
    star = mix(star, copper, aa(seed, w));
    star = mix(star, cobalt, aa(r - 0.047, w));
    star = mix(star, cobalt, aa(abs(d + 0.061) - 0.011, w));
    var col: vec3f = mix(glaze, star, aa(d, w));
    var filigree: f32 = bell(14.1 * cell(a * 32.0 / TAU + 0.291 * sin(r * 37.1)));
    col = mix(col, copper, aa(abs(d + 0.033) - 0.017, w) * (0.61 + 0.39 * filigree));
    var glint: f32 = pulse(4.31 * grid.x + 3.27 * sin(2.0 * t) + 2.37 * r);
    var craquelure: f32 = noise2(grid * 39.0);
    col *= 0.922 + 0.112 * craquelure;
    col *= 1.0 - 0.19 * relief * bell(41.0 * (d - 0.053));
    col *= 1.0 - 0.49 * relief * bell(53.3 * d);
    col += white * relief * (0.069 * glint + 0.36 * bell(137.31 * (d + 0.021)));
    return mix(col, cobalt * 0.39, aa(abs(d) - 0.009, w));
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
`}},i=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(r))t.shaders[o]={...n}}t&&i&&(t.help=i);var u="tiles/copperCross",p="tiles",v="copperCross",g=t;export{g as default,u as effectId,v as effectName,i as help,p as namespace};
