/* filter/strayHair */
var f=Object.defineProperty;var l=(i,t,e)=>t in i?f(i,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):i[t]=e;var n=(i,t,e)=>l(i,typeof t!="symbol"?t+"":t,e);var a=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var u=class extends a{constructor(){super(...arguments);n(this,"name","Stray Hair");n(this,"namespace","filter");n(this,"func","strayHair");n(this,"description","Stray hair overlay");n(this,"tags",["noise"]);n(this,"globals",{density:{type:"float",default:.5,uniform:"density",min:0,max:1,step:.01,ui:{label:"density",control:"slider"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,step:1,ui:{label:"seed",control:"slider"}},alpha:{type:"float",default:.5,uniform:"alpha",min:0,max:1,step:.01,ui:{label:"alpha",control:"slider"}}});n(this,"passes",[{name:"main",program:"strayHair",inputs:{inputTex:"inputTex"},uniforms:{density:"density",seed:"seed",alpha:"alpha"},outputs:{fragColor:"outputTex"}}]);n(this,"defaultProgram",`search filter, synth

perlin(scale: 100)
  .strayHair(density: 1, alpha: 1)
  .write(o0)`);n(this,"tiling","exact");n(this,"loopLevel","exact")}},s=new u;var o={strayHair:{glsl:`#version 300 es
precision highp float;
precision highp int;

uint nm_hash_u32(uint x) {
    uint h = (x ^ (x >> 15u)) * 0x85ebca6bu;
    return h ^ (h >> 13u);
}

uint nm_seed_u32(int s) {
    return uint(s);
}

uniform sampler2D inputTex;
uniform float density;
uniform float alpha;
uniform int seed;
uniform vec2 tileOffset;
uniform vec2 fullResolution;

out vec4 fragColor;

void main() {
    vec4 base = texelFetch(inputTex, ivec2(gl_FragCoord.xy), 0);
    vec2 fullRes = fullResolution;
    float rPx = 0.114 * max(min(fullRes.x, fullRes.y), 1.0);
    vec2 p = gl_FragCoord.xy + tileOffset;
    uint s = nm_seed_u32(seed) * 0x9e3779b1u;

    uint h = nm_hash_u32(s ^ 0x243f6a88u);
    vec2 dp = p - fullRes * (vec2(0.13) + vec2(float(h & 0xffu), float((h >> 8u) & 0xffu)) * (0.74 / 255.0));
    float m = max(abs(dp.x), abs(dp.y));

    if (density > 0.55) {
        uint h1 = nm_hash_u32(s ^ 0x85ebca6bu);
        vec2 t1 = p - fullRes * (vec2(0.13) + vec2(float(h1 & 0xffu), float((h1 >> 8u) & 0xffu)) * (0.74 / 255.0));
        float m1 = max(abs(t1.x), abs(t1.y));
        bool k1 = m1 < m;
        dp = k1 ? t1 : dp;
        h = k1 ? h1 : h;
        m = min(m, m1);
    }
    if (m >= rPx) {
        fragColor = base;
        return;
    }

    dp = dp * (0.114 / rPx);
    vec2 q = (h & 0x10000u) != 0u ? dp.yx : dp;
    float sgn = (h & 0x20000u) != 0u ? 1.0 : -1.0;
    float u = (h & 0x40000u) != 0u ? (q.x + sgn * q.y) * 0.707107 : q.x;
    float v = (h & 0x40000u) != 0u ? (q.y - sgn * q.x) * 0.707107 : q.y;

    float b = float((h >> 19u) & 15u) * 0.55 - 4.125;
    float t = float((h >> 23u) & 15u) * 0.056 - 0.42;
    float halfLen = 0.068 + float((h >> 27u) & 7u) * 0.005;
    float invR = min(420.0, (0.72 / 0.114) * rPx);
    float nd = abs(v - ((b * u + t) * u - b * 0.0022)) * invR;
    float outA = max(1.0 - nd, 0.0) * clamp((halfLen - abs(u)) * 18.0, 0.0, 1.0) * 0.85 * max(alpha, 0.0);
    fragColor = vec4(mix(base.rgb, vec3(0.05), outA), base.a);
}
`,wgsl:`fn nm_hash_u32(x: u32) -> u32 {
    let h: u32 = (x ^ (x >> 15u)) * 0x85ebca6bu;
    return h ^ (h >> 13u);
}

fn nm_seed_u32(s: i32) -> u32 {
    return bitcast<u32>(s);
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

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let base = textureLoad(inputTex, vec2<i32>(pos.xy), 0);
    let fullRes = uniforms.fullResolution;
    let rPx = 0.114 * max(min(fullRes.x, fullRes.y), 1.0);
    let p = pos.xy + uniforms.tileOffset;
    let s = nm_seed_u32(uniforms.seed) * 0x9e3779b1u;

    var h = nm_hash_u32(s ^ 0x243f6a88u);
    var dp = p - fullRes * (vec2<f32>(0.13) + vec2<f32>(f32(h & 0xffu), f32((h >> 8u) & 0xffu)) * (0.74 / 255.0));
    var m = max(abs(dp.x), abs(dp.y));

    if (uniforms.density > 0.55) {
        let h1 = nm_hash_u32(s ^ 0x85ebca6bu);
        let t1 = p - fullRes * (vec2<f32>(0.13) + vec2<f32>(f32(h1 & 0xffu), f32((h1 >> 8u) & 0xffu)) * (0.74 / 255.0));
        let m1 = max(abs(t1.x), abs(t1.y));
        let k1 = m1 < m;
        dp = select(dp, t1, k1);
        h = select(h, h1, k1);
        m = min(m, m1);
    }
    if (m >= rPx) {
        return base;
    }

    dp = dp * (0.114 / rPx);
    let q = select(dp, dp.yx, (h & 0x10000u) != 0u);
    let sgn = select(-1.0, 1.0, (h & 0x20000u) != 0u);
    let u = select(q.x, (q.x + sgn * q.y) * 0.707107, (h & 0x40000u) != 0u);
    let v = select(q.y, (q.y - sgn * q.x) * 0.707107, (h & 0x40000u) != 0u);

    let b = f32((h >> 19u) & 15u) * 0.55 - 4.125;
    let t = f32((h >> 23u) & 15u) * 0.056 - 0.42;
    let halfLen = 0.068 + f32((h >> 27u) & 7u) * 0.005;
    let invR = min(420.0, (0.72 / 0.114) * rPx);
    let nd = abs(v - ((b * u + t) * u - b * 0.0022)) * invR;
    let outA = max(1.0 - nd, 0.0) * clamp((halfLen - abs(u)) * 18.0, 0.0, 1.0) * 0.85 * max(uniforms.alpha, 0.0);
    return vec4<f32>(mix(base.rgb, vec3<f32>(0.05), outA), base.a);
}
`}},r=`# strayHair

Stray hair overlay

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| density | float | 0.5 | 0-1 | Hair density |
| seed | int | 1 | 1-100 | Random seed |
| alpha | float | 0.5 | 0-1 | Overlay opacity |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .strayHair()
  .write(o0)

render(o0)
\`\`\`
`;if(s&&Object.keys(o).length>0){s.shaders||(s.shaders={});for(let[i,t]of Object.entries(o))s.shaders[i]={...t}}s&&r&&(s.help=r);var y="filter/strayHair",g="filter",b="strayHair",v=s;export{v as default,y as effectId,b as effectName,r as help,g as namespace};
