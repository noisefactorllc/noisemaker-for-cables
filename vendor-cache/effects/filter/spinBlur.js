/* filter/spinBlur */
var o=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new o({name:"Spin Blur",namespace:"filter",func:"spinBlur",description:"Rotational blur around a center point (Radial Blur, Spin mode)",tags:["blur","artist"],globals:{amount:{type:"float",default:15,uniform:"amount",min:1,max:90,ui:{label:"amount",control:"slider"}},centerX:{type:"float",default:.5,uniform:"centerX",min:0,max:1,ui:{label:"center x",control:"slider"}},centerY:{type:"float",default:.5,uniform:"centerY",min:0,max:1,ui:{label:"center y",control:"slider"}}},passes:[{name:"render",program:"spinBlur",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}],tiling:"none",tilingReason:"blurs along circular arcs whose pixel length scales with distance from image center",loopLevel:"exact"});var i={spinBlur:{glsl:`/*
 * Spin Blur - rotational blur around a center point (Radial
 * Blur, Spin mode). Averages a fixed N-tap comb; each tap resamples the
 * input after rotating the pixel's offset-from-center by
 * theta_i = (i/(N-1) - 0.5) * radians(amount) around (centerX, centerY),
 * aspect-corrected exactly the way filter/pinch's rotate2D corrects its
 * own distortion (multiply x by aspect before rotating, divide after).
 * A per-pixel hash shifts the whole tap comb by up to half an angular
 * step to hide banding from the fixed tap count.
 */

#ifdef GL_ES
precision highp float;
#endif

uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float amount;
uniform float centerX;
uniform float centerY;

out vec4 fragColor;

const int N = 32;

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

// Rotate uv around center by angle, aspect-corrected exactly as
// filter/pinch's rotate2D corrects its own distortion.
vec2 rotateAround(vec2 uv, vec2 center, float angle, float aspectRatio) {
    vec2 p = uv;
    p.x *= aspectRatio;
    vec2 c = center;
    c.x *= aspectRatio;
    p -= c;
    float s = sin(angle);
    float co = cos(angle);
    p = mat2(co, -s, s, co) * p;
    p += c;
    p.x /= aspectRatio;
    return p;
}

void main() {
    float aspectRatio = fullResolution.x / fullResolution.y;
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 uv = globalCoord / fullResolution;
    vec2 center = vec2(centerX, centerY);

    float arc = radians(amount);
    float angularStep = arc / float(N - 1);
    // Mirror-invariant global coordinates, continuous across tiled renders.
    vec2 jitterCoord = vec2(globalCoord.x,
        abs(globalCoord.y - fullResolution.y * 0.5));
    float jitter = (hash12(jitterCoord) - 0.5) * angularStep;

    vec4 sum = vec4(0.0);
    for (int i = 0; i < N; i++) {
        float theta = (float(i) / float(N - 1) - 0.5) * arc + jitter;
        vec2 distorted = clamp(rotateAround(uv, center, theta, aspectRatio), 0.0, 1.0);
        vec2 sampleUV = clamp((distorted * fullResolution - tileOffset) / resolution, 0.0, 1.0);
        sum += texture(inputTex, sampleUV);
    }
    fragColor = sum / float(N);
}
`,wgsl:`/*
 * Spin Blur - rotational blur around a center point (Radial
 * Blur, Spin mode). Averages a fixed N-tap comb; each tap resamples the
 * input after rotating the pixel's offset-from-center by
 * theta_i = (i/(N-1) - 0.5) * radians(amount) around (centerX, centerY),
 * aspect-corrected exactly the way filter/pinch's WGSL port corrects its
 * own distortion. A per-pixel hash shifts the whole tap comb by up to
 * half an angular step to hide banding from the fixed tap count.
 */

struct Uniforms {
    amount: f32,
    centerX: f32,
    centerY: f32,
    tileOffset: vec2<f32>,
    fullResolution: vec2<f32>,
}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> uniforms: Uniforms;

const N: i32 = 32;

fn hash12(p: vec2<f32>) -> f32 {
    var p3 = fract(vec3<f32>(p.xyx) * 0.1031);
    p3 = p3 + dot(p3, p3.yzx + vec3<f32>(33.33));
    return fract((p3.x + p3.y) * p3.z);
}

// Rotate uv around center by angle, aspect-corrected exactly as
// filter/pinch's rotate2D corrects its own distortion.
fn rotateAround(uv: vec2<f32>, center: vec2<f32>, angle: f32, aspectRatio: f32) -> vec2<f32> {
    var p = uv;
    p.x = p.x * aspectRatio;
    var c = center;
    c.x = c.x * aspectRatio;
    p = p - c;
    let s = sin(angle);
    let co = cos(angle);
    p = mat2x2<f32>(co, -s, s, co) * p;
    p = p + c;
    p.x = p.x / aspectRatio;
    return p;
}

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let texSize = vec2<f32>(textureDimensions(inputTex));
    var fullDims = texSize;
    if (uniforms.fullResolution.x > 0.0) { fullDims = uniforms.fullResolution; }
    let aspectRatio = fullDims.x / fullDims.y;
    let globalCoord = pos.xy + uniforms.tileOffset;
    let uv = globalCoord / fullDims;
    // Center coordinates are expressed in the effect's normalized
    // sampling frame and therefore stay unchanged between backends.
    let center = vec2<f32>(uniforms.centerX, uniforms.centerY);

    let arc = radians(uniforms.amount);
    let angularStep = arc / f32(N - 1);
    // Mirror-invariant global coordinates, as glsl/spinBlur.glsl computes
    // them, continuous across tiles.
    let jitterCoord = vec2<f32>(globalCoord.x,
        abs(globalCoord.y - fullDims.y * 0.5));
    let jitter = (hash12(jitterCoord) - 0.5) * angularStep;

    var sum = vec4<f32>(0.0);
    for (var i: i32 = 0; i < N; i++) {
        let theta = (f32(i) / f32(N - 1) - 0.5) * arc + jitter;
        let distorted = clamp(rotateAround(uv, center, theta, aspectRatio), vec2<f32>(0.0), vec2<f32>(1.0));
        let sampleUV = clamp((distorted * fullDims - uniforms.tileOffset) / texSize, vec2<f32>(0.0), vec2<f32>(1.0));
        sum = sum + textureSample(inputTex, inputSampler, sampleUV);
    }
    return sum / f32(N);
}
`}},a=`# spinBlur

Rotational blur around a center point (Radial Blur, Spin mode)

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| amount | float | 15 | 1-90 | Total arc span in degrees; taps are spread evenly across [-amount/2, +amount/2] around the center |
| centerX | float | 0.5 | 0-1 | Horizontal center of rotation, in normalized image coordinates |
| centerY | float | 0.5 | 0-1 | Vertical center of rotation, in normalized image coordinates |

## Notes

- Averages a fixed 32-tap comb; each tap resamples the input after rotating the pixel's offset from (centerX, centerY) by an angle evenly spaced across the \`amount\`-degree arc.
- Blur strength grows with distance from the center (arc length = radius x angle), so the image stays sharp near the center and smears into curved streaks farther out - the signature look of Radial Blur in Spin mode.
- Each pixel's tap comb is shifted by a random per-pixel offset (up to half an angular step) to hide banding from the fixed tap count.
- Sampling clamps at the image edges (no wrap/mirror/repeat option).
- Distinct from \`filter/zoomBlur\`, which covers Radial Blur Zoom mode (blur radiating outward from center) rather than Spin mode (blur curving around center).

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .spinBlur()
  .write(o0)

render(o0)
\`\`\`
`;if(n&&Object.keys(i).length>0){n.shaders||(n.shaders={});for(let[r,t]of Object.entries(i))n.shaders[r]={...t}}n&&a&&(n.help=a);var f="filter/spinBlur",p="filter",d="spinBlur",m=n;export{m as default,f as effectId,d as effectName,a as help,p as namespace};
