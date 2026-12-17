/* synth/subdivide */
var t=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var l=new t({name:"Subdivide",namespace:"synth",func:"subdivide",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"Recursive grid subdivision with shapes",tags:["geometric","pattern"],globals:{colorTex:{type:"surface",default:"none",unset:"black",ui:{label:"texture",category:"input",control:"surface"}},mode:{type:"int",default:1,uniform:"mode",choices:{binary:0,quad:1},ui:{label:"mode",control:"dropdown"}},depth:{type:"int",default:5,uniform:"depth",min:1,max:6,randMin:3,ui:{label:"depth",control:"slider"}},density:{type:"float",default:75,uniform:"density",min:30,max:100,randMin:50,ui:{label:"density",control:"slider"}},seed:{type:"int",default:69,uniform:"seed",min:1,max:100,ui:{label:"seed",control:"slider"}},fill:{type:"int",default:0,uniform:"fill",choices:{solid:0,circle:1,diamond:2,square:3,arc:4,mixed:5},ui:{label:"fill",control:"dropdown",enabledBy:{param:"mode",neq:0}}},outline:{type:"float",default:3,uniform:"outline",min:0,max:10,zero:0,ui:{label:"outline",control:"slider"}},inputMix:{type:"float",default:0,uniform:"inputMix",min:0,max:100,randChance:0,ui:{label:"input mix",control:"slider",category:"input",enabledBy:{param:"colorTex",neq:"none"}}},speed:{type:"int",default:1,uniform:"speed",min:0,max:20,zero:0,randMax:5,ui:{label:"speed",control:"slider"}},wrap:{type:"int",default:0,uniform:"wrap",choices:{mirror:0,repeat:1,clamp:2},randChance:0,ui:{label:"wrap",control:"dropdown",category:"input",enabledBy:{param:"colorTex",neq:"none"}}}},passes:[{name:"render",program:"subdivide",inputs:{inputTex:"colorTex"},outputs:{fragColor:"outputTex"}}],uniformLayout:{resolution:{slot:0,components:"xy"},mode:{slot:0,components:"z"},depth:{slot:0,components:"w"},density:{slot:1,components:"x"},seed:{slot:1,components:"y"},fill:{slot:1,components:"z"},outline:{slot:1,components:"w"},inputMix:{slot:2,components:"x"},wrap:{slot:2,components:"y"},time:{slot:2,components:"z"},speed:{slot:2,components:"w"},tileOffset:{slot:3,components:"xy"},fullResolution:{slot:3,components:"zw"},renderScale:{slot:4,components:"x"}},tiling:"none",tilingReason:"maps the full input image into each subdivided cell",paramAliases:{tex:"colorTex"}});var a={subdivide:{glsl:`/*
 * Recursive grid subdivision with shapes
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
uniform float renderScale;
uniform float mode;
uniform float depth;
uniform float density;
uniform float seed;
uniform float fill;
uniform float outline;
uniform float inputMix;
uniform float wrap;
uniform float time;
uniform float speed;

out vec4 fragColor;

// Golden ratio for staggering level transitions
const float PHI = 1.618033988749895;

uint cellHash(ivec2 cell, int level, int channel, int animStep, int seedI) {
    return nm_hash_uvec4(uvec4(
        uint(cell.x + level * 7),
        uint(cell.y + level * 13),
        uint(seedI + channel),
        uint(animStep)
    ));
}

float cellRand(ivec2 cell, int level, int channel, int animStep, int seedI) {
    return nm_hash_to_unorm(cellHash(cell, level, channel, animStep, seedI));
}

// Shape functions (1.0 inside, 0.0 outside)
// All work in 1:1 aspect-corrected centered coords
float circleShape(vec2 centered) {
    return step(length(centered), 0.32);
}

float diamondShape(vec2 centered) {
    return step(abs(centered.x) + abs(centered.y), 0.32);
}

float squareShape(vec2 centered) {
    return step(max(abs(centered.x), abs(centered.y)), 0.28);
}

float arcShape(vec2 centered, float halfW, float halfH, uint h) {
    uint corner = h % 4u;
    vec2 origin;
    if (corner == 0u) origin = vec2(-halfW, -halfH);
    else if (corner == 1u) origin = vec2(halfW, -halfH);
    else if (corner == 2u) origin = vec2(-halfW, halfH);
    else origin = vec2(halfW, halfH);
    float dist = length(centered - origin);
    return step(dist, 0.7) * (1.0 - step(dist, 0.5));
}

float drawShape(int shapeType, vec2 centered, float halfW, float halfH, uint h) {
    if (shapeType == 0) return 1.0;  // solid
    if (shapeType == 1) return circleShape(centered);
    if (shapeType == 2) return diamondShape(centered);
    if (shapeType == 3) return squareShape(centered);
    if (shapeType == 4) return arcShape(centered, halfW, halfH, h);
    return 1.0;
}

float shadeFromHash(uint h) {
    uint idx = h % 5u;
    if (idx == 0u) return 0.15;
    if (idx == 1u) return 0.35;
    if (idx == 2u) return 0.55;
    if (idx == 3u) return 0.75;
    return 1.0;
}

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 st = globalCoord / fullResolution;

    int maxDepth = int(round(depth));
    float dens = density / 100.0;
    int fillType = int(round(fill));
    int modeType = int(round(mode));
    int seedI = int(round(seed));
    int spdI = max(int(round(speed)), 0);
    int period = spdI * 2;
    float loopT = fract(time);
    float outlineWidthX = outline * renderScale / fullResolution.x;
    float outlineWidthY = outline * renderScale / fullResolution.y;

    // Subdivision loop
    vec2 cellMin = vec2(0.0);
    vec2 cellMax = vec2(1.0);
    bool isOutline = false;

    for (int level = 0; level < 6; level++) {
        if (level >= maxDepth) break;

        // Stagger each level's periodic transitions across the unit time loop,
        // anchored to floor(float(level) * PHI) at time = 0 for all speeds.
        float baseLevelOffset = float(level) * PHI;
        int baseLevelInt = int(floor(baseLevelOffset));
        int levelStep = baseLevelInt;
        if (period > 0) {
            int rawStep = int(floor(loopT * float(period) + fract(baseLevelOffset)));
            levelStep = baseLevelInt + (((rawStep % period) + period) % period);
        }
        ivec2 levelCell = nm_lattice_ivec2(cellMin * 1000.0);
        float h = cellRand(levelCell, level, 0, levelStep, seedI);

        if (h < dens) {
            // Skip splits that would create too-narrow cells (max 5:1 aspect)
            float cellW = (cellMax.x - cellMin.x) * fullResolution.x;
            float cellH = (cellMax.y - cellMin.y) * fullResolution.y;
            bool canSplitH = min(cellW, cellH * 0.5) / max(cellW, cellH * 0.5) >= 0.2;
            bool canSplitV = min(cellW * 0.5, cellH) / max(cellW * 0.5, cellH) >= 0.2;

            if (modeType == 0) {
                float dir = cellRand(levelCell, level, 1, levelStep, seedI);
                int splitDir = -1;
                if (dir < 0.5) {
                    if (canSplitH) splitDir = 0;
                    else if (canSplitV) splitDir = 1;
                } else {
                    if (canSplitV) splitDir = 1;
                    else if (canSplitH) splitDir = 0;
                }
                if (splitDir == 0) {
                    float mid = (cellMin.y + cellMax.y) * 0.5;
                    if (abs(st.y - mid) < outlineWidthY) isOutline = true;
                    if (st.y < mid) cellMax.y = mid;
                    else cellMin.y = mid;
                } else if (splitDir == 1) {
                    float mid = (cellMin.x + cellMax.x) * 0.5;
                    if (abs(st.x - mid) < outlineWidthX) isOutline = true;
                    if (st.x < mid) cellMax.x = mid;
                    else cellMin.x = mid;
                }
            } else {
                if (canSplitH && canSplitV) {
                    vec2 mid = (cellMin + cellMax) * 0.5;
                    if (abs(st.x - mid.x) < outlineWidthX || abs(st.y - mid.y) < outlineWidthY) {
                        isOutline = true;
                    }
                    if (st.x < mid.x) cellMax.x = mid.x;
                    else cellMin.x = mid.x;
                    if (st.y < mid.y) cellMax.y = mid.y;
                    else cellMin.y = mid.y;
                }
            }
        }
    }

    // Cell properties
    vec2 cellSize = cellMax - cellMin;
    vec2 cellUv = (st - cellMin) / cellSize;

    // 1:1 aspect-corrected coords, scaled to fit shorter side
    float cellPixelW = cellSize.x * fullResolution.x;
    float cellPixelH = cellSize.y * fullResolution.y;
    float minDim = min(cellPixelW, cellPixelH);
    vec2 centered = cellUv - 0.5;
    centered.x *= cellPixelW / minDim;
    centered.y *= cellPixelH / minDim;
    float halfW = cellPixelW / minDim * 0.5;
    float halfH = cellPixelH / minDim * 0.5;

    // Visual properties crossfade periodically between current and next state,
    // anchored to floor(PHI * 7.0) and smoothstep(fract(PHI * 7.0)) at time = 0.
    float baseVisualOffset = PHI * 7.0;
    int baseVisualInt = int(floor(baseVisualOffset));
    float baseVisualFrac = fract(baseVisualOffset);
    int curVisualStep = baseVisualInt;
    int nextVisualStep = baseVisualInt + 1;
    float visualBlend = smoothstep(0.0, 1.0, baseVisualFrac);
    if (period > 0) {
        float visualPhase = loopT * float(period) + baseVisualFrac;
        int rawVis = int(floor(visualPhase));
        int stepOff = ((rawVis % period) + period) % period;
        int nextOff = (stepOff + 1) % period;
        curVisualStep = baseVisualInt + stepOff;
        nextVisualStep = baseVisualInt + nextOff;
        visualBlend = smoothstep(0.0, 1.0, fract(visualPhase));
    }

    ivec2 finalCell = nm_lattice_ivec2(cellMin * 1000.0);

    // Crossfade shades
    float shade = mix(
        shadeFromHash(cellHash(finalCell, 0, 2, curVisualStep, seedI)),
        shadeFromHash(cellHash(finalCell, 0, 2, nextVisualStep, seedI)),
        visualBlend);
    float bgShade = mix(
        shadeFromHash(cellHash(finalCell, 0, 8, curVisualStep, seedI)),
        shadeFromHash(cellHash(finalCell, 0, 8, nextVisualStep, seedI)),
        visualBlend);

    // Crossfade shapes (dissolve between current and next)
    int curShapeType = fillType;
    int nextShapeType = fillType;
    if (modeType == 0) {
        curShapeType = 0;
        nextShapeType = 0;
    } else if (fillType == 5) {
        curShapeType = int(cellHash(finalCell, 0, 3, curVisualStep, seedI) % 5u);
        nextShapeType = int(cellHash(finalCell, 0, 3, nextVisualStep, seedI) % 5u);
    }
    uint curCorner = cellHash(finalCell, 0, 4, curVisualStep, seedI);
    uint nextCorner = cellHash(finalCell, 0, 4, nextVisualStep, seedI);
    float curMask = drawShape(curShapeType, centered, halfW, halfH, curCorner);
    float nextMask = drawShape(nextShapeType, centered, halfW, halfH, nextCorner);
    float shapeMask = mix(curMask, nextMask, visualBlend);

    float color = mix(bgShade, shade, shapeMask);
    vec3 result = vec3(color);

    // Input texture blend (scaled to wider side, aspect-preserving)
    float blend = inputMix / 100.0;
    if (blend > 0.0) {
        float curTexScale = 0.3 + cellRand(finalCell, 0, 5, curVisualStep, seedI) * 0.7;
        float nextTexScale = 0.3 + cellRand(finalCell, 0, 5, nextVisualStep, seedI) * 0.7;
        float texScale = mix(curTexScale, nextTexScale, visualBlend);

        vec2 texUv = cellUv;
        // Correct for aspect ratio difference between cell and texture
        float cellAspect = (cellSize.x * fullResolution.x) / (cellSize.y * fullResolution.y);
        float texAspect = fullResolution.x / fullResolution.y;
        float ratio = cellAspect / texAspect;
        if (ratio > 1.0) {
            texUv.x = 0.5 + (texUv.x - 0.5) * ratio;
        } else {
            texUv.y = 0.5 + (texUv.y - 0.5) / ratio;
        }
        texUv = texUv * texScale;
        texUv.x += mix(
            cellRand(finalCell, 0, 6, curVisualStep, seedI),
            cellRand(finalCell, 0, 6, nextVisualStep, seedI),
            visualBlend) * (1.0 - texScale);
        texUv.y += mix(
            cellRand(finalCell, 0, 7, curVisualStep, seedI),
            cellRand(finalCell, 0, 7, nextVisualStep, seedI),
            visualBlend) * (1.0 - texScale);
        // Apply wrap mode
        int wrapMode = int(round(wrap));
        if (wrapMode == 0) {
            texUv = abs(mod(texUv + 1.0, 2.0) - 1.0);
        } else if (wrapMode == 1) {
            texUv = mod(texUv, 1.0);
        } else {
            texUv = clamp(texUv, 0.0, 1.0);
        }
        vec3 inputColor = texture(inputTex, texUv).rgb;
        result = mix(result, inputColor, blend);
    }

    // Outline (black, drawn after texture so it stays visible)
    if (isOutline && outline > 0.0) {
        result = vec3(0.0);
    }

    fragColor = vec4(result, 1.0);
}
`,wgsl:`/*
 * Recursive grid subdivision with shapes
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
    // data[0] = (resolution.x, resolution.y, mode, depth)
    // data[1] = (density, seed, fill, outline)
    // data[2] = (inputMix, wrap, time, speed)
    // data[3] = (tileOffset.x, tileOffset.y, fullResolution.x, fullResolution.y)
    // data[4] = (renderScale, _, _, _)
    data: array<vec4<f32>, 5>,
}

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var inputTex: texture_2d<f32>;

// Golden ratio for staggering level transitions
const PHI: f32 = 1.618033988749895;

fn cellHash(cell: vec2<i32>, level: i32, channel: i32, animStep: i32, seedI: i32) -> u32 {
    return nm_hash_uvec4(vec4<u32>(
        bitcast<u32>(cell.x + level * 7),
        bitcast<u32>(cell.y + level * 13),
        bitcast<u32>(seedI + channel),
        bitcast<u32>(animStep)
    ));
}

fn cellRand(cell: vec2<i32>, level: i32, channel: i32, animStep: i32, seedI: i32) -> f32 {
    return nm_hash_to_unorm(cellHash(cell, level, channel, animStep, seedI));
}

// Shape functions (1.0 inside, 0.0 outside)
// All work in 1:1 aspect-corrected centered coords
fn circleShape(centered: vec2<f32>) -> f32 {
    return step(length(centered), 0.32);
}

fn diamondShape(centered: vec2<f32>) -> f32 {
    return step(abs(centered.x) + abs(centered.y), 0.32);
}

fn squareShape(centered: vec2<f32>) -> f32 {
    return step(max(abs(centered.x), abs(centered.y)), 0.28);
}

fn arcShape(centered: vec2<f32>, halfW: f32, halfH: f32, h: u32) -> f32 {
    let corner = h % 4u;
    var origin: vec2<f32>;
    if (corner == 0u) { origin = vec2<f32>(-halfW, -halfH); }
    else if (corner == 1u) { origin = vec2<f32>(halfW, -halfH); }
    else if (corner == 2u) { origin = vec2<f32>(-halfW, halfH); }
    else { origin = vec2<f32>(halfW, halfH); }
    let dist = length(centered - origin);
    return step(dist, 0.7) * (1.0 - step(dist, 0.5));
}

fn drawShape(shapeType: i32, centered: vec2<f32>, halfW: f32, halfH: f32, h: u32) -> f32 {
    if (shapeType == 0) { return 1.0; }  // solid
    if (shapeType == 1) { return circleShape(centered); }
    if (shapeType == 2) { return diamondShape(centered); }
    if (shapeType == 3) { return squareShape(centered); }
    if (shapeType == 4) { return arcShape(centered, halfW, halfH, h); }
    return 1.0;
}

fn shadeFromHash(h: u32) -> f32 {
    let idx = h % 5u;
    if (idx == 0u) { return 0.15; }
    if (idx == 1u) { return 0.35; }
    if (idx == 2u) { return 0.55; }
    if (idx == 3u) { return 0.75; }
    return 1.0;
}

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let resolution = u.data[0].xy;
    let tileOffset = u.data[3].xy;
    let fullResolution = u.data[3].zw;
    let renderScale = u.data[4].x;
    let globalCoord = pos.xy + tileOffset;
    let modeType = i32(round(u.data[0].z));
    let maxDepth = i32(round(u.data[0].w));
    let dens = u.data[1].x / 100.0;
    let seedI = i32(round(u.data[1].y));
    let fillType = i32(round(u.data[1].z));
    let outlineWidthX = u.data[1].w * renderScale / fullResolution.x;
    let outlineWidthY = u.data[1].w * renderScale / fullResolution.y;

    let loopT = fract(u.data[2].z);
    let spdI = max(i32(round(u.data[2].w)), 0);
    let period = spdI * 2;

    let st = globalCoord / fullResolution;

    // Subdivision loop
    var cellMin = vec2<f32>(0.0);
    var cellMax = vec2<f32>(1.0);
    var isOutline = false;

    for (var level = 0; level < 6; level = level + 1) {
        if (level >= maxDepth) { break; }

        // Stagger each level's periodic transitions across the unit time loop,
        // anchored to floor(f32(level) * PHI) at time = 0 for all speeds.
        let baseLevelOffset = f32(level) * PHI;
        let baseLevelInt = i32(floor(baseLevelOffset));
        var levelStep = baseLevelInt;
        if (period > 0) {
            let rawStep = i32(floor(loopT * f32(period) + fract(baseLevelOffset)));
            levelStep = baseLevelInt + (((rawStep % period) + period) % period);
        }
        let levelCell = nm_lattice_ivec2(cellMin * 1000.0);
        let h = cellRand(levelCell, level, 0, levelStep, seedI);

        if (h < dens) {
            // Skip splits that would create too-narrow cells (max 5:1 aspect)
            let cellW = (cellMax.x - cellMin.x) * fullResolution.x;
            let cellH = (cellMax.y - cellMin.y) * fullResolution.y;
            let canSplitH = min(cellW, cellH * 0.5) / max(cellW, cellH * 0.5) >= 0.2;
            let canSplitV = min(cellW * 0.5, cellH) / max(cellW * 0.5, cellH) >= 0.2;

            if (modeType == 0) {
                let dir = cellRand(levelCell, level, 1, levelStep, seedI);
                var splitDir = -1;
                if (dir < 0.5) {
                    if (canSplitH) { splitDir = 0; }
                    else if (canSplitV) { splitDir = 1; }
                } else {
                    if (canSplitV) { splitDir = 1; }
                    else if (canSplitH) { splitDir = 0; }
                }
                if (splitDir == 0) {
                    let mid = (cellMin.y + cellMax.y) * 0.5;
                    if (abs(st.y - mid) < outlineWidthY) { isOutline = true; }
                    if (st.y < mid) { cellMax.y = mid; }
                    else { cellMin.y = mid; }
                } else if (splitDir == 1) {
                    let mid = (cellMin.x + cellMax.x) * 0.5;
                    if (abs(st.x - mid) < outlineWidthX) { isOutline = true; }
                    if (st.x < mid) { cellMax.x = mid; }
                    else { cellMin.x = mid; }
                }
            } else {
                if (canSplitH && canSplitV) {
                    let mid = (cellMin + cellMax) * 0.5;
                    if (abs(st.x - mid.x) < outlineWidthX || abs(st.y - mid.y) < outlineWidthY) {
                        isOutline = true;
                    }
                    if (st.x < mid.x) { cellMax.x = mid.x; }
                    else { cellMin.x = mid.x; }
                    if (st.y < mid.y) { cellMax.y = mid.y; }
                    else { cellMin.y = mid.y; }
                }
            }
        }
    }

    // Cell properties
    let cellSize = cellMax - cellMin;
    let cellUv = (st - cellMin) / cellSize;

    // 1:1 aspect-corrected coords, scaled to fit shorter side
    let cellPixelW = cellSize.x * fullResolution.x;
    let cellPixelH = cellSize.y * fullResolution.y;
    let minDim = min(cellPixelW, cellPixelH);
    var centered = cellUv - 0.5;
    centered.x = centered.x * (cellPixelW / minDim);
    centered.y = centered.y * (cellPixelH / minDim);
    let halfW = cellPixelW / minDim * 0.5;
    let halfH = cellPixelH / minDim * 0.5;

    // Visual properties crossfade periodically between current and next state,
    // anchored to floor(PHI * 7.0) and smoothstep(fract(PHI * 7.0)) at time = 0.
    let baseVisualOffset = PHI * 7.0;
    let baseVisualInt = i32(floor(baseVisualOffset));
    let baseVisualFrac = fract(baseVisualOffset);
    var curVisualStep = baseVisualInt;
    var nextVisualStep = baseVisualInt + 1;
    var visualBlend = smoothstep(0.0, 1.0, baseVisualFrac);
    if (period > 0) {
        let visualPhase = loopT * f32(period) + baseVisualFrac;
        let rawVis = i32(floor(visualPhase));
        let stepOff = ((rawVis % period) + period) % period;
        let nextOff = (stepOff + 1) % period;
        curVisualStep = baseVisualInt + stepOff;
        nextVisualStep = baseVisualInt + nextOff;
        visualBlend = smoothstep(0.0, 1.0, fract(visualPhase));
    }

    let finalCell = nm_lattice_ivec2(cellMin * 1000.0);

    // Crossfade shades
    let shade = mix(
        shadeFromHash(cellHash(finalCell, 0, 2, curVisualStep, seedI)),
        shadeFromHash(cellHash(finalCell, 0, 2, nextVisualStep, seedI)),
        visualBlend);
    let bgShade = mix(
        shadeFromHash(cellHash(finalCell, 0, 8, curVisualStep, seedI)),
        shadeFromHash(cellHash(finalCell, 0, 8, nextVisualStep, seedI)),
        visualBlend);

    // Crossfade shapes (dissolve between current and next)
    var curShapeType = fillType;
    var nextShapeType = fillType;
    if (modeType == 0) {
        curShapeType = 0;
        nextShapeType = 0;
    } else if (fillType == 5) {
        curShapeType = i32(cellHash(finalCell, 0, 3, curVisualStep, seedI) % 5u);
        nextShapeType = i32(cellHash(finalCell, 0, 3, nextVisualStep, seedI) % 5u);
    }
    let curCorner = cellHash(finalCell, 0, 4, curVisualStep, seedI);
    let nextCorner = cellHash(finalCell, 0, 4, nextVisualStep, seedI);
    let curMask = drawShape(curShapeType, centered, halfW, halfH, curCorner);
    let nextMask = drawShape(nextShapeType, centered, halfW, halfH, nextCorner);
    let shapeMask = mix(curMask, nextMask, visualBlend);

    let color = mix(bgShade, shade, shapeMask);
    var result = vec3<f32>(color);

    // Input texture blend (random scale, offset, aspect-preserving)
    let blend = u.data[2].x / 100.0;
    if (blend > 0.0) {
        let curTexScale = 0.3 + cellRand(finalCell, 0, 5, curVisualStep, seedI) * 0.7;
        let nextTexScale = 0.3 + cellRand(finalCell, 0, 5, nextVisualStep, seedI) * 0.7;
        let texScale = mix(curTexScale, nextTexScale, visualBlend);

        var texUv = cellUv;
        // Correct for aspect ratio difference between cell and texture
        let cellAspect = (cellSize.x * fullResolution.x) / (cellSize.y * fullResolution.y);
        let texAspect = fullResolution.x / fullResolution.y;
        let ratio = cellAspect / texAspect;
        if (ratio > 1.0) {
            texUv.x = 0.5 + (texUv.x - 0.5) * ratio;
        } else {
            texUv.y = 0.5 + (texUv.y - 0.5) / ratio;
        }
        texUv = texUv * texScale;
        texUv.x = texUv.x + mix(
            cellRand(finalCell, 0, 6, curVisualStep, seedI),
            cellRand(finalCell, 0, 6, nextVisualStep, seedI),
            visualBlend) * (1.0 - texScale);
        texUv.y = texUv.y + mix(
            cellRand(finalCell, 0, 7, curVisualStep, seedI),
            cellRand(finalCell, 0, 7, nextVisualStep, seedI),
            visualBlend) * (1.0 - texScale);
        // Apply wrap mode
        let wrapMode = i32(round(u.data[2].y));
        if (wrapMode == 0) {
            texUv = abs((texUv + 1.0) - 2.0 * floor((texUv + 1.0) / 2.0) - 1.0);
        } else if (wrapMode == 1) {
            texUv = (texUv - 1.0 * floor(texUv / 1.0));
        } else {
            texUv = clamp(texUv, vec2<f32>(0.0), vec2<f32>(1.0));
        }
        let inputColor = textureSample(inputTex, samp, texUv).rgb;
        result = mix(result, inputColor, blend);
    }

    // Outline (black, drawn after texture so it stays visible)
    if (isOutline && u.data[1].w > 0.0) {
        result = vec3<f32>(0.0);
    }

    return vec4<f32>(result, 1.0);
}
`}},s=`# subdivide

Recursive grid subdivision with shapes

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| mode | int | quad | binary/quad | Subdivision type |
| depth | int | 5 | 1-6 | Max subdivision levels |
| density | float | 75 | 30-100 | Subdivision probability |
| seed | int | 69 | 1-100 | Random seed |
| fill | int | solid | solid/circle/diamond/square/arc/mixed | Cell fill shape |
| outline | float | 3 | 0-10 | Grid line width in pixels |
| speed | int | 1 | 0-20 | Animation speed |
| colorTex | surface | none | - | Optional texture input |
| inputMix | float | 0 | 0-100 | Blend with input texture |
| wrap | int | mirror | mirror/repeat/clamp | Input texture coordinate wrap |

## Usage

\`\`\`
search synth

noise(seed: 1, ridges: true)
  .write(o0)

subdivide(colorTex: read(o0))
  .write(o1)

render(o1)
\`\`\`
`;if(l&&Object.keys(a).length>0){l.shaders||(l.shaders={});for(let[i,n]of Object.entries(a))l.shaders[i]={...n}}l&&s&&(l.help=s);var d="synth/subdivide",f="synth",p="subdivide",h=l;export{h as default,d as effectId,p as effectName,s as help,f as namespace};
