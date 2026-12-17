/* tiles/chevronFolds */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Chevron Folds",func:"chevronFolds",namespace:"tiles",description:"Translation turns a folded edge into a field of chevrons. Paper flaps rise and fall to reveal another layer of color.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"fold pitch",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileChevronFolds",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

chevronFolds().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileChevronFolds:{glsl:`#version 300 es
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
    vec2 q = p * vec2(3.1, 2.48);
    float wave = 0.42 * travelAmount() * cos(t + 0.74 * q.x);
    q.x += 0.21 * travelAmount() * sin(t + 0.38 * q.y);
    q.y += wave;
    float slope = 0.12 + 0.57 * shape;
    float row = floor(q.y + slope * abs(cell(q.x)));
    float xx = cell(q.x);
    float yy = q.y - row;
    vec2 id = vec2(floor(q.x + 0.5), row);
    float beat = pulse(3.0 * t + id.y * 2.1 + id.x * 0.79);
    float eave = yy + slope * abs(xx);
    float fold = yy + 0.74 * slope * abs(xx) - 0.65 + 0.319 * beat * travelAmount();
    float d = min(0.5 - abs(xx), min(eave, 1.0 - eave));
    vec3 dye = mix(vec3(0.028, 0.189, 0.201), vec3(0.11, 0.61, 0.64), hash21(ivec2(floor(id))));
    vec3 paper = mix(vec3(0.81, 0.33, 0.18), vec3(1.0, 0.84, 0.46), hash21(ivec2(floor(id + vec2(29.0)))));
    vec3 roof = paper * (0.72 + 0.31 * sign(xx) * sin(t) + 0.15 * beat);
    dye *= 1.0 - 0.97 * relief * bell(6.9 * (fold + 0.06));
    vec3 col = mix(dye, roof, smoothstep(-0.012, 0.01, fold));
    float windowD = abs(yy + slope * abs(xx) - 0.23) - 0.041;
    col = mix(col, vec3(1.0, 0.81, 0.34) * (0.13 + 0.91 * beat), aa(windowD, px() * 3.0));
    col += relief * vec3(0.51, 0.39, 0.27) * (bell(87.0 * windowD) + 0.51 * bell(62.0 * fold) + 0.36 * bell(44.0 * xx));
    return col * (1.0 - 0.92 * aa(d - 0.01, px() * 2.1));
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
    var q: vec2f = p * vec2f(3.1, 2.48);
    var wave: f32 = 0.42 * travelAmount() * cos(t + 0.74 * q.x);
    q.x += 0.21 * travelAmount() * sin(t + 0.38 * q.y);
    q.y += wave;
    var slope: f32 = 0.12 + 0.57 * shape;
    var row: f32 = floor(q.y + slope * abs(cell(q.x)));
    var xx: f32 = cell(q.x);
    var yy: f32 = q.y - row;
    var id: vec2f = vec2f(floor(q.x + 0.5), row);
    var beat: f32 = pulse(3.0 * t + id.y * 2.1 + id.x * 0.79);
    var eave: f32 = yy + slope * abs(xx);
    var fold: f32 = yy + 0.74 * slope * abs(xx) - 0.65 + 0.319 * beat * travelAmount();
    var d: f32 = min(0.5 - abs(xx), min(eave, 1.0 - eave));
    var dye: vec3f = mix(vec3f(0.028, 0.189, 0.201), vec3f(0.11, 0.61, 0.64), hash21(vec2i(floor(id))));
    var paper: vec3f = mix(vec3f(0.81, 0.33, 0.18), vec3f(1.0, 0.84, 0.46), hash21(vec2i(floor(id + vec2f(29.0)))));
    var roof: vec3f = paper * (0.72 + 0.31 * sign(xx) * sin(t) + 0.15 * beat);
    dye *= 1.0 - 0.97 * relief * bell(6.9 * (fold + 0.06));
    var col: vec3f = mix(dye, roof, smoothstep(-0.012, 0.01, fold));
    var windowD: f32 = abs(yy + slope * abs(xx) - 0.23) - 0.041;
    col = mix(col, vec3f(1.0, 0.81, 0.34) * (0.13 + 0.91 * beat), aa(windowD, px() * 3.0));
    col += relief * vec3f(0.51, 0.39, 0.27) * (bell(87.0 * windowD) + 0.51 * bell(62.0 * fold) + 0.36 * bell(44.0 * xx));
    return col * (1.0 - 0.92 * aa(d - 0.01, px() * 2.1));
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
`}},r=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(a))n.shaders[i]={...t}}n&&r&&(n.help=r);var c="tiles/chevronFolds",p="tiles",d="chevronFolds",h=n;export{h as default,c as effectId,d as effectName,r as help,p as namespace};
