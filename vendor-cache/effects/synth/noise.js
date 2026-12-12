/* synth/noise */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Noise",namespace:"synth",func:"noise",description:"Value noise with multiple interpolation types",tags:["noise"],globals:{type:{type:"int",default:10,define:"NOISE_TYPE",choices:{constant:0,linear:1,hermite:2,catmullRom3x3:3,catmullRom4x4:4,bSpline3x3:5,bSpline4x4:6,simplex:10,sine:11},displayOrder:["constant","linear","hermite","catmullRom3x3","catmullRom4x4","bSpline3x3","bSpline4x4","simplex","sine"],ui:{label:"noise type",control:"dropdown"}},octaves:{type:"int",default:2,uniform:"octaves",min:1,max:8,ui:{label:"octaves",control:"slider"}},scaleX:{type:"float",default:75,uniform:"scaleX",min:1,max:100,ui:{label:"horiz scale",control:"slider",category:"transform"}},scaleY:{type:"float",default:75,uniform:"scaleY",min:1,max:100,ui:{label:"vert scale",control:"slider",category:"transform"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,ui:{label:"seed",control:"slider"}},wrap:{type:"boolean",default:!0,uniform:"wrap",ui:{label:"wrap",control:"checkbox",enabledBy:{param:"type",notIn:[10,11]}}},ridges:{type:"boolean",default:!1,uniform:"ridges",ui:{label:"ridges",control:"checkbox"}},loopOffset:{type:"int",default:300,define:"LOOP_OFFSET",choices:{"Shapes:":null,circle:10,triangle:20,diamond:30,square:40,pentagon:50,hexagon:60,heptagon:70,octagon:80,nonagon:90,decagon:100,hendecagon:110,dodecagon:120,"Directional:":null,horizontalScan:200,verticalScan:210,"Misc:":null,noise:300,rings:400,sine:410},displayOrder:["Shapes:","circle","triangle","diamond","square","pentagon","hexagon","heptagon","octagon","nonagon","decagon","hendecagon","dodecagon","Directional:","horizontalScan","verticalScan","Misc:","noise","rings","sine"],ui:{label:"loop offset",control:"dropdown",category:"animation"}},loopScale:{type:"float",default:75,uniform:"loopScale",min:1,max:100,ui:{label:"loop scale",control:"slider",category:"animation"}},speed:{type:"int",default:25,uniform:"speed",min:-100,max:100,zero:0,ui:{label:"speed",control:"slider",category:"animation"}},colorMode:{type:"int",default:1,define:"COLOR_MODE",choices:{mono:0,rgb:1,srgb:2,oklab:3,hsv:4},ui:{label:"color mode",control:"dropdown"}},hueRotation:{type:"float",default:179,uniform:"hueRotation",min:0,max:360,ui:{label:"hue rotate",control:"slider",enabledBy:{param:"colorMode",in:[2,3,4]}}},hueRange:{type:"float",default:25,uniform:"hueRange",min:0,max:100,ui:{label:"hue range",control:"slider",enabledBy:{param:"colorMode",eq:4}}}},passes:[{name:"render",program:"noise",inputs:{},outputs:{fragColor:"outputTex"}}],uniformLayout:{resolution:{slot:0,components:"xy"},time:{slot:0,components:"z"},aspectRatio:{slot:0,components:"w"},scaleX:{slot:1,components:"x"},scaleY:{slot:1,components:"y"},seed:{slot:1,components:"z"},loopScale:{slot:1,components:"w"},speed:{slot:2,components:"x"},octaves:{slot:2,components:"w"},ridges:{slot:3,components:"x"},wrap:{slot:3,components:"y"},hueRotation:{slot:3,components:"z"},hueRange:{slot:3,components:"w"},tileOffset:{slot:4,components:"xy"},fullResolution:{slot:4,components:"zw"}},includes:["shared/hash.glsl","shared/hash.wgsl"],tiling:"exact",loopLevel:"exact"});var l={noise:{glsl:`#version 300 es

/*
 * VNoise - Simplified value noise synthesizer.
 * From nd/noise with colorization simplified to mono and rgb only.
 * Implements deterministic value and ridged noise variants with PCG jitter.
 */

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

// NOISE_TYPE is a compile-time define injected by the runtime (see definition.js
// \`globals.type.define\`). Wrapping the variant dispatch in #if blocks instead of a
// runtime if-else avoids ANGLE\u2192D3D inlining the entire 9-way decision tree into
// every call site, which was causing 16+ second compiles on Windows Chrome.
#ifndef NOISE_TYPE
#define NOISE_TYPE 10
#endif

// LOOP_OFFSET and COLOR_MODE are compile-time defines for the same reason \u2014
// avoiding ANGLE\u2192D3D inlining across unused branches on Windows Chrome.
#ifndef LOOP_OFFSET
#define LOOP_OFFSET 300
#endif

#ifndef COLOR_MODE
#define COLOR_MODE 1
#endif

uniform float time;
uniform int seed;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float scaleX;
uniform float scaleY;
uniform int octaves;
uniform bool ridges;
uniform float loopScale;
uniform float speed;
uniform bool wrap;
uniform float hueRotation;
uniform float hueRange;
out vec4 fragColor;

#define PI 3.14159265359
#define TAU 6.28318530718
#define aspectRatio fullResolution.x / fullResolution.y

vec2 globalCoord;

vec3 prng_i32(ivec3 p) {
    uvec3 folded = uvec3(
        p.x >= 0 ? uint(p.x) * 2u : uint(-p.x) * 2u + 1u,
        p.y >= 0 ? uint(p.y) * 2u : uint(-p.y) * 2u + 1u,
        p.z >= 0 ? uint(p.z) * 2u : uint(-p.z) * 2u + 1u
    );
    return vec3(nm_pcg3d(folded)) / float(0xffffffffu);
}

float map(float value, float inMin, float inMax, float outMin, float outMax) {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

float periodicFunction(float p) {
    // Match WGSL fma(cos(p * TAU), 0.5, 0.5) so inlined simplex/value noise
    // stays bit-identical across WebGL2 and WebGPU with compile-time COLOR_MODE.
    return cos(p * TAU) * 0.5 + 0.5;
}

int positiveModulo(int value, int modulus) {
    if (modulus == 0) return 0;
    int r = value % modulus;
    return (r < 0) ? r + modulus : r;
}

float constantFromLatticeWithOffset(vec2 lattice, vec2 freq, float s, float blend, ivec2 offset) {
    vec2 baseFloor = floor(lattice);
    ivec2 base = ivec2(baseFloor) + offset;
    vec2 frac = lattice - baseFloor;

    int seedInt = int(floor(s));
    float sFrac = fract(s);

    float xCombined = frac.x + sFrac;
    int xi = base.x + int(floor(xCombined));
    int yi = base.y;

    if (wrap) {
        int freqX = int(freq.x + 0.5);
        int freqY = int(freq.y + 0.5);
        if (freqX > 0) xi = positiveModulo(xi, freqX);
        if (freqY > 0) yi = positiveModulo(yi, freqY);
    }

    uint xBits = uint(xi);
    uint yBits = uint(yi);
    uint seedBits = uint(seedInt);
    uint fracBits = floatBitsToUint(sFrac);

    uvec3 jitter = uvec3(
        (fracBits * 374761393u) ^ 0x9E3779B9u,
        (fracBits * 668265263u) ^ 0x7F4A7C15u,
        (fracBits * 2246822519u) ^ 0x94D049B4u
    );

    uvec3 state = uvec3(xBits, yBits, seedBits) ^ jitter;
    uvec3 prngState = nm_pcg3d(state);
    float noiseValue = float(prngState.x) / float(0xffffffffu);

    return periodicFunction(noiseValue - blend);
}

float constantFromLattice(vec2 lattice, vec2 freq, float s, float blend) {
    return constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2(0, 0));
}

