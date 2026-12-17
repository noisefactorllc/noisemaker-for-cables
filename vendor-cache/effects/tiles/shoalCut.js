/* tiles/shoalCut */
var a=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new a({name:"Shoal Cut",func:"shoalCut",namespace:"tiles",description:"Hexagons fold into barred lozenges. The bars divide into scales as the next columns pull the corners into fins and interlocking tails.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"tail sweep",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileShoalCut",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

shoalCut().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileShoalCut:{glsl:`#version 300 es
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

vec3 inlayEye(vec3 base, vec2 pos, float size, vec3 shell, float w) {
    float r = length(pos);
    vec3 ink = vec3(0.042, 0.053, 0.071);
    vec3 iris = mix(base, ink, aa(r - size * 1.14, w));
    iris = mix(iris, shell, aa(r - size * 0.94, w));
    iris = mix(iris, ink, aa(r - size * 0.55, w));
    float shine = length(pos - size * vec2(-0.19, 0.31));
    vec3 detail = mix(iris, vec3(1.0), aa(shine - 0.187 * size, w));
    return mix(base, detail, smoothstep(0.0, w, size));
}

// Read the transition at the two ends of a half-column. Every row samples
// the same edge, including the offset rows whose flanks fill the cut.
float shoalBand(float x, float tide) {
    return clamp(0.5 + (x - tide) / 6.7, 0.0, 1.0);
}

float shoalHeight(float u, float stage) {
    float k = abs(cell(u));
    float hex = (0.25 - k) * 0.66666667;
    float dart = (0.25 - k) * 1.38;
    float flap = 0.267 * cos(TAU * (u - 0.071)) + 0.054 * cos(3.0 * TAU * u + 1.19);
    return mix(mix(hex, dart, smoothstep(0.03, 0.48, stage)), flap, smoothstep(0.32, 0.97, stage));
}

vec3 pattern(vec2 p, float t) {
    vec2 water = p * vec2(2.92, 3.372) + 0.32 * travelAmount() * vec2(cos(t), sin(t));
    float w = 2.27 * px();
    float tide = 1.94 * travelAmount() * sin(t);
    float left = floor(2.0 * water.x) * 0.5;
    float stage = mix(shoalBand(left, tide), shoalBand(left + 0.5, tide), fract(2.0 * water.x));
    float fluid = smoothstep(0.21, 0.98, stage);
    float sway = water.y + 0.146 * travelAmount() * sin(2.0 * t + PI * water.x) * fluid;
    float nose = ((0.055 + 0.104 * shape) * cos(TAU * sway) + 0.058 * travelAmount() * sin(3.0 * t + TAU * sway)) * fluid;
    float u = water.x - nose;
    float row = floor(sway + 0.5);
    float cut = shoalHeight(u + fract(row * 0.5), stage);
    row += sign(sway - row) * step(0.5 + cut, abs(sway - row));
    float parity = fract(row * 0.5);
    float flank = shoalHeight(u + parity, stage);
    float xc = floor(u + parity + 0.5) - parity;
    vec2 q = vec2(u - xc, sway - row);
    float edge = min(0.5 - abs(q.x), 0.5 + flank - abs(q.y));
    float growth = shoalBand(xc + 0.51 * (1.0 - 4.0 * parity), tide);
    float gills = smoothstep(0.22, 0.71, growth);
    float life = smoothstep(0.49, 0.94, growth);
    float turn = pulse(PI * xc + 2.0 * t + row * PI);
    vec3 ink = vec3(0.039, 0.074, 0.119);
    vec3 pearl = vec3(1.0, 0.887, 0.68);
    vec3 ochre = vec3(0.87, 0.25, 0.081);
    vec3 teal = vec3(0.041, 0.43, 0.56);
    float facet = step(0.0, q.x) * (1.0 - step(abs(q.x) * 0.67, q.y)) + 0.5 * step(abs(q.x) * 0.67, q.y);
    vec3 clay = mix(ochre, teal, parity * 2.0);
    clay = mix(mix(vec3(0.95, 0.8, 0.49), ink, 2.0 * parity), clay, smoothstep(0.03, 0.62, growth));
    clay *= 0.61 + 0.44 * growth + (1.0 - growth) * (0.56 * facet + 0.22 * turn);
    float stripe = abs(cell(3.0 * (abs(q.x) * 0.667 - q.y) - 0.09 * turn));
    vec3 col = mix(clay, pearl, 0.049 + 0.119 * turn);
    float web = 1.0 - smoothstep(0.14, 0.71, growth);
    col += pearl * web * (0.48 * aa(stripe - 0.049, w * 3.0) + 0.37 * bell(47.0 * (edge - 0.061)));
    float stripes = cell((4.0 + 2.1 * gills) * q.y);
    float scale = cell((3.6 + 4.5 * gills) * q.x + 2.7 * stripes * stripes + gills * 0.5 * floor(6.1 * q.y + 0.5));
    float gill = q.x + 0.23 * q.y * q.y - 0.139;
    float tail = smoothstep(0.216, 0.376, -q.x + 0.317 * abs(q.y));
    float rays = cell(5.1 * q.y / (0.376 - min(q.x, 0.0)) + 0.32 * sin(7.0 * q.y - 3.0 * t) * travelAmount());
    col = mix(col, pearl, (0.59 * tail + 0.22 * smoothstep(0.0, 0.11, gill)) * gills);
    float fillet = mix(bell(9.6 * scale), bell(11.0 * rays), tail);
    col = mix(col, ink, 0.58 * fillet * aa(gill, w) * smoothstep(0.28, 0.62, growth));
    col = mix(col, ink, aa(abs(gill) - 0.014 * gills, w) * gills);
    float fin = length((q + vec2(0.029, 0.196 + 0.061 * travelAmount() * sin(3.0 * t))) * vec2(0.67, 1.0));
    col = mix(col, pearl, smoothstep(0.0, w, 0.12 * gills) * aa(fin - 0.12 * gills, w) * (0.58 + 0.27 * cos(46.0 * fin)));
    float fork = abs(q.y) - 0.671 * (-q.x - 0.241);
    col = mix(col, ink, aa(fork, w) * (0.63 + 0.31 * pulse(61.4 * q.y + 3.0 * t)) * life);
    float eyeX = xc + 0.137 + 0.125 * life;
    float eyeStage = smoothstep(0.32, 0.91, shoalBand(eyeX, tide));
    eyeX += ((0.055 + 0.104 * shape) * cos(0.08 * TAU) + 0.058 * travelAmount() * sin(3.0 * t + TAU * 0.08)) * eyeStage;
    float eyeY = row + 0.08 - 0.146 * travelAmount() * sin(2.0 * t + PI * eyeX) * eyeStage;
    vec2 lens = (water - vec2(eyeX, eyeY)) * vec2(1.0, 0.8660254);
    col = inlayEye(col, lens, 0.073 * life, pearl, w);
    float mouth = max(abs(q.y + 0.051 - 0.247 * (q.x - 0.451)) - 0.014, 0.397 - q.x);
    col = mix(col, ink, aa(mouth, w) * life);
    col *= 1.0 - relief * (0.46 * bell(23.0 * edge) + 0.073 * q.y);
    col += pearl * relief * 0.24 * bell(6.91 * (scale + 0.126)) * pulse(9.41 * q.x - 3.0 * t) * aa(gill, w) * gills;
    return mix(col, ink, aa(edge - 0.015, w));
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

fn inlayEye(base: vec3f, pos: vec2f, size: f32, shell: vec3f, w: f32) -> vec3f {
    var r: f32 = length(pos);
    var ink: vec3f = vec3f(0.042, 0.053, 0.071);
    var iris: vec3f = mix(base, ink, aa(r - size * 1.14, w));
    iris = mix(iris, shell, aa(r - size * 0.94, w));
    iris = mix(iris, ink, aa(r - size * 0.55, w));
    var shine: f32 = length(pos - size * vec2f(-0.19, 0.31));
    var detail: vec3f = mix(iris, vec3f(1.0), aa(shine - 0.187 * size, w));
    return mix(base, detail, smoothstep(0.0, w, size));
}

// Read the transition at the two ends of a half-column. Every row samples
// the same edge, including the offset rows whose flanks fill the cut.
fn shoalBand(x: f32, tide: f32) -> f32 {
    return clamp(0.5 + (x - tide) / 6.7, 0.0, 1.0);
}

fn shoalHeight(u: f32, stage: f32) -> f32 {
    var k: f32 = abs(cell(u));
    var hex: f32 = (0.25 - k) * 0.66666667;
    var dart: f32 = (0.25 - k) * 1.38;
    var flap: f32 = 0.267 * cos(TAU * (u - 0.071)) + 0.054 * cos(3.0 * TAU * u + 1.19);
    return mix(mix(hex, dart, smoothstep(0.03, 0.48, stage)), flap, smoothstep(0.32, 0.97, stage));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var water: vec2f = p * vec2f(2.92, 3.372) + 0.32 * travelAmount() * vec2f(cos(t), sin(t));
    var w: f32 = 2.27 * px();
    var tide: f32 = 1.94 * travelAmount() * sin(t);
    var left: f32 = floor(2.0 * water.x) * 0.5;
    var stage: f32 = mix(shoalBand(left, tide), shoalBand(left + 0.5, tide), fract(2.0 * water.x));
    var fluid: f32 = smoothstep(0.21, 0.98, stage);
    var sway: f32 = water.y + 0.146 * travelAmount() * sin(2.0 * t + PI * water.x) * fluid;
    var nose: f32 = ((0.055 + 0.104 * shape) * cos(TAU * sway) + 0.058 * travelAmount() * sin(3.0 * t + TAU * sway)) * fluid;
    var u: f32 = water.x - nose;
    var row: f32 = floor(sway + 0.5);
    var cut: f32 = shoalHeight(u + fract(row * 0.5), stage);
    row += sign(sway - row) * step(0.5 + cut, abs(sway - row));
    var parity: f32 = fract(row * 0.5);
    var flank: f32 = shoalHeight(u + parity, stage);
    var xc: f32 = floor(u + parity + 0.5) - parity;
    var q: vec2f = vec2f(u - xc, sway - row);
    var edge: f32 = min(0.5 - abs(q.x), 0.5 + flank - abs(q.y));
    var growth: f32 = shoalBand(xc + 0.51 * (1.0 - 4.0 * parity), tide);
    var gills: f32 = smoothstep(0.22, 0.71, growth);
    var life: f32 = smoothstep(0.49, 0.94, growth);
    var turn: f32 = pulse(PI * xc + 2.0 * t + row * PI);
    var ink: vec3f = vec3f(0.039, 0.074, 0.119);
    var pearl: vec3f = vec3f(1.0, 0.887, 0.68);
    var ochre: vec3f = vec3f(0.87, 0.25, 0.081);
    var teal: vec3f = vec3f(0.041, 0.43, 0.56);
    var facet: f32 = step(0.0, q.x) * (1.0 - step(abs(q.x) * 0.67, q.y)) + 0.5 * step(abs(q.x) * 0.67, q.y);
    var clay: vec3f = mix(ochre, teal, parity * 2.0);
    clay = mix(mix(vec3f(0.95, 0.8, 0.49), ink, 2.0 * parity), clay, smoothstep(0.03, 0.62, growth));
    clay *= 0.61 + 0.44 * growth + (1.0 - growth) * (0.56 * facet + 0.22 * turn);
    var stripe: f32 = abs(cell(3.0 * (abs(q.x) * 0.667 - q.y) - 0.09 * turn));
    var col: vec3f = mix(clay, pearl, 0.049 + 0.119 * turn);
    var web: f32 = 1.0 - smoothstep(0.14, 0.71, growth);
    col += pearl * web * (0.48 * aa(stripe - 0.049, w * 3.0) + 0.37 * bell(47.0 * (edge - 0.061)));
    var stripes: f32 = cell((4.0 + 2.1 * gills) * q.y);
    var scale: f32 = cell((3.6 + 4.5 * gills) * q.x + 2.7 * stripes * stripes + gills * 0.5 * floor(6.1 * q.y + 0.5));
    var gill: f32 = q.x + 0.23 * q.y * q.y - 0.139;
    var tail: f32 = smoothstep(0.216, 0.376, -q.x + 0.317 * abs(q.y));
    var rays: f32 = cell(5.1 * q.y / (0.376 - min(q.x, 0.0)) + 0.32 * sin(7.0 * q.y - 3.0 * t) * travelAmount());
    col = mix(col, pearl, (0.59 * tail + 0.22 * smoothstep(0.0, 0.11, gill)) * gills);
    var fillet: f32 = mix(bell(9.6 * scale), bell(11.0 * rays), tail);
    col = mix(col, ink, 0.58 * fillet * aa(gill, w) * smoothstep(0.28, 0.62, growth));
    col = mix(col, ink, aa(abs(gill) - 0.014 * gills, w) * gills);
    var fin: f32 = length((q + vec2f(0.029, 0.196 + 0.061 * travelAmount() * sin(3.0 * t))) * vec2f(0.67, 1.0));
    col = mix(col, pearl, smoothstep(0.0, w, 0.12 * gills) * aa(fin - 0.12 * gills, w) * (0.58 + 0.27 * cos(46.0 * fin)));
    var fork: f32 = abs(q.y) - 0.671 * (-q.x - 0.241);
    col = mix(col, ink, aa(fork, w) * (0.63 + 0.31 * pulse(61.4 * q.y + 3.0 * t)) * life);
    var eyeX: f32 = xc + 0.137 + 0.125 * life;
    var eyeStage: f32 = smoothstep(0.32, 0.91, shoalBand(eyeX, tide));
    eyeX += ((0.055 + 0.104 * shape) * cos(0.08 * TAU) + 0.058 * travelAmount() * sin(3.0 * t + TAU * 0.08)) * eyeStage;
    var eyeY: f32 = row + 0.08 - 0.146 * travelAmount() * sin(2.0 * t + PI * eyeX) * eyeStage;
    var lens: vec2f = (water - vec2f(eyeX, eyeY)) * vec2f(1.0, 0.8660254);
    col = inlayEye(col, lens, 0.073 * life, pearl, w);
    var mouth: f32 = max(abs(q.y + 0.051 - 0.247 * (q.x - 0.451)) - 0.014, 0.397 - q.x);
    col = mix(col, ink, aa(mouth, w) * life);
    col *= 1.0 - relief * (0.46 * bell(23.0 * edge) + 0.073 * q.y);
    col += pearl * relief * 0.24 * bell(6.91 * (scale + 0.126)) * pulse(9.41 * q.x - 3.0 * t) * aa(gill, w) * gills;
    return mix(col, ink, aa(edge - 0.015, w));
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
`}},l=null;if(n&&Object.keys(i).length>0){n.shaders||(n.shaders={});for(let[o,t]of Object.entries(i))n.shaders[o]={...t}}n&&l&&(n.help=l);var u="tiles/shoalCut",p="tiles",h="shoalCut",m=n;export{m as default,u as effectId,h as effectName,l as help,p as namespace};
