/* tiles/silverWindow */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Silver Window",func:"silverWindow",namespace:"tiles",description:"An eightfold field of squares and rhombs cut from a four-dimensional lattice. Frosted lenses float above their copper settings.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"lens radius",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileSilverWindow",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

silverWindow().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileSilverWindow:{glsl:`#version 300 es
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

vec2 wrap2(vec2 p) {
    return fract(p + vec2(0.5)) - vec2(0.5);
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

vec3 face8(vec2 p, vec2 e, vec2 g, vec2 k, vec2 l, vec2 a, vec2 b, vec2 u, vec2 v) {
    vec2 delta = -2.0 * wrap2(0.5 * vec2(dot(k, p), dot(l, p)));
    float h = dot(u, v);
    float det = 1.0 - h * h;
    // The acceptance window can cross a rounding boundary in either axis.
    // Remove the fractional displacement within the face before testing its center.
    vec3 best = vec3(0.0, 0.0, 4.0);
    for (int i = 0; i < 4; i++) {
        vec2 shift = vec2(float(i % 2), float(i / 2));
        if ((shift.x > 0.0 && abs(delta.x) < 0.79) || (shift.y > 0.0 && abs(delta.y) < 0.79)) { continue; }
        vec2 d = delta - shift * 2.0 * sign(delta);
        vec2 ab = (d - h * d.yx) / det;
        vec2 win = ab.x * u + ab.y * v;
        vec2 q = fract(0.5 * vec2(dot(e, p) + dot(a, win), dot(g, p) + dot(b, win))) - vec2(0.5);
        vec2 c = win - q.x * a - q.y * b;
        vec2 test = vec2(dot(c, u), dot(c, v));
        vec2 inside = abs(test - h * test.yx) / det;
        float r = max(inside.x, inside.y);
        if (r < best.z) { best = vec3(q, r); }
        if (r <= 0.5) { break; }
    }
    return best;
}

vec3 pattern(vec2 p, float t) {
    vec2 x = 3.13 * p + travelAmount() * vec2(cos(t), sin(t));
    vec3 face = vec3(0.0, 0.0, 2.0);
    vec3 candidate = face;
    vec2 e = vec2(0.0);
    vec2 g = vec2(0.0);
    // Choose the complementary axes whose intersection lies inside the acceptance window.
    candidate = face8(x, vec2(1.0, 0.0), vec2(0.707106781, 0.707106781), vec2(0.0, 1.0), vec2(-0.707106781, 0.707106781), vec2(1.0, 0.0), vec2(-0.707106781, 0.707106781), vec2(0.0, -1.0), vec2(0.707106781, 0.707106781));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2(1.0, 0.0);
        g = vec2(0.707106781, 0.707106781);
    }
    candidate = face8(x, vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(0.707106781, 0.707106781), vec2(-0.707106781, 0.707106781), vec2(1.0, 0.0), vec2(0.0, -1.0), vec2(-0.707106781, 0.707106781), vec2(0.707106781, 0.707106781));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2(1.0, 0.0);
        g = vec2(0.0, 1.0);
    }
    candidate = face8(x, vec2(1.0, 0.0), vec2(-0.707106781, 0.707106781), vec2(0.707106781, 0.707106781), vec2(0.0, 1.0), vec2(1.0, 0.0), vec2(0.707106781, 0.707106781), vec2(-0.707106781, 0.707106781), vec2(0.0, -1.0));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2(1.0, 0.0);
        g = vec2(-0.707106781, 0.707106781);
    }
    candidate = face8(x, vec2(0.707106781, 0.707106781), vec2(0.0, 1.0), vec2(1.0, 0.0), vec2(-0.707106781, 0.707106781), vec2(-0.707106781, 0.707106781), vec2(0.0, -1.0), vec2(1.0, 0.0), vec2(0.707106781, 0.707106781));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2(0.707106781, 0.707106781);
        g = vec2(0.0, 1.0);
    }
    candidate = face8(x, vec2(0.707106781, 0.707106781), vec2(-0.707106781, 0.707106781), vec2(1.0, 0.0), vec2(0.0, 1.0), vec2(-0.707106781, 0.707106781), vec2(0.707106781, 0.707106781), vec2(1.0, 0.0), vec2(0.0, -1.0));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2(0.707106781, 0.707106781);
        g = vec2(-0.707106781, 0.707106781);
    }
    candidate = face8(x, vec2(0.0, 1.0), vec2(-0.707106781, 0.707106781), vec2(1.0, 0.0), vec2(0.707106781, 0.707106781), vec2(0.0, -1.0), vec2(0.707106781, 0.707106781), vec2(1.0, 0.0), vec2(-0.707106781, 0.707106781));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2(0.0, 1.0);
        g = vec2(-0.707106781, 0.707106781);
    }

    vec2 q = face.xy;
    vec2 local = e * q.x + g * q.y;
    vec2 center = x - local;
    float id = pulse(18.0 * center.x + 9.0 * center.y);
    float square = 1.0 - step(0.4, abs(dot(e, g)));
    float distanceToEdge = min(0.5 - abs(q.x), 0.5 - abs(q.y));
    float r = length(local) / ((0.147 + 0.123 * shape) * (1.0 + 0.39 * square));
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 normal = vec3(normalize(local + vec2(0.00001, 0.0)) * r, z);
    float spec = max(0.0, dot(normal, vec3(0.6 * cos(t), 0.6 * sin(t), 0.8)));
    vec3 glass = mix(vec3(0.09, 0.42, 0.73), vec3(0.34, 0.92, 0.76), square);
    glass *= (0.21 + id * 0.29 + z * 0.37);
    glass += relief * (vec3(1.2) * pow(min(1.0, spec), 39.0) + vec3(0.22, 0.37, 0.43) * bell(14.0 * (r - 0.88)));
    float shine = pulse(t + 4.0 * (local.x + local.y) + 1.4 * id);
    vec3 col = vec3(0.053, 0.128, 0.21) * (0.68 + id);
    col += vec3(1.0, 0.55, 0.26) * (0.23 + 0.68 * shine) * (bell(64.0 * (distanceToEdge - 0.05)) + bell(18.0 * (r - 1.14)));
    col += vec3(0.16, 0.32, 0.41) * bell(74.0 * (abs(q.x) - abs(q.y))) * distanceToEdge;
    float caustic = length(local + 0.067 * vec2(cos(t), sin(t)));
    col *= 1.0 - 0.62 * relief * bell(24.0 * (caustic - 0.31));
    glass += relief * vec3(0.19, 0.42, 0.45) * bell(18.0 * (caustic - 0.13));
    return mix(col, glass, aa(r - 1.0, px() * 11.6));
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

fn wrap2(p: vec2f) -> vec2f {
    return fract(p + vec2f(0.5)) - vec2f(0.5);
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

fn face8(p: vec2f, e: vec2f, g: vec2f, k: vec2f, l: vec2f, a: vec2f, b: vec2f, u: vec2f, v: vec2f) -> vec3f {
    var delta: vec2f = -2.0 * wrap2(0.5 * vec2f(dot(k, p), dot(l, p)));
    var h: f32 = dot(u, v);
    var det: f32 = 1.0 - h * h;
    // The acceptance window can cross a rounding boundary in either axis.
    // Remove the fractional displacement within the face before testing its center.
    var best: vec3f = vec3f(0.0, 0.0, 4.0);
    for (var i: i32 = 0; i < 4; i++) {
        var shift: vec2f = vec2f(f32(i % 2), f32(i / 2));
        if ((shift.x > 0.0 && abs(delta.x) < 0.79) || (shift.y > 0.0 && abs(delta.y) < 0.79)) { continue; }
        var d: vec2f = delta - shift * 2.0 * sign(delta);
        var ab: vec2f = (d - h * d.yx) / det;
        var win: vec2f = ab.x * u + ab.y * v;
        var q: vec2f = fract(0.5 * vec2f(dot(e, p) + dot(a, win), dot(g, p) + dot(b, win))) - vec2f(0.5);
        var c: vec2f = win - q.x * a - q.y * b;
        var test: vec2f = vec2f(dot(c, u), dot(c, v));
        var inside: vec2f = abs(test - h * test.yx) / det;
        var r: f32 = max(inside.x, inside.y);
        if (r < best.z) { best = vec3f(q, r); }
        if (r <= 0.5) { break; }
    }
    return best;
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var x: vec2f = 3.13 * p + travelAmount() * vec2f(cos(t), sin(t));
    var face: vec3f = vec3f(0.0, 0.0, 2.0);
    var candidate: vec3f = face;
    var e: vec2f = vec2f(0.0);
    var g: vec2f = vec2f(0.0);
    // Choose the complementary axes whose intersection lies inside the acceptance window.
    candidate = face8(x, vec2f(1.0, 0.0), vec2f(0.707106781, 0.707106781), vec2f(0.0, 1.0), vec2f(-0.707106781, 0.707106781), vec2f(1.0, 0.0), vec2f(-0.707106781, 0.707106781), vec2f(0.0, -1.0), vec2f(0.707106781, 0.707106781));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2f(1.0, 0.0);
        g = vec2f(0.707106781, 0.707106781);
    }
    candidate = face8(x, vec2f(1.0, 0.0), vec2f(0.0, 1.0), vec2f(0.707106781, 0.707106781), vec2f(-0.707106781, 0.707106781), vec2f(1.0, 0.0), vec2f(0.0, -1.0), vec2f(-0.707106781, 0.707106781), vec2f(0.707106781, 0.707106781));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2f(1.0, 0.0);
        g = vec2f(0.0, 1.0);
    }
    candidate = face8(x, vec2f(1.0, 0.0), vec2f(-0.707106781, 0.707106781), vec2f(0.707106781, 0.707106781), vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(0.707106781, 0.707106781), vec2f(-0.707106781, 0.707106781), vec2f(0.0, -1.0));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2f(1.0, 0.0);
        g = vec2f(-0.707106781, 0.707106781);
    }
    candidate = face8(x, vec2f(0.707106781, 0.707106781), vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(-0.707106781, 0.707106781), vec2f(-0.707106781, 0.707106781), vec2f(0.0, -1.0), vec2f(1.0, 0.0), vec2f(0.707106781, 0.707106781));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2f(0.707106781, 0.707106781);
        g = vec2f(0.0, 1.0);
    }
    candidate = face8(x, vec2f(0.707106781, 0.707106781), vec2f(-0.707106781, 0.707106781), vec2f(1.0, 0.0), vec2f(0.0, 1.0), vec2f(-0.707106781, 0.707106781), vec2f(0.707106781, 0.707106781), vec2f(1.0, 0.0), vec2f(0.0, -1.0));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2f(0.707106781, 0.707106781);
        g = vec2f(-0.707106781, 0.707106781);
    }
    candidate = face8(x, vec2f(0.0, 1.0), vec2f(-0.707106781, 0.707106781), vec2f(1.0, 0.0), vec2f(0.707106781, 0.707106781), vec2f(0.0, -1.0), vec2f(0.707106781, 0.707106781), vec2f(1.0, 0.0), vec2f(-0.707106781, 0.707106781));
    if (candidate.z < face.z) {
        face = candidate;
        e = vec2f(0.0, 1.0);
        g = vec2f(-0.707106781, 0.707106781);
    }

    var q: vec2f = face.xy;
    var local: vec2f = e * q.x + g * q.y;
    var center: vec2f = x - local;
    var id: f32 = pulse(18.0 * center.x + 9.0 * center.y);
    var square: f32 = 1.0 - step(0.4, abs(dot(e, g)));
    var distanceToEdge: f32 = min(0.5 - abs(q.x), 0.5 - abs(q.y));
    var r: f32 = length(local) / ((0.147 + 0.123 * shape) * (1.0 + 0.39 * square));
    var z: f32 = sqrt(max(0.0, 1.0 - r * r));
    var normal: vec3f = vec3f(normalize(local + vec2f(0.00001, 0.0)) * r, z);
    var spec: f32 = max(0.0, dot(normal, vec3f(0.6 * cos(t), 0.6 * sin(t), 0.8)));
    var glass: vec3f = mix(vec3f(0.09, 0.42, 0.73), vec3f(0.34, 0.92, 0.76), square);
    glass *= (0.21 + id * 0.29 + z * 0.37);
    glass += relief * (vec3f(1.2) * pow(min(1.0, spec), 39.0) + vec3f(0.22, 0.37, 0.43) * bell(14.0 * (r - 0.88)));
    var shine: f32 = pulse(t + 4.0 * (local.x + local.y) + 1.4 * id);
    var col: vec3f = vec3f(0.053, 0.128, 0.21) * (0.68 + id);
    col += vec3f(1.0, 0.55, 0.26) * (0.23 + 0.68 * shine) * (bell(64.0 * (distanceToEdge - 0.05)) + bell(18.0 * (r - 1.14)));
    col += vec3f(0.16, 0.32, 0.41) * bell(74.0 * (abs(q.x) - abs(q.y))) * distanceToEdge;
    var caustic: f32 = length(local + 0.067 * vec2f(cos(t), sin(t)));
    col *= 1.0 - 0.62 * relief * bell(24.0 * (caustic - 0.31));
    glass += relief * vec3f(0.19, 0.42, 0.45) * bell(18.0 * (caustic - 0.13));
    return mix(col, glass, aa(r - 1.0, px() * 11.6));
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
`}},o=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[c,n]of Object.entries(i))t.shaders[c]={...n}}t&&o&&(t.help=o);var v="tiles/silverWindow",d="tiles",u="silverWindow",p=t;export{p as default,v as effectId,u as effectName,o as help,d as namespace};
