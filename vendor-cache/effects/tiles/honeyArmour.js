/* tiles/honeyArmour */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Honey Armour",func:"honeyArmour",namespace:"tiles",description:"Straight honeycomb edges bow into interlocking beetles. Segmented bodies emerge first, then amber wing cases unfold in pairs.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"elytra span",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileHoneyArmour",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

honeyArmour().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileHoneyArmour:{glsl:`#version 300 es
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

vec2 wrap2(vec2 p) {
    return fract(p + vec2(0.5)) - vec2(0.5);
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

vec2 hexCell(vec2 point) {
    vec2 period = vec2(1.0, 1.73205081);
    vec2 a = wrap2(point / period) * period;
    vec2 b = wrap2(point / period - vec2(0.5)) * period;
    return mix(a, b, step(dot(b, b), dot(a, a)));
}

float hexRadius(vec2 point) {
    vec2 v = abs(point);
    return max(v.x, dot(v, vec2(0.5, 0.8660254)));
}

vec3 inlayEye(vec3 base, vec2 pos, float size, vec3 shell, float w) {
    float r = length(pos);
    vec3 ink = vec3(0.042, 0.053, 0.071);
    vec3 iris = mix(base, ink, aa(r - size * 1.14, w));
    iris = mix(iris, shell, aa(r - size * 0.94, w));
    iris = mix(iris, ink, aa(r - size * 0.55, w));
    float shine = length(pos - size * vec2(-0.19, 0.31));
    return mix(iris, vec3(1.0), aa(shine - 0.187 * size, w));
}


float sectionAt(float x) {
    float v = clamp(x / 6.24 + 0.5, 0.0, 1.0);
    return mix(v, smoothstep(0.0, 1.0, v), 0.146);
}

float beetleEdge(vec2 pos, vec2 id, vec2 normal, float wave) {
    vec2 midpoint = id + 0.5 * normal;
    vec2 delta = pos - midpoint;
    vec2 tangent = vec2(-normal.y, normal.x);
    float k = dot(delta, tangent);
    float cap = 1.0 - smoothstep(0.127, 0.277, abs(k));
    float span = sectionAt(midpoint.x + wave);
    float shoulder = 0.116 * cos(20.0 * k) * normal.y;
    float side = normal.x * (0.09 * sin(17.0 * delta.y) - 0.026 * cos(28.0 * delta.y));
    float offset = mix(side, shoulder, abs(normal.y) * 1.1547);
    return cap * span * offset - dot(delta, normal);
}

vec3 pattern(vec2 p, float t) {
    vec2 plane = p * 2.57;
    float w = px() * 2.61;
    vec2 v = hexCell(plane);
    vec2 id = plane - v;
    float wave = travelAmount() * (0.98 * sin(t - 0.39) + 0.114 * sin(3.0 * t + 1.75));
    vec2 owner = id;
    float rim = 1.0;
    for (int i = 0; i < 6; i++) {
        vec2 n = rot(vec2(1.0, 0.0), float(i) * PI / 3.0);
        float d = beetleEdge(plane, id, n, wave);
        rim = min(rim, abs(d));
        if (d < 0.0) { owner = id + n; }
    }
    vec2 localUV = plane - owner;
    float axis = floor(owner.x * 2.0 + 0.51);
    float band = 0.5 * axis + wave;
    float growth = sectionAt(band);
    float hatch = smoothstep(0.25, 1.0, growth);
    float cycle = 2.0 * t - 0.94 * axis;
    float openAngle = (0.048 + 0.302 * shape + 0.299 * travelAmount() * pulse(cycle)) * hatch;
    float size = max(0.12, min(1.0, 1.278 * growth));
    vec2 insect = localUV / size;
    float x = insect.x - growth * 0.029 * sin(8.0 * insect.y);
    vec2 q = vec2(abs(x), insect.y);
    float stroke = w / size;
    float field = hexRadius(localUV);
    float tone = fract(axis / 3.0 + 0.05);
    vec3 gold = vec3(0.989, 0.67, 0.217);
    vec3 cream = vec3(1.0, 0.922, 0.653);
    vec3 ink = vec3(0.036, 0.088, 0.145);
    vec3 blue = vec3(0.106, 0.602, 0.631);
    float facet = floor(angleOf(localUV) * 3.0 / PI + 0.5);
    vec3 wax = mix(vec3(0.897, 0.352, 0.092), cream, tone);
    wax *= 0.932 + 0.2 * relief * cos(facet * PI / 3.0 - 1.9 + 0.89 * travelAmount() * sin(cycle));
    wax *= 1.0 - 0.29 * relief * smoothstep(0.349, 0.47, field);
    float growR = 0.616 * growth;
    float reach = field - growR - 0.07 * growth * growth * cos(3.0 * angleOf(localUV));
    float knee = q.y + q.x * (0.577 + 0.09 * sin(cycle) * travelAmount());
    float legs = cell(4.61 * knee);
    float joint = max(abs(legs) - 0.163, abs(q.y) - 0.379);
    vec3 col = mix(ink, mix(gold, blue, tone), aa(joint, stroke * 4.61));
    float shell = max(q.x - 0.224, abs(q.y + 0.084) + 0.57735 * q.x - 0.405);
    float plate = cell(5.19 * (q.y + 0.57735 * q.x) + 0.18 * travelAmount() * sin(cycle + 1.57));
    col = mix(col, blue * (0.68 + 0.42 * cos(TAU * plate)), aa(shell, stroke));
    col = mix(col, ink, aa(abs(shell) - 0.011, stroke));
    vec2 wing = rot(q - vec2(0.017, 0.211), -openAngle);
    float tear = length((wing + vec2(-0.145, 0.234)) * vec2(1.619, 0.876));
    float oval = max(tear - 0.241 * sqrt(hatch), 0.042 - rim);
    float stripe = cell(12.09 * wing.x + 0.229 * sin(11.0 * wing.y));
    vec3 amber = mix(gold, vec3(0.878, 0.174, 0.036), smoothstep(-0.52, 0.0, wing.y));
    amber *= 1.0 - 0.37 * bell(9.43 * stripe);
    float spot = length(wing - vec2(0.169, -0.232)) - 0.047 * hatch;
    amber = mix(amber, ink, aa(spot, stroke));
    amber = mix(amber, cream, aa(abs(spot) - 0.009, stroke));
    amber += relief * vec3(0.53, 0.47, 0.371) * bell(32.0 * (wing.x - 0.065 + 0.038 * sin(cycle)));
    col *= 1.0 - 0.83 * relief * bell(19.7 * oval) * hatch;
    col = mix(col, amber, aa(oval, stroke));
    col = mix(col, ink, aa(abs(oval) - 0.009, stroke));
    float head = length((q - vec2(0.0, 0.311)) * vec2(0.851, 1.132));
    float horn = abs(q.x - 0.069 - 1.87 * (q.y - 0.343) * (q.y - 0.343));
    col = mix(col, gold, aa(horn - 0.016, stroke) * smoothstep(0.316, 0.371, q.y));
    col = mix(col, blue, aa(head - 0.143, stroke));
    col = inlayEye(col, q - vec2(0.088, 0.329), 0.044, gold, stroke);
    col = mix(wax, col, aa(reach, w) * smoothstep(0.0, 0.02, growR));
    col *= 1.0 - 0.53 * relief * bell(32.0 * rim);
    col = mix(col, cream, aa(abs(rim - 0.043) - 0.008, w));
    return mix(col, ink, aa(rim - 0.014, w));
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

fn wrap2(p: vec2f) -> vec2f {
    return fract(p + vec2f(0.5)) - vec2f(0.5);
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

fn hexCell(point: vec2f) -> vec2f {
    var period: vec2f = vec2f(1.0, 1.73205081);
    var a: vec2f = wrap2(point / period) * period;
    var b: vec2f = wrap2(point / period - vec2f(0.5)) * period;
    return mix(a, b, step(dot(b, b), dot(a, a)));
}

fn hexRadius(point: vec2f) -> f32 {
    var v: vec2f = abs(point);
    return max(v.x, dot(v, vec2f(0.5, 0.8660254)));
}

fn inlayEye(base: vec3f, pos: vec2f, size: f32, shell: vec3f, w: f32) -> vec3f {
    var r: f32 = length(pos);
    var ink: vec3f = vec3f(0.042, 0.053, 0.071);
    var iris: vec3f = mix(base, ink, aa(r - size * 1.14, w));
    iris = mix(iris, shell, aa(r - size * 0.94, w));
    iris = mix(iris, ink, aa(r - size * 0.55, w));
    var shine: f32 = length(pos - size * vec2f(-0.19, 0.31));
    return mix(iris, vec3f(1.0), aa(shine - 0.187 * size, w));
}


fn sectionAt(x: f32) -> f32 {
    var v: f32 = clamp(x / 6.24 + 0.5, 0.0, 1.0);
    return mix(v, smoothstep(0.0, 1.0, v), 0.146);
}

fn beetleEdge(pos: vec2f, id: vec2f, normal: vec2f, wave: f32) -> f32 {
    var midpoint: vec2f = id + 0.5 * normal;
    var delta: vec2f = pos - midpoint;
    var tangent: vec2f = vec2f(-normal.y, normal.x);
    var k: f32 = dot(delta, tangent);
    var cap: f32 = 1.0 - smoothstep(0.127, 0.277, abs(k));
    var span: f32 = sectionAt(midpoint.x + wave);
    var shoulder: f32 = 0.116 * cos(20.0 * k) * normal.y;
    var side: f32 = normal.x * (0.09 * sin(17.0 * delta.y) - 0.026 * cos(28.0 * delta.y));
    var offset: f32 = mix(side, shoulder, abs(normal.y) * 1.1547);
    return cap * span * offset - dot(delta, normal);
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var plane: vec2f = p * 2.57;
    var w: f32 = px() * 2.61;
    var v: vec2f = hexCell(plane);
    var id: vec2f = plane - v;
    var wave: f32 = travelAmount() * (0.98 * sin(t - 0.39) + 0.114 * sin(3.0 * t + 1.75));
    var owner: vec2f = id;
    var rim: f32 = 1.0;
    for (var i: i32 = 0; i < 6; i++) {
        var n: vec2f = rot(vec2f(1.0, 0.0), f32(i) * PI / 3.0);
        var d: f32 = beetleEdge(plane, id, n, wave);
        rim = min(rim, abs(d));
        if (d < 0.0) { owner = id + n; }
    }
    var localUV: vec2f = plane - owner;
    var axis: f32 = floor(owner.x * 2.0 + 0.51);
    var band: f32 = 0.5 * axis + wave;
    var growth: f32 = sectionAt(band);
    var hatch: f32 = smoothstep(0.25, 1.0, growth);
    var cycle: f32 = 2.0 * t - 0.94 * axis;
    var openAngle: f32 = (0.048 + 0.302 * shape + 0.299 * travelAmount() * pulse(cycle)) * hatch;
    var size: f32 = max(0.12, min(1.0, 1.278 * growth));
    var insect: vec2f = localUV / size;
    var x: f32 = insect.x - growth * 0.029 * sin(8.0 * insect.y);
    var q: vec2f = vec2f(abs(x), insect.y);
    var stroke: f32 = w / size;
    var field: f32 = hexRadius(localUV);
    var tone: f32 = fract(axis / 3.0 + 0.05);
    var gold: vec3f = vec3f(0.989, 0.67, 0.217);
    var cream: vec3f = vec3f(1.0, 0.922, 0.653);
    var ink: vec3f = vec3f(0.036, 0.088, 0.145);
    var blue: vec3f = vec3f(0.106, 0.602, 0.631);
    var facet: f32 = floor(angleOf(localUV) * 3.0 / PI + 0.5);
    var wax: vec3f = mix(vec3f(0.897, 0.352, 0.092), cream, tone);
    wax *= 0.932 + 0.2 * relief * cos(facet * PI / 3.0 - 1.9 + 0.89 * travelAmount() * sin(cycle));
    wax *= 1.0 - 0.29 * relief * smoothstep(0.349, 0.47, field);
    var growR: f32 = 0.616 * growth;
    var reach: f32 = field - growR - 0.07 * growth * growth * cos(3.0 * angleOf(localUV));
    var knee: f32 = q.y + q.x * (0.577 + 0.09 * sin(cycle) * travelAmount());
    var legs: f32 = cell(4.61 * knee);
    var joint: f32 = max(abs(legs) - 0.163, abs(q.y) - 0.379);
    var col: vec3f = mix(ink, mix(gold, blue, tone), aa(joint, stroke * 4.61));
    var shell: f32 = max(q.x - 0.224, abs(q.y + 0.084) + 0.57735 * q.x - 0.405);
    var plate: f32 = cell(5.19 * (q.y + 0.57735 * q.x) + 0.18 * travelAmount() * sin(cycle + 1.57));
    col = mix(col, blue * (0.68 + 0.42 * cos(TAU * plate)), aa(shell, stroke));
    col = mix(col, ink, aa(abs(shell) - 0.011, stroke));
    var wing: vec2f = rot(q - vec2f(0.017, 0.211), -openAngle);
    var tear: f32 = length((wing + vec2f(-0.145, 0.234)) * vec2f(1.619, 0.876));
    var oval: f32 = max(tear - 0.241 * sqrt(hatch), 0.042 - rim);
    var stripe: f32 = cell(12.09 * wing.x + 0.229 * sin(11.0 * wing.y));
    var amber: vec3f = mix(gold, vec3f(0.878, 0.174, 0.036), smoothstep(-0.52, 0.0, wing.y));
    amber *= 1.0 - 0.37 * bell(9.43 * stripe);
    var spot: f32 = length(wing - vec2f(0.169, -0.232)) - 0.047 * hatch;
    amber = mix(amber, ink, aa(spot, stroke));
    amber = mix(amber, cream, aa(abs(spot) - 0.009, stroke));
    amber += relief * vec3f(0.53, 0.47, 0.371) * bell(32.0 * (wing.x - 0.065 + 0.038 * sin(cycle)));
    col *= 1.0 - 0.83 * relief * bell(19.7 * oval) * hatch;
    col = mix(col, amber, aa(oval, stroke));
    col = mix(col, ink, aa(abs(oval) - 0.009, stroke));
    var head: f32 = length((q - vec2f(0.0, 0.311)) * vec2f(0.851, 1.132));
    var horn: f32 = abs(q.x - 0.069 - 1.87 * (q.y - 0.343) * (q.y - 0.343));
    col = mix(col, gold, aa(horn - 0.016, stroke) * smoothstep(0.316, 0.371, q.y));
    col = mix(col, blue, aa(head - 0.143, stroke));
    col = inlayEye(col, q - vec2f(0.088, 0.329), 0.044, gold, stroke);
    col = mix(wax, col, aa(reach, w) * smoothstep(0.0, 0.02, growR));
    col *= 1.0 - 0.53 * relief * bell(32.0 * rim);
    col = mix(col, cream, aa(abs(rim - 0.043) - 0.008, w));
    return mix(col, ink, aa(rim - 0.014, w));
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
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(i))t.shaders[a]={...n}}t&&r&&(t.help=r);var v="tiles/honeyArmour",u="tiles",m="honeyArmour",p=t;export{p as default,v as effectId,m as effectName,r as help,u as namespace};
