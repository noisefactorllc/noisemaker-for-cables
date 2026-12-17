/* tiles/dragonflyGlass */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Dragonfly Glass",func:"dragonflyGlass",namespace:"tiles",description:"Thin wing membranes shimmer between raised copper veins. Stretch the individual cells into long panes.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"cell length",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileDragonflyGlass",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

dragonflyGlass().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var r={tileDragonflyGlass:{glsl:`#version 300 es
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

float cell(float x) {
    return fract(x + 0.5) - 0.5;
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
    vec2 q = rot(p, 0.46) * vec2(6.7 - 4.4 * shape, 6.8);
    q += vec2(0.24 * q.y + travelAmount() * 0.68 * sin(t), 0.45 * sin(q.x * 0.88) + travelAmount() * 0.41 * cos(t));
    vec4 h = facets(q, 0.78);
    float arch = 0.5 - abs(cell(q.y * 0.25 + 0.032 * sin(q.x * 1.33)));
    float d = min(h.z, arch * 1.05);
    float film = 0.84 * h.w + 0.43 * length(h.xy) + 0.53 * noise2(q * 1.5) + 0.13 * bell(h.z * 13.0);
    float gloss = sin(q.y * 0.79 - q.x * 1.3 + 2.3 * travelAmount() * sin(2.0 * t + 0.24 * q.x));
    vec3 membrane = vec3(0.47, 0.59, 0.64) + vec3(0.17, 0.20, 0.23) * cos(vec3(4.2, 2.1, 0.4) + vec3(4.7 * film + gloss * 2.9));
    membrane *= 0.65 + 0.21 * gloss + 0.095 * noise2(q * 48.0);
    membrane += vec3(0.48, 0.78, 0.75) * relief * bell((gloss - 0.83 + 0.37 * h.x) * 6.7);
    vec3 vein = vec3(0.084, 0.057, 0.062) + vec3(0.92, 0.52, 0.18) * relief * bell((d - 0.017) * 92.0) * (0.61 + 0.32 * gloss);
    membrane *= 1.0 - 0.58 * relief * bell(arch * 12.0);
    membrane += vec3(0.52, 0.87, 0.98) * relief * 0.34 * bell((d - 0.064) * 62.0);
    return mix(vein, membrane * (1.0 - relief * 0.72 * bell(14.0 * d)), smoothstep(0.019, 0.029 + px() * 4.8, d));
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

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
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
    var q: vec2f = rot(p, 0.46) * vec2f(6.7 - 4.4 * shape, 6.8);
    q += vec2f(0.24 * q.y + travelAmount() * 0.68 * sin(t), 0.45 * sin(q.x * 0.88) + travelAmount() * 0.41 * cos(t));
    var h: vec4f = facets(q, 0.78);
    var arch: f32 = 0.5 - abs(cell(q.y * 0.25 + 0.032 * sin(q.x * 1.33)));
    var d: f32 = min(h.z, arch * 1.05);
    var film: f32 = 0.84 * h.w + 0.43 * length(h.xy) + 0.53 * noise2(q * 1.5) + 0.13 * bell(h.z * 13.0);
    var gloss: f32 = sin(q.y * 0.79 - q.x * 1.3 + 2.3 * travelAmount() * sin(2.0 * t + 0.24 * q.x));
    var membrane: vec3f = vec3f(0.47, 0.59, 0.64) + vec3f(0.17, 0.20, 0.23) * cos(vec3f(4.2, 2.1, 0.4) + vec3f(4.7 * film + gloss * 2.9));
    membrane *= 0.65 + 0.21 * gloss + 0.095 * noise2(q * 48.0);
    membrane += vec3f(0.48, 0.78, 0.75) * relief * bell((gloss - 0.83 + 0.37 * h.x) * 6.7);
    var vein: vec3f = vec3f(0.084, 0.057, 0.062) + vec3f(0.92, 0.52, 0.18) * relief * bell((d - 0.017) * 92.0) * (0.61 + 0.32 * gloss);
    membrane *= 1.0 - 0.58 * relief * bell(arch * 12.0);
    membrane += vec3f(0.52, 0.87, 0.98) * relief * 0.34 * bell((d - 0.064) * 62.0);
    return mix(vein, membrane * (1.0 - relief * 0.72 * bell(14.0 * d)), smoothstep(0.019, 0.029 + px() * 4.8, d));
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
`}},a=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&a&&(t.help=a);var u="tiles/dragonflyGlass",v="tiles",h="dragonflyGlass",p=t;export{p as default,u as effectId,h as effectName,a as help,v as namespace};
