/* tiles/pythagoras */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Pythagoras",func:"pythagoras",namespace:"tiles",description:"Alternating square sizes build a tilted pavement. Glazed counters slide into the diamond-shaped pockets.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"small square",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePythagoras",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

pythagoras().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tilePythagoras:{glsl:`#version 300 es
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
    float s = 0.31 + 0.405 * shape + 0.076 * travelAmount() * sin(t);
    vec2 v = 3.24 * p + travelAmount() * 0.27 * vec2(cos(t), sin(t));
    vec2 uv = vec2(v.x + v.y * s, v.y - v.x * s) / (1.0 + s * s);
    vec2 q = wrap2(uv);
    vec2 large = vec2(q.x - s * q.y, q.x * s + q.y);
    vec2 b = wrap2(uv - vec2(0.5));
    vec2 small = vec2(b.x - s * b.y, b.x * s + b.y);
    float a = box2(large, vec2(0.5));
    if (a > 0.0) {
        for (int i = 0; i < 4; i++) {
            vec2 u = q - vec2(cos(float(i) * PI * 0.5), sin(float(i) * PI * 0.5));
            vec2 alt = vec2(u.x - s * u.y, u.y + s * u.x);
            float test = box2(alt, vec2(0.5));
            if (test < a) { a = test; large = alt; }
        }
    }
    float d = box2(small, vec2(0.5 * s));
    vec2 local = large;
    float side = 1.0;
    vec3 dye = vec3(0.09, 0.48, 0.4);
    if (d < a) {
        local = small / s;
        side = s;
        dye = vec3(0.94, 0.29, 0.07);
    }
    float rim = min(a, d);
    float w = px() * 3.24;
    float localWidth = w / side;
    float resolved = 1.0 - smoothstep(0.009, 0.054, localWidth);
    float fall = pulse(3.0 * t + dot(v - local * side, vec2(1.17, 1.93)));
    float u = 0.205 + 0.098 * travelAmount() * fall;
    float disc = length(local) - u;
    float ray = angleOf(local);
    float bead = abs(length(local) - 0.385) - 0.031 * cos(12.0 * ray + t);
    vec3 col = dye * (0.84 + 0.13 * sin(7.4 * local.y + t)) + vec3(0.12, 0.114, 0.105) * mix(0.5, noise2(v * 59.0), resolved);
    col *= 1.0 - relief * 0.62 * bell(35.0 * (rim + 0.031)) - 0.38 * aa(disc, localWidth) + 0.27 * bell(29.0 * (disc + 0.043));
    col += vec3(1.0, 0.86, 0.56) * (0.77 * bell(disc / max(0.01351, localWidth)) * min(1.0, 0.01351 / localWidth) + 0.69 * resolved * bell(93.0 * bead) + 0.43 * bell(76.0 * (rim + 0.052)));
    return mix(vec3(0.067, 0.039, 0.027), col, aa(rim + 0.013, w));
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
    var s: f32 = 0.31 + 0.405 * shape + 0.076 * travelAmount() * sin(t);
    var v: vec2f = 3.24 * p + travelAmount() * 0.27 * vec2f(cos(t), sin(t));
    var uv: vec2f = vec2f(v.x + v.y * s, v.y - v.x * s) / (1.0 + s * s);
    var q: vec2f = wrap2(uv);
    var large: vec2f = vec2f(q.x - s * q.y, q.x * s + q.y);
    var b: vec2f = wrap2(uv - vec2f(0.5));
    var small: vec2f = vec2f(b.x - s * b.y, b.x * s + b.y);
    var a: f32 = box2(large, vec2f(0.5));
    if (a > 0.0) {
        for (var i: i32 = 0; i < 4; i++) {
            var u: vec2f = q - vec2f(cos(f32(i) * PI * 0.5), sin(f32(i) * PI * 0.5));
            var alt: vec2f = vec2f(u.x - s * u.y, u.y + s * u.x);
            var test: f32 = box2(alt, vec2f(0.5));
            if (test < a) { a = test; large = alt; }
        }
    }
    var d: f32 = box2(small, vec2f(0.5 * s));
    var local: vec2f = large;
    var side: f32 = 1.0;
    var dye: vec3f = vec3f(0.09, 0.48, 0.4);
    if (d < a) {
        local = small / s;
        side = s;
        dye = vec3f(0.94, 0.29, 0.07);
    }
    var rim: f32 = min(a, d);
    var w: f32 = px() * 3.24;
    var localWidth: f32 = w / side;
    var resolved: f32 = 1.0 - smoothstep(0.009, 0.054, localWidth);
    var fall: f32 = pulse(3.0 * t + dot(v - local * side, vec2f(1.17, 1.93)));
    var u: f32 = 0.205 + 0.098 * travelAmount() * fall;
    var disc: f32 = length(local) - u;
    var ray: f32 = angleOf(local);
    var bead: f32 = abs(length(local) - 0.385) - 0.031 * cos(12.0 * ray + t);
    var col: vec3f = dye * (0.84 + 0.13 * sin(7.4 * local.y + t)) + vec3f(0.12, 0.114, 0.105) * mix(0.5, noise2(v * 59.0), resolved);
    col *= 1.0 - relief * 0.62 * bell(35.0 * (rim + 0.031)) - 0.38 * aa(disc, localWidth) + 0.27 * bell(29.0 * (disc + 0.043));
    col += vec3f(1.0, 0.86, 0.56) * (0.77 * bell(disc / max(0.01351, localWidth)) * min(1.0, 0.01351 / localWidth) + 0.69 * resolved * bell(93.0 * bead) + 0.43 * bell(76.0 * (rim + 0.052)));
    return mix(vec3f(0.067, 0.039, 0.027), col, aa(rim + 0.013, w));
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
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(i))t.shaders[a]={...n}}t&&r&&(t.help=r);var u="tiles/pythagoras",v="tiles",p="pythagoras",h=t;export{h as default,u as effectId,p as effectName,r as help,v as namespace};
