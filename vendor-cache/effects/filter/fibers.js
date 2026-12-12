/* filter/fibers */
var f=Object.defineProperty;var l=(i,n,e)=>n in i?f(i,n,{enumerable:!0,configurable:!0,writable:!0,value:e}):i[n]=e;var t=(i,n,e)=>l(i,typeof n!="symbol"?n+"":n,e);var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var u=class extends a{constructor(){super(...arguments);t(this,"name","Fibers");t(this,"namespace","filter");t(this,"func","fibers");t(this,"description","Chaotic fiber texture overlay");t(this,"tags",["noise"]);t(this,"globals",{density:{type:"float",default:.5,uniform:"density",min:0,max:1,step:.01,ui:{label:"density",control:"slider"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,step:1,ui:{label:"seed",control:"slider"}},alpha:{type:"float",default:.5,uniform:"alpha",min:0,max:1,step:.01,ui:{label:"alpha",control:"slider"}}});t(this,"passes",[{name:"main",program:"fibers",inputs:{inputTex:"inputTex"},uniforms:{density:"density",seed:"seed",alpha:"alpha"},outputs:{fragColor:"outputTex"}}]);t(this,"defaultProgram",`search filter, synth

solid(color: #000000)
.fibers(density: 1)
.write(o0)`);t(this,"tiling","exact");t(this,"loopLevel","exact")}},s=new u;var r={fibers:{glsl:`#version 300 es
precision highp float;
precision highp int;

uint nm_hash_u32(uint x) {
    uint h = (x ^ (x >> 15u)) * 0x85ebca6bu;
    return h ^ (h >> 13u);
}

uint nm_seed_u32(int s) {
    return uint(s);
}

ivec2 nm_lattice_ivec2(vec2 p) {
    return ivec2(floor(p));
}

uniform sampler2D inputTex;
uniform float density;
uniform int seed;
uniform float alpha;
uniform vec2 tileOffset;
uniform vec2 fullResolution;

out vec4 fragColor;

vec4 evalFiber(vec2 gp, uint seedSalt, uint spawnThresh) {
    ivec2 cell = nm_lattice_ivec2(gp);
    uint cellKey = (uint(cell.x) & 0xffffu) | (uint(cell.y) << 16u);
    uint h0 = nm_hash_u32(cellKey ^ seedSalt);
    if ((h0 & 0xffu) > spawnThresh) {
        return vec4(0.0);
    }

    vec2 dp = fract(gp) - vec2(
        0.39 + float((h0 >> 19u) & 63u) * (0.22 / 63.0),
        0.39 + float(h0 >> 25u) * (0.22 / 127.0)
    );
    vec2 q = (h0 & 0x100u) != 0u ? dp.yx : dp;
    float sgn = (h0 & 0x200u) != 0u ? 1.0 : -1.0;
    float u = (h0 & 0x400u) != 0u ? (q.x + sgn * q.y) * 0.707107 : q.x;
    float v = (h0 & 0x400u) != 0u ? (q.y - sgn * q.x) * 0.707107 : q.y;

    float halfLen = 0.18 + float((h0 >> 11u) & 7u) * 0.015;
    float bend = float((h0 >> 14u) & 7u) * 0.16 - 0.56;
    float tilt = float((h0 >> 17u) & 7u) * 0.10 - 0.35;
    float nd = abs(v - ((bend * u + tilt) * u - bend * 0.02)) * 12.5;
    float cov = clamp((1.0 - nd) * 1.9, 0.0, 1.0) * clamp((halfLen - abs(u)) * 6.5, 0.0, 1.0);
    if (cov <= 0.0) {
        return vec4(0.0);
    }

    uint hC = nm_hash_u32(h0 ^ 0x13198a2eu);
    float bright = 0.92 + float(hC >> 24u) * (0.28 / 255.0);
    vec3 rgb = clamp(vec3(
        75.0 + float(hC & 0xffu) * (180.0 / 255.0),
        75.0 + float((hC >> 8u) & 0xffu) * (180.0 / 255.0),
        75.0 + float((hC >> 16u) & 0xffu) * (180.0 / 255.0)
    ) * (bright / 255.0), vec3(0.0), vec3(1.0));
    float a = clamp(cov * 0.92, 0.0, 1.0);
    return vec4(rgb * a, a);
}

void main() {
    vec4 base = texelFetch(inputTex, ivec2(gl_FragCoord.xy), 0);
    vec2 p = (gl_FragCoord.xy + tileOffset) * (1.0 / max(min(fullResolution.x, fullResolution.y), 1.0));
    uint spawnThresh = uint(64.0 + clamp(density, 0.0, 1.0) * 166.0);
    uint s = nm_seed_u32(seed) * 0x6c8e9cf5u;

    vec4 f0 = evalFiber(p * 34.0, s ^ 0x243f6a88u, spawnThresh);
    vec2 pRot = vec2(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y);
    vec4 f1 = evalFiber(pRot * 37.0, s ^ 0x85ebca6bu, spawnThresh);

    float accAlpha = f1.a + f0.a * (1.0 - f1.a);
    if (accAlpha <= 0.0) {
        fragColor = base;
        return;
    }
    float aVal = max(alpha, 0.0);
    vec3 accRgb = f1.rgb + f0.rgb * (1.0 - f1.a);
    fragColor = vec4(base.rgb * (1.0 - accAlpha * aVal) + accRgb * aVal, base.a);
}
`,wgsl:`fn nm_hash_u32(x: u32) -> u32 {
    let h: u32 = (x ^ (x >> 15u)) * 0x85ebca6bu;
    return h ^ (h >> 13u);
}

fn nm_seed_u32(s: i32) -> u32 {
    return bitcast<u32>(s);
}

fn nm_lattice_ivec2(p: vec2<f32>) -> vec2<i32> {
    return vec2<i32>(floor(p));
}

struct Uniforms {
    density: f32,
    alpha: f32,
    seed: i32,
    _pad0: i32,
    tileOffset: vec2<f32>,
    fullResolution: vec2<f32>,
};

@group(0) @binding(0) var inputTex: texture_2d<f32>;
@group(0) @binding(1) var<uniform> uniforms: Uniforms;

fn evalFiber(gp: vec2<f32>, seedSalt: u32, spawnThresh: u32) -> vec4<f32> {
    let cell = nm_lattice_ivec2(gp);
    let cellKey = (bitcast<u32>(cell.x) & 0xffffu) | (bitcast<u32>(cell.y) << 16u);
    let h0 = nm_hash_u32(cellKey ^ seedSalt);
    if ((h0 & 0xffu) > spawnThresh) {
        return vec4<f32>(0.0);
    }

    let dp = fract(gp) - vec2<f32>(
        0.39 + f32((h0 >> 19u) & 63u) * (0.22 / 63.0),
        0.39 + f32(h0 >> 25u) * (0.22 / 127.0)
    );
    let q = select(dp, dp.yx, (h0 & 0x100u) != 0u);
    let sgn = select(-1.0, 1.0, (h0 & 0x200u) != 0u);
    let u = select(q.x, (q.x + sgn * q.y) * 0.707107, (h0 & 0x400u) != 0u);
    let v = select(q.y, (q.y - sgn * q.x) * 0.707107, (h0 & 0x400u) != 0u);

    let halfLen = 0.18 + f32((h0 >> 11u) & 7u) * 0.015;
    let bend = f32((h0 >> 14u) & 7u) * 0.16 - 0.56;
    let tilt = f32((h0 >> 17u) & 7u) * 0.10 - 0.35;
    let nd = abs(v - ((bend * u + tilt) * u - bend * 0.02)) * 12.5;
    let cov = clamp((1.0 - nd) * 1.9, 0.0, 1.0) * clamp((halfLen - abs(u)) * 6.5, 0.0, 1.0);
    if (cov <= 0.0) {
        return vec4<f32>(0.0);
    }

    let hC = nm_hash_u32(h0 ^ 0x13198a2eu);
    let bright = 0.92 + f32(hC >> 24u) * (0.28 / 255.0);
    let rgb = clamp(vec3<f32>(
        75.0 + f32(hC & 0xffu) * (180.0 / 255.0),
        75.0 + f32((hC >> 8u) & 0xffu) * (180.0 / 255.0),
        75.0 + f32((hC >> 16u) & 0xffu) * (180.0 / 255.0)
    ) * (bright / 255.0), vec3<f32>(0.0), vec3<f32>(1.0));
    let a = clamp(cov * 0.92, 0.0, 1.0);
    return vec4<f32>(rgb * a, a);
}

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let base = textureLoad(inputTex, vec2<i32>(pos.xy), 0);
    let p = (pos.xy + uniforms.tileOffset) * (1.0 / max(min(uniforms.fullResolution.x, uniforms.fullResolution.y), 1.0));
    let spawnThresh = u32(64.0 + clamp(uniforms.density, 0.0, 1.0) * 166.0);
    let s = nm_seed_u32(uniforms.seed) * 0x6c8e9cf5u;

    let f0 = evalFiber(p * 34.0, s ^ 0x243f6a88u, spawnThresh);
    let pRot = vec2<f32>(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y);
    let f1 = evalFiber(pRot * 37.0, s ^ 0x85ebca6bu, spawnThresh);

    let accAlpha = f1.a + f0.a * (1.0 - f1.a);
    if (accAlpha <= 0.0) {
        return base;
    }
    let alpha = max(uniforms.alpha, 0.0);
    let accRgb = f1.rgb + f0.rgb * (1.0 - f1.a);
    return vec4<f32>(base.rgb * (1.0 - accAlpha * alpha) + accRgb * alpha, base.a);
}
`}},o=`# fibers

Chaotic fiber texture overlay

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| density | float | 0.5 | 0-1 | Fiber density |
| seed | int | 1 | 1-100 | Random seed |
| alpha | float | 0.5 | 0-1 | Opacity |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .fibers()
  .write(o0)

render(o0)
\`\`\`
`;if(s&&Object.keys(r).length>0){s.shaders||(s.shaders={});for(let[i,n]of Object.entries(r))s.shaders[i]={...n}}s&&o&&(s.help=o);var m="filter/fibers",b="filter",y="fibers",v=s;export{v as default,m as effectId,y as effectName,o as help,b as namespace};
