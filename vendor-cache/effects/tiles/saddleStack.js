/* tiles/saddleStack */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Saddle Stack",func:"saddleStack",namespace:"tiles",description:"Perforated saddle surfaces repeat through space. Every opening reveals another curved sheet lit from the opposite side.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"throat width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileSaddleStack",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

saddleStack().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileSaddleStack:{glsl:`#version 300 es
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
    vec2 x = 8.41 * rot(p, 0.51);
    vec2 tilt = vec2(cos(t), sin(t)) * travelAmount();
    vec2 ray = 0.036 * x + 0.46 * tilt;
    vec3 rd = normalize(vec3(ray / sqrt(1.0 + 1.82 * dot(ray, ray)), -1.0));
    vec3 ro = vec3(x + tilt, 3.0);
    vec3 col = vec3(0.024, 0.015, 0.08);
    float left = 1.0;
    for (int i = 0; i < 5; i++) {
        float j = float(i);
        vec2 uv = ro.xy - rd.xy * (ro.z + j * 4.0) / rd.z + vec2(PI, 0.0) * j;
        float z = 0.0;
        vec2 q = uv;
        // Solve the ray against a cosine saddle with a bounded gradient.
        for (int k = 0; k < 4; k++) {
            float residual = z - 0.68 * (cos(q.x) - cos(q.y));
            float slope = 1.0 + 0.68 * dot(vec2(sin(q.x), -sin(q.y)), rd.xy / rd.z);
            z -= residual / slope;
            q = uv + rd.xy * (z / rd.z);
        }
        vec3 norm = normalize(vec3(0.68 * sin(q.x), -0.68 * sin(q.y), 1.0));
        float clipD = cos(q.x) + cos(q.y) + 0.31 - 0.91 * shape;
        float key = pulse(j * PI + t);
        vec3 dye = mix(vec3(0.051, 0.34, 0.54), vec3(0.93, 0.23, 0.089), key);
        dye = mix(dye, vec3(0.11, 0.26, 0.48), 1.0 - exp(-0.23 * j));
        vec3 light = normalize(vec3(cos(t + j), sin(t + j), 0.86));
        float spec = pow(max(dot(norm, normalize(light - rd)), 0.0), 32.0);
        float band = bell(14.0 * (clipD - 0.135));
        dye *= 0.43 + 0.72 * max(0.0, dot(norm, light)) + 0.23 * z;
        dye += vec3(0.96, 0.76, 0.42) * relief * (spec + band + 0.36 * bell(27.0 * (clipD - 0.39)));
        float a = aa(-clipD, px() * 8.0);
        col += dye * left * a * exp(-0.23 * j);
        left *= 1.0 - a;
        if (left < 0.002) { break; }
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
    var x: vec2f = 8.41 * rot(p, 0.51);
    var tilt: vec2f = vec2f(cos(t), sin(t)) * travelAmount();
    var ray: vec2f = 0.036 * x + 0.46 * tilt;
    var rd: vec3f = normalize(vec3f(ray / sqrt(1.0 + 1.82 * dot(ray, ray)), -1.0));
    var ro: vec3f = vec3f(x + tilt, 3.0);
    var col: vec3f = vec3f(0.024, 0.015, 0.08);
    var left: f32 = 1.0;
    for (var i: i32 = 0; i < 5; i++) {
        var j: f32 = f32(i);
        var uv: vec2f = ro.xy - rd.xy * (ro.z + j * 4.0) / rd.z + vec2f(PI, 0.0) * j;
        var z: f32 = 0.0;
        var q: vec2f = uv;
        // Solve the ray against a cosine saddle with a bounded gradient.
        for (var k: i32 = 0; k < 4; k++) {
            var residual: f32 = z - 0.68 * (cos(q.x) - cos(q.y));
            var slope: f32 = 1.0 + 0.68 * dot(vec2f(sin(q.x), -sin(q.y)), rd.xy / rd.z);
            z -= residual / slope;
            q = uv + rd.xy * (z / rd.z);
        }
        var norm: vec3f = normalize(vec3f(0.68 * sin(q.x), -0.68 * sin(q.y), 1.0));
        var clipD: f32 = cos(q.x) + cos(q.y) + 0.31 - 0.91 * shape;
        var key: f32 = pulse(j * PI + t);
        var dye: vec3f = mix(vec3f(0.051, 0.34, 0.54), vec3f(0.93, 0.23, 0.089), key);
        dye = mix(dye, vec3f(0.11, 0.26, 0.48), 1.0 - exp(-0.23 * j));
        var light: vec3f = normalize(vec3f(cos(t + j), sin(t + j), 0.86));
        var spec: f32 = pow(max(dot(norm, normalize(light - rd)), 0.0), 32.0);
        var band: f32 = bell(14.0 * (clipD - 0.135));
        dye *= 0.43 + 0.72 * max(0.0, dot(norm, light)) + 0.23 * z;
        dye += vec3f(0.96, 0.76, 0.42) * relief * (spec + band + 0.36 * bell(27.0 * (clipD - 0.39)));
        var a: f32 = aa(-clipD, px() * 8.0);
        col += dye * left * a * exp(-0.23 * j);
        left *= 1.0 - a;
        if (left < 0.002) { break; }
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
`}},r=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(a))n.shaders[i]={...t}}n&&r&&(n.help=r);var u="tiles/saddleStack",p="tiles",d="saddleStack",m=n;export{m as default,u as effectId,d as effectName,r as help,p as namespace};
