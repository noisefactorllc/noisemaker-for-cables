/* tiles/crossStitch */
var o=class{constructor(e={}){this.state={},this.uniforms={};let t=e&&typeof e=="object"?e:{};t.name&&(this.name=t.name),t.namespace&&(this.namespace=t.namespace),t.func&&(this.func=t.func),t.description&&(this.description=t.description),t.tags&&(this.tags=t.tags),t.globals&&(this.globals=t.globals),t.passes&&(this.passes=t.passes),t.textures&&(this.textures=t.textures),t.textures3d&&(this.textures3d=t.textures3d),t.shaders&&(this.shaders=t.shaders),t.externalTexture&&(this.externalTexture=t.externalTexture),t.externalMesh&&(this.externalMesh=t.externalMesh),t.builtinMeshes&&(this.builtinMeshes=t.builtinMeshes),t.outputTex&&(this.outputTex=t.outputTex),t.outputTex3d&&(this.outputTex3d=t.outputTex3d),t.outputGeo&&(this.outputGeo=t.outputGeo),t.outputXyz&&(this.outputXyz=t.outputXyz),t.outputVel&&(this.outputVel=t.outputVel),t.outputRgba&&(this.outputRgba=t.outputRgba),t.cooperatingGroups&&(this.cooperatingGroups=t.cooperatingGroups),t.uniformLayout&&(this.uniformLayout=t.uniformLayout),t.uniformLayouts&&(this.uniformLayouts=t.uniformLayouts),t.paramAliases&&(this.paramAliases=t.paramAliases),t.openCategories&&(this.openCategories=t.openCategories),t.defaultProgram&&(this.defaultProgram=t.defaultProgram),t.hidden&&(this.hidden=!0),t.deprecatedBy&&(this.deprecatedBy=t.deprecatedBy),t.tiling!==void 0&&(this.tiling=t.tiling),t.tilingReason!==void 0&&(this.tilingReason=t.tilingReason),t.samplingRadius!==void 0&&(this.samplingRadius=t.samplingRadius),t.loopLevel!==void 0&&(this.loopLevel=t.loopLevel),typeof t.starter=="boolean"&&Object.defineProperty(this,"starter",{value:t.starter,writable:!0,configurable:!0,enumerable:!1}),t.onInit&&(this._configOnInit=t.onInit),t.onUpdate&&(this._configOnUpdate=t.onUpdate),t.onDestroy&&(this._configOnDestroy=t.onDestroy),t.asyncInit&&(this._configAsyncInit=t.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(e){return this._configOnUpdate?this._configOnUpdate.call(this,e):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(e){return this._configAsyncInit?this._configAsyncInit.call(this,e):Promise.resolve()}};var n=new o({name:"Cross Stitch",func:"crossStitch",namespace:"tiles",description:"Diagonal strands trade places on a square lattice. Twisted fibers catch light above the underpass.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"band width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileCrossStitch",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

crossStitch().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileCrossStitch:{glsl:`#version 300 es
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
    vec2 warpGrid = rot(p, 0.785398163) * 3.41;
    vec2 st = warpGrid + vec2(2.0, -2.0) * (t / TAU);
    st += 0.49 * travelAmount() * vec2(sin(0.81 * warpGrid.y + 2.0 * t), cos(0.92 * warpGrid.x - t));
    vec2 q = wrap2(st);
    float width = 0.162 + 0.19 * shape;
    float w = 3.13 * px();
    float high = step(0.0, cos(PI * (floor(st.x + 0.5) + floor(st.y + 0.5))));
    float roll = 1.41 * travelAmount() * cos(2.0 * t);
    vec2 yarn = q + 0.031 * sin(TAU * st.yx + vec2(roll, -roll));
    vec2 d = abs(yarn) - vec2(width);
    vec2 h = sqrt(max(vec2(0.0), vec2(1.0) - yarn * yarn / (width * width)));
    vec2 thread = cos(31.0 * yarn / width + 3.0 * sin(TAU * st.yx) + vec2(4.0, -4.0) * t);
    vec2 lighting = vec2(0.156) + h * 0.78 + thread * (0.136 - 0.095 * smoothstep(0.005, 0.015, px()));
    vec3 warp = vec3(0.97, 0.39, 0.047) * lighting.x;
    vec3 weft = vec3(0.15, 0.89, 0.83) * lighting.y;
    warp += vec3(0.46, 0.42, 0.26) * bell(48.0 * (abs(yarn.x) - width * 0.71));
    weft += vec3(0.31, 0.39, 0.46) * bell(48.0 * (abs(yarn.y) - width * 0.71));
    float castX = 1.0 - relief * 0.89 * aa(abs(yarn.x + 0.064) - width - 0.032, 0.105);
    float castY = 1.0 - relief * 0.89 * aa(abs(yarn.y - 0.064) - width - 0.032, 0.105);
    vec3 dark = vec3(0.014, 0.018, 0.038);
    vec3 a = mix(mix(dark, warp * castY, aa(d.x, w)), weft, aa(d.y, w));
    vec3 b = mix(mix(dark, weft * castX, aa(d.y, w)), warp, aa(d.x, w));
    return mix(a, b, high);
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
    var warpGrid: vec2f = rot(p, 0.785398163) * 3.41;
    var st: vec2f = warpGrid + vec2f(2.0, -2.0) * (t / TAU);
    st += 0.49 * travelAmount() * vec2f(sin(0.81 * warpGrid.y + 2.0 * t), cos(0.92 * warpGrid.x - t));
    var q: vec2f = wrap2(st);
    var width: f32 = 0.162 + 0.19 * shape;
    var w: f32 = 3.13 * px();
    var high: f32 = step(0.0, cos(PI * (floor(st.x + 0.5) + floor(st.y + 0.5))));
    var roll: f32 = 1.41 * travelAmount() * cos(2.0 * t);
    var yarn: vec2f = q + 0.031 * sin(TAU * st.yx + vec2f(roll, -roll));
    var d: vec2f = abs(yarn) - vec2f(width);
    var h: vec2f = sqrt(max(vec2f(0.0), vec2f(1.0) - yarn * yarn / (width * width)));
    var thread: vec2f = cos(31.0 * yarn / width + 3.0 * sin(TAU * st.yx) + vec2f(4.0, -4.0) * t);
    var lighting: vec2f = vec2f(0.156) + h * 0.78 + thread * (0.136 - 0.095 * smoothstep(0.005, 0.015, px()));
    var warp: vec3f = vec3f(0.97, 0.39, 0.047) * lighting.x;
    var weft: vec3f = vec3f(0.15, 0.89, 0.83) * lighting.y;
    warp += vec3f(0.46, 0.42, 0.26) * bell(48.0 * (abs(yarn.x) - width * 0.71));
    weft += vec3f(0.31, 0.39, 0.46) * bell(48.0 * (abs(yarn.y) - width * 0.71));
    var castX: f32 = 1.0 - relief * 0.89 * aa(abs(yarn.x + 0.064) - width - 0.032, 0.105);
    var castY: f32 = 1.0 - relief * 0.89 * aa(abs(yarn.y - 0.064) - width - 0.032, 0.105);
    var dark: vec3f = vec3f(0.014, 0.018, 0.038);
    var a: vec3f = mix(mix(dark, warp * castY, aa(d.x, w)), weft, aa(d.y, w));
    var b: vec3f = mix(mix(dark, weft * castX, aa(d.y, w)), warp, aa(d.x, w));
    return mix(a, b, high);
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
`}},r=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[i,e]of Object.entries(a))n.shaders[i]={...e}}n&&r&&(n.help=r);var u="tiles/crossStitch",p="tiles",h="crossStitch",d=n;export{d as default,u as effectId,h as effectName,r as help,p as namespace};
