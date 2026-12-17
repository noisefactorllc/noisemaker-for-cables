/* tiles/caneSeat */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Cane Seat",func:"caneSeat",namespace:"tiles",description:"Lacquered rattan strands weave across each other around octagonal openings. Widen the cane to tighten the mesh.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"strand width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileCaneSeat",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

caneSeat().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileCaneSeat:{glsl:`#version 300 es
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
    vec2 q = p * 3.48 + travelAmount() * vec2(0.64 * sin(t), 0.48 * cos(t));
    q += travelAmount() * 0.088 * sin(q.yx * 1.56 + vec2(t, -t));
    float w = px() * 3.6;
    float width = 0.057 + shape * 0.052;
    vec3 col = vec3(0.074, 0.055, 0.034);
    for (int i = 0; i < 4; i++) {
        float k = float(i);
        vec2 u = rot(q, 0.5 * PI * k);
        float z = abs(cell(u.x)) - 0.149;
        if (i > 1) {
            u = rot(q, PI * (0.25 + 0.5 * k)) * 1.41421356;
            z = cell(u.x - 0.5);
        }
        float d = abs(z) - width;
        float strand = hash21(ivec2(floor(vec2(floor(u.x + 0.5 - 0.5 * step(1.5, k)), k))));
        float grain = noise2(vec2(94.0 * z, u.y * 2.0));
        float sheen = pulse(0.71 * u.y + strand + travelAmount() * 2.74 * sin(2.0 * t + k) + z * 16.0);
        vec3 fiber = mix(vec3(0.43, 0.195, 0.075), vec3(0.93, 0.67, 0.33), strand);
        fiber *= 0.61 + 0.33 * grain + 0.28 * sheen;
        fiber += vec3(0.92, 0.86, 0.56) * relief * bell((z + width * 0.34) * 102.0) * sheen;
        float layer = 1.0;
        float xCross = cell(q.x);
        float yCross = cell(q.y);
        if (i == 1 && xCross * yCross > 0.0) {
            layer = 1.0 - aa(abs(abs(xCross) - 0.149) - width, w);
        }
        if (i == 2) {
            layer = 1.0 - aa(abs(abs(xCross) - 0.149) - width, w);
        }
        if (i == 3) {
            layer = 1.0 - aa(abs(abs(yCross) - 0.149) - width, w);
        }
        float over = pulse(u.y * TAU * 2.0 + 0.43 * k);
        fiber *= 1.0 - relief * 0.31 * over;
        col *= 1.0 - layer * relief * 0.94 * bell(17.0 * d);
        col = mix(col, fiber, layer * aa(d, w));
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
    var q: vec2f = p * 3.48 + travelAmount() * vec2f(0.64 * sin(t), 0.48 * cos(t));
    q += travelAmount() * 0.088 * sin(q.yx * 1.56 + vec2f(t, -t));
    var w: f32 = px() * 3.6;
    var width: f32 = 0.057 + shape * 0.052;
    var col: vec3f = vec3f(0.074, 0.055, 0.034);
    for (var i: i32 = 0; i < 4; i++) {
        var k: f32 = f32(i);
        var u: vec2f = rot(q, 0.5 * PI * k);
        var z: f32 = abs(cell(u.x)) - 0.149;
        if (i > 1) {
            u = rot(q, PI * (0.25 + 0.5 * k)) * 1.41421356;
            z = cell(u.x - 0.5);
        }
        var d: f32 = abs(z) - width;
        var strand: f32 = hash21(vec2i(floor(vec2f(floor(u.x + 0.5 - 0.5 * step(1.5, k)), k))));
        var grain: f32 = noise2(vec2f(94.0 * z, u.y * 2.0));
        var sheen: f32 = pulse(0.71 * u.y + strand + travelAmount() * 2.74 * sin(2.0 * t + k) + z * 16.0);
        var fiber: vec3f = mix(vec3f(0.43, 0.195, 0.075), vec3f(0.93, 0.67, 0.33), strand);
        fiber *= 0.61 + 0.33 * grain + 0.28 * sheen;
        fiber += vec3f(0.92, 0.86, 0.56) * relief * bell((z + width * 0.34) * 102.0) * sheen;
        var layer: f32 = 1.0;
        var xCross: f32 = cell(q.x);
        var yCross: f32 = cell(q.y);
        if (i == 1 && xCross * yCross > 0.0) {
            layer = 1.0 - aa(abs(abs(xCross) - 0.149) - width, w);
        }
        if (i == 2) {
            layer = 1.0 - aa(abs(abs(xCross) - 0.149) - width, w);
        }
        if (i == 3) {
            layer = 1.0 - aa(abs(abs(yCross) - 0.149) - width, w);
        }
        var over: f32 = pulse(u.y * TAU * 2.0 + 0.43 * k);
        fiber *= 1.0 - relief * 0.31 * over;
        col *= 1.0 - layer * relief * 0.94 * bell(17.0 * d);
        col = mix(col, fiber, layer * aa(d, w));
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
`}},r=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(a))t.shaders[i]={...n}}t&&r&&(t.help=r);var c="tiles/caneSeat",p="tiles",h="caneSeat",d=t;export{d as default,c as effectId,h as effectName,r as help,p as namespace};
