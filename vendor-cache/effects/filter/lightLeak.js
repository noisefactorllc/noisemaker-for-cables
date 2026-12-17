/* filter/lightLeak */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Light Leak",namespace:"filter",func:"lightLeak",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"Film light leak overlay with colorful Voronoi regions",tags:["color"],globals:{alpha:{type:"float",default:1,uniform:"alpha",min:0,max:1,step:.01,ui:{label:"alpha",control:"slider"}},color:{type:"color",default:[1,.8,.3],uniform:"color",ui:{label:"color",control:"color"}},speed:{type:"float",default:.5,uniform:"speed",min:0,max:5,step:.01,ui:{label:"speed",control:"slider"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,step:1,ui:{label:"seed",control:"slider"}}},passes:[{name:"main",program:"lightLeak",inputs:{inputTex:"inputTex"},uniforms:{alpha:"alpha",color:"color",speed:"speed",seed:"seed"},outputs:{fragColor:"outputTex"}}],tiling:"overlap",samplingRadius:2});var s={lightLeak:{glsl:`/*
 * Light Leak: Voronoi-based colored light leak with wormhole distortion,
 * bloom approximation, screen blend, center mask, and vaseline blur.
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

const float TAU = 6.28318530717958647692;
const int POINT_COUNT = 6;

uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float alpha;
uniform vec3 color;
uniform float speed;
uniform int seed;
uniform float time;

out vec4 fragColor;

vec3 hash_uvec3_unorm(uvec3 v) {
    uvec3 h = nm_pcg3d(v);
    return vec3(nm_hash_to_unorm(h.x), nm_hash_to_unorm(h.y), nm_hash_to_unorm(h.z));
}

float luminance(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
}

// Voronoi: find nearest of 6 seed-based points, return cell color + distance
void voronoiCell(vec2 uv, uint seedU, float loopPhase, float spd, out vec3 cell_color, out float cell_dist) {
    float best_dist = 1e9;
    int best_index = 0;
    float drift = 0.05;
    float pX = sin(loopPhase) * spd * 0.7;
    float pY = (1.0 - cos(loopPhase)) * spd * 0.5;

    for (int i = 0; i < POINT_COUNT; i++) {
        vec2 base = hash_uvec3_unorm(uvec3(seedU, uint(i), 0u)).xy;
        vec2 osc = vec2(
            sin(pX + float(i) * 1.618),
            cos(pY + float(i) * 2.236)
        ) * drift;
        vec2 pt = fract(base + osc);
        vec2 delta = abs(uv - pt);
        vec2 wd = min(delta, 1.0 - delta);
        float dist = dot(wd, wd);
        if (dist < best_dist) {
            best_dist = dist;
            best_index = i;
        }
    }

    vec3 rand_color = hash_uvec3_unorm(uvec3(seedU + 100u, uint(best_index), 5u));
    cell_color = mix(rand_color, color, 0.6);
    cell_dist = best_dist;
}

