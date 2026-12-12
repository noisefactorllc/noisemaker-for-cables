/* synth3d/heightmap3d */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Heightmap 3D",namespace:"synth3d",func:"heightmap3d",description:"Voxel heightfield from separate 2D height and color surfaces",tags:["3d"],globals:{heightTex:{type:"surface",default:"none",unset:"black",ui:{label:"height image",control:"surface",category:"input"}},colorTex:{type:"surface",default:"none",unset:"black",ui:{label:"color image",control:"surface",category:"input"}},volumeSize:{type:"int",default:64,uniform:"volumeSize",choices:{x16:16,x32:32,x64:64,x128:128},randChoices:[16,32,64],ui:{label:"volume size",control:"dropdown"}},heightScale:{type:"float",default:.35,min:0,max:1,uniform:"heightScale",ui:{label:"height scale",control:"slider"}},baseHeight:{type:"float",default:0,min:0,max:1,uniform:"baseHeight",ui:{label:"base height",control:"slider"}}},passes:[{name:"precompute",program:"precompute",type:"compute",drawBuffers:2,viewport:{width:{param:"volumeSize",default:64},height:{param:"volumeSize",power:2,default:4096}},inputs:{heightTex:"heightTex",tex:"colorTex"},outputs:{color:"volumeCache",geoOut:"geoBuffer"}}],textures:{volumeCache:{width:{param:"volumeSize",default:64},height:{param:"volumeSize",power:2,default:4096},format:"rgba16f"},geoBuffer:{width:{param:"volumeSize",default:64},height:{param:"volumeSize",power:2,default:4096},format:"rgba16f"}},outputTex3d:"volumeCache",outputGeo:"geoBuffer",defaultProgram:`search synth, synth3d, render

