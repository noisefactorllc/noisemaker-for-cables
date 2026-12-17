/* filter/sharpen */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Sharpen",namespace:"filter",func:"sharpen",description:"Sharpen using convolution",tags:["edges"],globals:{amount:{type:"float",default:1,uniform:"amount",min:.1,max:5,zero:0,ui:{label:"amount",control:"slider"}}},passes:[{name:"render",program:"sharpen",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}],defaultProgram:`search filter, synth

pattern(type: dots, smoothness: 0.04, rotation: 15)
  .sharpen(amount: 5)
  .write(o0)`,tiling:"overlap",samplingRadius:{param:"amount",renderScale:!0},loopLevel:"exact"});var o={sharpen:{glsl:`/*
 * Sharpen convolution effect
 * Enhances image detail and edges
 */

#ifdef GL_ES
precision highp float;
#endif

uniform sampler2D inputTex;
uniform float amount;
uniform float renderScale;

out vec4 fragColor;

void main() {
    vec2 texSize = vec2(textureSize(inputTex, 0));
    float stepPx = amount * renderScale;
    
    vec4 origColor = texture(inputTex, gl_FragCoord.xy / texSize);
    
    // Sharpen kernel
    // -1  0 -1
    //  0  5  0
    // -1  0 -1
    float kernel[9];
    kernel[0] = -1.0; kernel[1] = 0.0; kernel[2] = -1.0;
    kernel[3] = 0.0;  kernel[4] = 5.0; kernel[5] = 0.0;
    kernel[6] = -1.0; kernel[7] = 0.0; kernel[8] = -1.0;
    
    vec2 offsets[9];
    offsets[0] = vec2(-stepPx, -stepPx);
    offsets[1] = vec2(0.0, -stepPx);
    offsets[2] = vec2(stepPx, -stepPx);
    offsets[3] = vec2(-stepPx, 0.0);
    offsets[4] = vec2(0.0, 0.0);
    offsets[5] = vec2(stepPx, 0.0);
    offsets[6] = vec2(-stepPx, stepPx);
    offsets[7] = vec2(0.0, stepPx);
    offsets[8] = vec2(stepPx, stepPx);
    
    vec3 conv = vec3(0.0);
    
    for (int i = 0; i < 9; i++) {
        vec3 texSample = texture(inputTex, (gl_FragCoord.xy + offsets[i]) / texSize).rgb;
        conv += texSample * kernel[i];
    }
    
    fragColor = vec4(clamp(conv, 0.0, 1.0), origColor.a);
}
`,wgsl:`/*
 * Sharpen convolution effect
 * Enhances image detail and edges
 */

struct Uniforms {
    amount: f32,
    renderScale: f32,
    _pad2: f32,
    _pad3: f32,
}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> uniforms: Uniforms;

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let texSize = vec2<f32>(textureDimensions(inputTex));
    let stepPx = uniforms.amount * uniforms.renderScale;
    
    let origColor = textureSampleLevel(inputTex, inputSampler, pos.xy / texSize, 0.0);
    
    // Sharpen kernel
    let kernel = array<f32, 9>(-1.0, 0.0, -1.0, 0.0, 5.0, 0.0, -1.0, 0.0, -1.0);
    
    let offsets = array<vec2<f32>, 9>(
        vec2<f32>(-stepPx, -stepPx),
        vec2<f32>(0.0, -stepPx),
        vec2<f32>(stepPx, -stepPx),
        vec2<f32>(-stepPx, 0.0),
        vec2<f32>(0.0, 0.0),
        vec2<f32>(stepPx, 0.0),
        vec2<f32>(-stepPx, stepPx),
        vec2<f32>(0.0, stepPx),
        vec2<f32>(stepPx, stepPx)
    );
    
    var conv = vec3<f32>(0.0);
    
    for (var i = 0; i < 9; i = i + 1) {
        let sample = textureSampleLevel(inputTex, inputSampler, (pos.xy + offsets[i]) / texSize, 0.0).rgb;
        conv = conv + sample * kernel[i];
    }
    
    return vec4<f32>(clamp(conv, vec3<f32>(0.0), vec3<f32>(1.0)), origColor.a);
}
`}},r=`# sharpen

Sharpen using convolution

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| amount | float | 1 | 0.1-5 | Amount |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .sharpen()
  .write(o0)

render(o0)
\`\`\`
`;if(n&&Object.keys(o).length>0){n.shaders||(n.shaders={});for(let[s,t]of Object.entries(o))n.shaders[s]={...t}}n&&r&&(n.help=r);var c="filter/sharpen",l="filter",h="sharpen",g=n;export{g as default,c as effectId,h as effectName,r as help,l as namespace};
