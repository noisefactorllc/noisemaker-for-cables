/* tiles/triadicRift */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Triadic Rift",func:"triadicRift",namespace:"tiles",description:"Alternating triangular subdivisions open into nested facets. Light races across the ridges at different scales.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"fault width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileTriadicRift",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

triadicRift().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileTriadicRift:{glsl:`#version 300 es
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

vec3 pattern(vec2 p, float t) {
    vec2 v = p * 0.88 + vec2(0.34 * sin(t), 0.49 * cos(t)) * travelAmount();
    vec2 skew = vec2(v.x - 0.577350269 * v.y, v.y * 1.15470054);
    vec2 q = fract(skew);
    float side = step(1.0, q.x + q.y);
    q = abs(q - vec2(side));
    vec3 bary = vec3(q.x, q.y, 1.0 - q.x - q.y);
    float a = 0.0;
    float w = px() * 1.04;
    float border = 10.0;
    float rank = 0.0;
    for (int i = 0; i < 5; i++) {
        float edge = min(min(bary.x, bary.y), bary.z);
        border = min(border, edge / w);
        float largest = max(max(bary.x, bary.y), bary.z);
        if (largest < 0.5) { break; }
        a = a * 0.44 + dot(step(vec3(0.5), bary), vec3(1.3, 3.9, 6.2));
        bary = 2.0 * bary - step(vec3(0.5), bary);
        w *= 2.0;
        rank += 1.0;
    }
    if (rank < 5.0) { bary = vec3(1.0) - 2.0 * bary; }
    float plate = min(min(bary.x, bary.y), bary.z);
    float pulseHeight = pulse(2.0 * t + a + rank + side);
    float vCut = 0.061 + 0.113 * shape;
    vec3 base = mix(vec3(0.19, 0.029, 0.36), vec3(0.089, 0.61, 0.97), pulseHeight);
    vec3 face = 1.0 - smoothstep(vec3(plate), vec3(plate + 0.018), bary);
    float light = dot(face, cos(vec3(0.0, 2.094395, -2.094395) + vec3(t + a)));
    base *= 0.77 + relief * (0.54 * light + 0.74 * plate);
    base += vec3(0.94, 0.41, 0.14) * bell(38.0 * (plate - vCut)) * relief / (1.0 + 0.36 * rank);
    base *= 0.27 + 0.73 * smoothstep(0.0, 1.6, border);
    return base;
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

fn pattern(p: vec2f, t: f32) -> vec3f {
    var v: vec2f = p * 0.88 + vec2f(0.34 * sin(t), 0.49 * cos(t)) * travelAmount();
    var skew: vec2f = vec2f(v.x - 0.577350269 * v.y, v.y * 1.15470054);
    var q: vec2f = fract(skew);
    var side: f32 = step(1.0, q.x + q.y);
    q = abs(q - vec2f(side));
    var bary: vec3f = vec3f(q.x, q.y, 1.0 - q.x - q.y);
    var a: f32 = 0.0;
    var w: f32 = px() * 1.04;
    var border: f32 = 10.0;
    var rank: f32 = 0.0;
    for (var i: i32 = 0; i < 5; i++) {
        var edge: f32 = min(min(bary.x, bary.y), bary.z);
        border = min(border, edge / w);
        var largest: f32 = max(max(bary.x, bary.y), bary.z);
        if (largest < 0.5) { break; }
        a = a * 0.44 + dot(step(vec3f(0.5), bary), vec3f(1.3, 3.9, 6.2));
        bary = 2.0 * bary - step(vec3f(0.5), bary);
        w *= 2.0;
        rank += 1.0;
    }
    if (rank < 5.0) { bary = vec3f(1.0) - 2.0 * bary; }
    var plate: f32 = min(min(bary.x, bary.y), bary.z);
    var pulseHeight: f32 = pulse(2.0 * t + a + rank + side);
    var vCut: f32 = 0.061 + 0.113 * shape;
    var base: vec3f = mix(vec3f(0.19, 0.029, 0.36), vec3f(0.089, 0.61, 0.97), pulseHeight);
    var face: vec3f = 1.0 - smoothstep(vec3f(plate), vec3f(plate + 0.018), bary);
    var light: f32 = dot(face, cos(vec3f(0.0, 2.094395, -2.094395) + vec3f(t + a)));
    base *= 0.77 + relief * (0.54 * light + 0.74 * plate);
    base += vec3f(0.94, 0.41, 0.14) * bell(38.0 * (plate - vCut)) * relief / (1.0 + 0.36 * rank);
    base *= 0.27 + 0.73 * smoothstep(0.0, 1.6, border);
    return base;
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
`}},r=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[o,t]of Object.entries(a))n.shaders[o]={...t}}n&&r&&(n.help=r);var c="tiles/triadicRift",p="tiles",m="triadicRift",v=n;export{v as default,c as effectId,m as effectName,r as help,p as namespace};