float constant(vec2 st, vec2 freq, float s, float blend) {
    vec2 lattice = st * freq;
    return constantFromLattice(lattice, freq, s, blend);
}

float cubic(float t) {
    return t * t * (3.0 - 2.0 * t);
}

float quadratic3(float p0, float p1, float p2, float t) {
    float t2 = t * t;
    return p0 * 0.5 * (1.0 - t) * (1.0 - t) +
           p1 * 0.5 * (-2.0 * t2 + 2.0 * t + 1.0) +
           p2 * 0.5 * t2;
}

float latticeValue(vec2 lattice, vec2 freq, float s, float blend) {
    return constantFromLattice(lattice, freq, s, blend);
}

#if NOISE_TYPE == 5
float cubic3x3ValueNoise(vec2 st, vec2 freq, float s, float blend) {
    vec2 lattice = st * freq;
    vec2 f = fract(lattice);

    float v00 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2(-1, -1));
    float v10 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 0, -1));
    float v20 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 1, -1));
    float v01 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2(-1,  0));
    float v11 = constantFromLattice(lattice, freq, s, blend);
    float v21 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 1,  0));
    float v02 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2(-1,  1));
    float v12 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 0,  1));
    float v22 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 1,  1));

    float y0 = quadratic3(v00, v10, v20, f.x);
    float y1 = quadratic3(v01, v11, v21, f.x);
    float y2 = quadratic3(v02, v12, v22, f.x);

    return quadratic3(y0, y1, y2, f.y);
}
#endif

float blendBicubic(float p0, float p1, float p2, float p3, float t) {
    float t2 = t * t;
    float t3 = t2 * t;
    float b0 = (1.0 - t) * (1.0 - t) * (1.0 - t) / 6.0;
    float b1 = (3.0 * t3 - 6.0 * t2 + 4.0) / 6.0;
    float b2 = (-3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0) / 6.0;
    float b3 = t3 / 6.0;
    return p0 * b0 + p1 * b1 + p2 * b2 + p3 * b3;
}

float catmullRom3(float p0, float p1, float p2, float t) {
    float t2 = t * t;
    float t3 = t2 * t;
    return p1 + 0.5 * t * (p2 - p0) + 
           0.5 * t2 * (2.0*p0 - 5.0*p1 + 4.0*p2 - p0) +
           0.5 * t3 * (-p0 + 3.0*p1 - 3.0*p2 + p0);
}

float catmullRom4(float p0, float p1, float p2, float p3, float t) {
    return p1 + 0.5 * t * (p2 - p0 + t * (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3 + t * (3.0 * (p1 - p2) + p3 - p0)));
}

float blendLinearOrCosine(float a, float b, float amount, int nType) {
    if (nType == 1) return mix(a, b, amount);
    return mix(a, b, smoothstep(0.0, 1.0, amount));
}

float constantOffset(vec2 lattice, vec2 freq, float s, float blend, ivec2 offset) {
    return constantFromLatticeWithOffset(lattice, freq, s, blend, offset);
}

#if NOISE_TYPE == 6
float bicubicValue(vec2 st, vec2 freq, float s, float blend) {
    vec2 lattice = st * freq;

    float x0y0 = constantOffset(lattice, freq, s, blend, ivec2(-1, -1));
    float x0y1 = constantOffset(lattice, freq, s, blend, ivec2(-1, 0));
    float x0y2 = constantOffset(lattice, freq, s, blend, ivec2(-1, 1));
    float x0y3 = constantOffset(lattice, freq, s, blend, ivec2(-1, 2));
    float x1y0 = constantOffset(lattice, freq, s, blend, ivec2(0, -1));
    float x1y1 = constantFromLattice(lattice, freq, s, blend);
    float x1y2 = constantOffset(lattice, freq, s, blend, ivec2(0, 1));
    float x1y3 = constantOffset(lattice, freq, s, blend, ivec2(0, 2));
    float x2y0 = constantOffset(lattice, freq, s, blend, ivec2(1, -1));
    float x2y1 = constantOffset(lattice, freq, s, blend, ivec2(1, 0));
    float x2y2 = constantOffset(lattice, freq, s, blend, ivec2(1, 1));
    float x2y3 = constantOffset(lattice, freq, s, blend, ivec2(1, 2));
    float x3y0 = constantOffset(lattice, freq, s, blend, ivec2(2, -1));
    float x3y1 = constantOffset(lattice, freq, s, blend, ivec2(2, 0));
    float x3y2 = constantOffset(lattice, freq, s, blend, ivec2(2, 1));
    float x3y3 = constantOffset(lattice, freq, s, blend, ivec2(2, 2));

    vec2 frac = fract(lattice);
    float y0 = blendBicubic(x0y0, x1y0, x2y0, x3y0, frac.x);
    float y1 = blendBicubic(x0y1, x1y1, x2y1, x3y1, frac.x);
    float y2 = blendBicubic(x0y2, x1y2, x2y2, x3y2, frac.x);
    float y3 = blendBicubic(x0y3, x1y3, x2y3, x3y3, frac.x);
    return blendBicubic(y0, y1, y2, y3, frac.y);
}
#endif

#if NOISE_TYPE == 3
float catmullRom3x3ValueNoise(vec2 st, vec2 freq, float s, float blend) {
    vec2 lattice = st * freq;
    vec2 f = fract(lattice);

    float v00 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2(-1, -1));
    float v10 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 0, -1));
    float v20 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 1, -1));
    float v01 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2(-1,  0));
    float v11 = constantFromLattice(lattice, freq, s, blend);
    float v21 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 1,  0));
    float v02 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2(-1,  1));
    float v12 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 0,  1));
    float v22 = constantFromLatticeWithOffset(lattice, freq, s, blend, ivec2( 1,  1));

    float y0 = catmullRom3(v00, v10, v20, f.x);
    float y1 = catmullRom3(v01, v11, v21, f.x);
    float y2 = catmullRom3(v02, v12, v22, f.x);
    return catmullRom3(y0, y1, y2, f.y);
}
#endif

#if NOISE_TYPE == 4
float catmullRom4x4ValueNoise(vec2 st, vec2 freq, float s, float blend) {
    vec2 lattice = st * freq;

    float x0y0 = constantOffset(lattice, freq, s, blend, ivec2(-1, -1));
    float x0y1 = constantOffset(lattice, freq, s, blend, ivec2(-1, 0));
    float x0y2 = constantOffset(lattice, freq, s, blend, ivec2(-1, 1));
    float x0y3 = constantOffset(lattice, freq, s, blend, ivec2(-1, 2));
    float x1y0 = constantOffset(lattice, freq, s, blend, ivec2(0, -1));
    float x1y1 = constantFromLattice(lattice, freq, s, blend);
    float x1y2 = constantOffset(lattice, freq, s, blend, ivec2(0, 1));
    float x1y3 = constantOffset(lattice, freq, s, blend, ivec2(0, 2));
    float x2y0 = constantOffset(lattice, freq, s, blend, ivec2(1, -1));
    float x2y1 = constantOffset(lattice, freq, s, blend, ivec2(1, 0));
    float x2y2 = constantOffset(lattice, freq, s, blend, ivec2(1, 1));
    float x2y3 = constantOffset(lattice, freq, s, blend, ivec2(1, 2));
    float x3y0 = constantOffset(lattice, freq, s, blend, ivec2(2, -1));
    float x3y1 = constantOffset(lattice, freq, s, blend, ivec2(2, 0));
    float x3y2 = constantOffset(lattice, freq, s, blend, ivec2(2, 1));
    float x3y3 = constantOffset(lattice, freq, s, blend, ivec2(2, 2));

    vec2 frac = fract(lattice);
    float y0 = catmullRom4(x0y0, x1y0, x2y0, x3y0, frac.x);
    float y1 = catmullRom4(x0y1, x1y1, x2y1, x3y1, frac.x);
    float y2 = catmullRom4(x0y2, x1y2, x2y2, x3y2, frac.x);
    float y3 = catmullRom4(x0y3, x1y3, x2y3, x3y3, frac.x);
    return catmullRom4(y0, y1, y2, y3, frac.y);
}
#endif

