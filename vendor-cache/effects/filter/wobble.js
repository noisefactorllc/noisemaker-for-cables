/* filter/wobble */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Wobble",namespace:"filter",func:"wobble",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"Wobble animation effect",tags:["transform"],globals:{speed:{type:"float",default:5,uniform:"speed",min:0,max:5,step:.1,zero:0,ui:{label:"speed",control:"slider"}},range:{type:"float",default:.5,uniform:"range",min:0,max:5,step:.05,ui:{label:"range",control:"slider"}},wrap:{type:"int",default:0,uniform:"wrap",choices:{mirror:0,repeat:1,clamp:2},randChoices:[0,1],ui:{label:"wrap",control:"dropdown"}}},passes:[{name:"main",program:"wobble",inputs:{inputTex:"inputTex"},uniforms:{speed:"speed",range:"range",time:"time",wrap:"wrap"},outputs:{fragColor:"outputTex"}}],tiling:"none",tilingReason:"displaces input coordinates by resolution-proportional UV offsets",loopLevel:"exact"});var o={wobble:{glsl:`#version 300 es

precision highp float;
precision highp int;

// Bit-exact 32-bit unsigned integer hash, random, and lattice helpers (GLSL ES 3.00).
// Shared module shared/hash.glsl. Contains no version directive.

uint nm_hash_u32(uint u) {
    uint state = u * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

uint nm_hash_uvec2(uvec2 v) {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y));
}

uint nm_hash_uvec3(uvec3 v) {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y ^ nm_hash_u32(v.z)));
}

uint nm_hash_uvec4(uvec4 v) {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y ^ nm_hash_u32(v.z ^ nm_hash_u32(v.w))));
}

uvec3 nm_pcg3d(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    return v;
}

float nm_hash_to_unorm(uint h) {
    return float(h >> 8u) * (1.0 / 16777216.0);
}

uint nm_seed_u32(int seed) {
    return uint(seed);
}

uint nm_rand_u32(uint seed, uint index) {
    return nm_hash_uvec2(uvec2(seed, index));
}

float nm_rand_f32(uint seed, uint index) {
    return nm_hash_to_unorm(nm_rand_u32(seed, index));
}

int nm_lattice_i32(float x) {
    return int(floor(x));
}

ivec2 nm_lattice_ivec2(vec2 p) {
    return ivec2(floor(p));
}

ivec3 nm_lattice_ivec3(vec3 p) {
    return ivec3(floor(p));
}

uint nm_cell_hash2(ivec2 cell, uint seed) {
    return nm_hash_uvec3(uvec3(uint(cell.x), uint(cell.y), seed));
}

uint nm_cell_hash3(ivec3 cell, uint seed) {
    return nm_hash_uvec4(uvec4(uint(cell.x), uint(cell.y), uint(cell.z), seed));
}

// Wobble effect - offsets the entire frame using noise-driven jitter

uniform sampler2D inputTex;
uniform float time;
uniform float speed;
uniform float range;
uniform float wrap;

in vec2 v_texCoord;
out vec4 fragColor;

const float TAU = 6.28318530717959;
const vec3 X_NOISE_SEED = vec3(17.0, 29.0, 11.0);
const vec3 Y_NOISE_SEED = vec3(41.0, 23.0, 7.0);

// Lattice hash: PCG3D over the integer corner, so WebGL2 and WebGPU agree
// bit-for-bit; the fold keeps negative corners unique.
float hash31(ivec3 cell) {
    uvec3 folded = uvec3(
        uint(cell.x >= 0 ? cell.x * 2 : -cell.x * 2 + 1),
        uint(cell.y >= 0 ? cell.y * 2 : -cell.y * 2 + 1),
        uint(cell.z >= 0 ? cell.z * 2 : -cell.z * 2 + 1)
    );
    return float(nm_pcg3d(folded).x) / float(0xffffffffu);
}

float noise3d(vec3 p) {
    ivec3 i = ivec3(floor(p));
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i);
    float n100 = hash31(i + ivec3(1, 0, 0));
    float n010 = hash31(i + ivec3(0, 1, 0));
    float n110 = hash31(i + ivec3(1, 1, 0));
    float n001 = hash31(i + ivec3(0, 0, 1));
    float n101 = hash31(i + ivec3(1, 0, 1));
    float n011 = hash31(i + ivec3(0, 1, 1));
    float n111 = hash31(i + ivec3(1, 1, 1));

    float x0 = mix(n000, n100, f.x);
    float x1 = mix(n010, n110, f.x);
    float x2 = mix(n001, n101, f.x);
    float x3 = mix(n011, n111, f.x);

    float y0 = mix(x0, x1, f.y);
    float y1 = mix(x2, x3, f.y);

    return mix(y0, y1, f.z);
}

