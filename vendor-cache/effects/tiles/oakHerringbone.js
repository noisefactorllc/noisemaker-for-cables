/* tiles/oakHerringbone */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Oak Herringbone",func:"oakHerringbone",namespace:"tiles",description:"Quarter-sawn oak boards turn at right angles under moving window reflections. Vary the bevel along each board.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"bevel width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileOakHerringbone",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

oakHerringbone().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileOakHerringbone:{glsl:`#version 300 es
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
vec2 rot(vec2 p, float a) {
    return cos(a) * p + sin(a) * vec2(-p.y, p.x);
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

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

vec3 pattern(vec2 p, float t) {
    vec2 q = rot(p, PI * 0.25) * 5.16 + travelAmount() * vec2(0.4 * sin(t), 0.33 * cos(t));
    vec2 u = fract(q);
    float stepId = floor(fract((floor(q.x) + floor(q.y)) / 8.0) * 8.0);
    float crossways = step(4.0, stepId);
    vec2 v = mix(u, u.yx, crossways) + vec2(stepId - 4.0 * crossways, 0.0);
    vec2 id = floor(q) - mix(vec2(stepId, 0.0), vec2(0.0, stepId - 4.0), crossways);
    float seed = hash21(ivec2(floor(id)));
    vec2 f = abs(v - vec2(2.0, 0.5)) - vec2(2.0, 0.5);
    float d = -max(f.x, f.y);
    float w = 0.013 + 0.12 * shape;
    vec2 wood = v * vec2(0.46, 4.0) + vec2(64.0 * seed);
    float knot = length((v - vec2(0.36 + seed * 2.92, 0.39)) * vec2(0.49, 1.71));
    float swirl = noise2(wood) + 0.34 * noise2(wood * 3.4) + 0.63 * bell(3.8 * knot);
    float grain = pulse(11.0 * wood.y + 15.0 * swirl);
    vec3 col = mix(vec3(0.34, 0.142, 0.073), vec3(0.91, 0.65, 0.34), seed);
    col *= (0.67 + 0.15 * grain + 0.17 * swirl) * (1.0 - 0.16 * crossways);
    col *= 1.0 - 0.61 * bell(knot * 9.0) * smoothstep(0.41, 0.65, seed);
    col += vec3(0.71, 0.44, 0.20) * 0.16 * bell((knot - 0.237) * 38.0) * seed;
    float reflection = pulse(0.54 * q.x - 0.33 * q.y + travelAmount() * (2.26 * sin(t) + 0.63 * cos(t * 2.0)) + crossways);
    col += vec3(0.98, 0.84, 0.67) * relief * 0.34 * reflection * reflection * (0.75 + 0.35 * pulse(2.42 * q.x + q.y));
    float lift = mix(sign(v.y - 0.5), sign(v.x - 2.0), step(f.y, f.x));
    col *= 0.22 + 0.78 * smoothstep(0.0, 0.034, d) + relief * lift * 0.62 * bell((d - w * 0.5) / w * 2.3);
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
fn rot(p: vec2f, a: f32) -> vec2f {
    return cos(a) * p + sin(a) * vec2f(-p.y, p.x);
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

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var q: vec2f = rot(p, PI * 0.25) * 5.16 + travelAmount() * vec2f(0.4 * sin(t), 0.33 * cos(t));
    var u: vec2f = fract(q);
    var stepId: f32 = floor(fract((floor(q.x) + floor(q.y)) / 8.0) * 8.0);
    var crossways: f32 = step(4.0, stepId);
    var v: vec2f = mix(u, u.yx, crossways) + vec2f(stepId - 4.0 * crossways, 0.0);
    var id: vec2f = floor(q) - mix(vec2f(stepId, 0.0), vec2f(0.0, stepId - 4.0), crossways);
    var seed: f32 = hash21(vec2i(floor(id)));
    var f: vec2f = abs(v - vec2f(2.0, 0.5)) - vec2f(2.0, 0.5);
    var d: f32 = -max(f.x, f.y);
    var w: f32 = 0.013 + 0.12 * shape;
    var wood: vec2f = v * vec2f(0.46, 4.0) + vec2f(64.0 * seed);
    var knot: f32 = length((v - vec2f(0.36 + seed * 2.92, 0.39)) * vec2f(0.49, 1.71));
    var swirl: f32 = noise2(wood) + 0.34 * noise2(wood * 3.4) + 0.63 * bell(3.8 * knot);
    var grain: f32 = pulse(11.0 * wood.y + 15.0 * swirl);
    var col: vec3f = mix(vec3f(0.34, 0.142, 0.073), vec3f(0.91, 0.65, 0.34), seed);
    col *= (0.67 + 0.15 * grain + 0.17 * swirl) * (1.0 - 0.16 * crossways);
    col *= 1.0 - 0.61 * bell(knot * 9.0) * smoothstep(0.41, 0.65, seed);
    col += vec3f(0.71, 0.44, 0.20) * 0.16 * bell((knot - 0.237) * 38.0) * seed;
    var reflection: f32 = pulse(0.54 * q.x - 0.33 * q.y + travelAmount() * (2.26 * sin(t) + 0.63 * cos(t * 2.0)) + crossways);
    col += vec3f(0.98, 0.84, 0.67) * relief * 0.34 * reflection * reflection * (0.75 + 0.35 * pulse(2.42 * q.x + q.y));
    var lift: f32 = mix(sign(v.y - 0.5), sign(v.x - 2.0), step(f.y, f.x));
    col *= 0.22 + 0.78 * smoothstep(0.0, 0.034, d) + relief * lift * 0.62 * bell((d - w * 0.5) / w * 2.3);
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
`}},a=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(r))n.shaders[i]={...t}}n&&a&&(n.help=a);var u="tiles/oakHerringbone",p="tiles",v="oakHerringbone",h=n;export{h as default,u as effectId,v as effectName,a as help,p as namespace};
