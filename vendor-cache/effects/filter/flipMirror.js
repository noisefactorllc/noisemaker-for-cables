/* filter/flipMirror */
var r=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var i=new r({name:"FlipMirror",namespace:"filter",func:"flipMirror",description:"Flip and mirror image transformations",tags:["transform"],globals:{mode:{type:"int",default:15,uniform:"flipMode",choices:{none:0,all:1,horizontal:2,vertical:3,mirrorLtoR:11,mirrorRtoL:12,mirrorUtoD:13,mirrorDtoU:14,mirrorLtoRUtoD:15,mirrorLtoRDtoU:16,mirrorRtoLUtoD:17,mirrorRtoLDtoU:18},displayOrder:["none","all","horizontal","vertical","mirrorLtoR","mirrorRtoL","mirrorUtoD","mirrorDtoU","mirrorLtoRUtoD","mirrorLtoRDtoU","mirrorRtoLUtoD","mirrorRtoLDtoU"],ui:{label:"mode",control:"dropdown"}}},passes:[{name:"render",program:"flipMirror",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}],tiling:"none",tilingReason:"mirrors and flips input coordinates across the full frame",loopLevel:"exact"});var o={flipMirror:{glsl:`/*
 * Flip/Mirror effect
 * Apply horizontal/vertical flipping and various mirroring modes
 */

#ifdef GL_ES
precision highp float;
#endif

uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform sampler2D inputTex;
uniform int flipMode;

out vec4 fragColor;

void main() {
    ivec2 texSize = textureSize(inputTex, 0);
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 globalUV = globalCoord / fullResolution;

    vec2 warpedUV = globalUV;

    if (flipMode == 1) {
        // flip both
        warpedUV.x = 1.0 - warpedUV.x;
        warpedUV.y = 1.0 - warpedUV.y;
    } else if (flipMode == 2) {
        // flip horizontal
        warpedUV.x = 1.0 - warpedUV.x;
    } else if (flipMode == 3) {
        // flip vertical
        warpedUV.y = 1.0 - warpedUV.y;
    } else if (flipMode == 11) {
        // mirror left to right
        if (warpedUV.x > 0.5) {
            warpedUV.x = 1.0 - warpedUV.x;
        }
    } else if (flipMode == 12) {
        // mirror right to left
        if (warpedUV.x < 0.5) {
            warpedUV.x = 1.0 - warpedUV.x;
        }
    } else if (flipMode == 13) {
        // mirror up to down. warpedUV.y runs up the frame, so the top half
        // is warpedUV.y > 0.5 and the bottom half samples its reflection.
        if (warpedUV.y < 0.5) {
            warpedUV.y = 1.0 - warpedUV.y;
        }
    } else if (flipMode == 14) {
        // mirror down to up
        if (warpedUV.y > 0.5) {
            warpedUV.y = 1.0 - warpedUV.y;
        }
    } else if (flipMode == 15) {
        // mirror left to right, up to down
        if (warpedUV.x > 0.5) {
            warpedUV.x = 1.0 - warpedUV.x;
        }
        if (warpedUV.y < 0.5) {
            warpedUV.y = 1.0 - warpedUV.y;
        }
    } else if (flipMode == 16) {
        // mirror left to right, down to up
        if (warpedUV.x > 0.5) {
            warpedUV.x = 1.0 - warpedUV.x;
        }
        if (warpedUV.y > 0.5) {
            warpedUV.y = 1.0 - warpedUV.y;
        }
    } else if (flipMode == 17) {
        // mirror right to left, up to down
        if (warpedUV.x < 0.5) {
            warpedUV.x = 1.0 - warpedUV.x;
        }
        if (warpedUV.y < 0.5) {
            warpedUV.y = 1.0 - warpedUV.y;
        }
    } else if (flipMode == 18) {
        // mirror right to left, down to up
        if (warpedUV.x < 0.5) {
            warpedUV.x = 1.0 - warpedUV.x;
        }
        if (warpedUV.y > 0.5) {
            warpedUV.y = 1.0 - warpedUV.y;
        }
    }

    vec2 localUV = fract((warpedUV * fullResolution - tileOffset) / vec2(texSize));
    fragColor = texture(inputTex, localUV);
}`,wgsl:`/*
 * Flip/Mirror effect
 * Apply horizontal/vertical flipping and various mirroring modes
 */

struct Uniforms {
    flipMode: i32,
    _pad1: i32,
    _pad2: i32,
    _pad3: i32,
    tileOffset: vec2<f32>,
    fullResolution: vec2<f32>,
}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> uniforms: Uniforms;

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let texSize = vec2<f32>(textureDimensions(inputTex));
    let globalCoord = pos.xy + uniforms.tileOffset;
    let globalUV = globalCoord / uniforms.fullResolution;

    var uv = globalUV;

    if (uniforms.flipMode == 1) {
        // flip both
        uv.x = 1.0 - uv.x;
        uv.y = 1.0 - uv.y;
    } else if (uniforms.flipMode == 2) {
        // flip horizontal
        uv.x = 1.0 - uv.x;
    } else if (uniforms.flipMode == 3) {
        // flip vertical
        uv.y = 1.0 - uv.y;
    } else if (uniforms.flipMode == 11) {
        // mirror left to right
        if (uv.x > 0.5) {
            uv.x = 1.0 - uv.x;
        }
    } else if (uniforms.flipMode == 12) {
        // mirror right to left
        if (uv.x < 0.5) {
            uv.x = 1.0 - uv.x;
        }
    } else if (uniforms.flipMode == 13) {
        // mirror up to down. uv.y runs up the frame, so the top half is
        // uv.y > 0.5 and the bottom half samples its reflection.
        if (uv.y < 0.5) {
            uv.y = 1.0 - uv.y;
        }
    } else if (uniforms.flipMode == 14) {
        // mirror down to up
        if (uv.y > 0.5) {
            uv.y = 1.0 - uv.y;
        }
    } else if (uniforms.flipMode == 15) {
        // mirror left to right, up to down
        if (uv.x > 0.5) {
            uv.x = 1.0 - uv.x;
        }
        if (uv.y < 0.5) {
            uv.y = 1.0 - uv.y;
        }
    } else if (uniforms.flipMode == 16) {
        // mirror left to right, down to up
        if (uv.x > 0.5) {
            uv.x = 1.0 - uv.x;
        }
        if (uv.y > 0.5) {
            uv.y = 1.0 - uv.y;
        }
    } else if (uniforms.flipMode == 17) {
        // mirror right to left, up to down
        if (uv.x < 0.5) {
            uv.x = 1.0 - uv.x;
        }
        if (uv.y < 0.5) {
            uv.y = 1.0 - uv.y;
        }
    } else if (uniforms.flipMode == 18) {
        // mirror right to left, down to up
        if (uv.x < 0.5) {
            uv.x = 1.0 - uv.x;
        }
        if (uv.y > 0.5) {
            uv.y = 1.0 - uv.y;
        }
    }

    let localUV = fract((uv * uniforms.fullResolution - uniforms.tileOffset) / texSize);
    return textureSampleLevel(inputTex, inputSampler, localUV, 0.0);
}
`}},f=`# flipMirror

Flip and mirror image transformations

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| mode | int | mirrorLtoRUtoD | none/all/horizontal/vertical/mirrorLtoR/mirrorRtoL/mirrorUtoD/mirrorDtoU/mirrorLtoRUtoD/mirrorLtoRDtoU/mirrorRtoLUtoD/mirrorRtoLDtoU | Mode |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .flipMirror()
  .write(o0)

render(o0)
\`\`\`
`;if(i&&Object.keys(o).length>0){i.shaders||(i.shaders={});for(let[t,n]of Object.entries(o))i.shaders[t]={...n}}i&&f&&(i.help=f);var p="filter/flipMirror",d="filter",m="flipMirror",c=i;export{c as default,p as effectId,m as effectName,f as help,d as namespace};
