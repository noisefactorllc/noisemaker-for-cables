/* filter/reverb */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Reverb",namespace:"filter",func:"reverb",description:"Visual reverb/echo effect",tags:["distort"],globals:{iterations:{type:"int",default:3,uniform:"iterations",min:1,max:8,step:1,ui:{label:"iterations",control:"slider"}},ridges:{type:"boolean",default:!1,uniform:"ridges",ui:{label:"ridges",control:"checkbox"}},alpha:{type:"float",default:1,uniform:"alpha",min:0,max:1,step:.01,ui:{label:"alpha",control:"slider"}},wrap:{type:"int",default:0,uniform:"wrap",choices:{mirror:0,repeat:1,clamp:2},randChoices:[0,1],ui:{label:"wrap",control:"dropdown"}}},passes:[{name:"main",program:"reverb",inputs:{inputTex:"inputTex"},uniforms:{iterations:"iterations",ridges:"ridges",alpha:"alpha",wrap:"wrap"},outputs:{fragColor:"outputTex"}}],tiling:"none",tilingReason:"composites scaled copies of the full input image across the frame",loopLevel:"exact"});var a={reverb:{glsl:`#version 300 es

precision highp float;
precision highp int;

// Reverb effect: blend input with multiple scaled-down versions of itself.
// Iterations control how many octaves of scaling are blended.

uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform sampler2D inputTex;
uniform int iterations;
uniform bool ridges;
uniform float alpha;
uniform float wrap;

out vec4 fragColor;

vec2 applyWrap(vec2 uv) {
    int mode = int(wrap);
    if (mode == 0) {
        return abs(mod(uv + 1.0, 2.0) - 1.0);
    } else if (mode == 1) {
        return fract(uv);
    }
    return clamp(uv, 0.0, 1.0);
}

void main() {
    ivec2 dims = textureSize(inputTex, 0);
    
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 globalUV = globalCoord / fullResolution;
    vec2 localUV = gl_FragCoord.xy / vec2(dims);

    vec4 original = texture(inputTex, localUV);

    // ridges folds the sampling domain, not the field values, so
    // the ridged variant keeps the unridged value distribution across seeds.
    vec2 baseUV = localUV;
    if (ridges) {
        baseUV = 1.0 - abs(2.0 * baseUV - 1.0);
    }
    vec4 current = texture(inputTex, baseUV);

    // Centered echo accumulation with an RMS weight norm keeps the blended
    // field's spread constant across iteration counts.
    vec4 accum = current - vec4(0.5);
    float weightNormAcc = 1.0;
    float weight = 0.5;
    float scale = 2.0;

    int iters = clamp(iterations, 1, 8);
    for (int i = 0; i < iters; i++) {
        vec2 warpedGlobalUV = globalUV * scale;
        vec2 wrappedGlobalUV = applyWrap(warpedGlobalUV);
        vec2 sampledLocalUV = fract((wrappedGlobalUV * fullResolution - tileOffset) / vec2(dims));
        
        vec2 scaledUVv = sampledLocalUV;
        if (ridges) {
            scaledUVv = 1.0 - abs(2.0 * scaledUVv - 1.0);
        }
        vec4 scaled = texture(inputTex, scaledUVv);

        accum += (scaled - vec4(0.5)) * weight;
        weightNormAcc += weight * weight;

        scale *= 2.0;
        weight *= 0.5;
    }

    vec4 result = clamp(vec4(0.5) + accum / sqrt(max(weightNormAcc, 1e-12)), 0.0, 1.0);
    fragColor = vec4(mix(original.rgb, result.rgb, alpha), 1.0);
}`,wgsl:`// Simple reverb effect: blend input with scaled-down version of itself.
// Each pass samples the previous result at 50% scale and blends.

@group(0) @binding(0) var inputTex: texture_2d<f32>;
@group(0) @binding(1) var inputSampler: sampler;
@group(0) @binding(2) var<uniform> iterations: i32;
@group(0) @binding(3) var<uniform> ridges: i32;
@group(0) @binding(4) var<uniform> alpha: f32;
@group(0) @binding(5) var<uniform> wrap: i32;
@group(0) @binding(6) var<uniform> tileOffset: vec2<f32>;
@group(0) @binding(7) var<uniform> fullResolution: vec2<f32>;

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
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let dimsU: vec2<u32> = textureDimensions(inputTex, 0);
    let dims: vec2<f32> = vec2<f32>(f32(dimsU.x), f32(dimsU.y));

    let globalCoord: vec2<f32> = pos.xy + tileOffset;
    let globalUV: vec2<f32> = globalCoord / fullResolution;
    let localUV: vec2<f32> = pos.xy / dims;

    // Save original input for alpha blending
    let original: vec4<f32> = textureSample(inputTex, inputSampler, localUV);

    // ridges folds the sampling domain, not the field values, so
    // the ridged variant keeps the unridged value distribution across seeds.
    let useRidges: bool = ridges != 0;
    var baseUV: vec2<f32> = localUV;
    if (useRidges) {
        baseUV = 1.0 - abs(2.0 * baseUV - 1.0);
    }
    let current: vec4<f32> = textureSample(inputTex, inputSampler, baseUV);

    // Centered echo accumulation with an RMS weight norm keeps the blended
    // field's spread constant across iteration counts.
    var accum: vec4<f32> = current - vec4<f32>(0.5);
    var weightNormAcc: f32 = 1.0;
    var weight: f32 = 0.5;
    var scale: f32 = 2.0;

    let iters: i32 = clamp(iterations, 1, 8);
    for (var i: i32 = 0; i < iters; i = i + 1) {
        let warpedGlobalUV: vec2<f32> = globalUV * scale;
        let wrappedGlobalUV: vec2<f32> = applyWrap(warpedGlobalUV);
        let sampledLocalUV: vec2<f32> = fract((wrappedGlobalUV * fullResolution - tileOffset) / dims);
        var sampledUV: vec2<f32> = sampledLocalUV;
        if (useRidges) {
            sampledUV = 1.0 - abs(2.0 * sampledUV - 1.0);
        }
        let scaled: vec4<f32> = textureSample(inputTex, inputSampler, sampledUV);

        accum = accum + (scaled - vec4<f32>(0.5)) * weight;
        weightNormAcc = weightNormAcc + weight * weight;

        scale = scale * 2.0;
        weight = weight * 0.5;
    }

    let result: vec4<f32> = clamp(vec4<f32>(0.5) + accum / sqrt(max(weightNormAcc, 1e-12)), vec4<f32>(0.0), vec4<f32>(1.0));

    return vec4<f32>(mix(original.rgb, result.rgb, alpha), 1.0);
}
`}},o=`# reverb

Visual reverb/echo effect

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| iterations | int | 3 | 1-8 | Iterations |
| ridges | boolean | false | - | Ridges |
| alpha | float | 1.0 | 0-1 | Blend amount |
| wrap | int | mirror | mirror/repeat/clamp | Wrap |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .reverb()
  .write(o0)

render(o0)
\`\`\`
`;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[r,t]of Object.entries(a))n.shaders[r]={...t}}n&&o&&(n.help=o);var f="filter/reverb",p="filter",d="reverb",g=n;export{g as default,f as effectId,d as effectName,o as help,p as namespace};
