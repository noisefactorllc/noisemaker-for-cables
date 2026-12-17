/* tiles/shellExchange */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Shell Exchange",func:"shellExchange",namespace:"tiles",description:"Opposing spirals grow in a moving ring. The diamond lattice winds into pearl chambers and straightens again at the centre.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"chamber taper",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileShellExchange",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

shellExchange().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var o={tileShellExchange:{glsl:`#version 300 es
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

float shellBand(vec2 centre, vec2 focus, float size) {
    float u = (length(centre - focus) - size) / 1.027;
    return smoothstep(0.051, 0.91, exp(-u * u));
}

vec3 pattern(vec2 p, float t) {
    vec2 grid = rot(p, PI * 0.25) * 2.459;
    vec2 focus = 0.61 * travelAmount() * vec2(sin(t), cos(t));
    float size = 2.439 + travelAmount() * (0.731 * sin(t + 0.83) + 0.193 * sin(2.0 * t));
    // Each end of a shared edge samples the annulus at its own lattice vertex.
    vec2 root = floor(grid + vec2(0.5, 0.0));
    float lower = shellBand(root, focus, size);
    float upper = shellBand(root + vec2(0.0, 1.0), focus, size);
    float shear = mix(lower, upper, smoothstep(0.0, 1.0, fract(grid.y)));
    float ripple = sin(TAU * grid.x) * (1.0 - cos(TAU * grid.y));
    float bend = (0.077 + 0.022 * travelAmount() * sin(2.0 * t + 0.91 * grid.x)) * shear;
    vec2 plane = grid + vec2(0.0, bend * ripple);
    float w = px() * 2.51;
    vec2 anchor = floor(plane + vec2(0.5));
    vec2 tileUV = plane - anchor;
    float band = dot(anchor, vec2(0.70710678));
    float winding = shellBand(anchor, focus, size);
    float parity = fract(0.5 * (anchor.x + anchor.y)) * 2.0;
    float side = 1.0 - 2.0 * parity;
    float surge = 2.0 * t - 1.37 * band;
    float r = length(tileUV);
    float cut = 1.0 - smoothstep(0.461, 0.5, r);
    float taper = 0.044 + 0.152 * shape;
    float rate = (3.36 + 1.81 * shape + 0.647 * travelAmount() * sin(surge)) * winding;
    float curl = rate * side * log((0.5 + taper) / (min(0.5, r) + taper));
    vec2 q = rot(tileUV, curl);
    float rim = min(abs(q.x) / sqrt(1.0 + cut * rate * rate * q.y * q.y / ((r + taper) * (r + taper))), 0.5 - abs(tileUV.y));
    float idX = anchor.x + step(0.0, q.x);
    float idY = anchor.y;
    float light = fract(0.5 * (idX + idY)) * 2.0;
    float owner = (idX - 0.5 + idY) * 0.70710678;
    float stain = shellBand(vec2(idX - 0.5, idY), focus, size);
    vec3 pewter = vec3(0.074, 0.254, 0.284);
    vec3 shell = mix(vec3(0.041, 0.584, 0.542), vec3(0.835, 0.266, 0.112), light);
    vec3 pearl = vec3(1.0, 0.918, 0.737);
    vec3 ink = vec3(0.068, 0.111, 0.161);
    vec3 tileColor = mix(mix(pewter, pearl, light), shell, 0.71 * stain);
    vec2 diamond = vec2(0.5 - abs(q.x), q.y);
    float ridge = 0.5 - max(diamond.x, abs(diamond.y));
    float slope = mix(0.77, 1.08, smoothstep(-0.03, 0.03, diamond.y - diamond.x));
    vec3 col = tileColor * (1.0 + relief * (slope - 0.887 + 0.183 * (ridge - 0.25) + 0.184 * travelAmount() * cos(2.0 * t - owner * 1.37 + 5.0 * ridge)));
    float a = angleOf(tileUV);
    float depth = abs(q.x) / max(r, 0.001);
    float halfTurn = fract((a + curl) / PI + 0.5);
    float septum = 7.0 * a / TAU + 0.191 * sin(TAU * halfTurn) - 1.17 * r * side;
    float septaLine = abs(cell(septum)) * r * 0.89;
    float amber = 0.14 + 0.59 * depth;
    float shine = pulse(5.0 * a - side * 21.47 * r + surge);
    float radius = 0.498 * winding * (0.932 + 0.065 * cos(2.0 * a + curl - 0.37 * travelAmount() * sin(surge)));
    float coast = r - radius;
    vec3 nacre = mix(shell, pearl, amber);
    nacre *= 0.87 + 0.173 * cos(TAU * septum);
    nacre = mix(nacre, ink, aa(septaLine - 0.007, w));
    nacre += pearl * relief * (0.36 * bell(103.0 * (septaLine - 0.019)) + 0.31 * shine);
    nacre = mix(nacre, pearl, aa(r - 0.061 * winding, w));
    col = mix(col, nacre, aa(coast, w) * smoothstep(0.0, 0.03, radius));
    col = mix(col, pearl, aa(abs(coast) - 0.009, w) * smoothstep(0.0, 0.03, radius));
    col = mix(col, mix(pearl, shell, light), aa(abs(rim - 0.034) - 0.006, w));
    col *= 1.0 - 0.568 * relief * bell(32.0 * rim);
    return mix(col, ink, aa(rim - 0.011, w));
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

fn shellBand(centre: vec2f, focus: vec2f, size: f32) -> f32 {
    var u: f32 = (length(centre - focus) - size) / 1.027;
    return smoothstep(0.051, 0.91, exp(-u * u));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var grid: vec2f = rot(p, PI * 0.25) * 2.459;
    var focus: vec2f = 0.61 * travelAmount() * vec2f(sin(t), cos(t));
    var size: f32 = 2.439 + travelAmount() * (0.731 * sin(t + 0.83) + 0.193 * sin(2.0 * t));
    // Each end of a shared edge samples the annulus at its own lattice vertex.
    var root: vec2f = floor(grid + vec2f(0.5, 0.0));
    var lower: f32 = shellBand(root, focus, size);
    var upper: f32 = shellBand(root + vec2f(0.0, 1.0), focus, size);
    var shear: f32 = mix(lower, upper, smoothstep(0.0, 1.0, fract(grid.y)));
    var ripple: f32 = sin(TAU * grid.x) * (1.0 - cos(TAU * grid.y));
    var bend: f32 = (0.077 + 0.022 * travelAmount() * sin(2.0 * t + 0.91 * grid.x)) * shear;
    var plane: vec2f = grid + vec2f(0.0, bend * ripple);
    var w: f32 = px() * 2.51;
    var anchor: vec2f = floor(plane + vec2f(0.5));
    var tileUV: vec2f = plane - anchor;
    var band: f32 = dot(anchor, vec2f(0.70710678));
    var winding: f32 = shellBand(anchor, focus, size);
    var parity: f32 = fract(0.5 * (anchor.x + anchor.y)) * 2.0;
    var side: f32 = 1.0 - 2.0 * parity;
    var surge: f32 = 2.0 * t - 1.37 * band;
    var r: f32 = length(tileUV);
    var cut: f32 = 1.0 - smoothstep(0.461, 0.5, r);
    var taper: f32 = 0.044 + 0.152 * shape;
    var rate: f32 = (3.36 + 1.81 * shape + 0.647 * travelAmount() * sin(surge)) * winding;
    var curl: f32 = rate * side * log((0.5 + taper) / (min(0.5, r) + taper));
    var q: vec2f = rot(tileUV, curl);
    var rim: f32 = min(abs(q.x) / sqrt(1.0 + cut * rate * rate * q.y * q.y / ((r + taper) * (r + taper))), 0.5 - abs(tileUV.y));
    var idX: f32 = anchor.x + step(0.0, q.x);
    var idY: f32 = anchor.y;
    var light: f32 = fract(0.5 * (idX + idY)) * 2.0;
    var owner: f32 = (idX - 0.5 + idY) * 0.70710678;
    var stain: f32 = shellBand(vec2f(idX - 0.5, idY), focus, size);
    var pewter: vec3f = vec3f(0.074, 0.254, 0.284);
    var shell: vec3f = mix(vec3f(0.041, 0.584, 0.542), vec3f(0.835, 0.266, 0.112), light);
    var pearl: vec3f = vec3f(1.0, 0.918, 0.737);
    var ink: vec3f = vec3f(0.068, 0.111, 0.161);
    var tileColor: vec3f = mix(mix(pewter, pearl, light), shell, 0.71 * stain);
    var diamond: vec2f = vec2f(0.5 - abs(q.x), q.y);
    var ridge: f32 = 0.5 - max(diamond.x, abs(diamond.y));
    var slope: f32 = mix(0.77, 1.08, smoothstep(-0.03, 0.03, diamond.y - diamond.x));
    var col: vec3f = tileColor * (1.0 + relief * (slope - 0.887 + 0.183 * (ridge - 0.25) + 0.184 * travelAmount() * cos(2.0 * t - owner * 1.37 + 5.0 * ridge)));
    var a: f32 = angleOf(tileUV);
    var depth: f32 = abs(q.x) / max(r, 0.001);
    var halfTurn: f32 = fract((a + curl) / PI + 0.5);
    var septum: f32 = 7.0 * a / TAU + 0.191 * sin(TAU * halfTurn) - 1.17 * r * side;
    var septaLine: f32 = abs(cell(septum)) * r * 0.89;
    var amber: f32 = 0.14 + 0.59 * depth;
    var shine: f32 = pulse(5.0 * a - side * 21.47 * r + surge);
    var radius: f32 = 0.498 * winding * (0.932 + 0.065 * cos(2.0 * a + curl - 0.37 * travelAmount() * sin(surge)));
    var coast: f32 = r - radius;
    var nacre: vec3f = mix(shell, pearl, amber);
    nacre *= 0.87 + 0.173 * cos(TAU * septum);
    nacre = mix(nacre, ink, aa(septaLine - 0.007, w));
    nacre += pearl * relief * (0.36 * bell(103.0 * (septaLine - 0.019)) + 0.31 * shine);
    nacre = mix(nacre, pearl, aa(r - 0.061 * winding, w));
    col = mix(col, nacre, aa(coast, w) * smoothstep(0.0, 0.03, radius));
    col = mix(col, pearl, aa(abs(coast) - 0.009, w) * smoothstep(0.0, 0.03, radius));
    col = mix(col, mix(pearl, shell, light), aa(abs(rim - 0.034) - 0.006, w));
    col *= 1.0 - 0.568 * relief * bell(32.0 * rim);
    return mix(col, ink, aa(rim - 0.011, w));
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
`}},i=null;if(t&&Object.keys(o).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(o))t.shaders[r]={...n}}t&&i&&(t.help=i);var u="tiles/shellExchange",p="tiles",h="shellExchange",d=t;export{d as default,u as effectId,h as effectName,i as help,p as namespace};