// Chebyshev center mask: 0 at center, 1 at edges
float centerMask(vec2 uv) {
    vec2 centered = abs(uv - 0.5);
    float dist = max(centered.x, centered.y);
    return clamp(dist * 2.0, 0.0, 1.0);
}

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    ivec2 coords = ivec2(gl_FragCoord.xy);
    ivec2 tileDims = textureSize(inputTex, 0);
    vec2 fullRes = fullResolution.x > 0.0 ? fullResolution : vec2(tileDims);
    vec2 uv = (gl_FragCoord.xy + tileOffset) / fullRes;

    vec4 base = texelFetch(inputTex, coords, 0);
    float blend_alpha = clamp(alpha, 0.0, 1.0);
    if (blend_alpha <= 0.0) {
        fragColor = base;
        return;
    }

    uint seedU = nm_seed_u32(seed);
    float loopPhase = fract(time) * TAU;
    float spd = max(speed, 0.0);

    // Voronoi at current position (for wormhole direction)
    vec3 base_cell;
    float base_dist;
    voronoiCell(uv, seedU, loopPhase, spd, base_cell, base_dist);

    // Wormhole distortion
    float luma = luminance(base_cell);
    float angle = luma * TAU + sin(loopPhase) * spd * spd * 0.5;
    vec2 warp = vec2(cos(angle), sin(angle)) * 0.25;
    vec2 warped_uv = fract(uv + warp);

    // Voronoi at warped position
    vec3 warp_cell;
    float warp_dist;
    voronoiCell(warped_uv, seedU, loopPhase, spd, warp_cell, warp_dist);

    // Approximate bloom using distance falloff
    float glow = exp(-warp_dist * 12.0);
    vec3 bloom_color = mix(warp_cell, warp_cell * 1.3, glow);

    // Mix wormhole result with bloom
    vec3 leak = clamp(mix(sqrt(clamp(warp_cell, vec3(0.0), vec3(1.0))), bloom_color, 0.55), vec3(0.0), vec3(1.0));

    // Screen blend: 1 - (1 - base) * (1 - leak)
    vec3 screened = vec3(1.0) - (vec3(1.0) - base.rgb) * (vec3(1.0) - leak);

    // Center mask: leak is stronger away from center
    float mask = pow(centerMask(uv), 4.0);
    vec3 masked = mix(base.rgb, screened, mask);

    // Vaseline-style soft blur via neighbor texel fetches
    vec3 soft_accum = masked * 4.0;
    float soft_w = 4.0;
    ivec2 nb0 = clamp(coords + ivec2(2, 0), ivec2(0), tileDims - 1);
    ivec2 nb1 = clamp(coords + ivec2(-2, 0), ivec2(0), tileDims - 1);
    ivec2 nb2 = clamp(coords + ivec2(0, 2), ivec2(0), tileDims - 1);
    ivec2 nb3 = clamp(coords + ivec2(0, -2), ivec2(0), tileDims - 1);
    soft_accum += texelFetch(inputTex, nb0, 0).rgb;
    soft_accum += texelFetch(inputTex, nb1, 0).rgb;
    soft_accum += texelFetch(inputTex, nb2, 0).rgb;
    soft_accum += texelFetch(inputTex, nb3, 0).rgb;
    soft_w += 4.0;
    vec3 vaseline = soft_accum / soft_w;

    // Final blend with alpha
    vec3 final_color = mix(base.rgb, mix(masked, vaseline, blend_alpha), blend_alpha);
    fragColor = vec4(clamp(final_color, vec3(0.0), vec3(1.0)), base.a);
}
`,wgsl:`/*
 * Light Leak: Voronoi-based colored light leak with wormhole distortion,
 * bloom approximation, screen blend, center mask, and vaseline blur.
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

const TAU : f32 = 6.28318530717958647692;
const POINT_COUNT : u32 = 6u;

struct Uniforms {
    alpha: f32,
    speed: f32,
    seed: i32,
    _pad0: f32,
    color: vec3<f32>,
    _pad1: f32,
    tileOffset: vec2<f32>,
    fullResolution: vec2<f32>,
}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> uniforms: Uniforms;
@group(0) @binding(3) var<uniform> time: f32;

fn hash_uvec3_unorm(v : vec3<u32>) -> vec3<f32> {
    let h : vec3<u32> = nm_pcg3d(v);
    return vec3<f32>(nm_hash_to_unorm(h.x), nm_hash_to_unorm(h.y), nm_hash_to_unorm(h.z));
}

fn luminance(c : vec3<f32>) -> f32 {
    return dot(c, vec3<f32>(0.299, 0.587, 0.114));
}

// Voronoi: find nearest of 6 seed-based points
// Returns cell color in rgb and squared distance in w
fn voronoiCell(uv : vec2<f32>, seedU : u32, loopPhase : f32, spd : f32, user_color : vec3<f32>) -> vec4<f32> {
    var best_dist : f32 = 1e9;
    var best_index : u32 = 0u;
    let drift : f32 = 0.05;
    let pX : f32 = sin(loopPhase) * spd * 0.7;
    let pY : f32 = (1.0 - cos(loopPhase)) * spd * 0.5;

    var i : u32 = 0u;
    loop {
        if (i >= POINT_COUNT) {
            break;
        }
        let base : vec2<f32> = hash_uvec3_unorm(vec3<u32>(seedU, i, 0u)).xy;
        let osc : vec2<f32> = vec2<f32>(
            sin(pX + f32(i) * 1.618),
            cos(pY + f32(i) * 2.236),
        ) * drift;
        let pt : vec2<f32> = fract(base + osc);
        let delta : vec2<f32> = abs(uv - pt);
        let wd : vec2<f32> = min(delta, 1.0 - delta);
        let dist : f32 = dot(wd, wd);
        if (dist < best_dist) {
            best_dist = dist;
            best_index = i;
        }
        i = i + 1u;
    }

    let rand_color : vec3<f32> = hash_uvec3_unorm(vec3<u32>(seedU + 100u, best_index, 5u));
    let cell_color : vec3<f32> = mix(rand_color, user_color, 0.6);
    return vec4<f32>(cell_color, best_dist);
}

fn centerMask(uv : vec2<f32>) -> f32 {
    let centered : vec2<f32> = abs(uv - 0.5);
    let dist : f32 = max(centered.x, centered.y);
    return clamp(dist * 2.0, 0.0, 1.0);
}

@fragment
fn main(@builtin(position) pos : vec4<f32>) -> @location(0) vec4<f32> {
    let texSize : vec2<f32> = vec2<f32>(textureDimensions(inputTex));
    // Global UV for the leak pattern (Voronoi / center mask) so it is
    // continuous across tiles; texel fetches below stay tile-local.
    let uv : vec2<f32> = (pos.xy + uniforms.tileOffset) / uniforms.fullResolution;
    let coords : vec2<i32> = vec2<i32>(i32(pos.x), i32(pos.y));
    let dims : vec2<i32> = vec2<i32>(textureDimensions(inputTex));

    let base : vec4<f32> = textureSample(inputTex, inputSampler, pos.xy / texSize);
    let blend_alpha : f32 = clamp(uniforms.alpha, 0.0, 1.0);
    if (blend_alpha <= 0.0) {
        return base;
    }

    let seedU : u32 = nm_seed_u32(uniforms.seed);
    let loopPhase : f32 = fract(time) * TAU;
    let spd : f32 = max(uniforms.speed, 0.0);
    let user_color : vec3<f32> = uniforms.color;

    // Voronoi at current position (for wormhole direction)
    let base_vor : vec4<f32> = voronoiCell(uv, seedU, loopPhase, spd, user_color);

    // Wormhole distortion
    let luma : f32 = luminance(base_vor.rgb);
    let angle : f32 = luma * TAU + sin(loopPhase) * spd * spd * 0.5;
    let warp : vec2<f32> = vec2<f32>(cos(angle), sin(angle)) * 0.25;
    let warped_uv : vec2<f32> = fract(uv + warp);

    // Voronoi at warped position
    let warp_vor : vec4<f32> = voronoiCell(warped_uv, seedU, loopPhase, spd, user_color);

    // Approximate bloom using distance falloff
    let glow : f32 = exp(-warp_vor.w * 12.0);
    let bloom_color : vec3<f32> = mix(warp_vor.rgb, warp_vor.rgb * 1.3, glow);

    // Mix wormhole result with bloom
    let leak : vec3<f32> = clamp(
        mix(sqrt(clamp(warp_vor.rgb, vec3<f32>(0.0), vec3<f32>(1.0))), bloom_color, 0.55),
        vec3<f32>(0.0), vec3<f32>(1.0),
    );

    // Screen blend: 1 - (1 - base) * (1 - leak)
    let screened : vec3<f32> = vec3<f32>(1.0) - (vec3<f32>(1.0) - base.rgb) * (vec3<f32>(1.0) - leak);

    // Center mask: leak is stronger away from center
    let mask : f32 = pow(centerMask(uv), 4.0);
    let masked : vec3<f32> = mix(base.rgb, screened, mask);

    // Vaseline-style soft blur via neighbor texel loads
    var soft_accum : vec3<f32> = masked * 4.0;
    var soft_w : f32 = 4.0;
    let max_coord : vec2<i32> = dims - vec2<i32>(1);
    let nb0 : vec2<i32> = clamp(coords + vec2<i32>(2, 0), vec2<i32>(0), max_coord);
    let nb1 : vec2<i32> = clamp(coords + vec2<i32>(-2, 0), vec2<i32>(0), max_coord);
    let nb2 : vec2<i32> = clamp(coords + vec2<i32>(0, 2), vec2<i32>(0), max_coord);
    let nb3 : vec2<i32> = clamp(coords + vec2<i32>(0, -2), vec2<i32>(0), max_coord);
    soft_accum = soft_accum + textureLoad(inputTex, nb0, 0).rgb;
    soft_accum = soft_accum + textureLoad(inputTex, nb1, 0).rgb;
    soft_accum = soft_accum + textureLoad(inputTex, nb2, 0).rgb;
    soft_accum = soft_accum + textureLoad(inputTex, nb3, 0).rgb;
    soft_w = soft_w + 4.0;
    let vaseline : vec3<f32> = soft_accum / soft_w;

    // Final blend with alpha
    let final_color : vec3<f32> = mix(base.rgb, mix(masked, vaseline, blend_alpha), blend_alpha);
    let clamped : vec3<f32> = clamp(final_color, vec3<f32>(0.0), vec3<f32>(1.0));
    return vec4<f32>(clamped, base.a);
}
`}},a=`# lightLeak

Film light leak overlay with colorful Voronoi regions

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| alpha | float | 1 | 0-1 | Opacity |
| color | color | [1.0, 0.8, 0.3] | - | Leak color |
| speed | float | 0.5 | 0-5 | Animation speed |
| seed | int | 1 | 1-100 | Random seed |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .lightLeak()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(s).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(s))t.shaders[i]={...n}}t&&a&&(t.help=a);var f="filter/lightLeak",v="filter",d="lightLeak",h=t;export{h as default,f as effectId,d as effectName,a as help,v as namespace};