#if NOISE_TYPE == 10
// Simplex 2D - MIT License (Ashima Arts)
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

float simplexRaw(vec2 st, vec2 freq, float s) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 uv = st * freq;
    uv.x += s;

    vec2 i  = floor(uv + dot(uv, C.yy));
    vec2 x0 = uv - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;

    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m;
    m = m*m;

    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);

    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
}

float simplexValue(vec2 st, vec2 freq, float s, float blend) {
    return periodicFunction(map(simplexRaw(st, freq, s), -1.0, 1.0, 0.0, 1.0) - blend);
}
#endif

#if NOISE_TYPE == 11
float sineNoise(vec2 st, vec2 freq, float s, float blend) {
    st *= freq;
    st.x += s;
    float a = blend;
    float b = blend;
    float c = 1.0 - blend;
    int si = int(floor(s + 0.5));
    vec3 r1 = prng_i32(ivec3(si)) * 0.75 + 0.125;
    vec3 r2 = prng_i32(ivec3(si + 10)) * 0.75 + 0.125;
    float x = sin(r1.x * st.y + sin(r1.y * st.x + a) + sin(r1.z * st.x + b) + c);
    float y = sin(r2.x * st.x + sin(r2.y * st.y + b) + sin(r2.z * st.y + c) + a);
    return (x + y) * 0.25 + 0.5;
}
#endif

float value(vec2 st, vec2 freq, float s, float blend) {
#if NOISE_TYPE == 3
    return catmullRom3x3ValueNoise(st, freq, s, blend);
#elif NOISE_TYPE == 4
    return catmullRom4x4ValueNoise(st, freq, s, blend);
#elif NOISE_TYPE == 5
    return cubic3x3ValueNoise(st, freq, s, blend);
#elif NOISE_TYPE == 6
    return bicubicValue(st, freq, s, blend);
#elif NOISE_TYPE == 10
    return simplexValue(st, freq, s, blend);
#elif NOISE_TYPE == 11
    return sineNoise(st, freq, s, blend);
#elif NOISE_TYPE == 0
    return constantFromLattice(st * freq, freq, s, blend);
#else
    // NOISE_TYPE == 1 (linear) or NOISE_TYPE == 2 (hermite/cosine)
    vec2 lattice = st * freq;
    float x1y1 = constantFromLattice(lattice, freq, s, blend);
    float x2y1 = constantOffset(lattice, freq, s, blend, ivec2(1, 0));
    float x1y2 = constantOffset(lattice, freq, s, blend, ivec2(0, 1));
    float x2y2 = constantOffset(lattice, freq, s, blend, ivec2(1, 1));
    vec2 frac = fract(lattice);
    float a = blendLinearOrCosine(x1y1, x2y1, frac.x, NOISE_TYPE);
    float b = blendLinearOrCosine(x1y2, x2y2, frac.x, NOISE_TYPE);
    return blendLinearOrCosine(a, b, frac.y, NOISE_TYPE);
#endif
}

float circles(vec2 st, float freq) {
    float dist = length(st - vec2(0.5 * aspectRatio, 0.5));
    return dist * freq;
}

float rings(vec2 st, float freq) {
    float dist = length(st - vec2(0.5 * aspectRatio, 0.5));
    return cos(dist * PI * freq);
}

float diamonds(vec2 st, float freq) {
    st = globalCoord / fullResolution.y;
    st -= vec2(0.5 * aspectRatio, 0.5);
    st *= freq;
    return (cos(st.x * PI) + cos(st.y * PI));
}

float shape(vec2 st, int sides, float blend) {
    st = st * 2.0 - vec2(aspectRatio, 1.0);
    float a = atan(st.x, st.y) + PI;
    float r = TAU / float(sides);
    return cos(floor(0.5 + a / r) * r - a) * length(st) * blend;
}

float offset(vec2 st, vec2 freq) {
#if LOOP_OFFSET == 10
    return circles(st, freq.x);
#elif LOOP_OFFSET == 20
    return shape(st, 3, freq.x * 0.5);
#elif LOOP_OFFSET == 30
    return (abs(st.x - 0.5 * aspectRatio) + abs(st.y - 0.5)) * freq.x * 0.5;
#elif LOOP_OFFSET == 40
    return shape(st, 4, freq.x * 0.5);
#elif LOOP_OFFSET == 50
    return shape(st, 5, freq.x * 0.5);
#elif LOOP_OFFSET == 60
    return shape(st, 6, freq.x * 0.5);
#elif LOOP_OFFSET == 70
    return shape(st, 7, freq.x * 0.5);
#elif LOOP_OFFSET == 80
    return shape(st, 8, freq.x * 0.5);
#elif LOOP_OFFSET == 90
    return shape(st, 9, freq.x * 0.5);
#elif LOOP_OFFSET == 100
    return shape(st, 10, freq.x * 0.5);
#elif LOOP_OFFSET == 110
    return shape(st, 11, freq.x * 0.5);
#elif LOOP_OFFSET == 120
    return shape(st, 12, freq.x * 0.5);
#elif LOOP_OFFSET == 200
    return st.x * freq.x * 0.5;
#elif LOOP_OFFSET == 210
    return st.y * freq.x * 0.5;
#elif LOOP_OFFSET == 300
    st -= vec2(aspectRatio * 0.5, 0.5);
    return value(st, freq, float(seed) + 50.0, 0.0);
#elif LOOP_OFFSET == 400
    return 1.0 - rings(st, freq.x);
#elif LOOP_OFFSET == 410
    return 1.0 - diamonds(st, freq.x);
#else
    return 0.0;
#endif
}

vec3 generate_octave(vec2 st, vec2 freq, float s, float blend, float layer) {
    vec3 color = vec3(0.0);
    color.r = value(st, freq, s, blend);
    color.g = value(st, freq, s + 10.0, blend);
    color.b = value(st, freq, s + 20.0, blend);
    return color;
}

const float SIMPLEX_INV_NORM[8] = float[8](
    2.000000000, 1.828766038, 1.797316747, 1.790698427, 1.789268335, 1.788957577, 1.788889967, 1.788875254
);

#if COLOR_MODE >= 2
vec3 hsv2rgb(vec3 hsv) {
    float h = fract(hsv.x);
    float s = hsv.y;
    float v = hsv.z;

    float c = v * s;
    float h6 = h * 6.0;
    float x = c * (1.0 - abs((h6 - 2.0 * floor(h6 * 0.5)) - 1.0));
    float m = v - c;

    vec3 rgb = vec3(0.0);
    if (h6 < 1.0) {
        rgb = vec3(c, x, 0.0);
    } else if (h6 < 2.0) {
        rgb = vec3(x, c, 0.0);
    } else if (h6 < 3.0) {
        rgb = vec3(0.0, c, x);
    } else if (h6 < 4.0) {
        rgb = vec3(0.0, x, c);
    } else if (h6 < 5.0) {
        rgb = vec3(x, 0.0, c);
    } else {
        rgb = vec3(c, 0.0, x);
    }

    return rgb + vec3(m);
}
#endif

