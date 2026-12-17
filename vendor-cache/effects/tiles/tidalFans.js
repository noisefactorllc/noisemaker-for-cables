/* tiles/tidalFans */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Tidal Fans",func:"tidalFans",namespace:"tiles",description:"Rows of ink waves rise through one another. Nested gold and pearl crests travel from the heart of each wave to its rim.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"wave height",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileTidalFans",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

tidalFans().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileTidalFans:{glsl:`#version 300 es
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

float cell(float x) {
    return fract(x + 0.5) - 0.5;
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
    vec2 g = p * 1.021;
    float w = px() * 1.021;
    float pitch = 0.303 + shape * 0.147;
    float y = g.y + 0.092 * travelAmount() * sin(TAU * g.x + 2.0 * t);
    float row = floor((y - 0.588) / pitch) + 1.0;
    vec3 ink = vec3(0.024, 0.099, 0.197);
    vec3 cream = vec3(0.968, 0.882, 0.68);
    vec3 col = ink;
    for (int i = 0; i < 3; i++) {
        float j = row + 2.0 - float(i);
        float k = floor(g.x - 0.5 * j + 0.5);
        float rhythm = 2.0 * t + j * PI * 0.5 + k * PI;
        vec2 q = vec2(cell(g.x - 0.5 * j), y - j * pitch);
        float r = length(q * vec2(1.0, 0.857));
        float d = r - 0.497;
        float ripple = cell(r * 11.0 - 0.394 * travelAmount() * sin(rhythm - r * 12.0)) / 11.0;
        vec3 wave = mix(ink, vec3(0.089, 0.486, 0.532), pulse(j * PI + 7.6 * r));
        wave = mix(wave, cream, aa(abs(ripple) - 0.012, w));
        wave = mix(wave, vec3(0.991, 0.497, 0.137), aa(abs(d + 0.068) - 0.014, w));
        float fluting = abs(r * sin(8.0 * angleOf(q) + 1.41 * travelAmount() * sin(rhythm)));
        wave += cream * 0.441 * aa(fluting - 0.039, w * 6.31) * aa(r - 0.387, w);
        wave = mix(wave, ink, aa(d + 0.409, w));
        wave = mix(wave, cream, aa(r - 0.037 - 0.012 * travelAmount() * sin(rhythm), w));
        wave = mix(wave, cream, aa(abs(d) - 0.022, w));
        wave *= 1.0 - relief * 0.47 * bell(65.0 * (ripple + 0.021));
        wave += relief * cream * 0.48 * bell(56.0 * (d + 0.014)) * pulse(9.0 * q.x + rhythm);
        col *= 1.0 - relief * 0.77 * bell(29.0 * d);
        col = mix(col, wave, aa(d, w));
    }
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

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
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
    var g: vec2f = p * 1.021;
    var w: f32 = px() * 1.021;
    var pitch: f32 = 0.303 + shape * 0.147;
    var y: f32 = g.y + 0.092 * travelAmount() * sin(TAU * g.x + 2.0 * t);
    var row: f32 = floor((y - 0.588) / pitch) + 1.0;
    var ink: vec3f = vec3f(0.024, 0.099, 0.197);
    var cream: vec3f = vec3f(0.968, 0.882, 0.68);
    var col: vec3f = ink;
    for (var i: i32 = 0; i < 3; i++) {
        var j: f32 = row + 2.0 - f32(i);
        var k: f32 = floor(g.x - 0.5 * j + 0.5);
        var rhythm: f32 = 2.0 * t + j * PI * 0.5 + k * PI;
        var q: vec2f = vec2f(cell(g.x - 0.5 * j), y - j * pitch);
        var r: f32 = length(q * vec2f(1.0, 0.857));
        var d: f32 = r - 0.497;
        var ripple: f32 = cell(r * 11.0 - 0.394 * travelAmount() * sin(rhythm - r * 12.0)) / 11.0;
        var wave: vec3f = mix(ink, vec3f(0.089, 0.486, 0.532), pulse(j * PI + 7.6 * r));
        wave = mix(wave, cream, aa(abs(ripple) - 0.012, w));
        wave = mix(wave, vec3f(0.991, 0.497, 0.137), aa(abs(d + 0.068) - 0.014, w));
        var fluting: f32 = abs(r * sin(8.0 * angleOf(q) + 1.41 * travelAmount() * sin(rhythm)));
        wave += cream * 0.441 * aa(fluting - 0.039, w * 6.31) * aa(r - 0.387, w);
        wave = mix(wave, ink, aa(d + 0.409, w));
        wave = mix(wave, cream, aa(r - 0.037 - 0.012 * travelAmount() * sin(rhythm), w));
        wave = mix(wave, cream, aa(abs(d) - 0.022, w));
        wave *= 1.0 - relief * 0.47 * bell(65.0 * (ripple + 0.021));
        wave += relief * cream * 0.48 * bell(56.0 * (d + 0.014)) * pulse(9.0 * q.x + rhythm);
        col *= 1.0 - relief * 0.77 * bell(29.0 * d);
        col = mix(col, wave, aa(d, w));
    }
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
`}},r=null;if(n&&Object.keys(i).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(i))n.shaders[a]={...t}}n&&r&&(n.help=r);var c="tiles/tidalFans",p="tiles",m="tidalFans",h=n;export{h as default,c as effectId,m as effectName,r as help,p as namespace};
