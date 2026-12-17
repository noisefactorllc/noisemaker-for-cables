/* tiles/quarterTurns */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Quarter Turns",func:"quarterTurns",namespace:"tiles",description:"Two arcs join edge midpoints on each Truchet square. Sliding stripes follow the continuous paths around every turn.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"track width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileQuarterTurns",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

quarterTurns().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileQuarterTurns:{glsl:`#version 300 es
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
    vec2 v = 2.73 * p + vec2(0.62 * cos(t), 0.47 * sin(t)) * travelAmount();
    vec2 n = floor(v);
    vec2 q = fract(v);
    if (hash21(ivec2(floor(n))) < 0.5) { q.x = 1.0 - q.x; }
    float over = step(1.0, q.x + q.y);
    vec2 corner = abs(q - vec2(over));
    float dist = length(corner) - 0.5;
    float gap = abs(dist);
    float phi = atan(corner.y, corner.x + 0.000001);
    float order = 1.0 - 2.0 * fract(0.5 * (n.y + n.x)) * 2.0;
    float arc = phi * order;
    float width = 0.11 + 0.083 * shape;
    float rim = gap - width;
    float w = px() * 2.29;
    float gloss = pulse(2.0 * t + 1.67 * v.x + 1.3 * v.y);
    float tide = pulse(16.0 * arc + 3.0 * t);
    float zip = pulse(40.0 * arc - 4.0 * t);
    vec3 floorColor = vec3(0.029, 0.058, 0.119) + vec3(0.13, 0.11, 0.16) * bell(151.0 * (gap - width - 0.036));
    vec3 enamel = mix(vec3(0.018, 0.42, 0.45), vec3(0.039, 0.91, 0.76), tide);
    enamel *= 0.27 + 0.73 * sqrt(max(0.0, 1.0 - dist * dist / (width * width)));
    enamel += vec3(0.98, 0.53, 0.091) * aa(abs(gap - 0.66 * width) - 0.025, w);
    enamel *= 0.56 + 0.26 * zip + 0.21 * gloss;
    enamel += vec3(1.0, 0.93, 0.57) * relief * (0.24 + 0.76 * gloss) * bell(85.0 * (gap - 0.42 * width));
    float filament = smoothstep(0.78, 0.99, pulse(4.0 * arc + 2.0 * t));
    enamel += vec3(0.72, 0.84, 0.38) * filament * aa(gap - 0.026, w);
    floorColor += vec3(0.13, 0.23, 0.29) * bell(41.0 * (gap - 0.28)) * gloss;
    return mix(floorColor, enamel, aa(rim, w));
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
    var v: vec2f = 2.73 * p + vec2f(0.62 * cos(t), 0.47 * sin(t)) * travelAmount();
    var n: vec2f = floor(v);
    var q: vec2f = fract(v);
    if (hash21(vec2i(floor(n))) < 0.5) { q.x = 1.0 - q.x; }
    var over: f32 = step(1.0, q.x + q.y);
    var corner: vec2f = abs(q - vec2f(over));
    var dist: f32 = length(corner) - 0.5;
    var gap: f32 = abs(dist);
    var phi: f32 = atan2(corner.y, corner.x + 0.000001);
    var order: f32 = 1.0 - 2.0 * fract(0.5 * (n.y + n.x)) * 2.0;
    var arc: f32 = phi * order;
    var width: f32 = 0.11 + 0.083 * shape;
    var rim: f32 = gap - width;
    var w: f32 = px() * 2.29;
    var gloss: f32 = pulse(2.0 * t + 1.67 * v.x + 1.3 * v.y);
    var tide: f32 = pulse(16.0 * arc + 3.0 * t);
    var zip: f32 = pulse(40.0 * arc - 4.0 * t);
    var floorColor: vec3f = vec3f(0.029, 0.058, 0.119) + vec3f(0.13, 0.11, 0.16) * bell(151.0 * (gap - width - 0.036));
    var enamel: vec3f = mix(vec3f(0.018, 0.42, 0.45), vec3f(0.039, 0.91, 0.76), tide);
    enamel *= 0.27 + 0.73 * sqrt(max(0.0, 1.0 - dist * dist / (width * width)));
    enamel += vec3f(0.98, 0.53, 0.091) * aa(abs(gap - 0.66 * width) - 0.025, w);
    enamel *= 0.56 + 0.26 * zip + 0.21 * gloss;
    enamel += vec3f(1.0, 0.93, 0.57) * relief * (0.24 + 0.76 * gloss) * bell(85.0 * (gap - 0.42 * width));
    var filament: f32 = smoothstep(0.78, 0.99, pulse(4.0 * arc + 2.0 * t));
    enamel += vec3f(0.72, 0.84, 0.38) * filament * aa(gap - 0.026, w);
    floorColor += vec3f(0.13, 0.23, 0.29) * bell(41.0 * (gap - 0.28)) * gloss;
    return mix(floorColor, enamel, aa(rim, w));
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
`}},a=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(r))n.shaders[i]={...t}}n&&a&&(n.help=a);var c="tiles/quarterTurns",p="tiles",h="quarterTurns",m=n;export{m as default,c as effectId,h as effectName,a as help,p as namespace};
