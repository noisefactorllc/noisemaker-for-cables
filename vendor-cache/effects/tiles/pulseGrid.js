/* tiles/pulseGrid */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Pulse Grid",func:"pulseGrid",namespace:"tiles",description:"Crossing pulses slip through a grid of bevelled rectangular tiles. Widen the channels to open up the pattern.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"channel width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePulseGrid",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

pulseGrid().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tilePulseGrid:{glsl:`#version 300 es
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

float noise2(vec2 p) {
    ivec2 a = ivec2(floor(p));
    vec2 f = fract(p);
    vec2 u = f * f * (vec2(3.0) - 2.0 * f);
    float b = mix(hash21(a), hash21(a + ivec2(1, 0)), u.x);
    float c = mix(hash21(a + ivec2(0, 1)), hash21(a + ivec2(1)), u.x);
    return mix(b, c, u.y);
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
    vec2 q = rot(p, 0.52) * 2.68 + travelAmount() * vec2(0.39 * sin(t), 0.33 * cos(t));
    vec2 u = fract(q) - vec2(0.5);
    vec2 edge = vec2(0.5) - abs(u);
    float lane = 0.041 + shape * 0.119;
    float d = min(edge.x, edge.y) - lane;
    vec2 lot = q * vec2(3.0, 3.0);
    vec2 cellId = floor(lot);
    vec2 f = fract(lot) - vec2(0.5);
    float seed = hash21(ivec2(floor(cellId)));
    float b = box2(f, vec2(0.37, 0.407));
    float shine = pulse(q.y * 1.08 + q.x * 2.16 + seed * 4.3 + travelAmount() * 2.64 * sin(t));
    vec3 roof = mix(vec3(0.029, 0.054, 0.128), vec3(0.23, 0.50, 0.72), seed * shine);
    roof += vec3(0.68, 0.51, 0.36) * bell((b + 0.047) * 25.0) * shine * relief;
    roof *= 0.31 + 0.69 * aa(b, px() * 9.0);
    vec3 col = mix(vec3(0.026, 0.028, 0.065), roof, smoothstep(0.0, 0.025, d));
    col += vec3(1.0, 0.42, 0.084) * bell(d * 62.0) * (0.31 + 0.43 * noise2(q * 47.0));
    for (int i = 0; i < 2; i++) {
        vec2 v = mix(q, q.yx, float(i));
        float rail = cell(v.y);
        float key = hash21(ivec2(floor(vec2(floor(v.y + 0.5), float(i)))));
        float shift = v.x * 0.41 + key + travelAmount() * (0.72 * sin(t + key * TAU) + 0.14 * sin(t * 3.0 + key));
        vec3 signalLight = mix(vec3(0.94, 0.34, 0.088), vec3(0.047, 0.69, 1.0), float(i));
        float tail = aa(abs(cell(shift)) - 0.138, 0.012);
        float pulseBar = bell(rail * 69.0) * tail * (0.65 + 0.39 * pulse(shift * TAU * 12.0));
        col += signalLight * (1.71 * pulseBar + 0.48 * bell(rail * 23.0) * tail + 0.28 * bell(rail * 103.0));
        col += vec3(0.82, 0.92, 0.93) * bell((abs(cell(shift)) - 0.129) * 164.0) * bell(rail * 42.0) * 0.73;
        col += signalLight * relief * 0.31 * bell((abs(rail) - lane - 0.085) * 16.0) * tail;
    }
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

fn noise2(p: vec2f) -> f32 {
    let a = vec2i(floor(p));
    var f: vec2f = fract(p);
    var u: vec2f = f * f * (vec2f(3.0) - 2.0 * f);
    var b: f32 = mix(hash21(a), hash21(a + vec2i(1, 0)), u.x);
    var c: f32 = mix(hash21(a + vec2i(0, 1)), hash21(a + vec2i(1)), u.x);
    return mix(b, c, u.y);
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
    var q: vec2f = rot(p, 0.52) * 2.68 + travelAmount() * vec2f(0.39 * sin(t), 0.33 * cos(t));
    var u: vec2f = fract(q) - vec2f(0.5);
    var edge: vec2f = vec2f(0.5) - abs(u);
    var lane: f32 = 0.041 + shape * 0.119;
    var d: f32 = min(edge.x, edge.y) - lane;
    var lot: vec2f = q * vec2f(3.0, 3.0);
    var cellId: vec2f = floor(lot);
    var f: vec2f = fract(lot) - vec2f(0.5);
    var seed: f32 = hash21(vec2i(floor(cellId)));
    var b: f32 = box2(f, vec2f(0.37, 0.407));
    var shine: f32 = pulse(q.y * 1.08 + q.x * 2.16 + seed * 4.3 + travelAmount() * 2.64 * sin(t));
    var roof: vec3f = mix(vec3f(0.029, 0.054, 0.128), vec3f(0.23, 0.50, 0.72), seed * shine);
    roof += vec3f(0.68, 0.51, 0.36) * bell((b + 0.047) * 25.0) * shine * relief;
    roof *= 0.31 + 0.69 * aa(b, px() * 9.0);
    var col: vec3f = mix(vec3f(0.026, 0.028, 0.065), roof, smoothstep(0.0, 0.025, d));
    col += vec3f(1.0, 0.42, 0.084) * bell(d * 62.0) * (0.31 + 0.43 * noise2(q * 47.0));
    for (var i: i32 = 0; i < 2; i++) {
        var v: vec2f = mix(q, q.yx, f32(i));
        var rail: f32 = cell(v.y);
        var key: f32 = hash21(vec2i(floor(vec2f(floor(v.y + 0.5), f32(i)))));
        var shift: f32 = v.x * 0.41 + key + travelAmount() * (0.72 * sin(t + key * TAU) + 0.14 * sin(t * 3.0 + key));
        var signalLight: vec3f = mix(vec3f(0.94, 0.34, 0.088), vec3f(0.047, 0.69, 1.0), f32(i));
        var tail: f32 = aa(abs(cell(shift)) - 0.138, 0.012);
        var pulseBar: f32 = bell(rail * 69.0) * tail * (0.65 + 0.39 * pulse(shift * TAU * 12.0));
        col += signalLight * (1.71 * pulseBar + 0.48 * bell(rail * 23.0) * tail + 0.28 * bell(rail * 103.0));
        col += vec3f(0.82, 0.92, 0.93) * bell((abs(cell(shift)) - 0.129) * 164.0) * bell(rail * 42.0) * 0.73;
        col += signalLight * relief * 0.31 * bell((abs(rail) - lane - 0.085) * 16.0) * tail;
    }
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
`}},r=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(a))t.shaders[i]={...n}}t&&r&&(t.help=r);var u="tiles/pulseGrid",p="tiles",h="pulseGrid",v=t;export{v as default,u as effectId,h as effectName,r as help,p as namespace};
