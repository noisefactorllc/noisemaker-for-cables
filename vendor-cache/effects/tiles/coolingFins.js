/* tiles/coolingFins */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Cooling Fins",func:"coolingFins",namespace:"tiles",description:"Copper louvers tilt in staggered waves over a dark radiator. Adjust the gap between the fins.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"vent opening",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileCoolingFins",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

coolingFins().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileCoolingFins:{glsl:`#version 300 es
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
    vec2 q = rot(p, -0.29) * vec2(1.75, 1.46) + travelAmount() * vec2(0.133 * sin(t), 0.096 * cos(t));
    vec2 id = floor(q);
    float odd = fract(0.5 * (id.x + id.y)) * 2.0;
    vec2 v = mix(fract(q), fract(q).yx, odd) - vec2(0.5);
    float w = px() * 1.61;
    float border = box2(v, vec2(0.459)) - 0.009;
    float wave = sin(id.x * 1.3 + id.y * 2.11 + 2.0 * t + v.y * 3.7);
    float gap = 0.205 + 0.37 * shape + travelAmount() * 0.201 * wave;
    float strip = fract(v.y * 7.0 + 0.5 - 0.137 * travelAmount() * wave);
    float z = (strip - gap) / (1.0 - gap);
    vec3 copper = mix(vec3(0.81, 0.36, 0.15), vec3(0.14, 0.49, 0.45), noise2(q * 2.41));
    copper *= 0.55 + 0.33 * noise2(q * 67.0) + 0.21 * sin(v.x * 6.1);
    vec3 blade = copper * (0.49 + 0.54 * z + 0.26 * travelAmount() * wave);
    blade *= 1.0 - relief * 0.79 * bell((z - 0.08) * 5.1);
    blade += vec3(1.0, 0.89, 0.68) * relief * bell((z - 0.81) * 7.2) * (0.62 + 0.28 * sin(v.x * 7.0));
    vec3 hole = vec3(0.019, 0.031, 0.042) + copper * 0.21 * pulse(v.x * 147.0);
    hole += vec3(0.09, 0.44, 0.46) * gap * bell((v.x + 0.21 * wave) * 7.4);
    float aperture = aa(max(gap - strip, strip - 1.0), w * 7.0);
    vec3 col = mix(hole, blade, aperture);
    col *= 1.0 - relief * bell(border * 15.0);
    vec3 frame = copper + vec3(0.86, 0.73, 0.48) * relief * bell((border - 0.015) * 127.0);
    frame *= 1.0 - relief * 0.79 * bell((border - 0.038) * 116.0);
    return mix(col, frame, aa(-border, w));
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
    var q: vec2f = rot(p, -0.29) * vec2f(1.75, 1.46) + travelAmount() * vec2f(0.133 * sin(t), 0.096 * cos(t));
    var id: vec2f = floor(q);
    var odd: f32 = fract(0.5 * (id.x + id.y)) * 2.0;
    var v: vec2f = mix(fract(q), fract(q).yx, odd) - vec2f(0.5);
    var w: f32 = px() * 1.61;
    var border: f32 = box2(v, vec2f(0.459)) - 0.009;
    var wave: f32 = sin(id.x * 1.3 + id.y * 2.11 + 2.0 * t + v.y * 3.7);
    var gap: f32 = 0.205 + 0.37 * shape + travelAmount() * 0.201 * wave;
    var strip: f32 = fract(v.y * 7.0 + 0.5 - 0.137 * travelAmount() * wave);
    var z: f32 = (strip - gap) / (1.0 - gap);
    var copper: vec3f = mix(vec3f(0.81, 0.36, 0.15), vec3f(0.14, 0.49, 0.45), noise2(q * 2.41));
    copper *= 0.55 + 0.33 * noise2(q * 67.0) + 0.21 * sin(v.x * 6.1);
    var blade: vec3f = copper * (0.49 + 0.54 * z + 0.26 * travelAmount() * wave);
    blade *= 1.0 - relief * 0.79 * bell((z - 0.08) * 5.1);
    blade += vec3f(1.0, 0.89, 0.68) * relief * bell((z - 0.81) * 7.2) * (0.62 + 0.28 * sin(v.x * 7.0));
    var hole: vec3f = vec3f(0.019, 0.031, 0.042) + copper * 0.21 * pulse(v.x * 147.0);
    hole += vec3f(0.09, 0.44, 0.46) * gap * bell((v.x + 0.21 * wave) * 7.4);
    var aperture: f32 = aa(max(gap - strip, strip - 1.0), w * 7.0);
    var col: vec3f = mix(hole, blade, aperture);
    col *= 1.0 - relief * bell(border * 15.0);
    var frame: vec3f = copper + vec3f(0.86, 0.73, 0.48) * relief * bell((border - 0.015) * 127.0);
    frame *= 1.0 - relief * 0.79 * bell((border - 0.038) * 116.0);
    return mix(col, frame, aa(-border, w));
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
`}},a=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&a&&(t.help=a);var c="tiles/coolingFins",p="tiles",v="coolingFins",m=t;export{m as default,c as effectId,v as effectName,a as help,p as namespace};