#if COLOR_MODE == 2 || COLOR_MODE == 3
vec3 rgb2hsv(vec3 rgb) {
    float r = rgb.r;
    float g = rgb.g;
    float b = rgb.b;

    float cmax = max(r, max(g, b));
    float cmin = min(r, min(g, b));
    float delta = cmax - cmin;

    float h = 0.0;
    if (delta != 0.0) {
        if (cmax == r) {
            float raw = (g - b) / delta;
            h = (raw - 6.0 * floor(raw / 6.0)) / 6.0;
        } else if (cmax == g) {
            h = ((b - r) / delta + 2.0) / 6.0;
        } else {
            h = ((r - g) / delta + 4.0) / 6.0;
        }
    }

    float s = (cmax == 0.0) ? 0.0 : delta / cmax;
    return vec3(h, s, cmax);
}
#endif

#if COLOR_MODE == 3
const mat3 fwdA = mat3(
    1.0, 1.0, 1.0,
    0.3963377774, -0.1055613458, -0.0894841775,
    0.2158037573, -0.0638541728, -1.2914855480
);

const mat3 fwdB = mat3(
    4.0767245293, -1.2681437731, -0.0041119885,
    -3.3072168827, 2.6093323231, -0.7034763098,
    0.2307590544, -0.3411344290, 1.7068625689
);

vec3 linear_srgb_from_oklab(vec3 c) {
    vec3 lms = fwdA * c;
    return fwdB * (lms * lms * lms);
}

vec3 linearToSrgb(vec3 linear) {
    vec3 clamped = clamp(linear, 0.0, 1.0);
    vec3 srgb = vec3(0.0);
    for (int i = 0; i < 3; ++i) {
        if (clamped[i] <= 0.0031308) {
            srgb[i] = clamped[i] * 12.92;
        } else {
            srgb[i] = 1.055 * pow(clamped[i], 1.0 / 2.4) - 0.055;
        }
    }
    return srgb;
}
#endif

vec3 multires(vec2 st, vec2 freq, int oct, float s, float blend) {
    vec3 color = vec3(0.0);
    float weightNormAcc = 0.0;
    int octCount = 0;
    float multiplier = 2.0;

    for (int i = 1; i <= oct; i++) {
        float w = 1.0 / multiplier;
        vec2 baseFreq = freq * 0.5 * multiplier;
#if NOISE_TYPE == 10
        octCount++;
        float octSeed = s + 10.0 * float(i);
        vec3 layer = vec3(
            simplexRaw(st, baseFreq, octSeed),
            simplexRaw(st, baseFreq, octSeed + 10.0),
            simplexRaw(st, baseFreq, octSeed + 20.0)
        );
        color += layer * w;
#else
        weightNormAcc += w * w;
        float octSeed = s + 10.0 * float(i);
        vec3 layer = generate_octave(st, baseFreq, octSeed, blend, float(i));
        color += (layer - 0.5) * w;
#endif
        multiplier *= 2.0;
    }

#if NOISE_TYPE == 10
    float invNorm = SIMPLEX_INV_NORM[clamp(octCount, 1, 8) - 1];
    vec3 raw = color * invNorm;
    color = vec3(
        periodicFunction(map(raw.r, -1.0, 1.0, 0.0, 1.0) - blend),
        periodicFunction(map(raw.g, -1.0, 1.0, 0.0, 1.0) - blend),
        periodicFunction(map(raw.b, -1.0, 1.0, 0.0, 1.0) - blend)
    );
#else
    float invRms = 1.0 / sqrt(max(weightNormAcc, 1e-12));
    color = clamp(vec3(0.5) + color * invRms, 0.0, 1.0);
#endif
    
#if COLOR_MODE == 0
    // mono - use blue channel
    if (ridges) color.b = 4.0 * color.b * (1.0 - color.b);
    return vec3(color.b);
#elif COLOR_MODE == 1
    // rgb
    if (ridges) {
        color = 4.0 * color * (1.0 - color);
    }
    return color;
#elif COLOR_MODE == 2
    // srgb with hue rotation
    color = rgb2hsv(color);
    color.r = fract(color.r + 1.0 - (hueRotation / 360.0));
    if (ridges) color.b = 4.0 * color.b * (1.0 - color.b);
    return hsv2rgb(color);
#elif COLOR_MODE == 3
    // oklab
    color.g = color.g * -0.509 + 0.276;
    color.b = color.b * -0.509 + 0.198;
    color = linearToSrgb(linear_srgb_from_oklab(color));
    color = rgb2hsv(color);
    color.r = fract(color.r + 1.0 - (hueRotation / 360.0));
    if (ridges) color.b = 4.0 * color.b * (1.0 - color.b);
    return hsv2rgb(color);
#else
    // hsv (COLOR_MODE == 4)
    if (ridges) color.b = 4.0 * color.b * (1.0 - color.b);
    color.r = color.r * hueRange * 0.01 + 1.0 - (hueRotation / 360.0);
    return hsv2rgb(color);
#endif
}

