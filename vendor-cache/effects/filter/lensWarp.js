/* filter/lensWarp */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Lens Warp",namespace:"filter",func:"lensWarp",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"Noise-driven radial lens distortion",tags:["distort"],globals:{displacement:{type:"float",default:.0625,uniform:"displacement",min:0,max:.25,step:.005,zero:0,ui:{label:"displacement",control:"slider"}},antialias:{type:"boolean",default:!0,uniform:"antialias",ui:{label:"antialias",control:"checkbox"}}},passes:[{name:"main",program:"lensWarp",inputs:{inputTex:"inputTex"},uniforms:{displacement:"displacement"},outputs:{fragColor:"outputTex"}}],tiling:"none",tilingReason:"displaces input coordinates by resolution-proportional Perlin UV offsets"});var l={lensWarp:{glsl:`/*
 * Lens Warp - Noise-driven radial lens distortion
 * Follows filter/warp pattern: Perlin noise displacement with singularity mask
 */

#ifdef GL_ES
precision highp float;
precision highp int;
#endif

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

uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float time;
uniform float displacement;
uniform float speed;
uniform bool antialias;

out vec4 fragColor;

#define PI 3.14159265359
#define TAU 6.28318530718

// Integer PCG PRNG via shared/hash.glsl
vec3 prng_i32(ivec3 p) {
    uvec3 folded = uvec3(
        p.x >= 0 ? uint(p.x) * 2u : uint(-p.x) * 2u + 1u,
        p.y >= 0 ? uint(p.y) * 2u : uint(-p.y) * 2u + 1u,
        p.z >= 0 ? uint(p.z) * 2u : uint(-p.z) * 2u + 1u
    );
    uvec3 h = nm_pcg3d(folded);
    return vec3(nm_hash_to_unorm(h.x), nm_hash_to_unorm(h.y), nm_hash_to_unorm(h.z));
}

