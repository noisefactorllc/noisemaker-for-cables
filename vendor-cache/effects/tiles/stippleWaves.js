/* tiles/stippleWaves */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Stipple Waves",func:"stippleWaves",namespace:"tiles",description:"Contoured rows of glazed dots swell and shrink in travelling waves. Vary the diameter of the beads.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"bead size",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileStippleWaves",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

stippleWaves().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileStippleWaves:{glsl:`#version 300 es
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
    vec2 q = rot(p, 0.55) * vec2(6.31, 5.44) + travelAmount() * vec2(0.92 * sin(t), 0.71 * cos(t));
    q += vec2(0.41 * sin(q.y * 0.49 + travelAmount() * 0.76 * sin(t)), 0.81 * cos(0.59 * q.x + travelAmount() * 0.81 * cos(2.0 * t)));
    vec2 id = floor(q);
    float wave = sin(0.83 * id.x + 0.39 * id.y + travelAmount() * 3.42 * sin(t));
    float radius = (0.272 + 0.173 * shape) * (0.78 + 0.196 * wave);
    vec2 u = fract(q) - vec2(0.5);
    float d = length(u) - radius;
    float w = px() * 5.2;
    float sun = travelAmount() * 0.074 * cos(t);
    float shadow = length(u - vec2(sun, -0.077) * smoothstep(0.0, 0.154, 0.5 - radius)) - radius;
    vec3 baseColor = mix(vec3(0.082, 0.042, 0.093), vec3(0.33, 0.13, 0.16), noise2(q * 0.34));
    baseColor *= 0.72 + 0.13 * noise2(q * 13.0) + 0.21 * bell(u.y * 4.0);
    baseColor *= 1.0 - relief * 0.95 * aa(shadow, w + 0.039);
    baseColor += vec3(0.72, 0.42, 0.18) * relief * 0.63 * bell((d - min(0.064, (0.5 - radius) * 0.57)) * 49.0);
    vec2 v = u / radius;
    float z = sqrt(max(0.0, 1.0 - dot(v, v)));
    float light = max(0.0, 0.52 * v.y - 0.42 * v.x + 0.73 * z);
    float glaze = pulse(id.x * 0.34 - id.y * 0.52 + 0.89 * wave);
    vec3 jewel = mix(vec3(0.054, 0.59, 0.58), vec3(0.93, 0.58, 0.13), glaze);
    jewel *= 0.39 + relief * 0.94 * light;
    jewel += vec3(0.91, 0.99, 0.87) * relief * (pow(light, 19.0) + 0.37 * bell((length(v) - 0.81) * 16.0));
    return mix(baseColor, jewel, aa(d, w));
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
    var q: vec2f = rot(p, 0.55) * vec2f(6.31, 5.44) + travelAmount() * vec2f(0.92 * sin(t), 0.71 * cos(t));
    q += vec2f(0.41 * sin(q.y * 0.49 + travelAmount() * 0.76 * sin(t)), 0.81 * cos(0.59 * q.x + travelAmount() * 0.81 * cos(2.0 * t)));
    var id: vec2f = floor(q);
    var wave: f32 = sin(0.83 * id.x + 0.39 * id.y + travelAmount() * 3.42 * sin(t));
    var radius: f32 = (0.272 + 0.173 * shape) * (0.78 + 0.196 * wave);
    var u: vec2f = fract(q) - vec2f(0.5);
    var d: f32 = length(u) - radius;
    var w: f32 = px() * 5.2;
    var sun: f32 = travelAmount() * 0.074 * cos(t);
    var shadow: f32 = length(u - vec2f(sun, -0.077) * smoothstep(0.0, 0.154, 0.5 - radius)) - radius;
    var baseColor: vec3f = mix(vec3f(0.082, 0.042, 0.093), vec3f(0.33, 0.13, 0.16), noise2(q * 0.34));
    baseColor *= 0.72 + 0.13 * noise2(q * 13.0) + 0.21 * bell(u.y * 4.0);
    baseColor *= 1.0 - relief * 0.95 * aa(shadow, w + 0.039);
    baseColor += vec3f(0.72, 0.42, 0.18) * relief * 0.63 * bell((d - min(0.064, (0.5 - radius) * 0.57)) * 49.0);
    var v: vec2f = u / radius;
    var z: f32 = sqrt(max(0.0, 1.0 - dot(v, v)));
    var light: f32 = max(0.0, 0.52 * v.y - 0.42 * v.x + 0.73 * z);
    var glaze: f32 = pulse(id.x * 0.34 - id.y * 0.52 + 0.89 * wave);
    var jewel: vec3f = mix(vec3f(0.054, 0.59, 0.58), vec3f(0.93, 0.58, 0.13), glaze);
    jewel *= 0.39 + relief * 0.94 * light;
    jewel += vec3f(0.91, 0.99, 0.87) * relief * (pow(light, 19.0) + 0.37 * bell((length(v) - 0.81) * 16.0));
    return mix(baseColor, jewel, aa(d, w));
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
`}},r=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(a))n.shaders[i]={...t}}n&&r&&(n.help=r);var c="tiles/stippleWaves",p="tiles",v="stippleWaves",h=n;export{h as default,c as effectId,v as effectName,r as help,p as namespace};
