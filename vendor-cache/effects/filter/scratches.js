/* filter/scratches */
var l=Object.defineProperty;var f=(i,t,e)=>t in i?l(i,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):i[t]=e;var n=(i,t,e)=>f(i,typeof t!="symbol"?t+"":t,e);var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var a=class extends o{constructor(){super(...arguments);n(this,"name","Scratches");n(this,"namespace","filter");n(this,"func","scratches");n(this,"description","Film scratch overlay");n(this,"tags",["noise"]);n(this,"globals",{density:{type:"float",default:.3,uniform:"density",min:0,max:1,step:.01,ui:{label:"density",control:"slider"}},alpha:{type:"float",default:.75,uniform:"alpha",min:0,max:1,step:.01,ui:{label:"alpha",control:"slider"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,step:1,ui:{label:"seed",control:"slider"}}});n(this,"passes",[{name:"main",program:"scratches",inputs:{inputTex:"inputTex"},uniforms:{density:"density",alpha:"alpha",seed:"seed"},outputs:{fragColor:"outputTex"}}]);n(this,"defaultProgram",`search filter, synth

solid(color: #2b2b2b)
.scratches()
.write(o0)`);n(this,"tiling","exact");n(this,"loopLevel","exact")}},s=new a;var u={scratches:{glsl:`#version 300 es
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
uniform float alpha;
uniform int seed;
uniform vec2 tileOffset;
uniform vec2 fullResolution;

out vec4 fragColor;

const float GRID_FREQ = 17.0;

void main() {
    vec4 base = texelFetch(inputTex, ivec2(gl_FragCoord.xy), 0);
    vec2 p = (gl_FragCoord.xy + tileOffset) * (GRID_FREQ / max(min(fullResolution.x, fullResolution.y), 1.0));
    vec2 gp = vec2(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y);
    ivec2 cell = nm_lattice_ivec2(gp);
    uint cellKey = (uint(cell.x) & 0xffffu) | (uint(cell.y) << 16u);
    uint h0 = nm_hash_u32(cellKey ^ (nm_seed_u32(seed) * 0x6c8e9cf5u));
    if ((h0 & 0xffu) > uint(90.0 + clamp(density, 0.0, 1.0) * 145.0)) {
        fragColor = base;
        return;
    }

    vec2 dp = fract(gp) - vec2(
        0.45 + float((h0 >> 19u) & 63u) * (0.10 / 63.0),
        0.45 + float(h0 >> 25u) * (0.10 / 127.0)
    );
    vec2 q = (h0 & 0x100u) != 0u ? dp.yx : dp;
    float sgn = (h0 & 0x200u) != 0u ? 1.0 : -1.0;
    float u = (h0 & 0x400u) != 0u ? (q.x + sgn * q.y) * 0.707107 : q.x;
    float v = (h0 & 0x400u) != 0u ? (q.y - sgn * q.x) * 0.707107 : q.y;

    float halfLen = 0.24 + float((h0 >> 13u) & 7u) * 0.028;
    float bend = float((h0 >> 16u) & 7u) * 0.06 - 0.21;
    float tilt = float((h0 >> 11u) & 7u) * 0.11 - 0.385;
    float nd = abs(v - ((bend * u + tilt) * u - bend * 0.02)) * 36.0;
    float sc = clamp((1.0 - nd) * 1.15, 0.0, 1.0) * clamp((halfLen - abs(u)) * 12.0, 0.0, 1.0) * max(alpha, 0.0);
    fragColor = vec4(max(base.rgb, vec3(sc)), base.a);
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

const GRID_FREQ: f32 = 17.0;

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let base = textureLoad(inputTex, vec2<i32>(pos.xy), 0);
    let p = (pos.xy + uniforms.tileOffset) * (GRID_FREQ / max(min(uniforms.fullResolution.x, uniforms.fullResolution.y), 1.0));
    let gp = vec2<f32>(0.8 * p.x - 0.6 * p.y, 0.6 * p.x + 0.8 * p.y);
    let cell = nm_lattice_ivec2(gp);
    let cellKey = (bitcast<u32>(cell.x) & 0xffffu) | (bitcast<u32>(cell.y) << 16u);
    let h0 = nm_hash_u32(cellKey ^ (nm_seed_u32(uniforms.seed) * 0x6c8e9cf5u));
    if ((h0 & 0xffu) > u32(90.0 + clamp(uniforms.density, 0.0, 1.0) * 145.0)) {
        return base;
    }

    let dp = fract(gp) - vec2<f32>(
        0.45 + f32((h0 >> 19u) & 63u) * (0.10 / 63.0),
        0.45 + f32(h0 >> 25u) * (0.10 / 127.0)
    );
    let q = select(dp, dp.yx, (h0 & 0x100u) != 0u);
    let sgn = select(-1.0, 1.0, (h0 & 0x200u) != 0u);
    let u = select(q.x, (q.x + sgn * q.y) * 0.707107, (h0 & 0x400u) != 0u);
    let v = select(q.y, (q.y - sgn * q.x) * 0.707107, (h0 & 0x400u) != 0u);

    let halfLen = 0.24 + f32((h0 >> 13u) & 7u) * 0.028;
    let bend = f32((h0 >> 16u) & 7u) * 0.06 - 0.21;
    let tilt = f32((h0 >> 11u) & 7u) * 0.11 - 0.385;
    let nd = abs(v - ((bend * u + tilt) * u - bend * 0.02)) * 36.0;
    let sc = clamp((1.0 - nd) * 1.15, 0.0, 1.0) * clamp((halfLen - abs(u)) * 12.0, 0.0, 1.0) * max(uniforms.alpha, 0.0);
    return vec4<f32>(max(base.rgb, vec3<f32>(sc)), base.a);
}
`}},r=`# scratches

Film scratch overlay

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| density | float | 0.3 | 0-1 | Scratch density |
| alpha | float | 0.75 | 0-1 | Scratch opacity |
| seed | int | 1 | 1-100 | Random seed |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .scratches()
  .write(o0)

render(o0)
\`\`\`
`;if(s&&Object.keys(u).length>0){s.shaders||(s.shaders={});for(let[i,t]of Object.entries(u))s.shaders[i]={...t}}s&&r&&(s.help=r);var g="filter/scratches",y="filter",b="scratches",v=s;export{v as default,g as effectId,b as effectName,r as help,y as namespace};
