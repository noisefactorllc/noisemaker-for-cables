/* tiles/velvetPaws */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Velvet Paws",func:"velvetPaws",namespace:"tiles",description:"Checkers develop stepped edges, then paired notches and almond-shaped openings. The notches become ears in the jaw of the next lacquer mask.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"ear length",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileVelvetPaws",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

velvetPaws().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileVelvetPaws:{glsl:`#version 300 es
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

float aa(float dist, float width) {
    float w = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

float catBand(float center, float front) {
    float ramp = 5.0 - 20.0 * abs(cell((center - 5.0) / 20.0));
    return clamp(0.543 + 0.179 * (ramp - front), 0.0, 1.0);
}

float cheekCut(float edgeID, float y, float front, float t) {
    float stage = catBand(edgeID, front);
    float parity = 1.0 - 4.0 * fract(0.5 * floor(edgeID));
    float v = cell(y);
    float stairs = smoothstep(0.0, 0.279, stage) * (1.0 - smoothstep(0.31, 0.633, stage));
    float cheeks = smoothstep(0.296, 0.907, stage);
    float shoulder = 0.131 * clamp((0.227 - abs(v)) * 13.1, -1.0, 1.0);
    float bend = -0.104 * sin(TAU * v) + 0.024 * travelAmount() * cos(2.0 * t + PI * edgeID) * sin(2.0 * TAU * v);
    return parity * (stairs * shoulder + cheeks * bend);
}

vec3 pattern(vec2 p, float t) {
    vec2 uv = p * 2.529;
    float w = 2.529 * px();
    float front = travelAmount() * (1.123 * sin(t) + 0.217 * sin(3.0 * t + 1.221));

    // One vertical boundary owns the cut on both sides of each column.
    float boundary = floor(uv.x) + 0.5;
    float bend = cheekCut(boundary, uv.y, front, t);
    float side = uv.x - boundary - bend;
    float colID = floor(uv.x) + step(0.0, side);
    float odd = 2.0 * fract(0.5 * colID);
    float dir = 1.0 - 2.0 * odd;
    float stage = catBand(colID, front);
    float x = uv.x - colID;
    float dx = abs(x);
    float roof = smoothstep(0.0, 0.269, stage) * (1.0 - smoothstep(0.281, 0.618, stage));
    float teeth = smoothstep(0.193, 0.728, stage);
    float eyes = smoothstep(0.377, 0.817, stage);
    float mask = smoothstep(0.539, 0.939, stage);
    float beat = 2.0 * t + PI * colID;
    float height = 0.151 + 0.173 * shape + 0.063 * travelAmount() * sin(beat);
    float point = max(0.0, 1.0 - 5.69 * abs(dx - 0.318));
    float crown = roof * max(0.0, 1.0 - 2.0 * dx) * 0.263;
    float cut = crown + teeth * (height * point + 0.081 * max(0.0, 1.0 - 3.27 * dx));
    float y = cell(dir * uv.y - cut) + cut;
    float row = floor(dir * uv.y - cut + 0.5);
    float seam = min(abs(side), (0.5 - abs(y - cut)) / (1.0 + 0.51 * teeth));
    vec2 q = vec2(dx, y);

    vec3 ink = vec3(0.047, 0.041, 0.092);
    vec3 ochre = vec3(0.941, 0.518, 0.149);
    vec3 indigo = vec3(0.224, 0.174, 0.353);
    vec3 blush = vec3(0.981, 0.537, 0.479);
    vec3 pearl = vec3(1.0, 0.884, 0.677);
    float shade = 2.0 * fract(row * 0.5);
    vec3 fur = mix(ochre, indigo, odd);
    vec3 back = mix(indigo, ochre, odd);
    float outcrop = 0.661 * dx + abs(y - cut) - 0.969 * teeth;
    vec3 col = mix(fur, back, shade * aa(-outcrop - w, w));
    float insert = dx + abs(y - crown);
    float split = smoothstep(0.261, 0.491, stage) * (1.0 - smoothstep(0.469, 0.679, stage));
    float diamond = insert - (0.31 + 0.051 * travelAmount() * sin(beat)) * roof;
    col = mix(col, pearl, aa(diamond, w) * smoothstep(0.0, 0.031, roof));
    col = mix(col, ink, aa(diamond + 0.091, w));
    float angular = abs(dx + 0.73 * abs(y - 0.041) - 0.294) - 0.011;
    col = mix(col, pearl, aa(angular + 0.079 * (1.0 - split), w));

    // The corners of the lozenge separate and grow into the two eyes.
    vec2 lid = q - vec2(0.203 * eyes, 0.052);
    float blink = travelAmount() * pow(pulse(3.0 * t + odd * 2.47 + row * PI), 15.0);
    float almond = mix(0.733 * abs(lid.x), 4.172 * lid.x * lid.x, mask);
    float iris = abs(lid.y) + almond - 0.098 * eyes * (1.0 - 0.891 * blink);
    float pupil = abs(lid.x - 0.03 * sign(x) * dir * travelAmount() * sin(beat)) + 1.17 * lid.y * lid.y;
    col = mix(col, ink, aa(iris + 0.024 - 0.039 * eyes, w));
    col = mix(col, vec3(0.376, 0.921, 0.699), aa(iris + 0.008, w) * smoothstep(0.011, 0.029, pupil + 0.051 * (1.0 - mask)));
    float inner = abs(q.x - 0.318) * 1.43 + abs(q.y - 0.492 - 0.239 * height) - 0.16 * teeth;
    col = mix(col, blush, aa(inner + 0.012, w) * smoothstep(0.011, 0.054, seam));
    float jaw = length((q - vec2(0.089, -0.234)) * vec2(0.813, 1.0)) + 0.021 - 0.244 * mask;
    col = mix(col, pearl, aa(jaw + 0.007, w));
    float nose = max(dx - y - 0.131, y + 0.061);
    float muzzle = abs(length(q - vec2(0.061, -0.139)) - 0.061);
    col = mix(col, ink, aa(nose + 0.061 * (1.0 - mask), w));
    col = mix(col, ink, aa(muzzle + 0.014 - 0.028 * mask, w) * aa(y + 0.139, w));
    float whisker = abs(cell(14.0 * (y + 0.207 - (0.117 + 0.059 * travelAmount() * sin(3.0 * t)) * dx))) / 14.0;
    float reach = max(dx - 0.431 * mask, max(0.151 - dx, abs(y + 0.181) - 0.09));
    col = mix(col, ink, aa(max(reach, whisker - 0.009), w));
    float marking = abs(cell(q.x * 6.83 + 0.51 * q.y * q.y + 0.081 * travelAmount() * cos(beat + 4.31 * y)));
    col = mix(col, ink, 0.51 * aa(marking - mask * 0.243, 6.83 * w) * smoothstep(0.471 - 0.29 * mask, 0.47 + 0.021, y));
    col += pearl * relief * (0.34 * bell(71.0 * (seam - 0.038)) + 0.153 * bell(7.0 * (x - 0.211 * travelAmount() * cos(beat))));
    return mix(col, ink, aa(seam - 0.013, w));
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

fn aa(dist: f32, width: f32) -> f32 {
    var w: f32 = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn catBand(center: f32, front: f32) -> f32 {
    var ramp: f32 = 5.0 - 20.0 * abs(cell((center - 5.0) / 20.0));
    return clamp(0.543 + 0.179 * (ramp - front), 0.0, 1.0);
}

fn cheekCut(edgeID: f32, y: f32, front: f32, t: f32) -> f32 {
    var stage: f32 = catBand(edgeID, front);
    var parity: f32 = 1.0 - 4.0 * fract(0.5 * floor(edgeID));
    var v: f32 = cell(y);
    var stairs: f32 = smoothstep(0.0, 0.279, stage) * (1.0 - smoothstep(0.31, 0.633, stage));
    var cheeks: f32 = smoothstep(0.296, 0.907, stage);
    var shoulder: f32 = 0.131 * clamp((0.227 - abs(v)) * 13.1, -1.0, 1.0);
    var bend: f32 = -0.104 * sin(TAU * v) + 0.024 * travelAmount() * cos(2.0 * t + PI * edgeID) * sin(2.0 * TAU * v);
    return parity * (stairs * shoulder + cheeks * bend);
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var uv: vec2f = p * 2.529;
    var w: f32 = 2.529 * px();
    var front: f32 = travelAmount() * (1.123 * sin(t) + 0.217 * sin(3.0 * t + 1.221));

    // One vertical boundary owns the cut on both sides of each column.
    var boundary: f32 = floor(uv.x) + 0.5;
    var bend: f32 = cheekCut(boundary, uv.y, front, t);
    var side: f32 = uv.x - boundary - bend;
    var colID: f32 = floor(uv.x) + step(0.0, side);
    var odd: f32 = 2.0 * fract(0.5 * colID);
    var dir: f32 = 1.0 - 2.0 * odd;
    var stage: f32 = catBand(colID, front);
    var x: f32 = uv.x - colID;
    var dx: f32 = abs(x);
    var roof: f32 = smoothstep(0.0, 0.269, stage) * (1.0 - smoothstep(0.281, 0.618, stage));
    var teeth: f32 = smoothstep(0.193, 0.728, stage);
    var eyes: f32 = smoothstep(0.377, 0.817, stage);
    var mask: f32 = smoothstep(0.539, 0.939, stage);
    var beat: f32 = 2.0 * t + PI * colID;
    var height: f32 = 0.151 + 0.173 * shape + 0.063 * travelAmount() * sin(beat);
    var point: f32 = max(0.0, 1.0 - 5.69 * abs(dx - 0.318));
    var crown: f32 = roof * max(0.0, 1.0 - 2.0 * dx) * 0.263;
    var cut: f32 = crown + teeth * (height * point + 0.081 * max(0.0, 1.0 - 3.27 * dx));
    var y: f32 = cell(dir * uv.y - cut) + cut;
    var row: f32 = floor(dir * uv.y - cut + 0.5);
    var seam: f32 = min(abs(side), (0.5 - abs(y - cut)) / (1.0 + 0.51 * teeth));
    var q: vec2f = vec2f(dx, y);

    var ink: vec3f = vec3f(0.047, 0.041, 0.092);
    var ochre: vec3f = vec3f(0.941, 0.518, 0.149);
    var indigo: vec3f = vec3f(0.224, 0.174, 0.353);
    var blush: vec3f = vec3f(0.981, 0.537, 0.479);
    var pearl: vec3f = vec3f(1.0, 0.884, 0.677);
    var shade: f32 = 2.0 * fract(row * 0.5);
    var fur: vec3f = mix(ochre, indigo, odd);
    var back: vec3f = mix(indigo, ochre, odd);
    var outcrop: f32 = 0.661 * dx + abs(y - cut) - 0.969 * teeth;
    var col: vec3f = mix(fur, back, shade * aa(-outcrop - w, w));
    var insert: f32 = dx + abs(y - crown);
    var split: f32 = smoothstep(0.261, 0.491, stage) * (1.0 - smoothstep(0.469, 0.679, stage));
    var diamond: f32 = insert - (0.31 + 0.051 * travelAmount() * sin(beat)) * roof;
    col = mix(col, pearl, aa(diamond, w) * smoothstep(0.0, 0.031, roof));
    col = mix(col, ink, aa(diamond + 0.091, w));
    var angular: f32 = abs(dx + 0.73 * abs(y - 0.041) - 0.294) - 0.011;
    col = mix(col, pearl, aa(angular + 0.079 * (1.0 - split), w));

    // The corners of the lozenge separate and grow into the two eyes.
    var lid: vec2f = q - vec2f(0.203 * eyes, 0.052);
    var blink: f32 = travelAmount() * pow(pulse(3.0 * t + odd * 2.47 + row * PI), 15.0);
    var almond: f32 = mix(0.733 * abs(lid.x), 4.172 * lid.x * lid.x, mask);
    var iris: f32 = abs(lid.y) + almond - 0.098 * eyes * (1.0 - 0.891 * blink);
    var pupil: f32 = abs(lid.x - 0.03 * sign(x) * dir * travelAmount() * sin(beat)) + 1.17 * lid.y * lid.y;
    col = mix(col, ink, aa(iris + 0.024 - 0.039 * eyes, w));
    col = mix(col, vec3f(0.376, 0.921, 0.699), aa(iris + 0.008, w) * smoothstep(0.011, 0.029, pupil + 0.051 * (1.0 - mask)));
    var inner: f32 = abs(q.x - 0.318) * 1.43 + abs(q.y - 0.492 - 0.239 * height) - 0.16 * teeth;
    col = mix(col, blush, aa(inner + 0.012, w) * smoothstep(0.011, 0.054, seam));
    var jaw: f32 = length((q - vec2f(0.089, -0.234)) * vec2f(0.813, 1.0)) + 0.021 - 0.244 * mask;
    col = mix(col, pearl, aa(jaw + 0.007, w));
    var nose: f32 = max(dx - y - 0.131, y + 0.061);
    var muzzle: f32 = abs(length(q - vec2f(0.061, -0.139)) - 0.061);
    col = mix(col, ink, aa(nose + 0.061 * (1.0 - mask), w));
    col = mix(col, ink, aa(muzzle + 0.014 - 0.028 * mask, w) * aa(y + 0.139, w));
    var whisker: f32 = abs(cell(14.0 * (y + 0.207 - (0.117 + 0.059 * travelAmount() * sin(3.0 * t)) * dx))) / 14.0;
    var reach: f32 = max(dx - 0.431 * mask, max(0.151 - dx, abs(y + 0.181) - 0.09));
    col = mix(col, ink, aa(max(reach, whisker - 0.009), w));
    var marking: f32 = abs(cell(q.x * 6.83 + 0.51 * q.y * q.y + 0.081 * travelAmount() * cos(beat + 4.31 * y)));
    col = mix(col, ink, 0.51 * aa(marking - mask * 0.243, 6.83 * w) * smoothstep(0.471 - 0.29 * mask, 0.47 + 0.021, y));
    col += pearl * relief * (0.34 * bell(71.0 * (seam - 0.038)) + 0.153 * bell(7.0 * (x - 0.211 * travelAmount() * cos(beat))));
    return mix(col, ink, aa(seam - 0.013, w));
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
`}},i=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(r))n.shaders[a]={...t}}n&&i&&(n.help=i);var u="tiles/velvetPaws",m="tiles",d="velvetPaws",p=n;export{p as default,u as effectId,d as effectName,i as help,m as namespace};
