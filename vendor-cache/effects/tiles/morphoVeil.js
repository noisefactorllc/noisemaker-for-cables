/* tiles/morphoVeil */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Morpho Veil",func:"morphoVeil",namespace:"tiles",description:"Shingled butterfly scales catch a wave of blue light. Deepen the forked tips to open gaps between overlapping rows.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"fork depth",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileMorphoVeil",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

morphoVeil().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileMorphoVeil:{glsl:`#version 300 es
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
    vec2 q = rot(p, -0.21) * vec2(5.8, 3.5);
    q += vec2(0.18 * sin(q.y * 1.8 + 0.84 * travelAmount() * sin(t)) + 0.38 * travelAmount() * cos(t), 0.37 * travelAmount() * sin(t));
    float w = 4.8 * px();
    vec3 col = vec3(0.026, 0.021, 0.08);
    for (int i = 0; i < 2; i++) {
        float row = floor(q.y) + float(i);
        float c = q.x + 0.5 * row;
        vec2 id = vec2(floor(c), row);
        float seed = hash21(ivec2(floor(id)));
        float flutter = sin(1.55 * id.x + 0.61 * row + 3.0 * t + seed);
        vec2 u = vec2(fract(c) - 0.5, q.y - row);
        float edge = 0.43 + 0.11 * seed + 0.12 * travelAmount() * flutter;
        float notch = shape * 0.27 * bell(12.0 * u.x) + 0.053 * pulse(49.0 * u.x + seed);
        float d = max(abs(u.x) - 0.48 + 0.043 * (u.y + edge), notch + 0.79 * u.x * u.x - edge - u.y);
        float ribs = pulse(67.0 * u.x + 4.3 * u.x * u.y + 0.25 * sin(13.0 * u.y));
        float shine = 0.52 + 0.33 * sin(1.21 * id.x - 0.74 * row + seed * 1.8 + 2.3 * u.x + travelAmount() * 2.6 * sin(t * 2.0 + row * 0.49));
        float band = pulse(1.26 * q.x + 0.56 * q.y - 0.67 * travelAmount() * cos(2.0 * t));
        vec3 dye = mix(vec3(0.161, 0.04, 0.244), vec3(0.038, 0.34, 0.89), shine);
        dye = mix(dye, vec3(0.07, 0.89, 0.94), smoothstep(0.55, 0.91, shine) * band);
        dye *= (0.60 + 0.37 * ribs + 0.17 * seed + 0.09 * noise2(q * 43.0)) * (1.0 - 0.72 * relief * smoothstep(0.19, 0.92, u.y));
        dye += vec3(0.6, 0.98, 1.0) * relief * (0.39 * bell((shine - 0.84) * 21.0) * ribs + 0.19 * bell((d + 0.027) * 53.0));
        dye += vec3(0.47, 0.46, 0.96) * relief * 0.22 * bell((d + 0.085) * 43.0) * band;
        col *= 1.0 - relief * 0.95 * bell(d * 7.2);
        dye = mix(dye, vec3(0.026, 0.021, 0.08), smoothstep(0.77, 0.996, u.y));
        col = mix(col, dye, aa(d, w));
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
    var q: vec2f = rot(p, -0.21) * vec2f(5.8, 3.5);
    q += vec2f(0.18 * sin(q.y * 1.8 + 0.84 * travelAmount() * sin(t)) + 0.38 * travelAmount() * cos(t), 0.37 * travelAmount() * sin(t));
    var w: f32 = 4.8 * px();
    var col: vec3f = vec3f(0.026, 0.021, 0.08);
    for (var i: i32 = 0; i < 2; i++) {
        var row: f32 = floor(q.y) + f32(i);
        var c: f32 = q.x + 0.5 * row;
        var id: vec2f = vec2f(floor(c), row);
        var seed: f32 = hash21(vec2i(floor(id)));
        var flutter: f32 = sin(1.55 * id.x + 0.61 * row + 3.0 * t + seed);
        var u: vec2f = vec2f(fract(c) - 0.5, q.y - row);
        var edge: f32 = 0.43 + 0.11 * seed + 0.12 * travelAmount() * flutter;
        var notch: f32 = shape * 0.27 * bell(12.0 * u.x) + 0.053 * pulse(49.0 * u.x + seed);
        var d: f32 = max(abs(u.x) - 0.48 + 0.043 * (u.y + edge), notch + 0.79 * u.x * u.x - edge - u.y);
        var ribs: f32 = pulse(67.0 * u.x + 4.3 * u.x * u.y + 0.25 * sin(13.0 * u.y));
        var shine: f32 = 0.52 + 0.33 * sin(1.21 * id.x - 0.74 * row + seed * 1.8 + 2.3 * u.x + travelAmount() * 2.6 * sin(t * 2.0 + row * 0.49));
        var band: f32 = pulse(1.26 * q.x + 0.56 * q.y - 0.67 * travelAmount() * cos(2.0 * t));
        var dye: vec3f = mix(vec3f(0.161, 0.04, 0.244), vec3f(0.038, 0.34, 0.89), shine);
        dye = mix(dye, vec3f(0.07, 0.89, 0.94), smoothstep(0.55, 0.91, shine) * band);
        dye *= (0.60 + 0.37 * ribs + 0.17 * seed + 0.09 * noise2(q * 43.0)) * (1.0 - 0.72 * relief * smoothstep(0.19, 0.92, u.y));
        dye += vec3f(0.6, 0.98, 1.0) * relief * (0.39 * bell((shine - 0.84) * 21.0) * ribs + 0.19 * bell((d + 0.027) * 53.0));
        dye += vec3f(0.47, 0.46, 0.96) * relief * 0.22 * bell((d + 0.085) * 43.0) * band;
        col *= 1.0 - relief * 0.95 * bell(d * 7.2);
        dye = mix(dye, vec3f(0.026, 0.021, 0.08), smoothstep(0.77, 0.996, u.y));
        col = mix(col, dye, aa(d, w));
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
`}},a=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(r))n.shaders[i]={...t}}n&&a&&(n.help=a);var c="tiles/morphoVeil",p="tiles",h="morphoVeil",d=n;export{d as default,c as effectId,h as effectName,a as help,p as namespace};
