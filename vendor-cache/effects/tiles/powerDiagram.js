/* tiles/powerDiagram */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Power Diagram",func:"powerDiagram",namespace:"tiles",description:"Translucent polygons exchange territory as their weights change. Tinted bevels on a periodic grid mark the moving bisectors.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"cell weight",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePowerDiagram",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

powerDiagram().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tilePowerDiagram:{glsl:`#version 300 es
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
    vec2 x = p * 3.16;
    vec2 n = floor(x);
    vec2 center = vec2(0.0);
    float best = 8.0;
    float edge = 8.0;
    float seed = 0.0;
    float tide = 0.0;
    for (int i = 0; i < 9; i++) {
        vec2 id = n + vec2(float(i % 3) - 1.0, float(i / 3) - 1.0);
        float key = hash21(ivec2(floor(8.0 * fract(id / 8.0) + vec2(0.01))));
        float h = pulse(45.3 * key + t);
        vec2 u = id + vec2(0.5) + 0.198 * vec2(cos(key * 17.0 + t), sin(key * 23.0 - 2.0 * t)) * travelAmount();
        float d = dot(x - u, x - u) - (0.064 + 0.22 * shape) * h;
        edge = min(edge, max(best, d));
        if (d < best) {
            best = d;
            center = u;
            seed = key;
            tide = h;
        }
    }
    vec2 q = x - center;
    float margin = edge - best;
    vec3 color = mix(vec3(0.025, 0.11, 0.22), vec3(0.11, 0.79, 0.58), seed);
    if (seed > 0.71) { color = mix(vec3(0.98, 0.21, 0.09), vec3(0.91, 0.77, 0.29), tide); }
    float glint = bell(6.1 * (q.x + (seed - 0.5) * q.y - 0.29 * cos(t + seed * 4.1)));
    color *= 0.66 + 0.21 * q.y + 0.31 * tide + 0.22 * pulse(6.2 * margin + 7.8 * seed + t);
    color += (vec3(0.38, 0.54, 0.71) * glint + vec3(0.46, 0.67, 0.91) * bell(28.0 * (margin - 0.133))) * relief;
    color *= 0.094 + 0.906 * smoothstep(0.0, 0.079 + px() * 2.1, margin);
    return color;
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
    var x: vec2f = p * 3.16;
    var n: vec2f = floor(x);
    var center: vec2f = vec2f(0.0);
    var best: f32 = 8.0;
    var edge: f32 = 8.0;
    var seed: f32 = 0.0;
    var tide: f32 = 0.0;
    for (var i: i32 = 0; i < 9; i++) {
        var id: vec2f = n + vec2f(f32(i % 3) - 1.0, f32(i / 3) - 1.0);
        var key: f32 = hash21(vec2i(floor(8.0 * fract(id / 8.0) + vec2f(0.01))));
        var h: f32 = pulse(45.3 * key + t);
        var u: vec2f = id + vec2f(0.5) + 0.198 * vec2f(cos(key * 17.0 + t), sin(key * 23.0 - 2.0 * t)) * travelAmount();
        var d: f32 = dot(x - u, x - u) - (0.064 + 0.22 * shape) * h;
        edge = min(edge, max(best, d));
        if (d < best) {
            best = d;
            center = u;
            seed = key;
            tide = h;
        }
    }
    var q: vec2f = x - center;
    var margin: f32 = edge - best;
    var color: vec3f = mix(vec3f(0.025, 0.11, 0.22), vec3f(0.11, 0.79, 0.58), seed);
    if (seed > 0.71) { color = mix(vec3f(0.98, 0.21, 0.09), vec3f(0.91, 0.77, 0.29), tide); }
    var glint: f32 = bell(6.1 * (q.x + (seed - 0.5) * q.y - 0.29 * cos(t + seed * 4.1)));
    color *= 0.66 + 0.21 * q.y + 0.31 * tide + 0.22 * pulse(6.2 * margin + 7.8 * seed + t);
    color += (vec3f(0.38, 0.54, 0.71) * glint + vec3f(0.46, 0.67, 0.91) * bell(28.0 * (margin - 0.133))) * relief;
    color *= 0.094 + 0.906 * smoothstep(0.0, 0.079 + px() * 2.1, margin);
    return color;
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
`}},a=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(r))n.shaders[i]={...t}}n&&a&&(n.help=a);var c="tiles/powerDiagram",p="tiles",d="powerDiagram",m=n;export{m as default,c as effectId,d as effectName,a as help,p as namespace};
