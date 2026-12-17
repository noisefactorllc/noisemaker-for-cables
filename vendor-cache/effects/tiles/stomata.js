/* tiles/stomata */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Stomata",func:"stomata",namespace:"tiles",description:"Curved pairs of guard cells stretch across a warped hexagonal tiling. Adjust the resting width of each opening.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"pore width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileStomata",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

stomata().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileStomata:{glsl:`#version 300 es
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

float aa(float dist, float width) {
    float w = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

vec4 honey(vec2 q) {
    vec2 v = q * vec2(1.0, 0.57735027);
    vec2 a = wrap2(v) * vec2(1.0, 1.73205081);
    vec2 b = wrap2(v - vec2(0.5)) * vec2(1.0, 1.73205081);
    vec2 u = a;
    if (dot(b, b) < dot(a, a)) {
        u = b;
    }
    return vec4(u, floor((q - u) * vec2(2.0, 1.15470054) + vec2(0.5)));
}
float hexRad(vec2 v) {
    return max(abs(v.x), dot(abs(v), vec2(0.5, 0.8660254)));
}

vec3 pattern(vec2 p, float t) {
    vec2 q = rot(p, 0.75) * vec2(2.85, 1.65);
    q += 0.086 * sin(q.yx * 4.6 + vec2(0.3, 0.1)) + travelAmount() * vec2(0.31 * sin(t), 0.34 * cos(t));
    vec4 h = honey(q);
    float seed = hash21(ivec2(floor(h.zw)));
    float flow = sin(1.12 * h.w - 0.52 * h.z + 2.0 * t);
    vec2 u = rot(h.xy, 0.44 * (seed - 0.5) + travelAmount() * 0.094 * flow);
    float w = 2.4 * px();
    float vein = 0.5 - hexRad(h.xy);
    float halo = 0.42 + 0.24 * noise2(q * 17.0);
    vec3 col = vec3(0.24, 0.45, 0.18) * (halo + 0.14 * seed) * (0.27 + 0.73 * smoothstep(0.01, 0.045, vein));
    col += vec3(0.51, 0.74, 0.35) * 0.28 * bell((vein - 0.021) * 130.0);
    float gap = 0.028 + 0.103 * shape + travelAmount() * 0.068 * flow;
    float bow = gap * max(0.0, 1.0 - u.y * u.y * 8.4);
    float x = abs(u.x) - bow - 0.086;
    vec2 g = vec2(x * 6.2, u.y * 2.42);
    float d = length(g);
    float pore = length(u * vec2(1.0 / max(gap, 0.018), 2.75));
    float z = sqrt(max(0.0, 1.0 - d * d));
    float nx = g.x * sign(u.x);
    float spec = max(0.0, 0.50 * g.y + 0.80 * z - 0.32 * nx);
    float dna = noise2(vec2(x, u.y) * 24.0);
    float grain = bell((dna - 0.74) * 10.0);
    float shade = clamp(0.69 + 0.5 * z + 0.26 * g.y - 0.48 * nx, 0.24, 1.36);
    vec3 bean = mix(vec3(0.023, 0.31, 0.214), vec3(0.67, 0.84, 0.30), dna);
    bean *= 0.67 + 0.16 * grain + relief * (shade - 0.68);
    bean += relief * (vec3(0.62, 0.94, 0.75) * pow(spec, 19.0) + vec3(0.4, 0.45, 0.18) * bell((d - 0.94) * 36.0));
    col *= 1.0 - relief * 0.84 * bell((d - 1.0) * 6.0);
    col = mix(col, bean, aa(d - 1.0, w * 5.0));
    col = mix(col, vec3(0.009, 0.049, 0.075), aa(pore - 0.91, w * 7.0));
    col += vec3(0.38, 0.84, 0.61) * relief * bell((pore - 1.04) * 17.0) * 0.49;
    vec3 tint = mix(vec3(0.62, 0.87, 1.21), vec3(1.12, 1.0, 0.76), pulse(q.x * 0.93 + 0.91 * q.y + travelAmount() * 1.86 * sin(t)));
    return tint * col * (0.92 + travelAmount() * 0.18 * sin(q.x * 2.5 + q.y * 1.1 + t * 2.0));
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

fn aa(dist: f32, width: f32) -> f32 {
    var w: f32 = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn honey(q: vec2f) -> vec4f {
    var v: vec2f = q * vec2f(1.0, 0.57735027);
    var a: vec2f = wrap2(v) * vec2f(1.0, 1.73205081);
    var b: vec2f = wrap2(v - vec2f(0.5)) * vec2f(1.0, 1.73205081);
    var u: vec2f = a;
    if (dot(b, b) < dot(a, a)) {
        u = b;
    }
    return vec4f(u, floor((q - u) * vec2f(2.0, 1.15470054) + vec2f(0.5)));
}
fn hexRad(v: vec2f) -> f32 {
    return max(abs(v.x), dot(abs(v), vec2f(0.5, 0.8660254)));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var q: vec2f = rot(p, 0.75) * vec2f(2.85, 1.65);
    q += 0.086 * sin(q.yx * 4.6 + vec2f(0.3, 0.1)) + travelAmount() * vec2f(0.31 * sin(t), 0.34 * cos(t));
    var h: vec4f = honey(q);
    var seed: f32 = hash21(vec2i(floor(h.zw)));
    var flow: f32 = sin(1.12 * h.w - 0.52 * h.z + 2.0 * t);
    var u: vec2f = rot(h.xy, 0.44 * (seed - 0.5) + travelAmount() * 0.094 * flow);
    var w: f32 = 2.4 * px();
    var vein: f32 = 0.5 - hexRad(h.xy);
    var halo: f32 = 0.42 + 0.24 * noise2(q * 17.0);
    var col: vec3f = vec3f(0.24, 0.45, 0.18) * (halo + 0.14 * seed) * (0.27 + 0.73 * smoothstep(0.01, 0.045, vein));
    col += vec3f(0.51, 0.74, 0.35) * 0.28 * bell((vein - 0.021) * 130.0);
    var gap: f32 = 0.028 + 0.103 * shape + travelAmount() * 0.068 * flow;
    var bow: f32 = gap * max(0.0, 1.0 - u.y * u.y * 8.4);
    var x: f32 = abs(u.x) - bow - 0.086;
    var g: vec2f = vec2f(x * 6.2, u.y * 2.42);
    var d: f32 = length(g);
    var pore: f32 = length(u * vec2f(1.0 / max(gap, 0.018), 2.75));
    var z: f32 = sqrt(max(0.0, 1.0 - d * d));
    var nx: f32 = g.x * sign(u.x);
    var spec: f32 = max(0.0, 0.50 * g.y + 0.80 * z - 0.32 * nx);
    var dna: f32 = noise2(vec2f(x, u.y) * 24.0);
    var grain: f32 = bell((dna - 0.74) * 10.0);
    var shade: f32 = clamp(0.69 + 0.5 * z + 0.26 * g.y - 0.48 * nx, 0.24, 1.36);
    var bean: vec3f = mix(vec3f(0.023, 0.31, 0.214), vec3f(0.67, 0.84, 0.30), dna);
    bean *= 0.67 + 0.16 * grain + relief * (shade - 0.68);
    bean += relief * (vec3f(0.62, 0.94, 0.75) * pow(spec, 19.0) + vec3f(0.4, 0.45, 0.18) * bell((d - 0.94) * 36.0));
    col *= 1.0 - relief * 0.84 * bell((d - 1.0) * 6.0);
    col = mix(col, bean, aa(d - 1.0, w * 5.0));
    col = mix(col, vec3f(0.009, 0.049, 0.075), aa(pore - 0.91, w * 7.0));
    col += vec3f(0.38, 0.84, 0.61) * relief * bell((pore - 1.04) * 17.0) * 0.49;
    var tint: vec3f = mix(vec3f(0.62, 0.87, 1.21), vec3f(1.12, 1.0, 0.76), pulse(q.x * 0.93 + 0.91 * q.y + travelAmount() * 1.86 * sin(t)));
    return tint * col * (0.92 + travelAmount() * 0.18 * sin(q.x * 2.5 + q.y * 1.1 + t * 2.0));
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
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(i))t.shaders[a]={...n}}t&&r&&(t.help=r);var u="tiles/stomata",v="tiles",p="stomata",h=t;export{h as default,u as effectId,p as effectName,r as help,v as namespace};
