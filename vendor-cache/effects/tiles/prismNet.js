/* tiles/prismNet */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Prism Net",func:"prismNet",namespace:"tiles",description:"A triangular mesh buckles into adjacent facets. Shared vertices carry the same height across every edge.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"facet skew",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePrismNet",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

prismNet().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tilePrismNet:{glsl:`#version 300 es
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

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

float triHeight(vec2 i, float t) {
    return mix(0.5 + 0.43 * sin(1.49 * i.x + 1.85 * i.y - 2.0 * t), hash21(ivec2(floor(i))), 0.08 + 0.54 * shape);
}

vec3 pattern(vec2 p, float t) {
    vec2 v = p * 3.11;
    vec2 grid = vec2(v.x - 0.577350269 * v.y, v.y * 1.15470054);
    grid += 0.263 * travelAmount() * vec2(sin(v.y * 2.08 + t), cos(v.x * 2.11 - t));
    vec2 n = floor(grid);
    vec2 q = fract(grid);
    float flip = step(1.0, q.x + q.y);
    q = abs(q - vec2(flip));
    vec2 a = n + vec2(flip);
    vec2 b = n + vec2(1.0 - flip, flip);
    vec2 c = n + vec2(flip, 1.0 - flip);
    vec3 height = vec3(triHeight(a, t), triHeight(b, t), triHeight(c, t));
    float z = dot(vec3(1.0 - q.x - q.y, q.x, q.y), height);
    vec2 slope = (height.yz - vec2(height.x)) * (1.0 - 2.0 * flip) * (0.32 + 2.6 * relief);
    vec3 normal = normalize(vec3(-slope.x, 0.577350269 * slope.x - 1.15470054 * slope.y, 1.0));
    vec3 sun = normalize(vec3(cos(t), sin(t), 0.77));
    float lambert = max(0.0, dot(normal, sun));
    float spec = pow(max(0.0, dot(normal, normalize(sun + vec3(0.0, 0.0, 1.0)))), 23.0);
    vec3 dye = mix(vec3(0.139, 0.079, 0.39), vec3(1.0, 0.33, 0.084), z);
    float edge = min(1.0 - q.x - q.y, min(q.x, q.y));
    float fresnel = 1.0 - normal.z;
    dye = mix(dye, vec3(0.49, 0.51, 0.97), fresnel * fresnel);
    float contour = bell(25.0 * cell(z * 3.0 - t / TAU));
    dye += vec3(0.37, 0.26, 0.49) * contour * relief;
    return dye * (0.46 + 0.79 * lambert) + vec3(0.97, 0.73, 0.61) * (0.94 * spec + 0.197 * bell(67.0 * edge));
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

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn triHeight(i: vec2f, t: f32) -> f32 {
    return mix(0.5 + 0.43 * sin(1.49 * i.x + 1.85 * i.y - 2.0 * t), hash21(vec2i(floor(i))), 0.08 + 0.54 * shape);
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var v: vec2f = p * 3.11;
    var grid: vec2f = vec2f(v.x - 0.577350269 * v.y, v.y * 1.15470054);
    grid += 0.263 * travelAmount() * vec2f(sin(v.y * 2.08 + t), cos(v.x * 2.11 - t));
    var n: vec2f = floor(grid);
    var q: vec2f = fract(grid);
    var flip: f32 = step(1.0, q.x + q.y);
    q = abs(q - vec2f(flip));
    var a: vec2f = n + vec2f(flip);
    var b: vec2f = n + vec2f(1.0 - flip, flip);
    var c: vec2f = n + vec2f(flip, 1.0 - flip);
    var height: vec3f = vec3f(triHeight(a, t), triHeight(b, t), triHeight(c, t));
    var z: f32 = dot(vec3f(1.0 - q.x - q.y, q.x, q.y), height);
    var slope: vec2f = (height.yz - vec2f(height.x)) * (1.0 - 2.0 * flip) * (0.32 + 2.6 * relief);
    var normal: vec3f = normalize(vec3f(-slope.x, 0.577350269 * slope.x - 1.15470054 * slope.y, 1.0));
    var sun: vec3f = normalize(vec3f(cos(t), sin(t), 0.77));
    var lambert: f32 = max(0.0, dot(normal, sun));
    var spec: f32 = pow(max(0.0, dot(normal, normalize(sun + vec3f(0.0, 0.0, 1.0)))), 23.0);
    var dye: vec3f = mix(vec3f(0.139, 0.079, 0.39), vec3f(1.0, 0.33, 0.084), z);
    var edge: f32 = min(1.0 - q.x - q.y, min(q.x, q.y));
    var fresnel: f32 = 1.0 - normal.z;
    dye = mix(dye, vec3f(0.49, 0.51, 0.97), fresnel * fresnel);
    var contour: f32 = bell(25.0 * cell(z * 3.0 - t / TAU));
    dye += vec3f(0.37, 0.26, 0.49) * contour * relief;
    return dye * (0.46 + 0.79 * lambert) + vec3f(0.97, 0.73, 0.61) * (0.94 * spec + 0.197 * bell(67.0 * edge));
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
`}},a=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[o,t]of Object.entries(r))n.shaders[o]={...t}}n&&a&&(n.help=a);var u="tiles/prismNet",p="tiles",v="prismNet",m=n;export{m as default,u as effectId,v as effectName,a as help,p as namespace};
