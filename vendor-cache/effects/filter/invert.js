/* filter/invert */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Invert",namespace:"filter",func:"invert",description:"Invert image luminance",tags:["color"],globals:{mode:{type:"int",default:0,uniform:"mode",choices:{full:0,solarize:1},ui:{label:"mode",control:"dropdown"}}},passes:[{name:"render",program:"inv",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}],tiling:"exact",loopLevel:"exact"});var r={inv:{glsl:`/*
 * Invert brightness effect
 * mode 0 (full, default): simple RGB inversion, 1.0 - value
 * mode 1 (solarize): Solarize parity, min(v, 1.0 - v) per channel
 *   (PS: output = v <= 128 ? v : 255 - v, equivalent to min(v, 1-v) in 0..1)
 */

#ifdef GL_ES
precision highp float;
#endif

uniform sampler2D inputTex;
uniform int mode;

out vec4 fragColor;

void main() {
    ivec2 texSize = textureSize(inputTex, 0);
    vec2 uv = gl_FragCoord.xy / vec2(texSize);
    vec4 color = texture(inputTex, uv);

    // Invert the underlying color and retain premultiplied coverage.
    if (mode == 1) {
        color.rgb = min(color.rgb, color.a - color.rgb);
    } else {
        color.rgb = color.a - color.rgb;
    }

    fragColor = color;
}
`,wgsl:`/*
 * Invert brightness effect
 * mode 0 (full, default): simple RGB inversion, 1.0 - value
 * mode 1 (solarize): Solarize parity, min(v, 1.0 - v) per channel
 *   (PS: output = v <= 128 ? v : 255 - v, equivalent to min(v, 1-v) in 0..1)
 */

struct Uniforms {
    mode: i32,
}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> uniforms: Uniforms;

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let texSize = vec2<f32>(textureDimensions(inputTex));
    let uv = pos.xy / texSize;
    var color = textureSample(inputTex, inputSampler, uv);

    // Invert the underlying color and retain premultiplied coverage.
    if (uniforms.mode == 1) {
        color = vec4<f32>(min(color.rgb, color.a - color.rgb), color.a);
    } else {
        color = vec4<f32>(color.a - color.rgb, color.a);
    }

    return color;
}
`}},s=`# invert

Invert image luminance

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| mode | int | full | full/solarize | full inverts every channel (1-v); solarize folds bright values down (min(v, 1-v)) |

## Notes

- \`mode=full\` (default) is byte-identical to this effect's pre-\`mode\` behavior.
- \`mode=solarize\` is Solarize parity: per RGB channel, \`v <= 128 ? v : 255 - v\`
  (equivalently \`min(v, 1-v)\` in the shader's 0..1 range). Output never exceeds 0.5 per
  channel - dark input stays unchanged, bright input inverts and folds down into darkness
  (classic Sabattier effect).
- Alpha is always preserved unchanged, in both modes.

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .invert()
  .write(o0)

render(o0)
\`\`\`
`;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[o,t]of Object.entries(r))n.shaders[o]={...t}}n&&s&&(n.help=s);var c="filter/invert",p="filter",d="invert",h=n;export{h as default,c as effectId,d as effectName,s as help,p as namespace};