void main() {
    globalCoord = gl_FragCoord.xy + tileOffset;
    vec4 color = vec4(0.0, 0.0, 0.0, 1.0);
    vec2 st = globalCoord / fullResolution.y;
    vec2 centered = st - vec2(aspectRatio * 0.5, 0.5);

    vec2 freq = vec2(1.0);
    vec2 lf = vec2(1.0);

#if NOISE_TYPE == 11
    freq.x = map(scaleX, 1.0, 100.0, 40.0, 1.0);
    freq.y = map(scaleY, 1.0, 100.0, 40.0, 1.0);
    lf = vec2(map(loopScale, 1.0, 100.0, 10.0, 1.0));
#elif NOISE_TYPE == 10
    freq.x = map(scaleX, 1.0, 100.0, 6.0, 0.5);
    freq.y = map(scaleY, 1.0, 100.0, 6.0, 0.5);
    lf = vec2(map(loopScale, 1.0, 100.0, 6.0, 0.5));
#else
    freq.x = map(scaleX, 1.0, 100.0, 20.0, 3.0);
    freq.y = map(scaleY, 1.0, 100.0, 20.0, 3.0);
    lf = vec2(map(loopScale, 1.0, 100.0, 12.0, 3.0));
#endif

#if LOOP_OFFSET == 300
#if NOISE_TYPE == 11
    float base = map(75.0, 1.0, 100.0, 40.0, 1.0);
#elif NOISE_TYPE == 10
    float base = map(75.0, 1.0, 100.0, 6.0, 0.5);
#else
    float base = map(75.0, 1.0, 100.0, 20.0, 3.0);
#endif
    {
        vec2 nominalFreq = vec2(base);
        lf *= freq / nominalFreq;
    }
#endif

#if NOISE_TYPE != 4 && NOISE_TYPE != 10
    if (wrap) {
        freq = floor(freq);
#if LOOP_OFFSET == 300
        lf = floor(lf);
#endif
    }
#endif

    float t = 1.0;
    if (speed < 0.0) {
        t = fract(time) + offset(st, lf);
    } else {
        t = fract(time) - offset(st, lf);
    }
    float blend = periodicFunction(t) * abs(speed) * 0.01;

    color.rgb = multires(centered, freq, octaves, float(seed), blend);
    fragColor = color;
}
`,wgsl:`/*
 * VNoise - WGSL port of simplified value noise synthesizer.
 * From nd/noise with colorization simplified to mono and rgb only.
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
    data : array<vec4<f32>, 5>,
};

@group(0) @binding(0) var<uniform> uniforms : Uniforms;

// NOISE_TYPE is a compile-time const injected by the runtime via injectDefines
// (see synth/noise/definition.js \`globals.type.define\`). Replacing the runtime
// dispatch with a compile-time constant lets the WGSL compiler dead-code-eliminate
// the unused noise variants \u2014 same fix as the GLSL backend (see noise.glsl header
// comment). The expander always provides this define for synth/noise programs.

var<private> resolution : vec2<f32>;
var<private> time : f32;
var<private> aspectRatio : f32;
var<private> scaleX : f32;
var<private> scaleY : f32;
var<private> seed : f32;
var<private> loopScale : f32;
var<private> speed : f32;
var<private> octaves : i32;
var<private> ridges : bool;
var<private> wrap : bool;
var<private> hueRotation : f32;
var<private> hueRange : f32;

const PI : f32 = 3.14159265359;
const TAU : f32 = 6.28318530718;

fn modulo(a: f32, b: f32) -> f32 {
    return a - b * floor(a / b);
}

fn map(value: f32, inMin: f32, inMax: f32, outMin: f32, outMax: f32) -> f32 {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

fn prng_i32(p: vec3<i32>) -> vec3<f32> {
    let folded = vec3<u32>(
        select(u32(-p.x) * 2u + 1u, u32(p.x) * 2u, p.x >= 0),
        select(u32(-p.y) * 2u + 1u, u32(p.y) * 2u, p.y >= 0),
        select(u32(-p.z) * 2u + 1u, u32(p.z) * 2u, p.z >= 0)
    );
    return vec3<f32>(nm_pcg3d(folded)) / f32(0xffffffffu);
}

fn periodicFunction(p: f32) -> f32 {
    return cos(p * TAU) * 0.5 + 0.5;
}

fn blendBicubic(p0: f32, p1: f32, p2: f32, p3: f32, t: f32) -> f32 {
    let t2 = t * t;
    let t3 = t2 * t;
    let b0 = (1.0 - t) * (1.0 - t) * (1.0 - t) / 6.0;
    let b1 = (3.0 * t3 - 6.0 * t2 + 4.0) / 6.0;
    let b2 = (-3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0) / 6.0;
    let b3 = t3 / 6.0;
    return p0 * b0 + p1 * b1 + p2 * b2 + p3 * b3;
}

fn catmullRom3(p0: f32, p1: f32, p2: f32, t: f32) -> f32 {
    let t2 = t * t;
    let t3 = t2 * t;
    return p1 + 0.5 * t * (p2 - p0) + 
           0.5 * t2 * (2.0*p0 - 5.0*p1 + 4.0*p2 - p0) +
           0.5 * t3 * (-p0 + 3.0*p1 - 3.0*p2 + p0);
}

fn catmullRom4(p0: f32, p1: f32, p2: f32, p3: f32, t: f32) -> f32 {
    return p1 + 0.5 * t * (p2 - p0 + t * (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3 + t * (3.0 * (p1 - p2) + p3 - p0)));
}

fn quadratic3(p0: f32, p1: f32, p2: f32, t: f32) -> f32 {
    let t2 = t * t;
    return p0 * 0.5 * (1.0 - t) * (1.0 - t) +
           p1 * 0.5 * (-2.0 * t2 + 2.0 * t + 1.0) +
           p2 * 0.5 * t2;
}

fn blendLinearOrCosine(a: f32, b: f32, amount: f32, nType: i32) -> f32 {
    if (nType == 1) { return mix(a, b, amount); }
    return mix(a, b, smoothstep(0.0, 1.0, amount));
}

fn positiveModulo(value: i32, modulus: i32) -> i32 {
    if (modulus == 0) { return 0; }
    var r = value % modulus;
    if (r < 0) { r = r + modulus; }
    return r;
}

fn constantFromLatticeWithOffset(lattice: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32, offset: vec2<i32>) -> f32 {
    let baseFloor = floor(lattice);
    let base = vec2<i32>(baseFloor) + offset;
    let fr = lattice - baseFloor;
    let seedInt = i32(floor(s));
    let sFrac = fract(s);
    let xCombined = fr.x + sFrac;
    var xi = base.x + i32(floor(xCombined));
    var yi = base.y;

    if (wrap) {
        let freqX = i32(freq.x + 0.5);
        let freqY = i32(freq.y + 0.5);
        if (freqX > 0) { xi = positiveModulo(xi, freqX); }
        if (freqY > 0) { yi = positiveModulo(yi, freqY); }
    }

    let xBits = u32(xi);
    let yBits = u32(yi);
    let seedBits = u32(seedInt);
    let fracBits = bitcast<u32>(sFrac);

    let jitter = vec3<u32>(
        (fracBits * 374761393u) ^ 0x9E3779B9u,
        (fracBits * 668265263u) ^ 0x7F4A7C15u,
        (fracBits * 2246822519u) ^ 0x94D049B4u
    );

    let state = vec3<u32>(xBits, yBits, seedBits) ^ jitter;
    let prngState = nm_pcg3d(state);
    let noiseValue = f32(prngState.x) / f32(0xffffffffu);
    return periodicFunction(noiseValue - blend);
}

fn constantFromLattice(lattice: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32) -> f32 {
    return constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>(0, 0));
}

fn constant(st: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32) -> f32 {
    let lattice = st * freq;
    return constantFromLattice(lattice, freq, s, blend);
}

fn constantOffset(lattice: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32, offset: vec2<i32>) -> f32 {
    return constantFromLatticeWithOffset(lattice, freq, s, blend, offset);
}

fn cubic3x3ValueNoise(st: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32) -> f32 {
    let lattice = st * freq;
    let f = fract(lattice);
    let v00 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>(-1, -1));
    let v10 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 0, -1));
    let v20 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 1, -1));
    let v01 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>(-1,  0));
    let v11 = constantFromLattice(lattice, freq, s, blend);
    let v21 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 1,  0));
    let v02 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>(-1,  1));
    let v12 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 0,  1));
    let v22 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 1,  1));
    let y0 = quadratic3(v00, v10, v20, f.x);
    let y1 = quadratic3(v01, v11, v21, f.x);
    let y2 = quadratic3(v02, v12, v22, f.x);
    return quadratic3(y0, y1, y2, f.y);
}

fn bicubicValue(st: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32) -> f32 {
    let lattice = st * freq;
    let x0y0 = constantOffset(lattice, freq, s, blend, vec2<i32>(-1, -1));
    let x0y1 = constantOffset(lattice, freq, s, blend, vec2<i32>(-1, 0));
    let x0y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(-1, 1));
    let x0y3 = constantOffset(lattice, freq, s, blend, vec2<i32>(-1, 2));
    let x1y0 = constantOffset(lattice, freq, s, blend, vec2<i32>(0, -1));
    let x1y1 = constantFromLattice(lattice, freq, s, blend);
    let x1y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(0, 1));
    let x1y3 = constantOffset(lattice, freq, s, blend, vec2<i32>(0, 2));
    let x2y0 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, -1));
    let x2y1 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, 0));
    let x2y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, 1));
    let x2y3 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, 2));
    let x3y0 = constantOffset(lattice, freq, s, blend, vec2<i32>(2, -1));
    let x3y1 = constantOffset(lattice, freq, s, blend, vec2<i32>(2, 0));
    let x3y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(2, 1));
    let x3y3 = constantOffset(lattice, freq, s, blend, vec2<i32>(2, 2));
    let fr = fract(lattice);
    let y0 = blendBicubic(x0y0, x1y0, x2y0, x3y0, fr.x);
    let y1 = blendBicubic(x0y1, x1y1, x2y1, x3y1, fr.x);
    let y2 = blendBicubic(x0y2, x1y2, x2y2, x3y2, fr.x);
    let y3 = blendBicubic(x0y3, x1y3, x2y3, x3y3, fr.x);
    return blendBicubic(y0, y1, y2, y3, fr.y);
}

fn catmullRom3x3ValueNoise(st: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32) -> f32 {
    let lattice = st * freq;
    let f = fract(lattice);
    let v00 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>(-1, -1));
    let v10 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 0, -1));
    let v20 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 1, -1));
    let v01 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>(-1,  0));
    let v11 = constantFromLattice(lattice, freq, s, blend);
    let v21 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 1,  0));
    let v02 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>(-1,  1));
    let v12 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 0,  1));
    let v22 = constantFromLatticeWithOffset(lattice, freq, s, blend, vec2<i32>( 1,  1));
    let y0 = catmullRom3(v00, v10, v20, f.x);
    let y1 = catmullRom3(v01, v11, v21, f.x);
    let y2 = catmullRom3(v02, v12, v22, f.x);
    return catmullRom3(y0, y1, y2, f.y);
}

fn catmullRom4x4ValueNoise(st: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32) -> f32 {
    let lattice = st * freq;
    let x0y0 = constantOffset(lattice, freq, s, blend, vec2<i32>(-1, -1));
    let x0y1 = constantOffset(lattice, freq, s, blend, vec2<i32>(-1, 0));
    let x0y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(-1, 1));
    let x0y3 = constantOffset(lattice, freq, s, blend, vec2<i32>(-1, 2));
    let x1y0 = constantOffset(lattice, freq, s, blend, vec2<i32>(0, -1));
    let x1y1 = constantFromLattice(lattice, freq, s, blend);
    let x1y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(0, 1));
    let x1y3 = constantOffset(lattice, freq, s, blend, vec2<i32>(0, 2));
    let x2y0 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, -1));
    let x2y1 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, 0));
    let x2y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, 1));
    let x2y3 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, 2));
    let x3y0 = constantOffset(lattice, freq, s, blend, vec2<i32>(2, -1));
    let x3y1 = constantOffset(lattice, freq, s, blend, vec2<i32>(2, 0));
    let x3y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(2, 1));
    let x3y3 = constantOffset(lattice, freq, s, blend, vec2<i32>(2, 2));
    let fr = fract(lattice);
    let y0 = catmullRom4(x0y0, x1y0, x2y0, x3y0, fr.x);
    let y1 = catmullRom4(x0y1, x1y1, x2y1, x3y1, fr.x);
    let y2 = catmullRom4(x0y2, x1y2, x2y2, x3y2, fr.x);
    let y3 = catmullRom4(x0y3, x1y3, x2y3, x3y3, fr.x);
    return catmullRom4(y0, y1, y2, y3, fr.y);
}

fn mod289v3(x: vec3<f32>) -> vec3<f32> { return x - floor(x * (1.0 / 289.0)) * 289.0; }
fn mod289v2(x: vec2<f32>) -> vec2<f32> { return x - floor(x * (1.0 / 289.0)) * 289.0; }
fn permute(x: vec3<f32>) -> vec3<f32> { return mod289v3(((x*34.0)+1.0)*x); }

fn simplexRaw(st: vec2<f32>, freq: vec2<f32>, s: f32) -> f32 {
    let C = vec4<f32>(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    var uv = st * freq;
    uv.x += s;
    let i = floor(uv + dot(uv, C.yy));
    let x0 = uv - i + dot(i, C.xx);
    let i1 = select(vec2<f32>(0.0, 1.0), vec2<f32>(1.0, 0.0), x0.x > x0.y);
    var x12 = x0.xyxy + C.xxzz;
    x12 = vec4<f32>(x12.xy - i1, x12.zw);
    let ii = mod289v2(i);
    let p = permute(permute(ii.y + vec3<f32>(0.0, i1.y, 1.0)) + ii.x + vec3<f32>(0.0, i1.x, 1.0));
    var m = max(vec3<f32>(0.5) - vec3<f32>(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), vec3<f32>(0.0));
    m = m*m;
    m = m*m;
    let x = 2.0 * fract(p * C.www) - 1.0;
    let h = abs(x) - 0.5;
    let ox = floor(x + 0.5);
    let a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    var g: vec3<f32>;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.y = a0.y * x12.x + h.y * x12.y;
    g.z = a0.z * x12.z + h.z * x12.w;
    return 130.0 * dot(m, g);
}

fn simplexValue(st: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32) -> f32 {
    return periodicFunction(map(simplexRaw(st, freq, s), -1.0, 1.0, 0.0, 1.0) - blend);
}

fn sineNoise(st: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32) -> f32 {
    var stt = st * freq;
    stt.x += s;
    let a = blend;
    let b = blend;
    let c = 1.0 - blend;
    let si = i32(floor(s + 0.5));
    let r1 = prng_i32(vec3<i32>(si, si, si)) * 0.75 + 0.125;
    let r2 = prng_i32(vec3<i32>(si + 10, si + 10, si + 10)) * 0.75 + 0.125;
    let x = sin(r1.x * stt.y + sin(r1.y * stt.x + a) + sin(r1.z * stt.x + b) + c);
    let y = sin(r2.x * stt.x + sin(r2.y * stt.y + b) + sin(r2.z * stt.y + c) + a);
    return (x + y) * 0.25 + 0.5;
}

fn value(st: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32) -> f32 {
    if (NOISE_TYPE == 3) { return catmullRom3x3ValueNoise(st, freq, s, blend); }
    if (NOISE_TYPE == 4) { return catmullRom4x4ValueNoise(st, freq, s, blend); }
    if (NOISE_TYPE == 5) { return cubic3x3ValueNoise(st, freq, s, blend); }
    if (NOISE_TYPE == 6) { return bicubicValue(st, freq, s, blend); }
    if (NOISE_TYPE == 10) { return simplexValue(st, freq, s, blend); }
    if (NOISE_TYPE == 11) { return sineNoise(st, freq, s, blend); }

    let lattice = st * freq;
    let x1y1 = constantFromLattice(lattice, freq, s, blend);
    if (NOISE_TYPE == 0) { return x1y1; }

    let x2y1 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, 0));
    let x1y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(0, 1));
    let x2y2 = constantOffset(lattice, freq, s, blend, vec2<i32>(1, 1));
    let fr = fract(lattice);
    let aa = blendLinearOrCosine(x1y1, x2y1, fr.x, NOISE_TYPE);
    let bb = blendLinearOrCosine(x1y2, x2y2, fr.x, NOISE_TYPE);
    return blendLinearOrCosine(aa, bb, fr.y, NOISE_TYPE);
}

fn circles(st: vec2<f32>, freq: f32) -> f32 {
    let dist = length(st - vec2<f32>(0.5 * aspectRatio, 0.5));
    return dist * freq;
}

fn rings(st: vec2<f32>, freq: f32) -> f32 {
    let dist = length(st - vec2<f32>(0.5 * aspectRatio, 0.5));
    return cos(dist * PI * freq);
}

fn diamonds(st: vec2<f32>, freq: f32, pos: vec2<f32>, fullResY: f32) -> f32 {
    var stt = pos / fullResY;
    stt -= vec2<f32>(0.5 * aspectRatio, 0.5);
    stt *= freq;
    return (cos(stt.x * PI) + cos(stt.y * PI));
}

fn shape(st: vec2<f32>, sides: i32, blend: f32) -> f32 {
    let stt = st * 2.0 - vec2<f32>(aspectRatio, 1.0);
    let a = atan2(stt.x, stt.y) + PI;
    let r = TAU / f32(sides);
    return cos(floor(0.5 + a / r) * r - a) * length(stt) * blend;
}

fn offset(st: vec2<f32>, freq: vec2<f32>, pos: vec2<f32>, fullResY: f32) -> f32 {
    if (LOOP_OFFSET == 10) { return circles(st, freq.x); }
    if (LOOP_OFFSET == 20) { return shape(st, 3, freq.x * 0.5); }
    if (LOOP_OFFSET == 30) { return (abs(st.x - 0.5 * aspectRatio) + abs(st.y - 0.5)) * freq.x * 0.5; }
    if (LOOP_OFFSET == 40) { return shape(st, 4, freq.x * 0.5); }
    if (LOOP_OFFSET == 50) { return shape(st, 5, freq.x * 0.5); }
    if (LOOP_OFFSET == 60) { return shape(st, 6, freq.x * 0.5); }
    if (LOOP_OFFSET == 70) { return shape(st, 7, freq.x * 0.5); }
    if (LOOP_OFFSET == 80) { return shape(st, 8, freq.x * 0.5); }
    if (LOOP_OFFSET == 90) { return shape(st, 9, freq.x * 0.5); }
    if (LOOP_OFFSET == 100) { return shape(st, 10, freq.x * 0.5); }
    if (LOOP_OFFSET == 110) { return shape(st, 11, freq.x * 0.5); }
    if (LOOP_OFFSET == 120) { return shape(st, 12, freq.x * 0.5); }
    if (LOOP_OFFSET == 200) { return st.x * freq.x * 0.5; }
    if (LOOP_OFFSET == 210) { return st.y * freq.x * 0.5; }
    if (LOOP_OFFSET == 300) {
        let stt = st - vec2<f32>(aspectRatio * 0.5, 0.5);
        return value(stt, freq, seed + 50.0, 0.0);
    }
    if (LOOP_OFFSET == 400) { return 1.0 - rings(st, freq.x); }
    if (LOOP_OFFSET == 410) { return 1.0 - diamonds(st, freq.x, pos, fullResY); }
    return 0.0;
}

fn generate_octave(st: vec2<f32>, freq: vec2<f32>, s: f32, blend: f32, layer: f32) -> vec3<f32> {
    var color = vec3<f32>(0.0);
    color.r = value(st, freq, s, blend);
    color.g = value(st, freq, s + 10.0, blend);
    color.b = value(st, freq, s + 20.0, blend);
    return color;
}

const SIMPLEX_INV_NORM = array<f32, 8>(
    2.000000000, 1.828766038, 1.797316747, 1.790698427, 1.789268335, 1.788957577, 1.788889967, 1.788875254
);

fn hsv2rgb(hsv: vec3<f32>) -> vec3<f32> {
    let h = fract(hsv.x);
    let s = hsv.y;
    let v = hsv.z;

    let c = v * s;
    let h6 = h * 6.0;
    let x = c * (1.0 - abs((h6 - 2.0 * floor(h6 * 0.5)) - 1.0));
    let m = v - c;

    var rgb = vec3<f32>(0.0);
    if (h6 < 1.0) {
        rgb = vec3<f32>(c, x, 0.0);
    } else if (h6 < 2.0) {
        rgb = vec3<f32>(x, c, 0.0);
    } else if (h6 < 3.0) {
        rgb = vec3<f32>(0.0, c, x);
    } else if (h6 < 4.0) {
        rgb = vec3<f32>(0.0, x, c);
    } else if (h6 < 5.0) {
        rgb = vec3<f32>(x, 0.0, c);
    } else {
        rgb = vec3<f32>(c, 0.0, x);
    }

    return rgb + vec3<f32>(m);
}

fn rgb2hsv(rgb: vec3<f32>) -> vec3<f32> {
    let r = rgb.r;
    let g = rgb.g;
    let b = rgb.b;

    let cmax = max(r, max(g, b));
    let cmin = min(r, min(g, b));
    let delta = cmax - cmin;

    var h = 0.0;
    if (delta != 0.0) {
        if (cmax == r) {
            let raw = (g - b) / delta;
            h = (raw - 6.0 * floor(raw / 6.0)) / 6.0;
        } else if (cmax == g) {
            h = ((b - r) / delta + 2.0) / 6.0;
        } else {
            h = ((r - g) / delta + 4.0) / 6.0;
        }
    }

    let s = select(delta / cmax, 0.0, cmax == 0.0);
    return vec3<f32>(h, s, cmax);
}

const fwdA = mat3x3<f32>(
    vec3<f32>(1.0, 1.0, 1.0),
    vec3<f32>(0.3963377774, -0.1055613458, -0.0894841775),
    vec3<f32>(0.2158037573, -0.0638541728, -1.2914855480)
);

const fwdB = mat3x3<f32>(
    vec3<f32>(4.0767245293, -1.2681437731, -0.0041119885),
    vec3<f32>(-3.3072168827, 2.6093323231, -0.7034763098),
    vec3<f32>(0.2307590544, -0.3411344290, 1.7068625689)
);

fn linear_srgb_from_oklab(c: vec3<f32>) -> vec3<f32> {
    let lms = fwdA * c;
    return fwdB * (lms * lms * lms);
}

fn linearToSrgb(linear: vec3<f32>) -> vec3<f32> {
    let clamped = clamp(linear, vec3<f32>(0.0), vec3<f32>(1.0));
    var srgb = vec3<f32>(0.0);
    for (var i: i32 = 0; i < 3; i = i + 1) {
        if (clamped[i] <= 0.0031308) {
            srgb[i] = clamped[i] * 12.92;
        } else {
            srgb[i] = 1.055 * pow(clamped[i], 1.0 / 2.4) - 0.055;
        }
    }
    return srgb;
}

fn multires(st_in: vec2<f32>, freq: vec2<f32>, oct: i32, s: f32, blend: f32) -> vec3<f32> {
    let st = st_in;
    var color = vec3<f32>(0.0);
    var weightNormAcc = 0.0;
    var octCount: i32 = 0;
    var multiplier: f32 = 2.0;

    for (var i = 1; i <= oct; i++) {
        let w = 1.0 / multiplier;
        let baseFreq = freq * 0.5 * multiplier;
        let octSeed = s + 10.0 * f32(i);

        if (NOISE_TYPE == 10) {
            octCount = octCount + 1;
            let layer = vec3<f32>(
                simplexRaw(st, baseFreq, octSeed),
                simplexRaw(st, baseFreq, octSeed + 10.0),
                simplexRaw(st, baseFreq, octSeed + 20.0),
            );
            color = color + layer * w;
        } else {
            weightNormAcc += w * w;
            let layer = generate_octave(st, baseFreq, octSeed, blend, f32(i));
            color = color + (layer - vec3<f32>(0.5)) * w;
        }
        multiplier = multiplier * 2.0;
    }

    if (NOISE_TYPE == 10) {
        let invNorm = SIMPLEX_INV_NORM[clamp(octCount, 1, 8) - 1];
        let raw = color * invNorm;
        color = vec3<f32>(
            periodicFunction(map(raw.r, -1.0, 1.0, 0.0, 1.0) - blend),
            periodicFunction(map(raw.g, -1.0, 1.0, 0.0, 1.0) - blend),
            periodicFunction(map(raw.b, -1.0, 1.0, 0.0, 1.0) - blend),
        );
    } else {
        let invRms = 1.0 / sqrt(max(weightNormAcc, 1e-12));
        color = clamp(vec3<f32>(0.5) + color * invRms, vec3<f32>(0.0), vec3<f32>(1.0));
    }
    
    if (COLOR_MODE == 0) {
        // mono - use blue channel
        var b = color.b;
        if (ridges) { b = 4.0 * b * (1.0 - b); }
        return vec3<f32>(b);
    } else if (COLOR_MODE == 1) {
        // rgb
        if (ridges) {
            color = 4.0 * color * (vec3<f32>(1.0) - color);
        }
        return color;
    } else if (COLOR_MODE == 2) {
        // srgb with hue rotation
        var hsv = rgb2hsv(color);
        hsv.x = fract(hsv.x + 1.0 - fract(hueRotation / 360.0));
        if (ridges) { hsv.z = 4.0 * hsv.z * (1.0 - hsv.z); }
        return hsv2rgb(hsv);
    } else if (COLOR_MODE == 3) {
        // oklab
        var lab = color;
        lab.y = lab.y * -0.509 + 0.276;
        lab.z = lab.z * -0.509 + 0.198;
        let srgb = linearToSrgb(linear_srgb_from_oklab(lab));
        var hsv = rgb2hsv(srgb);
        hsv.x = fract(hsv.x + 1.0 - fract(hueRotation / 360.0));
        if (ridges) { hsv.z = 4.0 * hsv.z * (1.0 - hsv.z); }
        return hsv2rgb(hsv);
    } else {
        // hsv (COLOR_MODE == 4)
        var hsv = color;
        if (ridges) { hsv.z = 4.0 * hsv.z * (1.0 - hsv.z); }
        hsv.x = hsv.x * hueRange * 0.01 + 1.0 - fract(hueRotation / 360.0);
        return hsv2rgb(hsv);
    }
}

@fragment
fn main(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
    // Unpack uniforms
    resolution = uniforms.data[0].xy;
    time = uniforms.data[0].z;
    scaleX = uniforms.data[1].x;
    scaleY = uniforms.data[1].y;
    seed = round(uniforms.data[1].z);
    loopScale = uniforms.data[1].w;
    speed = uniforms.data[2].x;
    // uniforms.data[2].y was loopOffset (now compile-time LOOP_OFFSET)
    octaves = i32(round(uniforms.data[2].w));
    ridges = uniforms.data[3].x > 0.5;
    wrap = uniforms.data[3].y > 0.5;
    hueRotation = uniforms.data[3].z;
    hueRange = uniforms.data[3].w;

    var color = vec4<f32>(0.0, 0.0, 0.0, 1.0);
    let tileOffset = uniforms.data[4].xy;
    let fullResolution = uniforms.data[4].zw;
    // Compute aspectRatio in-shader to match noise.glsl (\`fullResolution.x / fullResolution.y\`)
    // rather than reading CPU-rounded uniforms.data[0].w, keeping non-power-of-two sizes
    // bit-identical with WebGL2.
    aspectRatio = fullResolution.x / fullResolution.y;
    var st = (position.xy + tileOffset) / fullResolution.y;
    let centered = st - vec2<f32>(aspectRatio * 0.5, 0.5);

    var freq = vec2<f32>(1.0);
    var lf = vec2<f32>(1.0);

    if (NOISE_TYPE == 11) {
        freq.x = map(scaleX, 1.0, 100.0, 40.0, 1.0);
        freq.y = map(scaleY, 1.0, 100.0, 40.0, 1.0);
        lf = vec2<f32>(map(loopScale, 1.0, 100.0, 10.0, 1.0));
    } else if (NOISE_TYPE == 10) {
        freq.x = map(scaleX, 1.0, 100.0, 6.0, 0.5);
        freq.y = map(scaleY, 1.0, 100.0, 6.0, 0.5);
        lf = vec2<f32>(map(loopScale, 1.0, 100.0, 6.0, 0.5));
    } else {
        freq.x = map(scaleX, 1.0, 100.0, 20.0, 3.0);
        freq.y = map(scaleY, 1.0, 100.0, 20.0, 3.0);
        lf = vec2<f32>(map(loopScale, 1.0, 100.0, 12.0, 3.0));
    }

    if (LOOP_OFFSET == 300) {
        var nominalFreq = vec2<f32>(1.0);
        if (NOISE_TYPE == 11) {
            let base = map(75.0, 1.0, 100.0, 40.0, 1.0);
            nominalFreq = vec2<f32>(base);
        } else if (NOISE_TYPE == 10) {
            let base = map(75.0, 1.0, 100.0, 6.0, 0.5);
            nominalFreq = vec2<f32>(base);
        } else {
            let base = map(75.0, 1.0, 100.0, 20.0, 3.0);
            nominalFreq = vec2<f32>(base);
        }
        lf *= freq / nominalFreq;
    }

    if (NOISE_TYPE != 4 && NOISE_TYPE != 10 && wrap) {
        freq = floor(freq);
        if (LOOP_OFFSET == 300) {
            lf = floor(lf);
        }
    }

    let globalPos = position.xy + tileOffset;
    var t = 1.0;
    if (speed < 0.0) {
        t = fract(time) + offset(st, lf, globalPos, fullResolution.y);
    } else {
        t = fract(time) - offset(st, lf, globalPos, fullResolution.y);
    }
    let blend = periodicFunction(t) * abs(speed) * 0.01;

    color = vec4<f32>(multires(centered, freq, octaves, seed, blend), 1.0);
    return color;
}
`}},o=`# noise

Value noise with multiple interpolation types

## Description

Generates procedural value noise with various interpolation algorithms including simplex and sine variants. Supports octave layering, animation loops, and color output modes.

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| type | int | simplex | constant/linear/hermite/catmullRom3x3/catmullRom4x4/bSpline3x3/bSpline4x4/simplex/sine | Noise type |
| octaves | int | 2 | 1-8 | Octaves |
| scaleX | float | 75 | 1-100 | Horiz scale |
| scaleY | float | 75 | 1-100 | Vert scale |
| seed | int | 1 | 1-100 | Seed |
| wrap | boolean | true | - | Wrap |
| ridges | boolean | false | - | Ridges |
| loopOffset | int | noise | Shapes:/circle/triangle/diamond/square/pentagon/hexagon/heptagon/octagon/nonagon/decagon/hendecagon/dodecagon/Directional:/horizontalScan/verticalScan/Misc:/noise/rings/sine | Loop offset |
| loopScale | float | 75 | 1-100 | Loop scale |
| speed | int | 25 | -100-100 | Speed |
| colorMode | int | rgb | mono/rgb/srgb/oklab/hsv | Color mode |
| hueRotation | float | 179 | 0-360 | Hue rotate |
| hueRange | float | 25 | 0-100 | Hue range |

## Usage

\`\`\`
search synth

noise()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(l).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(l))t.shaders[i]={...n}}t&&o&&(t.help=o);var u="synth/noise",v="synth",d="noise",m=t;export{m as default,u as effectId,d as effectName,o as help,v as namespace};
