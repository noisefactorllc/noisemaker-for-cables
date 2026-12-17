/* tiles/pivotCountry */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Pivot Country",func:"pivotCountry",namespace:"tiles",description:"Concentric crop circles rotate inside a patchwork of furrowed rectangles. Vary the radius of the circles.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"pivot radius",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePivotCountry",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

pivotCountry().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tilePivotCountry:{glsl:`#version 300 es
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

float seg(vec2 p, vec2 a, vec2 b) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / max(0.0000001, dot(d, d)), 0.0, 1.0));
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
    vec2 fieldGrid = rot(p, 0.17) * 2.21 + travelAmount() * vec2(0.39 * cos(t), 0.35 * sin(t));
    vec2 block = floor(fieldGrid);
    float n = 1.0 + step(0.38, hash21(ivec2(floor(block))));
    vec2 q = fract(fieldGrid) * n;
    vec2 id = block * 2.0 + floor(q);
    vec2 u = fract(q) - vec2(0.5);
    float seed = hash21(ivec2(floor(id)));
    float key = hash21(ivec2(floor(id + vec2(9.0))));
    float r = length(u);
    float radius = 0.269 + 0.191 * shape + 0.066 * (key - 0.5);
    float a = angleOf(u) + TAU * seed + travelAmount() * 2.93 * sin(2.0 * t + key * TAU);
    float rows = pulse(92.0 * r);
    float w = px() * 2.21 * n;
    float dirt = 0.5 - max(abs(u.x), abs(u.y));
    float crop = hash21(ivec2(floor((q + block * 2.0) * vec2(1.0, 2.0))));
    vec3 field = mix(vec3(0.28, 0.24, 0.136), vec3(0.96, 0.86, 0.56), crop);
    field *= 0.78 + 0.08 * pulse(u.y * 92.0) + 0.099 * noise2(q * 41.0);
    vec3 green = mix(vec3(0.031, 0.191, 0.087), vec3(0.51, 0.71, 0.21), seed);
    green *= 0.68 + 0.13 * rows + 0.32 * noise2(fieldGrid * 31.0) + 0.21 * fract(a / TAU);
    green = mix(green, field * 0.94, 0.67 * aa(abs(cell(a / TAU - 0.162)) - 0.147 * seed, w * 0.61));
    green = mix(green, field, aa(r - radius * 0.47, w) * smoothstep(0.84, 0.93, key));
    green *= 1.0 - 0.41 * relief * bell((radius - r - 0.023) * 83.0);
    float arm = seg(u, vec2(0.0), rot(vec2(radius, 0.0), angleOf(u) - a));
    green += vec3(0.84, 0.93, 0.68) * relief * bell(arm * 123.0) * 0.63;
    vec3 col = mix(field, green, aa(r - radius, w) * smoothstep(0.13, 0.17, key));
    col = mix(col, vec3(0.74, 0.59, 0.37), aa(dirt - 0.009, w));
    float cloud = fbm(fieldGrid * 0.69 + travelAmount() * vec2(cos(t), sin(t)));
    return col * (1.0 - 0.41 * relief * smoothstep(0.47, 0.68, cloud));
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

fn seg(p: vec2f, a: vec2f, b: vec2f) -> f32 {
    var d: vec2f = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / max(0.0000001, dot(d, d)), 0.0, 1.0));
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
    var fieldGrid: vec2f = rot(p, 0.17) * 2.21 + travelAmount() * vec2f(0.39 * cos(t), 0.35 * sin(t));
    var block: vec2f = floor(fieldGrid);
    var n: f32 = 1.0 + step(0.38, hash21(vec2i(floor(block))));
    var q: vec2f = fract(fieldGrid) * n;
    var id: vec2f = block * 2.0 + floor(q);
    var u: vec2f = fract(q) - vec2f(0.5);
    var seed: f32 = hash21(vec2i(floor(id)));
    var key: f32 = hash21(vec2i(floor(id + vec2f(9.0))));
    var r: f32 = length(u);
    var radius: f32 = 0.269 + 0.191 * shape + 0.066 * (key - 0.5);
    var a: f32 = angleOf(u) + TAU * seed + travelAmount() * 2.93 * sin(2.0 * t + key * TAU);
    var rows: f32 = pulse(92.0 * r);
    var w: f32 = px() * 2.21 * n;
    var dirt: f32 = 0.5 - max(abs(u.x), abs(u.y));
    var crop: f32 = hash21(vec2i(floor((q + block * 2.0) * vec2f(1.0, 2.0))));
    var field: vec3f = mix(vec3f(0.28, 0.24, 0.136), vec3f(0.96, 0.86, 0.56), crop);
    field *= 0.78 + 0.08 * pulse(u.y * 92.0) + 0.099 * noise2(q * 41.0);
    var green: vec3f = mix(vec3f(0.031, 0.191, 0.087), vec3f(0.51, 0.71, 0.21), seed);
    green *= 0.68 + 0.13 * rows + 0.32 * noise2(fieldGrid * 31.0) + 0.21 * fract(a / TAU);
    green = mix(green, field * 0.94, 0.67 * aa(abs(cell(a / TAU - 0.162)) - 0.147 * seed, w * 0.61));
    green = mix(green, field, aa(r - radius * 0.47, w) * smoothstep(0.84, 0.93, key));
    green *= 1.0 - 0.41 * relief * bell((radius - r - 0.023) * 83.0);
    var arm: f32 = seg(u, vec2f(0.0), rot(vec2f(radius, 0.0), angleOf(u) - a));
    green += vec3f(0.84, 0.93, 0.68) * relief * bell(arm * 123.0) * 0.63;
    var col: vec3f = mix(field, green, aa(r - radius, w) * smoothstep(0.13, 0.17, key));
    col = mix(col, vec3f(0.74, 0.59, 0.37), aa(dirt - 0.009, w));
    var cloud: f32 = fbm(fieldGrid * 0.69 + travelAmount() * vec2f(cos(t), sin(t)));
    return col * (1.0 - 0.41 * relief * smoothstep(0.47, 0.68, cloud));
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
`}},a=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&a&&(t.help=a);var u="tiles/pivotCountry",p="tiles",v="pivotCountry",d=t;export{d as default,u as effectId,v as effectName,a as help,p as namespace};
