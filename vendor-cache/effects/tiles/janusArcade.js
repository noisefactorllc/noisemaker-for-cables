/* tiles/janusArcade */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Janus Arcade",func:"janusArcade",namespace:"tiles",description:"Checkerboard diamonds open into eyes as zigzags turn into alternating rows of profiles. Vary the projection of the faces.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"profile depth",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileJanusArcade",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

janusArcade().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileJanusArcade:{glsl:`#version 300 es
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

float janusCut(float id, float side, float wave, float zig, float profile) {
    float band = clamp(0.5 + (id * side - wave) / 6.19, 0.0, 1.0);
    return id + mix(zig, profile, band);
}

vec3 pattern(vec2 p, float t) {
    float w = px() * 2.25;
    float yLine = 1.86 * p.y - 0.091 * travelAmount() * sin(2.0 * t + 2.13 * p.x);
    float y = cell(yLine);
    float row = floor(yLine + 0.5);
    float side = 1.0 - 4.0 * fract(0.5 * row);
    float travel = travelAmount() * 0.42 * sin(t + 1.27 * row);
    float u = side * (p.x * 2.91 - travel);
    float nearest = floor(u + 0.5);
    float wave = travelAmount() * (0.63 * sin(2.0 * t) + 0.29 * cos(t + 0.55 * row)) - travel;
    float tempo = 3.0 * t + 1.37 * row;
    float lipY = y + 0.169 + 0.021 * travelAmount() * sin(tempo);
    float bridge = clamp(min((0.152 - y) * 5.28, (y + 0.126) * 14.2), 0.0, 1.0);
    float nose = (0.136 + 0.147 * shape) * bridge;
    float lips = 0.074 * bell(52.0 * (lipY - 0.022)) + 0.069 * bell(51.0 * (lipY + 0.023));
    float jaw = 0.111 * bell(15.2 * (y + 0.311)) - 0.127 * smoothstep(0.319, 0.444, -y);
    float forehead = 0.054 * bell(19.0 * (y - 0.198)) - 0.15 * smoothstep(0.244, 0.481, y);
    float profile = nose + lips + jaw + forehead;
    float zig = (0.141 + 0.071 * shape + 0.042 * travelAmount() * cos(tempo)) * (1.0 - 4.0 * abs(y));
    float border = janusCut(nearest, side, wave, zig, profile);
    float tileId = nearest - 1.0 + step(border, u);
    float leftCut = janusCut(tileId, side, wave, zig, profile);
    float rightCut = janusCut(tileId + 1.0, side, wave, zig, profile);
    float g = clamp(0.5 + ((tileId + 0.5) * side - wave) / 6.19, 0.0, 1.0);
    float x = u - tileId;
    float edge = min(min(u - leftCut, rightCut - u), 0.5 - abs(y));
    float parity = 2.0 * fract(0.5 * (tileId + row));
    vec3 ink = vec3(0.031, 0.062, 0.138);
    vec3 bone = vec3(0.99, 0.872, 0.679);
    vec3 gold = vec3(0.967, 0.598, 0.154);
    vec3 jade = vec3(0.067, 0.406, 0.423);
    vec3 base = mix(ink, bone, parity);
    vec3 counter = mix(bone, ink, parity);
    vec3 col = mix(base, mix(jade, bone, parity), g * 0.87);
    float curls = cell(8.1 * length(vec2(x - 0.125, 1.29 * (y - 0.146))) + angleOf(vec2(x - 0.125, y - 0.146)) / TAU + 0.31 * travelAmount() * sin(tempo));
    float hair = mix(leftCut - tileId - 0.044, 0.334 + 0.044 * cos(7.8 * y + travelAmount() * 0.46 * cos(tempo)), g);
    vec3 locks = ink + gold * (0.17 + 0.61 * bell(curls * 7.0));
    col = mix(col, locks, aa(x - hair, w));
    float blink = travelAmount() * g * pow(pulse(tempo + 0.64 * tileId), 19.0);
    vec2 eye = vec2(x - 0.5 - 0.206 * g, y - 0.119 * g);
    float halfWidth = 0.278 - 0.089 * g;
    float halfHeight = (0.275 - 0.213 * g) * (1.0 - 0.88 * blink);
    float dx = abs(eye.x) / halfWidth;
    float eyelid = abs(eye.y) + halfHeight * mix(dx, dx * dx, g) - halfHeight;
    col = mix(col, counter, aa(eyelid - 0.026, w));
    col = mix(col, mix(gold, bone, g), aa(eyelid, w));
    vec2 gaze = (eye - vec2(0.037 * g + 0.041 * g * travelAmount() * cos(tempo), 0.0)) * vec2(0.66, 1.0);
    float pupil = mix(abs(gaze.x) + abs(gaze.y), length(gaze), g) - mix(0.127, 0.045, g);
    col = mix(col, ink, aa(max(pupil, eyelid), w));
    float shine = length(gaze - vec2(0.0, 0.01)) - mix(0.044, 0.013, g);
    col = mix(col, bone, aa(max(shine, eyelid), w));
    float brow = abs(y - 0.261 + g * (0.029 + 0.71 * (x - 0.708) * (x - 0.708))) + 0.071 * abs(x - 0.708);
    col = mix(col, ink, aa(brow - 0.018 + 0.055 * (1.0 - g), w));
    float smile = abs(lipY - 0.58 * (x - 0.981) * (x - 0.981)) + 0.078 * abs(x - 0.985);
    col = mix(col, ink, aa(smile - 0.017 + 0.044 * (1.0 - g), w));
    float cheek = length((vec2(x, y) - vec2(0.624, -0.084)) * vec2(0.77, 1.0));
    col = mix(col, gold, aa(cheek - 0.077 * g + 0.052 * (1.0 - g), w));
    col += bone * relief * 0.28 * bell((edge - 0.037) * 67.0);
    return mix(col, ink, aa(edge - 0.011, w));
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

fn janusCut(id: f32, side: f32, wave: f32, zig: f32, profile: f32) -> f32 {
    var band: f32 = clamp(0.5 + (id * side - wave) / 6.19, 0.0, 1.0);
    return id + mix(zig, profile, band);
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var w: f32 = px() * 2.25;
    var yLine: f32 = 1.86 * p.y - 0.091 * travelAmount() * sin(2.0 * t + 2.13 * p.x);
    var y: f32 = cell(yLine);
    var row: f32 = floor(yLine + 0.5);
    var side: f32 = 1.0 - 4.0 * fract(0.5 * row);
    var travel: f32 = travelAmount() * 0.42 * sin(t + 1.27 * row);
    var u: f32 = side * (p.x * 2.91 - travel);
    var nearest: f32 = floor(u + 0.5);
    var wave: f32 = travelAmount() * (0.63 * sin(2.0 * t) + 0.29 * cos(t + 0.55 * row)) - travel;
    var tempo: f32 = 3.0 * t + 1.37 * row;
    var lipY: f32 = y + 0.169 + 0.021 * travelAmount() * sin(tempo);
    var bridge: f32 = clamp(min((0.152 - y) * 5.28, (y + 0.126) * 14.2), 0.0, 1.0);
    var nose: f32 = (0.136 + 0.147 * shape) * bridge;
    var lips: f32 = 0.074 * bell(52.0 * (lipY - 0.022)) + 0.069 * bell(51.0 * (lipY + 0.023));
    var jaw: f32 = 0.111 * bell(15.2 * (y + 0.311)) - 0.127 * smoothstep(0.319, 0.444, -y);
    var forehead: f32 = 0.054 * bell(19.0 * (y - 0.198)) - 0.15 * smoothstep(0.244, 0.481, y);
    var profile: f32 = nose + lips + jaw + forehead;
    var zig: f32 = (0.141 + 0.071 * shape + 0.042 * travelAmount() * cos(tempo)) * (1.0 - 4.0 * abs(y));
    var border: f32 = janusCut(nearest, side, wave, zig, profile);
    var tileId: f32 = nearest - 1.0 + step(border, u);
    var leftCut: f32 = janusCut(tileId, side, wave, zig, profile);
    var rightCut: f32 = janusCut(tileId + 1.0, side, wave, zig, profile);
    var g: f32 = clamp(0.5 + ((tileId + 0.5) * side - wave) / 6.19, 0.0, 1.0);
    var x: f32 = u - tileId;
    var edge: f32 = min(min(u - leftCut, rightCut - u), 0.5 - abs(y));
    var parity: f32 = 2.0 * fract(0.5 * (tileId + row));
    var ink: vec3f = vec3f(0.031, 0.062, 0.138);
    var bone: vec3f = vec3f(0.99, 0.872, 0.679);
    var gold: vec3f = vec3f(0.967, 0.598, 0.154);
    var jade: vec3f = vec3f(0.067, 0.406, 0.423);
    var base: vec3f = mix(ink, bone, parity);
    var counter: vec3f = mix(bone, ink, parity);
    var col: vec3f = mix(base, mix(jade, bone, parity), g * 0.87);
    var curls: f32 = cell(8.1 * length(vec2f(x - 0.125, 1.29 * (y - 0.146))) + angleOf(vec2f(x - 0.125, y - 0.146)) / TAU + 0.31 * travelAmount() * sin(tempo));
    var hair: f32 = mix(leftCut - tileId - 0.044, 0.334 + 0.044 * cos(7.8 * y + travelAmount() * 0.46 * cos(tempo)), g);
    var locks: vec3f = ink + gold * (0.17 + 0.61 * bell(curls * 7.0));
    col = mix(col, locks, aa(x - hair, w));
    var blink: f32 = travelAmount() * g * pow(pulse(tempo + 0.64 * tileId), 19.0);
    var eye: vec2f = vec2f(x - 0.5 - 0.206 * g, y - 0.119 * g);
    var halfWidth: f32 = 0.278 - 0.089 * g;
    var halfHeight: f32 = (0.275 - 0.213 * g) * (1.0 - 0.88 * blink);
    var dx: f32 = abs(eye.x) / halfWidth;
    var eyelid: f32 = abs(eye.y) + halfHeight * mix(dx, dx * dx, g) - halfHeight;
    col = mix(col, counter, aa(eyelid - 0.026, w));
    col = mix(col, mix(gold, bone, g), aa(eyelid, w));
    var gaze: vec2f = (eye - vec2f(0.037 * g + 0.041 * g * travelAmount() * cos(tempo), 0.0)) * vec2f(0.66, 1.0);
    var pupil: f32 = mix(abs(gaze.x) + abs(gaze.y), length(gaze), g) - mix(0.127, 0.045, g);
    col = mix(col, ink, aa(max(pupil, eyelid), w));
    var shine: f32 = length(gaze - vec2f(0.0, 0.01)) - mix(0.044, 0.013, g);
    col = mix(col, bone, aa(max(shine, eyelid), w));
    var brow: f32 = abs(y - 0.261 + g * (0.029 + 0.71 * (x - 0.708) * (x - 0.708))) + 0.071 * abs(x - 0.708);
    col = mix(col, ink, aa(brow - 0.018 + 0.055 * (1.0 - g), w));
    var smile: f32 = abs(lipY - 0.58 * (x - 0.981) * (x - 0.981)) + 0.078 * abs(x - 0.985);
    col = mix(col, ink, aa(smile - 0.017 + 0.044 * (1.0 - g), w));
    var cheek: f32 = length((vec2f(x, y) - vec2f(0.624, -0.084)) * vec2f(0.77, 1.0));
    col = mix(col, gold, aa(cheek - 0.077 * g + 0.052 * (1.0 - g), w));
    col += bone * relief * 0.28 * bell((edge - 0.037) * 67.0);
    return mix(col, ink, aa(edge - 0.011, w));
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
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(i))t.shaders[a]={...n}}t&&r&&(t.help=r);var u="tiles/janusArcade",p="tiles",m="janusArcade",g=t;export{g as default,u as effectId,m as effectName,r as help,p as namespace};
