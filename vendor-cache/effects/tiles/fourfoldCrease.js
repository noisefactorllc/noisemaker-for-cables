/* tiles/fourfoldCrease */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Fourfold Crease",func:"fourfoldCrease",namespace:"tiles",description:"Every paper corner folds back into a neighbouring kite. Alternating pleats open in opposite directions around the square lattice.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"pleat angle",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileFourfoldCrease",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

fourfoldCrease().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileFourfoldCrease:{glsl:`#version 300 es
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

float bell(float x) {
    return 1.0 / (1.0 + x * x);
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
    vec2 g = rot(p * 1.122, 0.246);
    float w = px() * 1.122;
    float amp = 0.037 + 0.081 * shape;
    float hinge = amp + 0.041 * travelAmount() * sin(2.0 * t);
    vec2 u = g + hinge * vec2(sin(TAU * g.y), -sin(TAU * g.x));
    vec2 q = wrap2(u);
    vec2 id = floor(u + vec2(0.5));
    float alt = 2.0 * fract((id.x + id.y) * 0.5);
    vec2 v = vec2(q.x, q.y * (1.0 - 2.0 * alt));
    float turn = floor(angleOf(v) * 4.0 / TAU + 0.5);
    vec2 f = rot(v, -turn * PI * 0.5);
    float gap = 0.7071 * (f.x - abs(f.y));
    float seam = min(gap, 0.5 - f.x);
    float unfold = t - dot(id, vec2(1.279, 0.941)) + turn * PI * 0.5;
    float ratio = (0.54 * sin(2.0 * t + PI * alt + 1.31) + 0.34 * cos(unfold)) * travelAmount();
    float crease = f.y - ratio * f.x;
    float lip = 0.287 - f.x + 0.401 * f.y + 0.102 * travelAmount() * cos(unfold - 4.31 * f.y);
    vec3 lime = vec3(0.969, 0.854, 0.463);
    vec3 orange = vec3(0.889, 0.269, 0.139);
    vec3 iris = vec3(0.147, 0.201, 0.457);
    vec3 jade = vec3(0.076, 0.578, 0.573);
    float odd = 2.0 * fract(turn * 0.5);
    vec3 col = mix(mix(lime, orange, odd), mix(jade, iris, odd), alt);
    col *= 0.741 + 0.259 * aa(crease, w);
    vec3 flap = mix(orange, lime, alt);
    flap = mix(flap, mix(iris, jade, alt), odd);
    col = mix(col, flap * 0.914, aa(lip, w));
    float shade = min(abs(crease), abs(lip));
    col += vec3(0.077, 0.092, 0.107) * bell(79.7 * (seam - 0.023));
    col *= 1.0 - relief * (0.67 * bell(22.4 * seam) + 0.41 * bell(34.1 * shade));
    col += vec3(1.0, 0.934, 0.788) * relief * (0.43 * bell(124.1 * (lip + 0.012)) + 0.441 * bell(103.1 * (crease - 0.009)));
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

fn wrap2(p: vec2f) -> vec2f {
    return fract(p + vec2f(0.5)) - vec2f(0.5);
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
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
    var g: vec2f = rot(p * 1.122, 0.246);
    var w: f32 = px() * 1.122;
    var amp: f32 = 0.037 + 0.081 * shape;
    var hinge: f32 = amp + 0.041 * travelAmount() * sin(2.0 * t);
    var u: vec2f = g + hinge * vec2f(sin(TAU * g.y), -sin(TAU * g.x));
    var q: vec2f = wrap2(u);
    var id: vec2f = floor(u + vec2f(0.5));
    var alt: f32 = 2.0 * fract((id.x + id.y) * 0.5);
    var v: vec2f = vec2f(q.x, q.y * (1.0 - 2.0 * alt));
    var turn: f32 = floor(angleOf(v) * 4.0 / TAU + 0.5);
    var f: vec2f = rot(v, -turn * PI * 0.5);
    var gap: f32 = 0.7071 * (f.x - abs(f.y));
    var seam: f32 = min(gap, 0.5 - f.x);
    var unfold: f32 = t - dot(id, vec2f(1.279, 0.941)) + turn * PI * 0.5;
    var ratio: f32 = (0.54 * sin(2.0 * t + PI * alt + 1.31) + 0.34 * cos(unfold)) * travelAmount();
    var crease: f32 = f.y - ratio * f.x;
    var lip: f32 = 0.287 - f.x + 0.401 * f.y + 0.102 * travelAmount() * cos(unfold - 4.31 * f.y);
    var lime: vec3f = vec3f(0.969, 0.854, 0.463);
    var orange: vec3f = vec3f(0.889, 0.269, 0.139);
    var iris: vec3f = vec3f(0.147, 0.201, 0.457);
    var jade: vec3f = vec3f(0.076, 0.578, 0.573);
    var odd: f32 = 2.0 * fract(turn * 0.5);
    var col: vec3f = mix(mix(lime, orange, odd), mix(jade, iris, odd), alt);
    col *= 0.741 + 0.259 * aa(crease, w);
    var flap: vec3f = mix(orange, lime, alt);
    flap = mix(flap, mix(iris, jade, alt), odd);
    col = mix(col, flap * 0.914, aa(lip, w));
    var shade: f32 = min(abs(crease), abs(lip));
    col += vec3f(0.077, 0.092, 0.107) * bell(79.7 * (seam - 0.023));
    col *= 1.0 - relief * (0.67 * bell(22.4 * seam) + 0.41 * bell(34.1 * shade));
    col += vec3f(1.0, 0.934, 0.788) * relief * (0.43 * bell(124.1 * (lip + 0.012)) + 0.441 * bell(103.1 * (crease - 0.009)));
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
`}},r=null;if(n&&Object.keys(i).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(i))n.shaders[a]={...t}}n&&r&&(n.help=r);var u="tiles/fourfoldCrease",p="tiles",d="fourfoldCrease",m=n;export{m as default,u as effectId,d as effectName,r as help,p as namespace};
