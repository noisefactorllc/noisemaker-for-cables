/* tiles/pinwheelSplit */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Pinwheel Split",func:"pinwheelSplit",namespace:"tiles",description:"Right triangles split into smaller pinwheels. Successive generations carry the changing orientation of their parents into the enamel.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"border depth",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePinwheelSplit",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

pinwheelSplit().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tilePinwheelSplit:{glsl:`#version 300 es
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

float pinDist(vec2 q) {
    return min(min(q.x, q.y), 0.447213595 * (2.0 - q.x - 2.0 * q.y));
}

vec3 pattern(vec2 p, float t) {
    // Precompute the fixed grid rotation so subdivision starts in the same basis on both backends.
    vec2 basis = 0.993622291 * p + 0.112759671 * vec2(-p.y, p.x);
    vec2 x = rot(basis, 0.18 * travelAmount() * sin(t)) * 0.524 + travelAmount() * vec2(0.38 * cos(t), 0.31 * sin(t));
    vec2 q = fract(x / vec2(2.0, 1.0)) * vec2(2.0, 1.0);
    float orient = 0.0;
    float handedness = 1.0;
    if (q.x + q.y * 2.0 > 2.0) { q = vec2(2.0, 1.0) - q; orient = PI; }
    float rim = 6.0;
    float detail = 1.0;
    float tag = 0.0;
    // Split along the altitude and the midpoints of the larger child.
    for (int i = 0; i < 3; i++) {
        rim = min(rim, pinDist(q) * detail);
        vec2 foot = vec2(0.4, 0.8);
        vec2 lng = vec2(-0.4, -0.8);
        vec2 sht = vec2(-0.4, 0.2);
        if (q.x * 2.0 > q.y) {
            lng = vec2(0.8, -0.4);
            sht = vec2(-0.2, -0.4);
            if (q.x + 2.0 * q.y < 1.0) {
                foot = vec2(0.2, 0.4);
            } else if (q.x > q.y * 0.5 + 1.0) {
                foot = vec2(1.2, 0.4);
            } else if (4.0 * q.x + 3.0 * q.y < 4.0) {
                // Divide the inner rectangle on the opposite diagonal. Its
                // children must have the other handedness for new directions.
                foot = vec2(0.2, 0.4);
                sht = -sht;
            } else {
                foot = vec2(1.2, 0.4);
                lng = -lng;
            }
        }
        tag = tag * 0.39 + foot.x + foot.y;
        orient += handedness * angleOf(lng);
        handedness *= sign(lng.x * sht.y - lng.y * sht.x);
        q = vec2(dot(q - foot, lng) * 2.5, dot(q - foot, sht) * 5.0);
        detail *= 0.447213595;
    }
    float fine = pinDist(q) * detail;
    float r = pulse(orient + 1.7 * tag + t);
    vec3 ink = mix(vec3(0.05, 0.17, 0.23), vec3(0.12, 0.73, 0.74), r);
    if (tag > 1.71) { ink = mix(vec3(0.57, 0.092, 0.15), vec3(1.0, 0.68, 0.36), r); }
    ink *= 0.67 + 0.26 * q.y + relief * (0.48 * pulse(6.0 * q.x - 2.0 * t + orient + tag));
    ink += vec3(1.0, 0.82, 0.59) * relief * bell((fine - (0.003 + 0.014 * shape)) * 280.0);
    return mix(vec3(0.034, 0.028, 0.094), ink, aa(0.0017 + 0.003 * shape - min(fine, rim - 0.0046), px() * 0.43));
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

fn pinDist(q: vec2f) -> f32 {
    return min(min(q.x, q.y), 0.447213595 * (2.0 - q.x - 2.0 * q.y));
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    // Precompute the fixed grid rotation so subdivision starts in the same basis on both backends.
    let basis: vec2f = 0.993622291 * p + 0.112759671 * vec2f(-p.y, p.x);
    var x: vec2f = rot(basis, 0.18 * travelAmount() * sin(t)) * 0.524 + travelAmount() * vec2f(0.38 * cos(t), 0.31 * sin(t));
    var q: vec2f = fract(x / vec2f(2.0, 1.0)) * vec2f(2.0, 1.0);
    var orient: f32 = 0.0;
    var handedness: f32 = 1.0;
    if (q.x + q.y * 2.0 > 2.0) { q = vec2f(2.0, 1.0) - q; orient = PI; }
    var rim: f32 = 6.0;
    var detail: f32 = 1.0;
    var tag: f32 = 0.0;
    // Split along the altitude and the midpoints of the larger child.
    for (var i: i32 = 0; i < 3; i++) {
        rim = min(rim, pinDist(q) * detail);
        var foot: vec2f = vec2f(0.4, 0.8);
        var lng: vec2f = vec2f(-0.4, -0.8);
        var sht: vec2f = vec2f(-0.4, 0.2);
        if (q.x * 2.0 > q.y) {
            lng = vec2f(0.8, -0.4);
            sht = vec2f(-0.2, -0.4);
            if (q.x + 2.0 * q.y < 1.0) {
                foot = vec2f(0.2, 0.4);
            } else if (q.x > q.y * 0.5 + 1.0) {
                foot = vec2f(1.2, 0.4);
            } else if (4.0 * q.x + 3.0 * q.y < 4.0) {
                // Divide the inner rectangle on the opposite diagonal. Its
                // children must have the other handedness for new directions.
                foot = vec2f(0.2, 0.4);
                sht = -sht;
            } else {
                foot = vec2f(1.2, 0.4);
                lng = -lng;
            }
        }
        tag = tag * 0.39 + foot.x + foot.y;
        orient += handedness * angleOf(lng);
        handedness *= sign(lng.x * sht.y - lng.y * sht.x);
        q = vec2f(dot(q - foot, lng) * 2.5, dot(q - foot, sht) * 5.0);
        detail *= 0.447213595;
    }
    var fine: f32 = pinDist(q) * detail;
    var r: f32 = pulse(orient + 1.7 * tag + t);
    var ink: vec3f = mix(vec3f(0.05, 0.17, 0.23), vec3f(0.12, 0.73, 0.74), r);
    if (tag > 1.71) { ink = mix(vec3f(0.57, 0.092, 0.15), vec3f(1.0, 0.68, 0.36), r); }
    ink *= 0.67 + 0.26 * q.y + relief * (0.48 * pulse(6.0 * q.x - 2.0 * t + orient + tag));
    ink += vec3f(1.0, 0.82, 0.59) * relief * bell((fine - (0.003 + 0.014 * shape)) * 280.0);
    return mix(vec3f(0.034, 0.028, 0.094), ink, aa(0.0017 + 0.003 * shape - min(fine, rim - 0.0046), px() * 0.43));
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
`}},r=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(a))t.shaders[o]={...n}}t&&r&&(t.help=r);var u="tiles/pinwheelSplit",p="tiles",h="pinwheelSplit",d=t;export{d as default,u as effectId,h as effectName,r as help,p as namespace};
