/* synth/scope */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Scope",namespace:"synth",func:"scope",description:"Audio waveform oscilloscope",tags:["audio"],globals:{color:{type:"color",default:[0,1,0],uniform:"lineColor",ui:{label:"color",control:"color"}},thickness:{type:"float",default:2,min:.5,max:10,step:.5,uniform:"lineThickness",ui:{label:"thickness",control:"slider"}},gain:{type:"float",default:1,min:.1,max:5,step:.1,uniform:"gain",ui:{label:"gain",control:"slider"}}},passes:[{name:"main",program:"scope",inputs:{},outputs:{fragColor:"outputTex"}}],tiling:"exact",loopLevel:"exact"});var s={scope:{glsl:`#version 300 es
precision highp float;

uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float audioWaveform[128];
uniform vec3 lineColor;
uniform float lineThickness;
uniform float gain;

out vec4 fragColor;

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 uv = globalCoord / fullResolution;

    // Sample the waveform at this x position
    // Map uv.x [0,1] to array index [0,127]
    float fIndex = uv.x * 127.0;
    int i0 = int(floor(fIndex));
    int i1 = min(i0 + 1, 127);
    float fract_i = fract(fIndex);

    // Linearly interpolate between adjacent samples
    float s0 = audioWaveform[i0];
    float s1 = audioWaveform[i1];
    float wval = mix(s0, s1, fract_i);

    // Apply gain around center (0.5 = silence)
    wval = 0.5 + (wval - 0.5) * gain;

    // Distance from fragment to waveform line, in pixels
    float dist = abs(uv.y - wval) * fullResolution.y;

    // Anti-aliased line
    float line = smoothstep(lineThickness + 1.0, lineThickness, dist);

    // Premultiplied alpha output
    fragColor = vec4(lineColor * line, line);
}
`,wgsl:`// WGSL version \u2013 WebGPU
@group(0) @binding(0) var<uniform> resolution: vec2<f32>;
@group(0) @binding(1) var<uniform> audioWaveform: array<vec4<f32>, 32>;
@group(0) @binding(2) var<uniform> lineColor: vec3<f32>;
@group(0) @binding(3) var<uniform> lineThickness: f32;
@group(0) @binding(4) var<uniform> gain: f32;
@group(0) @binding(5) var<uniform> tileOffset: vec2<f32>;
@group(0) @binding(6) var<uniform> fullResolution: vec2<f32>;

fn sampleWaveform(index: u32) -> f32 {
    return audioWaveform[index / 4u][index % 4u];
}

@fragment
fn main(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
    let globalCoord = position.xy + tileOffset;
    let uv = globalCoord / fullResolution;

    // Sample the waveform at this x position
    // Map uv.x [0,1] to array index [0,127]
    let fIndex = uv.x * 127.0;
    let i0 = u32(floor(fIndex));
    let i1 = min(i0 + 1u, 127u);
    let fract_i = fract(fIndex);

    // Linearly interpolate between adjacent samples
    let s0 = sampleWaveform(i0);
    let s1 = sampleWaveform(i1);
    let wval = mix(s0, s1, fract_i);

    // Apply gain around center (0.5 = silence)
    let gained = 0.5 + (wval - 0.5) * gain;

    // Distance from fragment to waveform line, in pixels
    let dist = abs(uv.y - gained) * fullResolution.y;

    // Anti-aliased line
    let line = smoothstep(lineThickness + 1.0, lineThickness, dist);

    // Premultiplied alpha output
    return vec4<f32>(lineColor * line, line);
}
`}},a=`# scope

Audio waveform oscilloscope

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| color | color | [0, 1, 0] | - | Waveform color |
| thickness | float | 2 | 0.5\u201310 | Line thickness |
| gain | float | 1 | 0.1\u20135 | Amplitude gain |

## Usage

\`\`\`
search synth

scope()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(s).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(s))t.shaders[o]={...n}}t&&a&&(t.help=a);var c="synth/scope",p="synth",d="scope",g=t;export{g as default,c as effectId,d as effectName,a as help,p as namespace};