noise(scaleX: 90, scaleY: 90, colorMode: mono, speed: 0).write(o1)
gradient(type: fourCorners, color1: #006e94, color2: #24e4ff, color3: #bcff46, color4: #efffff).write(o2)
heightmap3d(heightTex: read(o1), colorTex: read(o2)).renderLandscape3d(panY: -0.18).write(o0)
render(o0)`,tiling:"none",tilingReason:"samples the full 2D height and color input textures across all 3D volume columns",loopLevel:"exact",paramAliases:{tex:"colorTex"}});var a={precompute:{glsl:`#version 300 es
precision highp float;
precision highp int;

uniform sampler2D heightTex;
uniform sampler2D tex;
uniform int volumeSize;
uniform float heightScale;
uniform float baseHeight;
uniform float aspect;
uniform float aspectInv;

layout(location = 0) out vec4 fragColor;
layout(location = 1) out vec4 geoOut;

// The terrain keeps the frame's proportions inside the square footprint of the
// volume. On a wide frame it spans the volume's width and a part of its depth,
// on a tall frame the depth and a part of the width, and on a square frame all
// of both. Each span is a whole, even count of columns, so the terrain is
// centered. aspect and aspectInv are the frame's width over its height and the
// inverse. They are computed outside the shader and the volume size is a power
// of two, so both backends get the same counts.
ivec2 terrainSpan() {
    float halfSize = float(volumeSize) * 0.5;
    return ivec2(
        aspect < 1.0 ? max(2, 2 * int(floor(halfSize * aspect + 0.5))) : volumeSize,
        aspectInv < 1.0 ? max(2, 2 * int(floor(halfSize * aspectInv + 0.5))) : volumeSize);
}

// The place of an XZ voxel column in the terrain, counted in columns from the
// terrain's own corner. Volume z = 0 is toward the image's top row, so a view
// from above along -Y, screen right on +X, shows the image as authored rather
// than mirrored.
ivec2 terrainColumn(ivec2 column) {
    return ivec2(column.x, volumeSize - 1 - column.y) - (volumeSize - terrainSpan()) / 2;
}

bool inTerrain(ivec2 column) {
    ivec2 image = terrainColumn(column);
    return all(greaterThanEqual(image, ivec2(0))) && all(lessThan(image, terrainSpan()));
}

// Sample each image independently at the center of the XZ voxel column.
ivec2 imageTexel(ivec2 column, ivec2 size) {
    return clamp(((terrainColumn(column) * 2 + 1) * size) / (terrainSpan() * 2), ivec2(0), size - 1);
}

float columnHeight(ivec2 column) {
    if (!inTerrain(column)) return 0.0;
    vec3 rgb = texelFetch(heightTex, imageTexel(column, textureSize(heightTex, 0)), 0).rgb;
    float luminance = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
    return floor(clamp(luminance * heightScale + baseHeight, 0.0, 1.0) * float(volumeSize) + 0.5);
}

float density(ivec3 p) {
    if (any(lessThan(p, ivec3(0))) || any(greaterThanEqual(p, ivec3(volumeSize)))) return 0.0;
    return float(float(p.y) < columnHeight(p.xz));
}

void main() {
    ivec2 atlas = ivec2(gl_FragCoord.xy);
    ivec3 p = ivec3(atlas.x, atlas.y % volumeSize, atlas.y / volumeSize);
    float occupied = density(p);
    fragColor = vec4(0.0);
    geoOut = vec4(0.5, 1.0, 0.5, 0.0);
    if (occupied == 0.0) return;

    vec3 color = texelFetch(tex, imageTexel(p.xz, textureSize(tex, 0)), 0).rgb;
    // Occupancy goes in both alpha channels; diffuse brightness never changes the shape.
    fragColor = vec4(color, occupied);
    vec3 normal = vec3(
        density(p - ivec3(1, 0, 0)) - density(p + ivec3(1, 0, 0)),
        density(p - ivec3(0, 1, 0)) - density(p + ivec3(0, 1, 0)),
        density(p - ivec3(0, 0, 1)) - density(p + ivec3(0, 0, 1))
    );
    normal = dot(normal, normal) > 0.0 ? normalize(normal) : vec3(0.0, 1.0, 0.0);
    geoOut = vec4(normal * 0.5 + 0.5, occupied);
}
`,wgsl:`struct Uniforms {
    volumeSize: i32,
    heightScale: f32,
    baseHeight: f32,
    aspect: f32,
    aspectInv: f32,
}
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var heightTex: texture_2d<f32>;
@group(0) @binding(2) var tex: texture_2d<f32>;

struct FragmentOutput {
    @location(0) fragColor: vec4f,
    @location(1) geoOut: vec4f,
}

// The terrain keeps the frame's proportions inside the square footprint of the
// volume. On a wide frame it spans the volume's width and a part of its depth,
// on a tall frame the depth and a part of the width, and on a square frame all
// of both. Each span is a whole, even count of columns, so the terrain is
// centered. aspect and aspectInv are the frame's width over its height and the
// inverse. They are computed outside the shader and the volume size is a power
// of two, so both backends get the same counts.
fn terrainSpan() -> vec2i {
    let halfSize = f32(u.volumeSize) * 0.5;
    return vec2i(
        select(u.volumeSize, max(2, 2 * i32(floor(halfSize * u.aspect + 0.5))), u.aspect < 1.0),
        select(u.volumeSize, max(2, 2 * i32(floor(halfSize * u.aspectInv + 0.5))), u.aspectInv < 1.0));
}

// The place of an XZ voxel column in the terrain, counted in columns from the
// terrain's own corner. Volume z = 0 is toward the image's top row, so a view
// from above along -Y, screen right on +X, shows the image as authored rather
// than mirrored.
fn terrainColumn(column: vec2i) -> vec2i {
    return vec2i(column.x, u.volumeSize - 1 - column.y) - (vec2i(u.volumeSize) - terrainSpan()) / 2;
}

fn inTerrain(column: vec2i) -> bool {
    let image = terrainColumn(column);
    return all(image >= vec2i(0)) && all(image < terrainSpan());
}

// Native atlases and 2D surfaces use the same logical texel coordinates on both backends.
// Sample each image independently at the center of the XZ voxel column.
fn imageTexel(column: vec2i, size: vec2i) -> vec2i {
    return clamp(((terrainColumn(column) * 2 + 1) * size) / (terrainSpan() * 2), vec2i(0), size - 1);
}

fn columnHeight(column: vec2i) -> f32 {
    if (!inTerrain(column)) { return 0.0; }
    let rgb = textureLoad(heightTex, imageTexel(column, vec2i(textureDimensions(heightTex))), 0).rgb;
    let luminance = dot(rgb, vec3f(0.2126, 0.7152, 0.0722));
    return floor(clamp(luminance * u.heightScale + u.baseHeight, 0.0, 1.0) * f32(u.volumeSize) + 0.5);
}

fn density(p: vec3i) -> f32 {
    if (any(p < vec3i(0)) || any(p >= vec3i(u.volumeSize))) { return 0.0; }
    return select(0.0, 1.0, f32(p.y) < columnHeight(p.xz));
}

@fragment
fn main(@builtin(position) position: vec4f) -> FragmentOutput {
    let atlas = vec2i(position.xy);
    let p = vec3i(atlas.x, atlas.y % u.volumeSize, atlas.y / u.volumeSize);
    let occupied = density(p);
    var out: FragmentOutput;
    out.fragColor = vec4f(0.0);
    out.geoOut = vec4f(0.5, 1.0, 0.5, 0.0);
    if (occupied == 0.0) { return out; }

    let color = textureLoad(tex, imageTexel(p.xz, vec2i(textureDimensions(tex))), 0).rgb;
    out.fragColor = vec4f(color, occupied);
    var normal = vec3f(
        density(p - vec3i(1, 0, 0)) - density(p + vec3i(1, 0, 0)),
        density(p - vec3i(0, 1, 0)) - density(p + vec3i(0, 1, 0)),
        density(p - vec3i(0, 0, 1)) - density(p + vec3i(0, 0, 1))
    );
    if (dot(normal, normal) > 0.0) { normal = normalize(normal); }
    else { normal = vec3f(0.0, 1.0, 0.0); }
    out.geoOut = vec4f(normal * 0.5 + 0.5, occupied);
    return out;
}
`}},r="# heightmap3d\n\nBake a height map and a diffuse color image into a voxel volume: for each `(x, z)` column, luminance from `heightTex` sets how tall the column is filled, and `colorTex` supplies the RGB stored at every occupied voxel in that column. Companion generator for `renderLandscape3d`, which raymarches the resulting volume.\n\n| Parameter | Type | Default | Range | Description |\n|-----------|------|---------|-------|-------------|\n| heightTex | surface | none | - | Height source; luminance sets column height |\n| colorTex | surface | none | - | Color source; sampled per column and stored at every occupied voxel |\n| volumeSize | int | x64 | x16/x32/x64/x128 | Voxel grid resolution along each axis |\n| heightScale | float | 0.35 | 0-1 | Height-map luminance multiplier before it is quantized into voxel columns |\n| baseHeight | float | 0 | 0-1 | Minimum column height added before scaling, so black pixels still fill some voxels |\n\nHeight uses Rec. 709 luminance weights (0.2126 red, 0.7152 green, 0.0722 blue) applied to `heightTex`'s sampled RGB. `heightScale` and `baseHeight` combine as `clamp(luminance * heightScale + baseHeight, 0, 1) * volumeSize` voxels tall. Image x runs along volume x and the image's top row lies toward z = 0, so a view from directly above (`renderLandscape3d(viewMode: perspective, rotation: vec3(90, 0, 0))`) shows both images as authored. The terrain keeps the frame's proportions inside the volume's square footprint: on a wide frame it spans the volume's width and a centered part of its depth, on a tall frame the depth and a centered part of the width, and on a square frame all of both. Columns outside the terrain are empty. Chain into `renderLandscape3d()` to view the result; see that effect's help for its rotation and translation, which place the volume in front of the program camera.\n\n## Usage\n\n```\nsearch synth3d, filter3d, render\n\nheightmap3d()\n  .render3d()\n  .write(o0)\n\nrender(o0)\n```\n";if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(a))n.shaders[i]={...t}}n&&r&&(n.help=r);var h="synth3d/heightmap3d",f="synth3d",m="heightmap3d",p=n;export{p as default,h as effectId,m as effectName,r as help,f as namespace};