float simplexValue(float t, float spd, vec3 seed) {
    float angle = t * TAU;
    // Include speed in the noise coordinates so output varies with speed even at time=0
    float z = cos(angle) * spd + seed.x + spd * 0.317;
    float w = sin(angle) * spd + seed.y + spd * 0.519;
    float n = noise3d(vec3(z, w, seed.z + spd * 0.1));
    return clamp(n, 0.0, 1.0);
}

vec2 applyWrap(vec2 uv) {
    int mode = int(wrap);
    if (mode == 0) {
        return abs(mod(uv + 1.0, 2.0) - 1.0);  // mirror
    } else if (mode == 1) {
        return fract(uv);  // repeat
    }
    return clamp(uv, 0.0, 1.0);  // clamp
}

void main() {
    // Speed directly affects the noise sampling position
    // This ensures changing speed produces different noise values
    float spd = max(speed, 0.001);
    float r = max(range, 0.0);

    // Compute jitter offsets - speed affects both the noise input and output scale
    float xRandom = simplexValue(time + speed * 0.1, spd, X_NOISE_SEED);
    float yRandom = simplexValue(time + speed * 0.1, spd, Y_NOISE_SEED);

    // Scale offset by range - controls displacement amount
    float offsetScale = r * (0.01 + speed * 0.02);
    vec2 offset = (vec2(xRandom, yRandom) - 0.5) * offsetScale;

    // Apply offset to texture coordinate
    vec2 sampleCoord = v_texCoord + offset;
    sampleCoord = applyWrap(sampleCoord);

    vec4 sampled = texture(inputTex, sampleCoord);

    fragColor = sampled;
}
`,wgsl:`// Wobble effect - offsets the entire frame using noise-driven jitter

// Bit-exact 32-bit unsigned integer hash, random, and lattice helpers (WGSL).
// Shared module shared/hash.wgsl. Contains no enable or requires directive.

fn nm_hash_u32(u: u32) -> u32 {
    let state: u32 = u * 747796405u + 2891336453u;
    let word: u32 = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

fn nm_hash_uvec2(v: vec2<u32>) -> u32 {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y));
}

fn nm_hash_uvec3(v: vec3<u32>) -> u32 {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y ^ nm_hash_u32(v.z)));
}

fn nm_hash_uvec4(v: vec4<u32>) -> u32 {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y ^ nm_hash_u32(v.z ^ nm_hash_u32(v.w))));
}

fn nm_pcg3d(v_in: vec3<u32>) -> vec3<u32> {
    var v: vec3<u32> = v_in * 1664525u + 1013904223u;
    v.x = v.x + v.y * v.z;
    v.y = v.y + v.z * v.x;
    v.z = v.z + v.x * v.y;
    v = v ^ (v >> vec3<u32>(16u));
    v.x = v.x + v.y * v.z;
    v.y = v.y + v.z * v.x;
    v.z = v.z + v.x * v.y;
    return v;
}

fn nm_hash_to_unorm(h: u32) -> f32 {
    return f32(h >> 8u) * (1.0 / 16777216.0);
}

fn nm_seed_u32(seed: i32) -> u32 {
    return bitcast<u32>(seed);
}

fn nm_rand_u32(seed: u32, index: u32) -> u32 {
    return nm_hash_uvec2(vec2<u32>(seed, index));
}

fn nm_rand_f32(seed: u32, index: u32) -> f32 {
    return nm_hash_to_unorm(nm_rand_u32(seed, index));
}

fn nm_lattice_i32(x: f32) -> i32 {
    return i32(floor(x));
}

fn nm_lattice_ivec2(p: vec2<f32>) -> vec2<i32> {
    return vec2<i32>(floor(p));
}

fn nm_lattice_ivec3(p: vec3<f32>) -> vec3<i32> {
    return vec3<i32>(floor(p));
}

fn nm_cell_hash2(cell: vec2<i32>, seed: u32) -> u32 {
    return nm_hash_uvec3(vec3<u32>(bitcast<u32>(cell.x), bitcast<u32>(cell.y), seed));
}

fn nm_cell_hash3(cell: vec3<i32>, seed: u32) -> u32 {
    return nm_hash_uvec4(vec4<u32>(bitcast<u32>(cell.x), bitcast<u32>(cell.y), bitcast<u32>(cell.z), seed));
}

struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) uv: vec2<f32>,
}

@group(0) @binding(0) var u_sampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> speed: f32;
@group(0) @binding(3) var<uniform> range: f32;
@group(0) @binding(4) var<uniform> time: f32;
@group(0) @binding(5) var<uniform> wrap: i32;

