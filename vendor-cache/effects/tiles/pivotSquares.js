/* tiles/pivotSquares */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Pivot Squares",func:"pivotSquares",namespace:"tiles",description:"Corner joints open into star-shaped gaps as the checkerboard expands. A field of brass hinges moves with the plates.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"plate bevel",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePivotSquares",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

pivotSquares().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tilePivotSquares:{glsl:`#version 300 es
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

vec2 wrap2(vec2 p) {
    return fract(p + vec2(0.5)) - vec2(0.5);
}

float hash21(ivec2 id) {
    uint x = uint(id.x) * 1597334677u + uint(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

float box2(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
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
    float a = 0.821 * travelAmount() * cos(t) * abs(cos(t));
    float lengthSide = 1.0 / (cos(a) + abs(sin(a)));
    vec2 x = 2.72 * p * lengthSide;
    vec2 id = floor(x + vec2(0.5));
    vec3 col = vec3(0.018, 0.043, 0.066);
    float gap = length(wrap2(x - vec2(0.5)));
    col += vec3(0.073, 0.22, 0.36) * bell(39.0 * (gap - 0.214));
    vec2 socket = wrap2(x - vec2(0.5));
    float link = box2(rot(socket, 0.5 * t), vec2(0.117, 0.078));
    col += vec3(0.72, 0.4, 0.16) * aa(link - 0.026, px() * 2.2);
    col *= 0.35 + 0.65 * smoothstep(0.056, 0.09, gap);
    float w = px() * 2.1;
    for (int i = 0; i < 4; i++) {
        vec2 choice = vec2(fract(float(i) * 0.5) * 2.0, floor(float(i) * 0.5));
        vec2 center = id + sign(x - id) * choice;
        float parity = fract(0.5 * (center.x + center.y)) * 2.0;
        vec2 q = rot((x - center) / lengthSide, (2.0 * parity - 1.0) * a);
        float width = 0.039 + 0.069 * shape;
        float edge = box2(q, vec2(0.489 - width)) - width;
        float inner = box2(q, vec2(0.316 - width)) - width;
        float stud = length(abs(q) - vec2(0.421)) - 0.043;
        vec3 face = mix(vec3(0.83, 0.13, 0.036), vec3(0.019, 0.29, 0.38), parity);
        face *= 0.68 + 0.24 * sin(2.0 * q.y + 2.0 * t + dot(center, vec2(0.71, 0.42))) + 0.14 * hash21(ivec2(floor(center)));
        face += vec3(0.98, 0.67, 0.22) * (0.79 * bell(67.0 * inner) + aa(stud, w));
        face *= 1.0 - relief * (0.91 * bell(41.0 * (inner + 0.039)) + 0.78 * bell(53.0 * (edge + 0.017)));
        face += vec3(0.24, 0.26, 0.29) * relief * bell(8.0 * (q.y + q.x - 0.49 * cos(t + parity * PI)));
        face += vec3(0.81, 0.71, 0.45) * relief * bell(91.0 * (edge + 0.048));
        col = mix(col, face, aa(edge, w));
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

const PI: f32 = 3.14159265359;
fn px() -> f32 {
    return 2.0 / (fullResolution.y * zoom);
}

fn rot(p: vec2f, a: f32) -> vec2f {
    return cos(a) * p + sin(a) * vec2f(-p.y, p.x);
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

fn box2(p: vec2f, b: vec2f) -> f32 {
    var q: vec2f = abs(p) - b;
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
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
    var a: f32 = 0.821 * travelAmount() * cos(t) * abs(cos(t));
    var lengthSide: f32 = 1.0 / (cos(a) + abs(sin(a)));
    var x: vec2f = 2.72 * p * lengthSide;
    var id: vec2f = floor(x + vec2f(0.5));
    var col: vec3f = vec3f(0.018, 0.043, 0.066);
    var gap: f32 = length(wrap2(x - vec2f(0.5)));
    col += vec3f(0.073, 0.22, 0.36) * bell(39.0 * (gap - 0.214));
    var socket: vec2f = wrap2(x - vec2f(0.5));
    var link: f32 = box2(rot(socket, 0.5 * t), vec2f(0.117, 0.078));
    col += vec3f(0.72, 0.4, 0.16) * aa(link - 0.026, px() * 2.2);
    col *= 0.35 + 0.65 * smoothstep(0.056, 0.09, gap);
    var w: f32 = px() * 2.1;
    for (var i: i32 = 0; i < 4; i++) {
        var choice: vec2f = vec2f(fract(f32(i) * 0.5) * 2.0, floor(f32(i) * 0.5));
        var center: vec2f = id + sign(x - id) * choice;
        var parity: f32 = fract(0.5 * (center.x + center.y)) * 2.0;
        var q: vec2f = rot((x - center) / lengthSide, (2.0 * parity - 1.0) * a);
        var width: f32 = 0.039 + 0.069 * shape;
        var edge: f32 = box2(q, vec2f(0.489 - width)) - width;
        var inner: f32 = box2(q, vec2f(0.316 - width)) - width;
        var stud: f32 = length(abs(q) - vec2f(0.421)) - 0.043;
        var face: vec3f = mix(vec3f(0.83, 0.13, 0.036), vec3f(0.019, 0.29, 0.38), parity);
        face *= 0.68 + 0.24 * sin(2.0 * q.y + 2.0 * t + dot(center, vec2f(0.71, 0.42))) + 0.14 * hash21(vec2i(floor(center)));
        face += vec3f(0.98, 0.67, 0.22) * (0.79 * bell(67.0 * inner) + aa(stud, w));
        face *= 1.0 - relief * (0.91 * bell(41.0 * (inner + 0.039)) + 0.78 * bell(53.0 * (edge + 0.017)));
        face += vec3f(0.24, 0.26, 0.29) * relief * bell(8.0 * (q.y + q.x - 0.49 * cos(t + parity * PI)));
        face += vec3f(0.81, 0.71, 0.45) * relief * bell(91.0 * (edge + 0.048));
        col = mix(col, face, aa(edge, w));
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
`}},r=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(a))n.shaders[i]={...t}}n&&r&&(n.help=r);var u="tiles/pivotSquares",p="tiles",h="pivotSquares",v=n;export{v as default,u as effectId,h as effectName,r as help,p as namespace};
