/* tiles/octaveLock */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Octave Lock",func:"octaveLock",namespace:"tiles",description:"Octagons meet on the flats. Smaller brass squares counterturn as aperture blades retract.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"pupil size",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileOctaveLock",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

octaveLock().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileOctaveLock:{glsl:`#version 300 es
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
    vec2 x = p * 1.77;
    vec2 id = floor(x + vec2(0.5));
    vec2 q = x - id;
    vec2 u = abs(q);
    float side = max(u.x, u.y);
    float bevel = 0.70710678 * (u.x + u.y);
    float width = px() * 1.42;
    float d = max(side, bevel) - 0.5;
    float k = pulse(t + 1.47 * id.x + 0.82 * id.y);
    float aperture = 0.07 + 0.134 * shape + 0.168 * travelAmount() * k;
    float r = length(q);
    float a = angleOf(q) + 2.4 * r + travelAmount() * sin(t + k * 2.0);
    float blade = cell(8.0 * a / TAU);
    vec3 blue = mix(vec3(0.023, 0.052, 0.116), vec3(0.18, 0.59, 0.83), 0.5 + blade);
    float groove = abs(blade + 0.36);
    vec3 col = blue * (0.77 + 0.38 * pulse(2.0 * a - t));
    col += vec3(0.71, 0.9, 1.0) * 0.54 * relief * bell(46.0 * groove);
    vec3 vanes = vec3(0.26, 0.74, 0.72) * (0.19 + 0.77 * pulse(6.0 * a + 5.0 * t - r * 38.0)) * smoothstep(0.015, aperture, r);
    col = mix(vanes, col, smoothstep(aperture - 0.016, aperture + 0.015, r));
    col += vec3(1.0, 0.59, 0.147) * (bell((r - aperture) * 128.0) + bell(136.0 * (d + 0.031)));
    col += vec3(0.91, 0.71, 0.41) * bell(171.0 * (r - 0.423)) * pulse(32.0 * a);
    vec2 part = rot(fract(x) - vec2(0.5), -0.78539816);
    vec2 pin = rot(part, -t);
    float key = box2(pin, vec2(0.097 + 0.012 * travelAmount() * sin(2.0 * t)));
    vec3 copper = vec3(0.87, 0.49, 0.19) * (0.74 + relief * pin.x * 2.7);
    copper *= 0.29 + 0.71 * aa(key, width);
    copper += vec3(0.51, 0.49, 0.27) * bell(166.0 * key);
    col = mix(col, copper, step(0.0, d));
    return col * (1.0 - 0.92 * aa(abs(d) - 0.006, width));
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
    var x: vec2f = p * 1.77;
    var id: vec2f = floor(x + vec2f(0.5));
    var q: vec2f = x - id;
    var u: vec2f = abs(q);
    var side: f32 = max(u.x, u.y);
    var bevel: f32 = 0.70710678 * (u.x + u.y);
    var width: f32 = px() * 1.42;
    var d: f32 = max(side, bevel) - 0.5;
    var k: f32 = pulse(t + 1.47 * id.x + 0.82 * id.y);
    var aperture: f32 = 0.07 + 0.134 * shape + 0.168 * travelAmount() * k;
    var r: f32 = length(q);
    var a: f32 = angleOf(q) + 2.4 * r + travelAmount() * sin(t + k * 2.0);
    var blade: f32 = cell(8.0 * a / TAU);
    var blue: vec3f = mix(vec3f(0.023, 0.052, 0.116), vec3f(0.18, 0.59, 0.83), 0.5 + blade);
    var groove: f32 = abs(blade + 0.36);
    var col: vec3f = blue * (0.77 + 0.38 * pulse(2.0 * a - t));
    col += vec3f(0.71, 0.9, 1.0) * 0.54 * relief * bell(46.0 * groove);
    var vanes: vec3f = vec3f(0.26, 0.74, 0.72) * (0.19 + 0.77 * pulse(6.0 * a + 5.0 * t - r * 38.0)) * smoothstep(0.015, aperture, r);
    col = mix(vanes, col, smoothstep(aperture - 0.016, aperture + 0.015, r));
    col += vec3f(1.0, 0.59, 0.147) * (bell((r - aperture) * 128.0) + bell(136.0 * (d + 0.031)));
    col += vec3f(0.91, 0.71, 0.41) * bell(171.0 * (r - 0.423)) * pulse(32.0 * a);
    var part: vec2f = rot(fract(x) - vec2f(0.5), -0.78539816);
    var pin: vec2f = rot(part, -t);
    var key: f32 = box2(pin, vec2f(0.097 + 0.012 * travelAmount() * sin(2.0 * t)));
    var copper: vec3f = vec3f(0.87, 0.49, 0.19) * (0.74 + relief * pin.x * 2.7);
    copper *= 0.29 + 0.71 * aa(key, width);
    copper += vec3f(0.51, 0.49, 0.27) * bell(166.0 * key);
    col = mix(col, copper, step(0.0, d));
    return col * (1.0 - 0.92 * aa(abs(d) - 0.006, width));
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
`}},i=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(r))n.shaders[a]={...t}}n&&i&&(n.help=i);var u="tiles/octaveLock",p="tiles",v="octaveLock",m=n;export{m as default,u as effectId,v as effectName,i as help,p as namespace};
