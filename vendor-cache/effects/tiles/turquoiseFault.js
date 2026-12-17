/* tiles/turquoiseFault */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Turquoise Fault",func:"turquoiseFault",namespace:"tiles",description:"A wash of light crosses turquoise fragments threaded with metallic matrix. Widen the veins to expose more rock.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"matrix width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileTurquoiseFault",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

turquoiseFault().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileTurquoiseFault:{glsl:`#version 300 es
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

float fbm(vec2 p) {
    vec2 q = p;
    float value = 0.0;
    float scale = 0.5333333;
    for (int i = 0; i < 4; i++) {
        value += scale * noise2(q);
        q = vec2(q.x * 1.72 - q.y * 1.13, q.x * 1.13 + q.y * 1.72) + vec2(8.4, 4.6);
        scale *= 0.5;
    }
    return value;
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

vec4 facets(vec2 q, float jitter) {
    vec2 center = floor(q);
    vec2 u = vec2(0.0);
    float best = 8.0;
    float nextBest = 8.0;
    float key = 0.0;
    for (int j = -1; j <= 1; j++) {
        for (int i = -1; i <= 1; i++) {
            vec2 id = center + vec2(float(i), float(j));
            float k = hash21(ivec2(floor(id)));
            vec2 offset = vec2(k, hash21(ivec2(floor(id + vec2(78.0, 0.0))))) - vec2(0.5);
            vec2 v = q - id - vec2(0.5) - jitter * offset;
            float r = dot(v, v);
            if (r < best) {
                nextBest = best;
                best = r;
                u = v;
                key = k;
            } else {
                nextBest = min(nextBest, r);
            }
        }
    }
    return vec4(u, 0.5 * (sqrt(nextBest) - sqrt(best)), key);
}

vec3 pattern(vec2 p, float t) {
    vec2 q = rot(p, -0.32) * 3.4 + travelAmount() * vec2(0.47 * cos(t), 0.29 * sin(2.0 * t));
    float grain = fbm(q * 6.2);
    vec4 h = facets(q + 0.18 * vec2(grain, noise2(q * 3.5)), 0.77);
    float w = 0.008 + 0.068 * shape;
    float d = h.z - w;
    float cloud = 0.47 * h.w + 0.59 * grain;
    float light = pulse(q.x + q.y * 1.4 + travelAmount() * (2.16 * sin(t * 2.0) + 0.88 * cos(t + q.x)) + 1.2 * h.x);
    vec3 gem = mix(vec3(0.008, 0.145, 0.236), vec3(0.27, 0.88, 0.76), cloud);
    float seam = bell((grain + 0.24 * h.w - 0.754) * 69.0);
    gem = mix(gem, vec3(0.46, 0.31, 0.145), 0.54 * seam);
    gem *= 0.63 + 0.42 * light + 0.15 * noise2(q * 49.0);
    gem += relief * vec3(0.62, 0.91, 0.93) * (0.34 * bell((light - 0.978) * 28.0) + 0.32 * bell(82.0 * (d - 0.042)));
    vec3 vein = vec3(0.12, 0.056, 0.033) + vec3(0.92, 0.65, 0.29) * smoothstep(0.39, 0.71, grain) * (0.6 + 0.47 * light);
    vein += vec3(0.92, 0.72, 0.28) * relief * light * bell((d + 0.007) * 123.0);
    vein *= 0.43 + 0.73 * bell((d + w * 0.55) * 120.0);
    gem *= 1.0 - relief * 0.71 * bell((d - 0.014) * 29.0);
    return mix(vein, gem, smoothstep(-px() * 3.0, px() * 3.0, d));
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

fn fbm(p: vec2f) -> f32 {
    var q: vec2f = p;
    var value: f32 = 0.0;
    var scale: f32 = 0.5333333;
    for (var i: i32 = 0; i < 4; i++) {
        value += scale * noise2(q);
        q = vec2f(q.x * 1.72 - q.y * 1.13, q.x * 1.13 + q.y * 1.72) + vec2f(8.4, 4.6);
        scale *= 0.5;
    }
    return value;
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

fn facets(q: vec2f, jitter: f32) -> vec4f {
    var center: vec2f = floor(q);
    var u: vec2f = vec2f(0.0);
    var best: f32 = 8.0;
    var nextBest: f32 = 8.0;
    var key: f32 = 0.0;
    for (var j: i32 = -1; j <= 1; j++) {
        for (var i: i32 = -1; i <= 1; i++) {
            var id: vec2f = center + vec2f(f32(i), f32(j));
            var k: f32 = hash21(vec2i(floor(id)));
            var offset: vec2f = vec2f(k, hash21(vec2i(floor(id + vec2f(78.0, 0.0))))) - vec2f(0.5);
            var v: vec2f = q - id - vec2f(0.5) - jitter * offset;
            var r: f32 = dot(v, v);
            if (r < best) {
                nextBest = best;
                best = r;
                u = v;
                key = k;
            } else {
                nextBest = min(nextBest, r);
            }
        }
    }
    return vec4f(u, 0.5 * (sqrt(nextBest) - sqrt(best)), key);
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var q: vec2f = rot(p, -0.32) * 3.4 + travelAmount() * vec2f(0.47 * cos(t), 0.29 * sin(2.0 * t));
    var grain: f32 = fbm(q * 6.2);
    var h: vec4f = facets(q + 0.18 * vec2f(grain, noise2(q * 3.5)), 0.77);
    var w: f32 = 0.008 + 0.068 * shape;
    var d: f32 = h.z - w;
    var cloud: f32 = 0.47 * h.w + 0.59 * grain;
    var light: f32 = pulse(q.x + q.y * 1.4 + travelAmount() * (2.16 * sin(t * 2.0) + 0.88 * cos(t + q.x)) + 1.2 * h.x);
    var gem: vec3f = mix(vec3f(0.008, 0.145, 0.236), vec3f(0.27, 0.88, 0.76), cloud);
    var seam: f32 = bell((grain + 0.24 * h.w - 0.754) * 69.0);
    gem = mix(gem, vec3f(0.46, 0.31, 0.145), 0.54 * seam);
    gem *= 0.63 + 0.42 * light + 0.15 * noise2(q * 49.0);
    gem += relief * vec3f(0.62, 0.91, 0.93) * (0.34 * bell((light - 0.978) * 28.0) + 0.32 * bell(82.0 * (d - 0.042)));
    var vein: vec3f = vec3f(0.12, 0.056, 0.033) + vec3f(0.92, 0.65, 0.29) * smoothstep(0.39, 0.71, grain) * (0.6 + 0.47 * light);
    vein += vec3f(0.92, 0.72, 0.28) * relief * light * bell((d + 0.007) * 123.0);
    vein *= 0.43 + 0.73 * bell((d + w * 0.55) * 120.0);
    gem *= 1.0 - relief * 0.71 * bell((d - 0.014) * 29.0);
    return mix(vein, gem, smoothstep(-px() * 3.0, px() * 3.0, d));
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
`}},a=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(r))t.shaders[o]={...n}}t&&a&&(t.help=a);var c="tiles/turquoiseFault",v="tiles",p="turquoiseFault",h=t;export{h as default,c as effectId,p as effectName,a as help,v as namespace};