float smootherstep(float x) {
    return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

float smoothlerp(float x, float a, float b) {
    return a + smootherstep(x) * (b - a);
}

float grid(vec2 st, ivec2 cell, float loopT) {
    float angle = prng_i32(ivec3(cell, 1)).r * TAU;
    angle += loopT * TAU * speed;
    vec2 gradient = vec2(cos(angle), sin(angle));
    vec2 dist = st - vec2(cell);
    return dot(gradient, dist);
}

float perlinNoise(vec2 st, vec2 noiseScale, float loopT) {
    st *= noiseScale;
    vec2 cell = floor(st);
    ivec2 cellI = ivec2(cell);
    float tl = grid(st, cellI, loopT);
    float tr = grid(st, cellI + ivec2(1, 0), loopT);
    float bl = grid(st, cellI + ivec2(0, 1), loopT);
    float br = grid(st, cellI + ivec2(1, 1), loopT);
    float upper = smoothlerp(st.x - cell.x, tl, tr);
    float lower = smoothlerp(st.x - cell.x, bl, br);
    float val = smoothlerp(st.y - cell.y, upper, lower);
    return val * 0.5 + 0.5;
}

void main() {
    vec2 fullRes = fullResolution.x > 0.0 ? fullResolution : resolution;
    float aspectRatio = fullRes.x / fullRes.y;
    vec2 uv = (gl_FragCoord.xy + tileOffset) / fullRes;
    float loopT = fract(time);

    // Clamp displacement to stay within overlap and avoid seams
    float maxDisplacementUV = 256.0 / fullRes.x;
    float clampedDisplacement = clamp(displacement, -maxDisplacementUV, maxDisplacementUV);

    // Singularity mask: distance from center, pow(5)
    // Concentrates warp at edges, center stays stable
    vec2 delta = abs(uv - vec2(0.5));
    vec2 scaled = vec2(delta.x * aspectRatio, delta.y);
    float maxRadius = length(vec2(aspectRatio * 0.5, 0.5));
    float mask = pow(clamp(length(scaled) / maxRadius, 0.0, 1.0), 5.0);

    // Two independent Perlin noise fields for X and Y displacement
    vec2 noiseCoord = uv * vec2(aspectRatio, 1.0);
    float noiseX = perlinNoise(noiseCoord + 42.0, vec2(2.0), loopT);
    float noiseY = perlinNoise(noiseCoord + 97.0, vec2(2.0), loopT);

    // Apply displacement, masked to edges
    uv.x += (noiseX - 0.5) * clampedDisplacement * mask;
    uv.y += (noiseY - 0.5) * clampedDisplacement * mask;

    // Wrap (mirror)
    uv = abs(mod(uv + 1.0, 2.0) - 1.0);

    // Convert to local UV for tile-aware sampling
    vec2 localUV = (uv * fullRes - tileOffset) / resolution;
    localUV = clamp(localUV, 0.0, 1.0);

    if (antialias) {
        vec2 dx = dFdx(uv);
        vec2 dy = dFdy(uv);
        vec4 col = vec4(0.0);
        
        vec2 sUV = ((uv + dx * -0.375 + dy * -0.125) * fullRes - tileOffset) / resolution;
        col += texture(inputTex, clamp(sUV, 0.0, 1.0));
        
        sUV = ((uv + dx *  0.125 + dy * -0.375) * fullRes - tileOffset) / resolution;
        col += texture(inputTex, clamp(sUV, 0.0, 1.0));
        
        sUV = ((uv + dx *  0.375 + dy *  0.125) * fullRes - tileOffset) / resolution;
        col += texture(inputTex, clamp(sUV, 0.0, 1.0));
        
        sUV = ((uv + dx * -0.125 + dy *  0.375) * fullRes - tileOffset) / resolution;
        col += texture(inputTex, clamp(sUV, 0.0, 1.0));
        
        fragColor = col * 0.25;
    } else {
        fragColor = texture(inputTex, localUV);
    }
}`,wgsl:`/*
 * Lens Warp - Noise-driven radial lens distortion
 * Follows filter/warp pattern: Perlin noise displacement with singularity mask
 *
 * Tile-aware, mirroring glsl/lensWarp.glsl. The non-tiling path
 * (tileOffset=(0,0)) is byte-identical to the previous shader, so
 * normal-size output is unchanged (zero baseline regression by
 * construction). When tiling, distortion is computed in GLOBAL frame
 * coordinates and the displacement is clamped to <=256px.
 */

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

struct Uniforms {
    displacement: f32,
    antialias: i32,
    tileOffset: vec2<f32>,
    fullResolution: vec2<f32>,
}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> uniforms: Uniforms;
@group(0) @binding(3) var<uniform> time: f32;
@group(0) @binding(4) var<uniform> speed: f32;

const PI: f32 = 3.14159265359;
const TAU: f32 = 6.28318530718;

fn prng_i32(p: vec3<i32>) -> vec3<f32> {
    let folded = vec3<u32>(
        select(u32(-p.x) * 2u + 1u, u32(p.x) * 2u, p.x >= 0),
        select(u32(-p.y) * 2u + 1u, u32(p.y) * 2u, p.y >= 0),
        select(u32(-p.z) * 2u + 1u, u32(p.z) * 2u, p.z >= 0),
    );
    let h = nm_pcg3d(folded);
    return vec3<f32>(nm_hash_to_unorm(h.x), nm_hash_to_unorm(h.y), nm_hash_to_unorm(h.z));
}

fn smootherstep(x: f32) -> f32 {
    return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

fn smoothlerp(x: f32, a: f32, b: f32) -> f32 {
    return a + smootherstep(x) * (b - a);
}

fn grid(st: vec2<f32>, cell: vec2<i32>, t: f32, spd: f32) -> f32 {
    var angle = prng_i32(vec3<i32>(cell, 1)).r * TAU;
    angle = angle + t * TAU * spd;
    let gradient = vec2<f32>(cos(angle), sin(angle));
    let dist = st - vec2<f32>(cell);
    return dot(gradient, dist);
}

fn perlinNoise(st_in: vec2<f32>, noiseScale: vec2<f32>, t: f32, spd: f32) -> f32 {
    let st = st_in * noiseScale;
    let cell = floor(st);
    let cellI = vec2<i32>(cell);
    let tl = grid(st, cellI, t, spd);
    let tr = grid(st, cellI + vec2<i32>(1, 0), t, spd);
    let bl = grid(st, cellI + vec2<i32>(0, 1), t, spd);
    let br = grid(st, cellI + vec2<i32>(1, 1), t, spd);
    let upper = smoothlerp(st.x - cell.x, tl, tr);
    let lower = smoothlerp(st.x - cell.x, bl, br);
    let val = smoothlerp(st.y - cell.y, upper, lower);
    return val * 0.5 + 0.5;
}

fn warpedUV(pos: vec2<f32>, frame: vec2<f32>, originOffset: vec2<f32>, disp: f32, t: f32, spd: f32) -> vec2<f32> {
    let aspectRatio = frame.x / frame.y;
    var uv = (pos + originOffset) / frame;
    let delta = abs(uv - vec2<f32>(0.5));
    let scaled = vec2<f32>(delta.x * aspectRatio, delta.y);
    let maxRadius = length(vec2<f32>(aspectRatio * 0.5, 0.5));
    let mask = pow(clamp(length(scaled) / maxRadius, 0.0, 1.0), 5.0);
    let noiseCoord = uv * vec2<f32>(aspectRatio, 1.0);
    let noiseX = perlinNoise(noiseCoord + 42.0, vec2<f32>(2.0), t, spd);
    let noiseY = perlinNoise(noiseCoord + 97.0, vec2<f32>(2.0), t, spd);
    uv.x = uv.x + (noiseX - 0.5) * disp * mask;
    uv.y = uv.y + (noiseY - 0.5) * disp * mask;
    return abs((uv + 1.0) - 2.0 * floor((uv + 1.0) / 2.0) - 1.0);
}

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let texSize = vec2<f32>(textureDimensions(inputTex));
    let tileOffset = uniforms.tileOffset;
    let isTile = length(tileOffset) > 0.0;
    let t = fract(time);
    let spd = speed;

    if (isTile) {
        // Mirror glsl/lensWarp.glsl: global frame, displacement clamped to
        // an absolute 256px so the sample stays within the tile overlap.
        let fullRes = select(texSize, uniforms.fullResolution, uniforms.fullResolution.x > 0.0);
        let maxDisplacementUV = 256.0 / fullRes.x;
        let clampedDisp = clamp(uniforms.displacement, -maxDisplacementUV, maxDisplacementUV);
        let uv = warpedUV(pos.xy, fullRes, tileOffset, clampedDisp, t, spd);
        let localUV = clamp((uv * fullRes - tileOffset) / texSize, vec2<f32>(0.0), vec2<f32>(1.0));
        if (uniforms.antialias != 0) {
            let dx = dpdx(localUV);
            let dy = dpdy(localUV);
            var col = vec4<f32>(0.0);
            col += textureSample(inputTex, inputSampler, localUV + dx * -0.375 + dy * -0.125);
            col += textureSample(inputTex, inputSampler, localUV + dx *  0.125 + dy * -0.375);
            col += textureSample(inputTex, inputSampler, localUV + dx *  0.375 + dy *  0.125);
            col += textureSample(inputTex, inputSampler, localUV + dx * -0.125 + dy *  0.375);
            return col * 0.25;
        }
        return textureSample(inputTex, inputSampler, localUV);
    }

    // Non-tiling path: byte-identical to the previous shader.
    let uv = warpedUV(pos.xy, texSize, vec2<f32>(0.0), uniforms.displacement, t, spd);
    if (uniforms.antialias != 0) {
        let dx = dpdx(uv);
        let dy = dpdy(uv);
        var col = vec4<f32>(0.0);
        col += textureSample(inputTex, inputSampler, uv + dx * -0.375 + dy * -0.125);
        col += textureSample(inputTex, inputSampler, uv + dx *  0.125 + dy * -0.375);
        col += textureSample(inputTex, inputSampler, uv + dx *  0.375 + dy *  0.125);
        col += textureSample(inputTex, inputSampler, uv + dx * -0.125 + dy *  0.375);
        return col * 0.25;
    }
    return textureSample(inputTex, inputSampler, uv);
}
`}},a=`# lensWarp

Noise-driven radial lens distortion

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| displacement | float | 0.0625 | 0-0.25 | Displacement amount |
| antialias | boolean | true | on/off | 4x rotated-grid supersampling (disable before palette effects) |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .lensWarp()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(l).length>0){t.shaders||(t.shaders={});for(let[s,n]of Object.entries(l))t.shaders[s]={...n}}t&&a&&(t.help=a);var p="filter/lensWarp",f="filter",d="lensWarp",v=t;export{v as default,p as effectId,d as effectName,a as help,f as namespace};
