/* tiles/owlParliament */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Owl Parliament",func:"owlParliament",namespace:"tiles",description:"Opposing triangles gain pleated sides and curved bases. Rhombi open in the upright triangles first, then their inverted neighbours turn into owls.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"facial discs",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileOwlParliament",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

owlParliament().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileOwlParliament:{glsl:`#version 300 es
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

float owlVertex(float id, float t) {
    return 0.5 * id + 0.076 * travelAmount() * cos(PI * id / 3.0 - 2.0 * t);
}

float owlBand(float center, float front) {
    float ramp = 9.0 - 36.0 * abs(cell((center - 9.0) / 36.0));
    return clamp(0.493 + 0.102 * (ramp - front), 0.0, 1.0);
}

vec3 pattern(vec2 p, float t) {
    vec2 plane = p * vec2(1.847, 2.131);
    float w = px() * 2.131;
    float front = 1.081 * travelAmount() * sin(t + 0.49);

    // The half-period identifies a single edge between two opposite triangles.
    float nearID = floor(2.0 * plane.x + 0.5);
    float halfID = nearID - 1.0 + step(owlVertex(nearID, t), plane.x);
    float left = owlVertex(halfID, t);
    float right = owlVertex(halfID + 1.0, t);
    float edgeID = halfID + 0.5;
    float rank = owlBand(edgeID, front);
    float side = 2.0 * fract(halfID * 0.5);
    float z = (plane.x - left) / (right - left);
    float u = mix(z, 1.0 - z, side);
    float peak = smoothstep(0.281, 0.889, rank);
    float flare = (0.096 + 0.054 * travelAmount() * cos(2.0 * t + PI * edgeID)) * peak;
    float baseBend = flare * sin(TAU * u);
    float y = plane.y + baseBend;
    float row = floor(y + 0.5);
    float v = y - row;
    float zig = smoothstep(0.0, 0.251, rank) * (1.0 - smoothstep(0.326, 0.644, rank));
    float fold = smoothstep(0.261, 0.854, rank);
    float elbow = max(0.0, 1.0 - abs(abs(v) - 0.213) * 4.691) * sign(v);
    float rhythm = PI * row + 2.0 * t + PI * edgeID;
    float cut = 0.5 + v + 0.199 * zig * elbow;
    cut += fold * ((0.117 + 0.031 * travelAmount() * cos(rhythm)) * sin(TAU * v) - 0.037 * sin(2.0 * TAU * v) * (1.0 - 4.0 * v * v));
    float inverted = step(cut, u);
    float dir = 1.0 - 2.0 * inverted;
    float center = 0.5 * (halfID + abs(side - inverted));
    float edge = min(0.5 - abs(v), 0.461 * abs(u - cut));
    float stage = owlBand(2.0 * center, front);
    float growth = smoothstep(0.029, 0.416, stage);
    float late = stage - 0.047 * inverted;
    float twin = smoothstep(0.263, 0.719, late);
    float eye = smoothstep(0.457, 0.849, late);
    float plume = smoothstep(0.593, 0.904, late);
    float cycle = 2.0 * t - PI * (row + center);
    float lift = 0.027 * plume * travelAmount() * sin(cycle);
    vec2 local = vec2((u - inverted) * 0.5 * (1.0 - 2.0 * side), dir * (v - baseBend * 0.84));
    vec2 q = vec2(abs(local.x), (local.y + lift) * 0.861);

    vec3 ink = vec3(0.077, 0.048, 0.112);
    vec3 ochre = vec3(0.966, 0.53, 0.091);
    vec3 bone = vec3(1.0, 0.913, 0.716);
    vec3 col = mix(vec3(0.217, 0.128, 0.226), vec3(0.922, 0.556, 0.143), inverted);
    float liner = abs(edge - 0.071 * growth) - 0.011;
    col = mix(col, mix(bone, ink, inverted), aa(liner, w) * growth * (1.0 - 0.947 * plume));
    float vane = abs(cell(q.y * 5.7 - 2.143 * q.x + 0.091 * travelAmount() * sin(cycle)));
    float scallop = cell(5.47 * q.y + 1.31 * cell(8.14 * q.x) * cell(8.14 * q.x));
    float wing = q.x - 0.181 - 0.414 * q.y + 0.031 * travelAmount() * sin(cycle + q.y * 6.1);
    col += bone * 0.323 * plume * mix(bell(8.91 * scallop), bell(6.67 * vane), smoothstep(-w, w, wing));
    col = mix(col, ink, aa(abs(wing) + 0.013 - 0.027 * plume, w));
    col = mix(col, ochre, aa(abs(wing - 0.071) + 0.017 - 0.031 * plume, w));

    // A lozenge splits into paired lenses, then an iris grows inside each.
    vec2 lens = q - vec2(0.156 * twin, 0.159);
    float corner = 0.864 * (abs(lens.x) + abs(lens.y));
    float octagon = max(max(abs(lens.x), abs(lens.y)), 0.818 * corner);
    float medallion = mix(mix(corner, octagon, twin), length(lens), eye);
    float radius = (0.121 + shape * 0.047 + 0.027 * travelAmount() * sin(cycle) * (1.0 - eye)) * growth;
    float fringe = 0.009 * plume * cos(16.0 * angleOf(lens));
    col = mix(col, bone, aa(medallion - radius + fringe + 0.011 * (1.0 - growth), w));
    col = mix(col, ink, aa(abs(medallion - radius * 0.749) - 0.021 * twin + 0.013 * (1.0 - twin), w));
    float beak = max(q.x - 0.046 - q.y * 0.263, q.y - 0.064);
    col = mix(col, ochre, aa(beak + 0.071 * (1.0 - twin), w));
    vec2 gaze = lens - vec2(0.028 * sign(local.x) * travelAmount() * sin(cycle), 0.018 * travelAmount() * cos(t));
    col = inlayEye(col, gaze, 0.077 * eye, ochre, w);
    float brow = abs(q.y - 0.257 + 0.024 * travelAmount() * cos(cycle) - q.x * 0.251) + q.x * 0.093 - 0.053 * plume;
    col = mix(col, ink, aa(brow + 0.014 * (1.0 - plume), w));
    col += bone * relief * 0.247 * bell((edge - 0.034) * 67.1);
    col *= 1.0 - relief * 0.613 * bell(21.7 * edge);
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

fn owlVertex(id: f32, t: f32) -> f32 {
    return 0.5 * id + 0.076 * travelAmount() * cos(PI * id / 3.0 - 2.0 * t);
}

fn owlBand(center: f32, front: f32) -> f32 {
    var ramp: f32 = 9.0 - 36.0 * abs(cell((center - 9.0) / 36.0));
    return clamp(0.493 + 0.102 * (ramp - front), 0.0, 1.0);
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var plane: vec2f = p * vec2f(1.847, 2.131);
    var w: f32 = px() * 2.131;
    var front: f32 = 1.081 * travelAmount() * sin(t + 0.49);

    // The half-period identifies a single edge between two opposite triangles.
    var nearID: f32 = floor(2.0 * plane.x + 0.5);
    var halfID: f32 = nearID - 1.0 + step(owlVertex(nearID, t), plane.x);
    var left: f32 = owlVertex(halfID, t);
    var right: f32 = owlVertex(halfID + 1.0, t);
    var edgeID: f32 = halfID + 0.5;
    var rank: f32 = owlBand(edgeID, front);
    var side: f32 = 2.0 * fract(halfID * 0.5);
    var z: f32 = (plane.x - left) / (right - left);
    var u: f32 = mix(z, 1.0 - z, side);
    var peak: f32 = smoothstep(0.281, 0.889, rank);
    var flare: f32 = (0.096 + 0.054 * travelAmount() * cos(2.0 * t + PI * edgeID)) * peak;
    var baseBend: f32 = flare * sin(TAU * u);
    var y: f32 = plane.y + baseBend;
    var row: f32 = floor(y + 0.5);
    var v: f32 = y - row;
    var zig: f32 = smoothstep(0.0, 0.251, rank) * (1.0 - smoothstep(0.326, 0.644, rank));
    var fold: f32 = smoothstep(0.261, 0.854, rank);
    var elbow: f32 = max(0.0, 1.0 - abs(abs(v) - 0.213) * 4.691) * sign(v);
    var rhythm: f32 = PI * row + 2.0 * t + PI * edgeID;
    var cut: f32 = 0.5 + v + 0.199 * zig * elbow;
    cut += fold * ((0.117 + 0.031 * travelAmount() * cos(rhythm)) * sin(TAU * v) - 0.037 * sin(2.0 * TAU * v) * (1.0 - 4.0 * v * v));
    var inverted: f32 = step(cut, u);
    var dir: f32 = 1.0 - 2.0 * inverted;
    var center: f32 = 0.5 * (halfID + abs(side - inverted));
    var edge: f32 = min(0.5 - abs(v), 0.461 * abs(u - cut));
    var stage: f32 = owlBand(2.0 * center, front);
    var growth: f32 = smoothstep(0.029, 0.416, stage);
    var late: f32 = stage - 0.047 * inverted;
    var twin: f32 = smoothstep(0.263, 0.719, late);
    var eye: f32 = smoothstep(0.457, 0.849, late);
    var plume: f32 = smoothstep(0.593, 0.904, late);
    var cycle: f32 = 2.0 * t - PI * (row + center);
    var lift: f32 = 0.027 * plume * travelAmount() * sin(cycle);
    var local: vec2f = vec2f((u - inverted) * 0.5 * (1.0 - 2.0 * side), dir * (v - baseBend * 0.84));
    var q: vec2f = vec2f(abs(local.x), (local.y + lift) * 0.861);

    var ink: vec3f = vec3f(0.077, 0.048, 0.112);
    var ochre: vec3f = vec3f(0.966, 0.53, 0.091);
    var bone: vec3f = vec3f(1.0, 0.913, 0.716);
    var col: vec3f = mix(vec3f(0.217, 0.128, 0.226), vec3f(0.922, 0.556, 0.143), inverted);
    var liner: f32 = abs(edge - 0.071 * growth) - 0.011;
    col = mix(col, mix(bone, ink, inverted), aa(liner, w) * growth * (1.0 - 0.947 * plume));
    var vane: f32 = abs(cell(q.y * 5.7 - 2.143 * q.x + 0.091 * travelAmount() * sin(cycle)));
    var scallop: f32 = cell(5.47 * q.y + 1.31 * cell(8.14 * q.x) * cell(8.14 * q.x));
    var wing: f32 = q.x - 0.181 - 0.414 * q.y + 0.031 * travelAmount() * sin(cycle + q.y * 6.1);
    col += bone * 0.323 * plume * mix(bell(8.91 * scallop), bell(6.67 * vane), smoothstep(-w, w, wing));
    col = mix(col, ink, aa(abs(wing) + 0.013 - 0.027 * plume, w));
    col = mix(col, ochre, aa(abs(wing - 0.071) + 0.017 - 0.031 * plume, w));

    // A lozenge splits into paired lenses, then an iris grows inside each.
    var lens: vec2f = q - vec2f(0.156 * twin, 0.159);
    var corner: f32 = 0.864 * (abs(lens.x) + abs(lens.y));
    var octagon: f32 = max(max(abs(lens.x), abs(lens.y)), 0.818 * corner);
    var medallion: f32 = mix(mix(corner, octagon, twin), length(lens), eye);
    var radius: f32 = (0.121 + shape * 0.047 + 0.027 * travelAmount() * sin(cycle) * (1.0 - eye)) * growth;
    var fringe: f32 = 0.009 * plume * cos(16.0 * angleOf(lens));
    col = mix(col, bone, aa(medallion - radius + fringe + 0.011 * (1.0 - growth), w));
    col = mix(col, ink, aa(abs(medallion - radius * 0.749) - 0.021 * twin + 0.013 * (1.0 - twin), w));
    var beak: f32 = max(q.x - 0.046 - q.y * 0.263, q.y - 0.064);
    col = mix(col, ochre, aa(beak + 0.071 * (1.0 - twin), w));
    var gaze: vec2f = lens - vec2f(0.028 * sign(local.x) * travelAmount() * sin(cycle), 0.018 * travelAmount() * cos(t));
    col = inlayEye(col, gaze, 0.077 * eye, ochre, w);
    var brow: f32 = abs(q.y - 0.257 + 0.024 * travelAmount() * cos(cycle) - q.x * 0.251) + q.x * 0.093 - 0.053 * plume;
    col = mix(col, ink, aa(brow + 0.014 * (1.0 - plume), w));
    col += bone * relief * 0.247 * bell((edge - 0.034) * 67.1);
    col *= 1.0 - relief * 0.613 * bell(21.7 * edge);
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
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(i))t.shaders[a]={...n}}t&&r&&(t.help=r);var u="tiles/owlParliament",p="tiles",m="owlParliament",v=t;export{v as default,u as effectId,m as effectName,r as help,p as namespace};
