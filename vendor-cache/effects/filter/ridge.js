/* filter/ridge */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Ridge",namespace:"filter",func:"ridge",description:"Ridge/crease enhancement",tags:["edges"],globals:{level:{type:"float",default:.5,uniform:"level",min:0,max:1,step:.01,ui:{label:"level",control:"slider"}}},passes:[{name:"main",program:"ridge",inputs:{inputTex:"inputTex"},uniforms:{level:"level"},outputs:{fragColor:"outputTex"}}],tiling:"exact",loopLevel:"exact"});var o={ridge:{glsl:`#version 300 es

precision highp float;
precision highp int;

// Ridge effect.
// Parameterized ridge transform with configurable midpoint level.

uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform sampler2D inputTex;
uniform float level;

out vec4 fragColor;

vec4 ridge_transform(vec4 value, float lvl) {
    float denom = max(lvl, 1.0 - lvl);
    vec4 result = vec4(1.0) - abs(value - vec4(lvl)) / denom;
    return clamp(result, vec4(0.0), vec4(1.0));
}

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    ivec2 dims = textureSize(inputTex, 0);
    vec2 uv = gl_FragCoord.xy / vec2(dims);

    vec4 texel = texture(inputTex, uv);

    // Apply ridge transform
    vec4 ridged = ridge_transform(texel, level);
    vec4 out_color = vec4(ridged.xyz, 1.0);

    fragColor = out_color;
}
`,wgsl:`// Ridge effect.
// Parameterized ridge transform with configurable midpoint level.

const CHANNEL_COUNT : u32 = 4u;

@group(0) @binding(0) var inputTex : texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> output_buffer : array<f32>;
@group(0) @binding(2) var<uniform> level : f32;

fn ridge_transform(value : vec4<f32>, lvl : f32) -> vec4<f32> {
    let denom : f32 = max(lvl, 1.0 - lvl);
    let result : vec4<f32> = vec4<f32>(1.0) - abs(value - vec4<f32>(lvl)) / denom;
    return clamp(result, vec4<f32>(0.0), vec4<f32>(1.0));
}

fn write_pixel(base_index : u32, color : vec4<f32>) {
    output_buffer[base_index + 0u] = color.x;
    output_buffer[base_index + 1u] = color.y;
    output_buffer[base_index + 2u] = color.z;
    output_buffer[base_index + 3u] = color.w;
}

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid : vec3<u32>) {
    // Derive dimensions from the bound input texture to avoid relying on uniforms
    let dims : vec2<u32> = textureDimensions(inputTex, 0);
    let width : u32 = dims.x;
    let height : u32 = dims.y;
    if (gid.x >= width || gid.y >= height) {
        return;
    }

    let coords : vec2<i32> = vec2<i32>(i32(gid.x), i32(gid.y));
    let texel : vec4<f32> = textureLoad(inputTex, coords, 0);
    let pixel_index : u32 = gid.y * width + gid.x;
    let base_index : u32 = pixel_index * CHANNEL_COUNT;

    // Apply ridge transform
    let ridged : vec4<f32> = ridge_transform(texel, level);
    let out_color : vec4<f32> = vec4<f32>(ridged.xyz, 1.0);

    write_pixel(base_index, out_color);
}
`}},s=`# ridge

Ridge/crease enhancement

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| level | float | 0.5 | 0-1 | Ridge midpoint level |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .ridge()
  .write(o0)

render(o0)
\`\`\`
`;if(n&&Object.keys(o).length>0){n.shaders||(n.shaders={});for(let[r,t]of Object.entries(o))n.shaders[r]={...t}}n&&s&&(n.help=s);var c="filter/ridge",d="filter",p="ridge",g=n;export{g as default,c as effectId,p as effectName,s as help,d as namespace};