const TAU: f32 = 6.28318530717959;
const X_NOISE_SEED: vec3<f32> = vec3<f32>(17.0, 29.0, 11.0);
const Y_NOISE_SEED: vec3<f32> = vec3<f32>(41.0, 23.0, 7.0);

// Lattice hash: PCG3D over the integer corner, so WebGL2 and WebGPU agree
// bit-for-bit; the fold keeps negative corners unique.
fn hash31(cell: vec3<i32>) -> f32 {
    let folded = vec3<u32>(
        select(u32(-cell.x) * 2u + 1u, u32(cell.x) * 2u, cell.x >= 0),
        select(u32(-cell.y) * 2u + 1u, u32(cell.y) * 2u, cell.y >= 0),
        select(u32(-cell.z) * 2u + 1u, u32(cell.z) * 2u, cell.z >= 0)
    );
    return f32(nm_pcg3d(folded).x) / f32(0xffffffffu);
}

fn noise3d(p: vec3<f32>) -> f32 {
    let i = vec3<i32>(floor(p));
    var f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    let n000 = hash31(i);
    let n100 = hash31(i + vec3<i32>(1, 0, 0));
    let n010 = hash31(i + vec3<i32>(0, 1, 0));
    let n110 = hash31(i + vec3<i32>(1, 1, 0));
    let n001 = hash31(i + vec3<i32>(0, 0, 1));
    let n101 = hash31(i + vec3<i32>(1, 0, 1));
    let n011 = hash31(i + vec3<i32>(0, 1, 1));
    let n111 = hash31(i + vec3<i32>(1, 1, 1));

    let x0 = mix(n000, n100, f.x);
    let x1 = mix(n010, n110, f.x);
    let x2 = mix(n001, n101, f.x);
    let x3 = mix(n011, n111, f.x);

    let y0 = mix(x0, x1, f.y);
    let y1 = mix(x2, x3, f.y);

    return mix(y0, y1, f.z);
}

fn simplexValue(t: f32, spd: f32, seed: vec3<f32>) -> f32 {
    let angle = t * TAU;
    // Include speed in the noise coordinates so output varies with speed even at time=0
    let z = cos(angle) * spd + seed.x + spd * 0.317;
    let w = sin(angle) * spd + seed.y + spd * 0.519;
    let n = noise3d(vec3<f32>(z, w, seed.z + spd * 0.1));
    return clamp(n, 0.0, 1.0);
}

fn applyWrap(uv: vec2<f32>) -> vec2<f32> {
    if (wrap == 0) {
        // Mirror: abs(mod(uv + 1, 2) - 1)
        let mx = abs((uv.x + 1.0) - floor((uv.x + 1.0) * 0.5) * 2.0 - 1.0);
        let my = abs((uv.y + 1.0) - floor((uv.y + 1.0) * 0.5) * 2.0 - 1.0);
        return vec2<f32>(mx, my);
    } else if (wrap == 1) {
        return fract(uv);  // repeat
    }
    return clamp(uv, vec2<f32>(0.0), vec2<f32>(1.0));  // clamp
}

@fragment
fn main(in: VertexOutput) -> @location(0) vec4<f32> {
    // Speed directly affects the noise sampling position
    // This ensures changing speed produces different noise values
    let spd = max(speed, 0.001);
    let r = max(range, 0.0);

    // Compute jitter offsets - speed affects both the noise input and output scale
    let xRandom = simplexValue(time + speed * 0.1, spd, X_NOISE_SEED);
    let yRandom = simplexValue(time + speed * 0.1, spd, Y_NOISE_SEED);

    // Scale offset by range - controls displacement amount
    let offsetScale = r * (0.01 + speed * 0.02);
    let offset = (vec2<f32>(xRandom, yRandom) - 0.5) * offsetScale;

    // Apply offset to texture coordinate
    // The output-normalized coordinate, as the GLSL's gl_FragCoord /
    // resolution; the default vertex uv has a bottom-left origin, so it is
    // flipped vertically.
    var sampleCoord = vec2<f32>(in.uv.x, 1.0 - in.uv.y) + offset;
    sampleCoord = applyWrap(sampleCoord);

    let sampled = textureSample(inputTex, u_sampler, sampleCoord);

    return sampled;
}
`}},a=`# wobble

Wobble animation effect

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| speed | float | 5.0 | 0-5 | Animation speed |
| range | float | 0.5 | 0-5 | Wobble amplitude |
| wrap | int | mirror | mirror/repeat/clamp | Wrap |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .wobble()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(o).length>0){t.shaders||(t.shaders={});for(let[s,n]of Object.entries(o))t.shaders[s]={...n}}t&&a&&(t.help=a);var c="filter/wobble",p="filter",d="wobble",h=t;export{h as default,c as effectId,d as effectName,a as help,p as namespace};
