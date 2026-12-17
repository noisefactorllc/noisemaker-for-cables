/* tiles/goldenKiln */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Golden Kiln",func:"goldenKiln",namespace:"tiles",description:"Penrose rhombs in fired indigo and gilded clay. The light turns over the raised rims of a nonperiodic field.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"inlay width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileGoldenKiln",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

goldenKiln().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var a={tileGoldenKiln:{glsl:`#version 300 es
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

float hand2(vec2 a, vec2 b, vec2 p) {
    vec2 d = b - a;
    return d.x * (p.y - a.y) - d.y * (p.x - a.x);
}

// Reuse identical decagon vertices on both sides of each sector and across the polar seam.
const vec2 rim[10] = vec2[10](
    vec2(24.727469424, -8.034441854),
    vec2(24.727469424, 8.034441854),
    vec2(15.282416560, 21.034441854),
    vec2(0.000000000, 26.000000000),
    vec2(-15.282416560, 21.034441854),
    vec2(-24.727469424, 8.034441854),
    vec2(-24.727469424, -8.034441854),
    vec2(-15.282416560, -21.034441854),
    vec2(0.000000000, -26.000000000),
    vec2(15.282416560, -21.034441854)
);

vec3 pattern(vec2 p, float t) {
    vec2 uv = p + 0.66 * travelAmount() * vec2(sin(t), cos(t));
    float sector = floor(angleOf(uv) * 10.0 / TAU + 0.5);
    vec2 a = vec2(0.0);
    int corner = (int(sector) + 10) % 10;
    vec2 b = rim[corner];
    vec2 c = rim[(corner + 1) % 10];
    if (fract(sector * 0.5) < 0.25) {
        vec2 swapEnd = b;
        b = c;
        c = swapEnd;
    }
    // Follow the containing Robinson triangle. Opposing halves share a base.
    bool thin = true;
    float invPhi = 0.61803398875;
    for (int i = 0; i < 9; i++) {
        vec2 tip = a;
        vec2 endB = b;
        vec2 endC = c;
        if (thin) {
            vec2 split = mix(tip, endB, invPhi);
            if (hand2(endC, split, uv) * hand2(endC, split, endB) >= 0.0) {
                a = endC;
                b = split;
                c = endB;
            } else {
                a = split;
                b = endC;
                c = tip;
                thin = false;
            }
        } else {
            vec2 j = mix(endB, tip, invPhi);
            vec2 k = mix(endB, endC, invPhi);
            if (hand2(k, tip, uv) * hand2(k, tip, endC) >= 0.0) {
                a = k;
                b = endC;
                c = tip;
            } else if (hand2(j, k, uv) * hand2(j, k, endB) >= 0.0) {
                a = j;
                b = k;
                c = endB;
            } else {
                a = k;
                b = j;
                c = tip;
                thin = true;
            }
        }
    }
    vec2 center = 0.5 * (b + c);
    vec2 d = uv - center;
    vec2 e = normalize(a - center);
    vec2 q = abs(vec2(dot(e, d), dot(vec2(-e.y, e.x), d))) / vec2(length(a - center), length(b - center));
    float edge = (1.0 - q.x - q.y) * length(b - center) * length(a - center) / length(a - b);
    float axis = dot(e, vec2(cos(t), sin(t)));
    float id = 0.5 + 0.5 * sin(31.0 * center.x + 14.0 * center.y);
    vec3 glaze = mix(vec3(0.026, 0.061, 0.139), vec3(0.045, 0.53, 0.6), id);
    if (thin) { glaze = mix(vec3(0.49, 0.097, 0.026), vec3(0.99, 0.64, 0.19), id); }
    float stroke = 0.0011 + shape * 0.0052;
    float vein = abs(length(vec2(q.x - 0.82, q.y * 0.74)) - 0.47);
    float braid = min(abs(edge - 0.024), 0.167 * vein);
    float glint = pulse(t + 3.0 * uv.x + uv.y + 2.0 * id);
    float polish = bell(19.0 * (dot(uv - center, vec2(cos(t), sin(t))) + 0.094 * sin(3.0 * t + id * 6.0)));
    float imperfection = noise2(uv * 92.0);
    vec3 enamel = glaze * (0.63 + 0.19 * imperfection + 0.29 * axis * axis + relief * (0.28 * glint + 0.47 * polish));
    enamel *= 1.0 - relief * 0.82 * bell(72.0 * (edge - 0.007));
    vec3 gold = vec3(1.0, 0.74, 0.31) * (0.55 + 0.45 * glint);
    enamel = mix(enamel, gold, aa(braid - stroke, px()));
    enamel += relief * vec3(1.0, 0.87, 0.42) * bell(410.0 * (edge - 0.013)) * glint;
    return mix(vec3(0.041, 0.015, 0.022), enamel, smoothstep(0.003, 0.003 + px(), edge));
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

fn hand2(a: vec2f, b: vec2f, p: vec2f) -> f32 {
    var d: vec2f = b - a;
    return d.x * (p.y - a.y) - d.y * (p.x - a.x);
}

// Reuse identical decagon vertices on both sides of each sector and across the polar seam.
const rim = array<vec2f, 10>(
    vec2f(24.727469424, -8.034441854),
    vec2f(24.727469424, 8.034441854),
    vec2f(15.282416560, 21.034441854),
    vec2f(0.000000000, 26.000000000),
    vec2f(-15.282416560, 21.034441854),
    vec2f(-24.727469424, 8.034441854),
    vec2f(-24.727469424, -8.034441854),
    vec2f(-15.282416560, -21.034441854),
    vec2f(0.000000000, -26.000000000),
    vec2f(15.282416560, -21.034441854)
);

fn pattern(p: vec2f, t: f32) -> vec3f {
    var uv: vec2f = p + 0.66 * travelAmount() * vec2f(sin(t), cos(t));
    var sector: f32 = floor(angleOf(uv) * 10.0 / TAU + 0.5);
    var a: vec2f = vec2f(0.0);
    let corner = (i32(sector) + 10) % 10;
    var b = rim[corner];
    var c = rim[(corner + 1) % 10];
    if (fract(sector * 0.5) < 0.25) {
        var swapEnd: vec2f = b;
        b = c;
        c = swapEnd;
    }
    // Follow the containing Robinson triangle. Opposing halves share a base.
    var thin: bool = true;
    var invPhi: f32 = 0.61803398875;
    for (var i: i32 = 0; i < 9; i++) {
        var tip: vec2f = a;
        var endB: vec2f = b;
        var endC: vec2f = c;
        if (thin) {
            var split: vec2f = mix(tip, endB, invPhi);
            if (hand2(endC, split, uv) * hand2(endC, split, endB) >= 0.0) {
                a = endC;
                b = split;
                c = endB;
            } else {
                a = split;
                b = endC;
                c = tip;
                thin = false;
            }
        } else {
            var j: vec2f = mix(endB, tip, invPhi);
            var k: vec2f = mix(endB, endC, invPhi);
            if (hand2(k, tip, uv) * hand2(k, tip, endC) >= 0.0) {
                a = k;
                b = endC;
                c = tip;
            } else if (hand2(j, k, uv) * hand2(j, k, endB) >= 0.0) {
                a = j;
                b = k;
                c = endB;
            } else {
                a = k;
                b = j;
                c = tip;
                thin = true;
            }
        }
    }
    var center: vec2f = 0.5 * (b + c);
    var d: vec2f = uv - center;
    var e: vec2f = normalize(a - center);
    var q: vec2f = abs(vec2f(dot(e, d), dot(vec2f(-e.y, e.x), d))) / vec2f(length(a - center), length(b - center));
    var edge: f32 = (1.0 - q.x - q.y) * length(b - center) * length(a - center) / length(a - b);
    var axis: f32 = dot(e, vec2f(cos(t), sin(t)));
    var id: f32 = 0.5 + 0.5 * sin(31.0 * center.x + 14.0 * center.y);
    var glaze: vec3f = mix(vec3f(0.026, 0.061, 0.139), vec3f(0.045, 0.53, 0.6), id);
    if (thin) { glaze = mix(vec3f(0.49, 0.097, 0.026), vec3f(0.99, 0.64, 0.19), id); }
    var stroke: f32 = 0.0011 + shape * 0.0052;
    var vein: f32 = abs(length(vec2f(q.x - 0.82, q.y * 0.74)) - 0.47);
    var braid: f32 = min(abs(edge - 0.024), 0.167 * vein);
    var glint: f32 = pulse(t + 3.0 * uv.x + uv.y + 2.0 * id);
    var polish: f32 = bell(19.0 * (dot(uv - center, vec2f(cos(t), sin(t))) + 0.094 * sin(3.0 * t + id * 6.0)));
    var imperfection: f32 = noise2(uv * 92.0);
    var enamel: vec3f = glaze * (0.63 + 0.19 * imperfection + 0.29 * axis * axis + relief * (0.28 * glint + 0.47 * polish));
    enamel *= 1.0 - relief * 0.82 * bell(72.0 * (edge - 0.007));
    var gold: vec3f = vec3f(1.0, 0.74, 0.31) * (0.55 + 0.45 * glint);
    enamel = mix(enamel, gold, aa(braid - stroke, px()));
    enamel += relief * vec3f(1.0, 0.87, 0.42) * bell(410.0 * (edge - 0.013)) * glint;
    return mix(vec3f(0.041, 0.015, 0.022), enamel, smoothstep(0.003, 0.003 + px(), edge));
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
`}},r=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(a))t.shaders[o]={...n}}t&&r&&(t.help=r);var u="tiles/goldenKiln",v="tiles",d="goldenKiln",p=t;export{p as default,u as effectId,d as effectName,r as help,v as namespace};
