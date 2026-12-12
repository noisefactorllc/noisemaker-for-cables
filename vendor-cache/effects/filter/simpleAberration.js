/* filter/simpleAberration */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Simple Aberration",namespace:"filter",func:"simpleAberration",description:"Chromatic aberration",tags:["color"],globals:{displacement:{type:"float",default:.02,uniform:"displacement",min:0,max:.1,step:.001,ui:{label:"displacement",control:"slider"}}},passes:[{name:"render",program:"chromaticAberration",inputs:{inputTex:"inputTex"},uniforms:{displacement:"displacement"},outputs:{fragColor:"outputTex"}}],defaultProgram:`search filter, synth

noise(ridges: true, colorMode: mono)
.simpleAberration()
.write(o0)`,tiling:"none",tilingReason:"displaces color channels by resolution-proportional UV offsets",loopLevel:"exact"});var r={chromaticAberration:{glsl:`#version 300 es

/*
 * Chromatic aberration effect.
 */

precision highp float;
precision highp int;

uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float displacement;
out vec4 fragColor;

void main() {
    vec2 globalPixel = gl_FragCoord.xy + tileOffset;
    vec2 globalUV = globalPixel / fullResolution;
    
    float maxDisplacementUV = 256.0 / fullResolution.x;
    float boundedDisplacement = clamp(displacement, -maxDisplacementUV, maxDisplacementUV);
    
    vec2 redGlobalUV = globalUV + vec2(boundedDisplacement, 0.0);
    vec2 redLocalUV = (redGlobalUV * fullResolution - tileOffset) / vec2(textureSize(inputTex, 0));
    vec4 red = texture(inputTex, redLocalUV);

    vec2 greenLocalUV = (globalUV * fullResolution - tileOffset) / vec2(textureSize(inputTex, 0));
    vec4 green = texture(inputTex, greenLocalUV);

    vec2 blueGlobalUV = globalUV - vec2(boundedDisplacement, 0.0);
    vec2 blueLocalUV = (blueGlobalUV * fullResolution - tileOffset) / vec2(textureSize(inputTex, 0));
    vec4 blue = texture(inputTex, blueLocalUV);

    fragColor = vec4(red.r, green.g, blue.b, green.a);
}
`,wgsl:`/*
 * Chromatic aberration effect.
 */

@group(0) @binding(0) var samp: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;

struct Uniforms {
    time: f32,
    deltaTime: f32,
    frame: i32,
    _pad0: f32,
    resolution: vec2f,
    aspect: f32,
    displacement: f32,
    tileOffset: vec2f,
    fullResolution: vec2f,
}

@group(0) @binding(2) var<uniform> u: Uniforms;

@fragment
fn main(@builtin(position) fragCoord: vec4f) -> @location(0) vec4f {
    let texSize = vec2f(textureDimensions(inputTex));
    let globalPixel = fragCoord.xy + u.tileOffset;
    let globalUV = globalPixel / u.fullResolution;

    let maxDisplacementUV = 256.0 / u.fullResolution.x;
    let boundedDisplacement = clamp(u.displacement, -maxDisplacementUV, maxDisplacementUV);

    let redGlobalUV = globalUV + vec2f(boundedDisplacement, 0.0);
    let redLocalUV = (redGlobalUV * u.fullResolution - u.tileOffset) / texSize;
    let redOffset = clamp(redLocalUV.x, 0.0, 1.0);
    let red = textureSample(inputTex, samp, vec2f(redOffset, redLocalUV.y));

    let greenLocalUV = (globalUV * u.fullResolution - u.tileOffset) / texSize;
    let green = textureSample(inputTex, samp, greenLocalUV);

    let blueGlobalUV = globalUV - vec2f(boundedDisplacement, 0.0);
    let blueLocalUV = (blueGlobalUV * u.fullResolution - u.tileOffset) / texSize;
    let blueOffset = clamp(blueLocalUV.x, 0.0, 1.0);
    let blue = textureSample(inputTex, samp, vec2f(blueOffset, blueLocalUV.y));

    // chromatic aberration
    return vec4f(red.r, green.g, blue.b, green.a);
}
`}},l=`# simpleAberration

Chromatic aberration

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| displacement | float | 0.02 | 0-0.1 | Channel displacement amount |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .simpleAberration()
  .write(o0)

render(o0)
\`\`\`
`;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[o,t]of Object.entries(r))n.shaders[o]={...t}}n&&l&&(n.help=l);var c="filter/simpleAberration",p="filter",d="simpleAberration",m=n;export{m as default,c as effectId,d as effectName,l as help,p as namespace};
