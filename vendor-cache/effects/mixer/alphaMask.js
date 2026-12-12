/* mixer/alphaMask */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Alpha Mask",namespace:"mixer",func:"alphaMask",description:"Alpha transparency blend",tags:["blend"],globals:{blendTex:{type:"surface",default:"none",unset:"black",ui:{label:"source b",control:"surface",category:"input"}},baseTex:{type:"surface",default:"none",unset:"black",ui:{label:"mask background",enabledBy:{param:"maskMode",eq:!0},control:"surface",category:"input"}},mix:{type:"float",default:0,uniform:"mixAmt",min:-100,max:100,ui:{label:"mix",control:"slider",enabledBy:{param:"maskMode",eq:!1}}},maskMode:{type:"boolean",default:!1,uniform:"maskMode",ui:{label:"grayscale mask",control:"checkbox"}}},passes:[{name:"render",program:"alphaMask",inputs:{inputTex:"inputTex",tex:"blendTex",baseTex:"baseTex"},uniforms:{mixAmt:"mix",maskMode:"maskMode"},outputs:{fragColor:"outputTex"}}],defaultProgram:`search mixer, synth

polygon(smooth: 0, bgAlpha: 0)
  .write(o0)

 noise(scaleX: 100, scaleY: 100)
  .alphaMask(blendTex: read(o0))
  .write(o1)
`,tiling:"exact",loopLevel:"exact",paramAliases:{tex:"blendTex"}});var r={alphaMask:{glsl:`#version 300 es
precision highp float;

uniform sampler2D inputTex;
uniform sampler2D tex;
uniform sampler2D baseTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float mixAmt;
uniform bool maskMode;
out vec4 fragColor;

float map(float value, float inMin, float inMax, float outMin, float outMax) {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

void main() {
    vec2 uv = gl_FragCoord.xy / vec2(textureSize(inputTex, 0));
    vec4 color1 = texture(inputTex, uv);
    vec4 color2 = texture(tex, uv);

    // Inputs use premultiplied RGBA: masking must scale color and coverage.
    if (maskMode) {
        float maskVal = dot(color2.rgb, vec3(0.299, 0.587, 0.114));
        vec4 background = texture(baseTex, uv);
        fragColor = mix(background, color1, maskVal);
        return;
    }

    // Premultiplied source-over. Slider direction selects which input is on top, so either slot
    // can serve as the alpha source \u2014 slide negative for A-on-top, positive for
    // B-on-top. each half reaches a full Porter-Duff source-over at the midpoint.
    vec4 color;
    if (mixAmt < 0.0) {
        vec4 AoverB = color2 * (1.0 - color1.a) + color1;
        color = mix(color1, AoverB, map(mixAmt, -100.0, 0.0, 0.0, 1.0));
    } else {
        vec4 BoverA = color1 * (1.0 - color2.a) + color2;
        color = mix(BoverA, color2, map(mixAmt, 0.0, 100.0, 0.0, 1.0));
    }

    fragColor = color;
}
`,wgsl:`@group(0) @binding(0) var samp : sampler;
@group(0) @binding(1) var inputTex : texture_2d<f32>;
@group(0) @binding(2) var tex : texture_2d<f32>;
@group(0) @binding(3) var<uniform> mixAmt : f32;
@group(0) @binding(4) var<uniform> maskMode : i32;
@group(0) @binding(5) var baseTex : texture_2d<f32>;

fn map_range(value : f32, inMin : f32, inMax : f32, outMin : f32, outMax : f32) -> f32 {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

@fragment
fn main(@builtin(position) position : vec4<f32>) -> @location(0) vec4<f32> {
    let dims = vec2<f32>(textureDimensions(inputTex, 0));
    var st = position.xy / dims;

    let color1 = textureSample(inputTex, samp, st);
    let color2 = textureSample(tex, samp, st);

    // Inputs use premultiplied RGBA: masking must scale color and coverage.
    if (maskMode != 0) {
        let maskVal = dot(color2.rgb, vec3<f32>(0.299, 0.587, 0.114));
        let background = textureSample(baseTex, samp, st);
        return mix(background, color1, maskVal);
    }

    // Premultiplied source-over. Slider direction selects which input is on top, so either slot
    // can serve as the alpha source \u2014 slide negative for A-on-top, positive for
    // B-on-top. each half reaches a full Porter-Duff source-over at the midpoint.
    var color : vec4<f32>;
    if (mixAmt < 0.0) {
        let AoverB = color2 * (1.0 - color1.a) + color1;
        color = mix(color1, AoverB, map_range(mixAmt, -100.0, 0.0, 0.0, 1.0));
    } else {
        let BoverA = color1 * (1.0 - color2.a) + color2;
        color = mix(BoverA, color2, map_range(mixAmt, 0.0, 100.0, 0.0, 1.0));
    }

    return color;
}
`}},a=`# alphaMask

Alpha transparency blend

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| blendTex | surface | none | - | Source B |
| baseTex | surface | none | - | Background for grayscale masking; transparent by default. The mask interpolates premultiplied RGBA between this background and the input. |
| mix | float | 0 | -100-100 | Mix |
| maskMode | boolean | false | - | Use the mask's grayscale luminance instead of its alpha |

## Usage

\`\`\`
search mixer, synth

noise(seed: 1, ridges: true)
  .write(o0)

noise(seed: 2, ridges: true)
  .alphaMask(blendTex: read(o0))
  .write(o1)

render(o1)
\`\`\`
`;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(r))n.shaders[i]={...t}}n&&a&&(n.help=a);var f="mixer/alphaMask",p="mixer",m="alphaMask",d=n;export{d as default,f as effectId,m as effectName,a as help,p as namespace};
