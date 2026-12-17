/* points/heightGrid */
var n=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var i=new n({name:"Height Grid",namespace:"points",func:"heightGrid",description:"Arrange every particle in a landscape grid with separate height and diffuse surfaces",tags:["agents"],globals:{heightTex:{type:"surface",default:"inputTex",unset:"chain",ui:{label:"height map",category:"input",control:"surface"}},diffuseTex:{type:"surface",default:"inputTex",unset:"chain",ui:{label:"diffuse map",category:"input",control:"surface"}},gridScale:{type:"int",default:80,min:1,max:400,step:1,uniform:"gridScale",ui:{label:"grid width",control:"slider",category:"terrain"}},heightScale:{type:"float",default:20,min:-100,max:100,step:.1,uniform:"heightScale",ui:{label:"height",control:"slider",category:"terrain"}},heightOffset:{type:"float",default:0,min:-100,max:100,step:.1,uniform:"heightOffset",ui:{label:"height offset",control:"slider",category:"terrain"}},stateSize:{type:"int",default:256,uniform:"stateSize",ui:{control:!1}}},passes:[{name:"agent",type:"compute",program:"agent",drawBuffers:3,inputs:{xyzTex:"global_xyz",velTex:"global_vel",heightTex:"heightTex",diffuseTex:"diffuseTex"},uniforms:{gridScale:"gridScale",heightScale:"heightScale",heightOffset:"heightOffset"},outputs:{outXYZ:"global_xyz",outVel:"global_vel",outRGBA:"global_rgba"}},{name:"passthrough",program:"passthrough",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}],textures:{},openCategories:["source","terrain"],defaultProgram:`search synth, points, render
migration 10
camera(pos: [0, 0, 2], target: [0, 0, 0], up: [0, 1, 0], fov: 60, height: 2)

perlin(scale: 35, colorMode: rgb)
  .write(o1)

perlin(scale: 22, octaves: 4, colorMode: mono)
  .write(o2)

solid()
  .pointsEmit(stateSize: x256)
  .heightGrid(heightTex: read(o2), diffuseTex: read(o1), heightScale: 25)
  .pointsBillboardRender(viewMode: perspective, rotation: vec3(31.512679, 0, 0), translation: vec3(0, -0.3, 0.55), zoom: 0.8, focalDistance: 1.625, sizeDistance: 3.75, brightnessDistance: 4.5, pointSize: 2, density: 100, intensity: 0, inputIntensity: 0, depositOpacity: 65, aperture: 1.5)
  .write(o0)

render(o0)`,tiling:"none",tilingReason:"reads and writes shared particle state buffers",cooperatingGroups:[{group:"particles",role:"reader-writer",resources:{global_xyz:"read-write",global_vel:"read-write",global_rgba:"write"}}]});var o={agent:{glsl:`#version 300 es
precision highp float;
precision highp int;

uniform sampler2D xyzTex;
uniform sampler2D velTex;
uniform sampler2D heightTex;
uniform sampler2D diffuseTex;
uniform float gridScale;
uniform float heightScale;
uniform float heightOffset;
uniform float aspectInv;

layout(location = 0) out vec4 outXYZ;
layout(location = 1) out vec4 outVel;
layout(location = 2) out vec4 outRGBA;

void main() {
    ivec2 coord = ivec2(gl_FragCoord.xy);
    ivec2 stateSize = textureSize(xyzTex, 0);
    // pointsEmit allocates a square state texture: one grid vertex per slot.
    vec2 uv = (vec2(coord) + 0.5) / vec2(stateSize);
    vec3 heightColor = texture(heightTex, uv).rgb;
    float elevation = dot(heightColor, vec3(0.2126, 0.7152, 0.0722));
    // The grid is gridScale wide, and as deep as the frame's shape makes it.
    // Every surface has the frame's shape, so what is drawn on the grid keeps
    // its proportions. aspectInv is the frame's height over its width. It is
    // computed outside the shader, so both backends multiply by one value,
    // and on a square frame it is exactly 1.
    float gridDepth = gridScale * aspectInv;
    // XZ ground plane, Y elevation. These are world coordinates, not UVs.
    // The image's top row lies at -Z, so a view from above along -Y with
    // screen right on +X shows the image as authored, not mirrored.
    outXYZ = vec4((uv.x - 0.5) * gridScale,
        elevation * heightScale + heightOffset,
        (0.5 - uv.y) * gridDepth, 1.0);
    outVel = vec4(0.0, 0.0, 0.0, texelFetch(velTex, coord, 0).w);
    // The state texture is rgba8, and a render target's float-to-unorm8
    // rounding of the 127.5 halfway value differs per driver (measured 128 on
    // SwiftShader, 127 on ANGLE D3D11). Quantize to the state grid here with
    // the deterministic round-half-up idiom, so every driver stores the same
    // byte and the sampled 8-bit value round-trips exactly.
    outRGBA = floor(texture(diffuseTex, uv) * 255.0 + 0.5) / 255.0;
}
`,wgsl:`struct Uniforms {
    gridScale: f32,
    heightScale: f32,
    heightOffset: f32,
    aspectInv: f32,
}
struct Outputs {
    @location(0) outXYZ: vec4f,
    @location(1) outVel: vec4f,
    @location(2) outRGBA: vec4f,
}
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var xyzTex: texture_2d<f32>;
@group(0) @binding(2) var velTex: texture_2d<f32>;
@group(0) @binding(3) var heightTex: texture_2d<f32>;
@group(0) @binding(4) var heightSampler: sampler;
@group(0) @binding(5) var diffuseTex: texture_2d<f32>;
@group(0) @binding(6) var diffuseSampler: sampler;

// MRT state update, with the same slot identity as pointsEmit on each backend.
@fragment
fn main(@builtin(position) fragCoord: vec4f) -> Outputs {
    let coord = vec2i(fragCoord.xy);
    let stateSize = textureDimensions(xyzTex, 0);
    let uv = (vec2f(coord) + 0.5) / vec2f(stateSize);
    // Match the surface texel coordinates to the particle slot coordinates.
    let imageUV = uv;
    let heightColor = textureSampleLevel(heightTex, heightSampler, imageUV, 0.0).rgb;
    let elevation = dot(heightColor, vec3f(0.2126, 0.7152, 0.0722));
    // The grid is gridScale wide, and as deep as the frame's shape makes it.
    // Every surface has the frame's shape, so what is drawn on the grid keeps
    // its proportions. aspectInv is the frame's height over its width. It is
    // computed outside the shader, so both backends multiply by one value,
    // and on a square frame it is exactly 1.
    let gridDepth = u.gridScale * u.aspectInv;
    // The rgba8 state texture's float-to-unorm8 rounding of the 127.5 halfway
    // value differs per driver (measured 128 on SwiftShader, 127 on ANGLE
    // D3D11). Quantize to the state grid here with the deterministic
    // round-half-up idiom, so every driver stores the same byte and the
    // sampled 8-bit value round-trips exactly.
    let diffuse = floor(textureSampleLevel(diffuseTex, diffuseSampler, imageUV, 0.0) * 255.0 + 0.5) / 255.0;
    // The image's top row lies at -Z, so a view from above along -Y with
    // screen right on +X shows the image as authored, not mirrored.
    return Outputs(
        vec4f((uv.x - 0.5) * u.gridScale,
            elevation * u.heightScale + u.heightOffset,
            (0.5 - uv.y) * gridDepth, 1.0),
        vec4f(0.0, 0.0, 0.0, textureLoad(velTex, coord, 0).w),
        diffuse
    );
}
`},passthrough:{glsl:`#version 300 es
precision highp float;

uniform sampler2D inputTex;
uniform vec2 resolution;

out vec4 fragColor;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    fragColor = texture(inputTex, uv);
}
`,wgsl:`struct Uniforms {
    resolution: vec2f,
}

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var inputTexSampler: sampler;

@fragment
fn main(@builtin(position) fragCoord: vec4f) -> @location(0) vec4f {
    let uv = fragCoord.xy / u.resolution;
    return textureSample(inputTex, inputTexSampler, uv);
}
`}},a=`# heightGrid

Arrange every slot allocated by \`pointsEmit()\` in an XZ grid and set its Y elevation from height-map luminance. The grid is \`gridScale\` wide, and its depth follows the shape of the frame, which every surface shares: a square frame gives a square grid, and on a frame that is not square the surfaces keep their proportions. Sample the diffuse surface at the same grid coordinates for each particle's RGBA color. Both surfaces update every frame, independent of the emitter's layout and attrition. The height map's top row maps to the \`-Z\` edge. From above, a view along \`-Y\` with \`+X\` to screen-right matches the source image orientation. Velocities are reset to zero; per-particle seeds are retained.

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| heightTex | surface | inputTex | - | Height source; defaults to the incoming 2D surface |
| diffuseTex | surface | inputTex | - | Particle color and alpha source; defaults to the incoming 2D surface |
| gridScale | int | 80 | 1-400 | Width of the grid in world units; the depth is this width times the frame's height over its width |
| heightScale | float | 20 | -100-100 | Elevation for white; negative values invert the relief |
| heightOffset | float | 0 | -100-100 | Elevation for black in world units |
| stateSize | int | 256 | - | Particle state texture size, inherited from upstream pointsEmit (no UI control) |

Use \`pointsBillboardRender(viewMode: perspective)\` for landscape viewing. \`pointsEmit(stateSize: x256)\` supplies a 256 by 256 grid. Surface dimensions can differ: each is sampled across its full extent. Height uses Rec. 709 luminance weights (0.2126 red, 0.7152 green, 0.0722 blue) applied to the sampled RGB channels. Diffuse RGBA is copied without conversion.

## Usage

\`\`\`
search points, synth, render

noise()
  .pointsEmit()
  .heightGrid()
  .pointsRender()
  .write(o0)

render(o0)
\`\`\`
`;if(i&&Object.keys(o).length>0){i.shaders||(i.shaders={});for(let[r,t]of Object.entries(o))i.shaders[r]={...t}}i&&a&&(i.help=a);var f="points/heightGrid",c="points",d="heightGrid",p=i;export{p as default,f as effectId,d as effectName,a as help,c as namespace};
