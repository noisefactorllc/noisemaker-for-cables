/* tiles/chairInflation */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Chair Inflation",func:"chairInflation",namespace:"tiles",description:"Nested L-shaped trominoes turn through successive substitutions. Gutters reveal the larger outline as the smaller pieces contract.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"joint spacing",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileChairInflation",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

chairInflation().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileChairInflation:{glsl:`#version 300 es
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

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float pulse(float a) {
    return 0.5 + 0.5 * cos(a);
}

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

float chairEdge(vec2 p) {
    return min(min(p.x, p.y), min(2.0 - max(p.x, p.y), max(1.0 - p.x, 1.0 - p.y)));
}

vec3 pattern(vec2 p, float t) {
    vec2 uv = p * 0.91 + vec2(cos(t), sin(t)) * 0.71 * travelAmount();
    vec2 q = fract(uv / vec2(3.0, 2.0)) * vec2(3.0, 2.0);
    if (q.x > 2.0 || (q.x > 1.0 && q.y > 1.0)) { q = vec2(3.0, 2.0) - q; }
    float parent = 10.0;
    float hueKey = 0.0;
    float dir = 0.0;
    for (int i = 0; i < 3; i++) {
        parent = min(parent * 2.0, chairEdge(q));
        q *= 2.0;
        dir = 0.0;
        if (q.x > 1.0 && q.y > 1.0 && q.x < 3.0 && q.y < 3.0) {
            q -= vec2(1.0);
            dir = 1.0;
        } else if (q.x > 2.0) {
            q = vec2(4.0 - q.x, q.y);
            dir = 2.0;
        } else if (q.y > 2.0) {
            q = vec2(q.x, 4.0 - q.y);
            dir = 3.0;
        }
        hueKey = 0.52 * hueKey + dir * 0.25;
    }
    float rim = chairEdge(q);
    float wave = pulse(2.0 * t + 9.7 * hueKey);
    float w = 5.9 * px();
    float inset = 0.026 + 0.064 * shape + 0.074 * wave * travelAmount();
    vec3 dye = mix(vec3(0.092, 0.39, 0.43), vec3(0.96, 0.73, 0.41), wave);
    if (dir > 1.4) { dye = mix(vec3(0.68, 0.096, 0.052), vec3(0.99, 0.41, 0.073), wave); }
    dye *= 0.79 + 0.18 * q.y + relief * (0.57 * bell(34.0 * (rim - inset - 0.092)) - 0.5 * bell(41.0 * (rim - inset - 0.036)));
    float gap = min(rim - inset, parent * 1.34 - inset - 0.081);
    vec3 under = vec3(0.039, 0.029, 0.071) + vec3(0.22, 0.092, 0.019) * bell(14.0 * (parent - 0.053)) * wave;
    return mix(under, dye, smoothstep(-w, w, gap));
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

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn pulse(a: f32) -> f32 {
    return 0.5 + 0.5 * cos(a);
}

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn chairEdge(p: vec2f) -> f32 {
    return min(min(p.x, p.y), min(2.0 - max(p.x, p.y), max(1.0 - p.x, 1.0 - p.y)));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var uv: vec2f = p * 0.91 + vec2f(cos(t), sin(t)) * 0.71 * travelAmount();
    var q: vec2f = fract(uv / vec2f(3.0, 2.0)) * vec2f(3.0, 2.0);
    if (q.x > 2.0 || (q.x > 1.0 && q.y > 1.0)) { q = vec2f(3.0, 2.0) - q; }
    var parent: f32 = 10.0;
    var hueKey: f32 = 0.0;
    var dir: f32 = 0.0;
    for (var i: i32 = 0; i < 3; i++) {
        parent = min(parent * 2.0, chairEdge(q));
        q *= 2.0;
        dir = 0.0;
        if (q.x > 1.0 && q.y > 1.0 && q.x < 3.0 && q.y < 3.0) {
            q -= vec2f(1.0);
            dir = 1.0;
        } else if (q.x > 2.0) {
            q = vec2f(4.0 - q.x, q.y);
            dir = 2.0;
        } else if (q.y > 2.0) {
            q = vec2f(q.x, 4.0 - q.y);
            dir = 3.0;
        }
        hueKey = 0.52 * hueKey + dir * 0.25;
    }
    var rim: f32 = chairEdge(q);
    var wave: f32 = pulse(2.0 * t + 9.7 * hueKey);
    var w: f32 = 5.9 * px();
    var inset: f32 = 0.026 + 0.064 * shape + 0.074 * wave * travelAmount();
    var dye: vec3f = mix(vec3f(0.092, 0.39, 0.43), vec3f(0.96, 0.73, 0.41), wave);
    if (dir > 1.4) { dye = mix(vec3f(0.68, 0.096, 0.052), vec3f(0.99, 0.41, 0.073), wave); }
    dye *= 0.79 + 0.18 * q.y + relief * (0.57 * bell(34.0 * (rim - inset - 0.092)) - 0.5 * bell(41.0 * (rim - inset - 0.036)));
    var gap: f32 = min(rim - inset, parent * 1.34 - inset - 0.081);
    var under: vec3f = vec3f(0.039, 0.029, 0.071) + vec3f(0.22, 0.092, 0.019) * bell(14.0 * (parent - 0.053)) * wave;
    return mix(under, dye, smoothstep(-w, w, gap));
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
`}},a=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(r))t.shaders[o]={...n}}t&&a&&(t.help=a);var c="tiles/chairInflation",p="tiles",m="chairInflation",h=t;export{h as default,c as effectId,m as effectName,a as help,p as namespace};
