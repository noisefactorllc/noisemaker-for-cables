/* classicNoisedeck/glitch */
var o=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new o({name:"Glitch",namespace:"classicNoisedeck",func:"glitch",description:"Digital glitch effects",tags:["distort","glitch"],globals:{glitchiness:{type:"float",default:0,uniform:"glitchiness",min:0,max:100,ui:{label:"glitchiness",control:"slider"}},aberration:{type:"float",default:0,uniform:"aberration",min:0,max:100,ui:{label:"aberration",control:"slider"}},xChonk:{type:"int",default:1,uniform:"xChonk",min:1,max:100,ui:{label:"width",control:"slider",enabledBy:{param:"glitchiness",gt:0}}},yChonk:{type:"int",default:1,uniform:"yChonk",min:1,max:100,ui:{label:"height",control:"slider",enabledBy:{param:"glitchiness",gt:0}}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,ui:{label:"seed",control:"slider"}},scanlinesAmt:{type:"int",default:0,uniform:"scanlinesAmt",min:0,max:100,ui:{label:"scanlines",control:"slider",category:"effects"}},snowAmt:{type:"float",default:0,uniform:"snowAmt",min:0,max:100,ui:{label:"snow",control:"slider",category:"effects"}},vignetteAmt:{type:"float",default:0,uniform:"vignetteAmt",min:-100,max:100,ui:{label:"vignette",control:"slider",category:"effects"}},distortion:{type:"float",default:0,uniform:"distortion",min:-100,max:100,ui:{label:"lens",control:"slider",category:"distortion"}},aspectLens:{type:"boolean",default:!1,uniform:"aspectLens",ui:{label:"1:1 aspect",control:"checkbox",category:"distortion"}}},passes:[{name:"render",program:"glitch",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}],tiling:"exact"});var s={glitch:{glsl:`#version 300 es

/*
 * Glitch processor shader.
 * Uses deterministic noise fields to drive scanline shears, snow bursts, and channel offsets.
 * Probability controls are remapped before application so glitch bursts remain inspectable during performances.
 */


precision highp float;
precision highp int;

uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float time;
uniform int seed;
uniform bool aspectLens;
uniform float xChonk;
uniform float yChonk;
uniform float glitchiness;
uniform float scanlinesAmt;
uniform float snowAmt;
uniform float vignetteAmt;
uniform float aberration;
uniform float distortion;
out vec4 fragColor;

#define PI 3.14159265359
#define TAU 6.28318530718
#define aspectRatio fullResolution.x / fullResolution.y

// PCG PRNG - MIT License
// https://github.com/riccardoscalco/glsl-pcg-prng
uvec3 pcg(uvec3 v) {
	v = v * uint(1664525) + uint(1013904223);

	v.x += v.y * v.z;
	v.y += v.z * v.x;
	v.z += v.x * v.y;

	v ^= v >> uint(16);

	v.x += v.y * v.z;
	v.y += v.z * v.x;
	v.z += v.x * v.y;

	return v;
}

vec3 prng (vec3 p) {
	return vec3(pcg(uvec3(p))) / float(uint(0xffffffff));
}
// end PCG PRNG

float f(vec2 st) {
    return prng(vec3(floor(st), float(seed))).x;
}

float bicubic(vec2 p) {
    float x = p.x;
    float y = p.y;
    float x1 = floor(x);
    float y1 = floor(y);
    float x2 = x1 + 1.;
    float y2 = y1 + 1.;
    float f11 = f(vec2(x1, y1));
    float f12 = f(vec2(x1, y2));
    float f21 = f(vec2(x2, y1));
    float f22 = f(vec2(x2, y2));
    float f11x = (f(vec2(x1 + 1., y1)) - f(vec2(x1 - 1., y1))) / 2.;
    float f12x = (f(vec2(x1 + 1., y2)) - f(vec2(x1 - 1., y2))) / 2.;
    float f21x = (f(vec2(x2 + 1., y1)) - f(vec2(x2 - 1., y1))) / 2.;
    float f22x = (f(vec2(x2 + 1., y2)) - f(vec2(x2 - 1., y2))) / 2.;
    float f11y = (f(vec2(x1, y1 + 1.)) - f(vec2(x1, y1 - 1.))) / 2.;
    float f12y = (f(vec2(x1, y2 + 1.)) - f(vec2(x1, y2 - 1.))) / 2.;
    float f21y = (f(vec2(x2, y1 + 1.)) - f(vec2(x2, y1 - 1.))) / 2.;
    float f22y = (f(vec2(x2, y2 + 1.)) - f(vec2(x2, y2 - 1.))) / 2.;
    float f11xy = (f(vec2(x1 + 1., y1 + 1.)) - f(vec2(x1 + 1., y1 - 1.)) - f(vec2(x1 - 1., y1 + 1.)) + f(vec2(x1 - 1., y1 - 1.))) / 4.;
    float f12xy = (f(vec2(x1 + 1., y2 + 1.)) - f(vec2(x1 + 1., y2 - 1.)) - f(vec2(x1 - 1., y2 + 1.)) + f(vec2(x1 - 1., y2 - 1.))) / 4.;
    float f21xy = (f(vec2(x2 + 1., y1 + 1.)) - f(vec2(x2 + 1., y1 - 1.)) - f(vec2(x2 - 1., y1 + 1.)) + f(vec2(x2 - 1., y1 - 1.))) / 4.;
    float f22xy = (f(vec2(x2 + 1., y2 + 1.)) - f(vec2(x2 + 1., y2 - 1.)) - f(vec2(x2 - 1., y2 + 1.)) + f(vec2(x2 - 1., y2 - 1.))) / 4.;
    mat4 Q = mat4(f11, f21, f11x, f21x, f12, f22, f12x, f22x, f11y, f21y, f11xy, f21xy, f12y, f22y, f12xy, f22xy);
    mat4 S = mat4(1., 0., 0., 0., 0., 0., 1., 0., -3., 3., -2., -1., 2., -2., 1., 1.);
    mat4 T = mat4(1., 0., -3., 2., 0., 0., 3., -2., 0., 1., -2., 1., 0., 0., -1., 1.);
    mat4 A = T * Q * S;
    float t = fract(p.x);
    float u = fract(p.y);
    vec4 tv = vec4(1., t, t * t, t * t * t);
    vec4 uv = vec4(1., u, u * u, u * u * u);
    return dot(tv * A, uv);
}

float map(float value, float inMin, float inMax, float outMin, float outMax) {
  	return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

float periodicFunction(float p) {
    return map(sin(p * TAU), -1.0, 1.0, 0.0, 1.0);
}

vec4 scanlines(vec4 color, vec2 st) {
    float centerDistance = length(0.5 - st) * PI * 0.5;

    float noise = periodicFunction(bicubic(st * 4.0) - time) * map(scanlinesAmt, 0.0, 100.0, 0.0, 0.5);

    float hatch = (sin(mix(st.y, st.y + noise, pow(centerDistance, 8.0)) * fullResolution.y * 1.5) + 1.0) * 0.5;

    color.rgb = mix(color.rgb, color.rgb * hatch, map(scanlinesAmt, 0.0, 100.0, 0.0, 0.5));
    return color;
}

vec4 snow(vec4 color, vec2 st) {
    st = gl_FragCoord.xy + tileOffset;
    float amt = snowAmt / 100.0;
    float noise = prng(vec3(st, time * 1000.0)).x;

    float mask;
    float maskNoise = prng(vec3(st + 10.0, time * 1000.0)).x;
    float maskNoiseSparse = clamp(maskNoise - 0.93875, 0.0, 0.06125) * 16.0;

    if (amt < .5) {
        mask = mix(0.0, maskNoiseSparse, amt * 2.0);
    } else {
        mask = mix(maskNoiseSparse, maskNoise * maskNoise, map(amt, 0.5, 1.0, 0.0, 1.0));

        if (amt > .75) {
            mask = mix(mask, 1.0, map(amt, 0.75, 1.0, 0.0, 1.0));
        }
    }

    return vec4(mix(color.rgb, vec3(noise), mask), color.a);
}

float offsets(vec2 st) {
	return prng(vec3(floor(st), 0.0)).x;
}

vec4 glitch(vec2 st) {
    // Zero glitchiness gives zero refraction, so st is unchanged in [0, 1).
    if (glitchiness != 0.0) {
        vec2 freq = vec2(1.0);
        freq.x *= map(xChonk, 1.0, 100.0, 50.0, 1.0);
        freq.y *= map(yChonk, 1.0, 100.0, 50.0, 1.0);

        freq *= vec2(periodicFunction(prng(vec3(floor(st * freq), 0.0)).x - time));

        float g = map(glitchiness, 0.0, 100.0, 0.0, 1.0);

        // get drift value from somewhere far away
        float xDrift = prng(vec3(floor(st * freq) + 10.0, 0.0)).x * g;
        float yDrift = prng(vec3(floor(st * freq) - 10.0, 0.0)).x * g;

        float sparseness = map(glitchiness, 0.0, 100.0, 8.0, 2.0);

        // clamp for sparseness
    	float rand = prng(vec3(floor(st * freq), 0.0)).x;
        float xOffset = clamp((periodicFunction(rand + xDrift - time)
            - periodicFunction(xDrift - time) * sparseness) * 4.0, 0.0, 1.0);

        float yOffset = clamp((periodicFunction(rand + yDrift - time)
            - periodicFunction(yDrift - time) * sparseness) * 4.0, 0.0, 1.0);

        float refract = g * .125;

        st.x = mod(st.x + sin(xOffset * TAU) * refract, 1.0);
        st.y = mod(st.y + sin(yOffset * TAU) * refract, 1.0);
    }

    // aberration and lensing, borrowed from lens
    vec2 diff = vec2(0.5 - st);
	if (aspectLens) {
		diff = vec2(0.5 * aspectRatio, 0.5) - vec2(st.x * aspectRatio, st.y);
	}
    float centerDist = length(diff);

    float distort = 0.0;
    float zoom = 1.0;
    if (distortion < 0.0) {
        distort = map(distortion, -100.0, 0.0, -0.5, 0.0);
        zoom = map(distortion, -100.0, 0.0, 0.01, 0.0);
    } else {
        distort = map(distortion, 0.0, 100.0, 0.0, 0.5);
        zoom = map(distortion, 0.0, 100.0, 0.0, -0.25);
    }

    vec2 lensedCoords = fract((st - diff * zoom) - diff * centerDist * centerDist * distort);

    float aberrationOffset = map(aberration, 0.0, 100.0, 0.0, 0.05) * centerDist * PI * 0.5;

    float redOffset = mix(clamp(lensedCoords.x + aberrationOffset, 0.0, 1.0), lensedCoords.x, lensedCoords.x);
    vec2 localUV_red = fract((vec2(redOffset, lensedCoords.y) * fullResolution - tileOffset) / vec2(textureSize(inputTex, 0)));
    vec4 red = texture(inputTex, localUV_red);

    vec2 localUV_green = fract((lensedCoords * fullResolution - tileOffset) / vec2(textureSize(inputTex, 0)));
    vec4 green = texture(inputTex, localUV_green);

    float blueOffset = mix(lensedCoords.x, clamp(lensedCoords.x - aberrationOffset, 0.0, 1.0), lensedCoords.x);
    vec2 localUV_blue = fract((vec2(blueOffset, lensedCoords.y) * fullResolution - tileOffset) / vec2(textureSize(inputTex, 0)));
    vec4 blue = texture(inputTex, localUV_blue);

    return vec4(red.r, green.g, blue.b, green.a);
}

void main() {
	vec2 globalCoord = gl_FragCoord.xy + tileOffset;
	vec2 uv = globalCoord / fullResolution;

	vec4 color = vec4(0.0);

	float blendy = periodicFunction(time - offsets(uv));

	color = glitch(uv);
    color.rgb = floor(clamp(color.rgb, 0.0, 1.0) * 255.0 + 0.5) / 255.0;
	// Zero amounts mix the effect in with weight 0; skip the noise work.
	if (scanlinesAmt != 0.0) color = scanlines(color, uv);
    if (snowAmt != 0.0) color = snow(color, uv);

	// vignette
	if (vignetteAmt < 0.0) {
		color.rgb = mix(color.rgb * 1.0 - pow(length(0.5 - uv) * 1.125, 2.0), color.rgb, map(vignetteAmt, -100.0, 0.0, 0.0, 1.0));
        color.a = max(color.a, length(0.5 - uv) * map(vignetteAmt, -100.0, 0.0, 1.0, 0.0));
	} else {
		color.rgb = mix(color.rgb, 1.0 - (1.0 - color.rgb * 1.0 - pow(length(0.5 - uv) * 1.125, 2.0)), map(vignetteAmt, 0.0, 100.0, 0.0, 1.0));
        color.a = max(color.a, length(0.5 - uv) * map(vignetteAmt, -100.0, 0.0, 1.0, 0.0));
	}

	fragColor = color;
}
`,wgsl:`// Glitch processor shader.
// Uses deterministic noise fields to drive scanline shears, snow bursts, and channel offsets.
// Probability controls are remapped before application so glitch bursts remain inspectable during performances.

@group(0) @binding(0) var samp: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;

struct Uniforms {
    resolution: vec2<f32>,
    time: f32,
    seed: i32,
    aspectLens: f32,
    xChonk: f32,
    yChonk: f32,
    glitchiness: f32,
    scanlinesAmt: f32,
    snowAmt: f32,
    vignetteAmt: f32,
    aberration: f32,
    distortion: f32,
    _pad0: f32,
    _pad1: f32,
    _pad2: f32,
}

@group(0) @binding(2) var<uniform> u: Uniforms;

const PI: f32 = 3.14159265359;
const TAU: f32 = 6.28318530718;

// PCG PRNG - MIT License
fn pcg(v_in: vec3<u32>) -> vec3<u32> {
    var v = v_in * 1664525u + 1013904223u;
    v.x = v.x + v.y * v.z;
    v.y = v.y + v.z * v.x;
    v.z = v.z + v.x * v.y;
    v = v ^ (v >> vec3<u32>(16u));
    v.x = v.x + v.y * v.z;
    v.y = v.y + v.z * v.x;
    v.z = v.z + v.x * v.y;
    return v;
}

fn prng(p: vec3<f32>) -> vec3<f32> {
    return vec3<f32>(pcg(vec3<u32>(u32(p.x), u32(p.y), u32(p.z)))) / f32(0xffffffffu);
}

fn f(st: vec2<f32>, seed: i32) -> f32 {
    return prng(vec3<f32>(floor(st), f32(seed))).x;
}

fn bicubic(p: vec2<f32>, seed: i32) -> f32 {
    let x = p.x;
    let y = p.y;
    let x1 = floor(x);
    let y1 = floor(y);
    let x2 = x1 + 1.0;
    let y2 = y1 + 1.0;
    let f11 = f(vec2<f32>(x1, y1), seed);
    let f12 = f(vec2<f32>(x1, y2), seed);
    let f21 = f(vec2<f32>(x2, y1), seed);
    let f22 = f(vec2<f32>(x2, y2), seed);
    let f11x = (f(vec2<f32>(x1 + 1.0, y1), seed) - f(vec2<f32>(x1 - 1.0, y1), seed)) / 2.0;
    let f12x = (f(vec2<f32>(x1 + 1.0, y2), seed) - f(vec2<f32>(x1 - 1.0, y2), seed)) / 2.0;
    let f21x = (f(vec2<f32>(x2 + 1.0, y1), seed) - f(vec2<f32>(x2 - 1.0, y1), seed)) / 2.0;
    let f22x = (f(vec2<f32>(x2 + 1.0, y2), seed) - f(vec2<f32>(x2 - 1.0, y2), seed)) / 2.0;
    let f11y = (f(vec2<f32>(x1, y1 + 1.0), seed) - f(vec2<f32>(x1, y1 - 1.0), seed)) / 2.0;
    let f12y = (f(vec2<f32>(x1, y2 + 1.0), seed) - f(vec2<f32>(x1, y2 - 1.0), seed)) / 2.0;
    let f21y = (f(vec2<f32>(x2, y1 + 1.0), seed) - f(vec2<f32>(x2, y1 - 1.0), seed)) / 2.0;
    let f22y = (f(vec2<f32>(x2, y2 + 1.0), seed) - f(vec2<f32>(x2, y2 - 1.0), seed)) / 2.0;
    let f11xy = (f(vec2<f32>(x1 + 1.0, y1 + 1.0), seed) - f(vec2<f32>(x1 + 1.0, y1 - 1.0), seed) - f(vec2<f32>(x1 - 1.0, y1 + 1.0), seed) + f(vec2<f32>(x1 - 1.0, y1 - 1.0), seed)) / 4.0;
    let f12xy = (f(vec2<f32>(x1 + 1.0, y2 + 1.0), seed) - f(vec2<f32>(x1 + 1.0, y2 - 1.0), seed) - f(vec2<f32>(x1 - 1.0, y2 + 1.0), seed) + f(vec2<f32>(x1 - 1.0, y2 - 1.0), seed)) / 4.0;
    let f21xy = (f(vec2<f32>(x2 + 1.0, y1 + 1.0), seed) - f(vec2<f32>(x2 + 1.0, y1 - 1.0), seed) - f(vec2<f32>(x2 - 1.0, y1 + 1.0), seed) + f(vec2<f32>(x2 - 1.0, y1 - 1.0), seed)) / 4.0;
    let f22xy = (f(vec2<f32>(x2 + 1.0, y2 + 1.0), seed) - f(vec2<f32>(x2 + 1.0, y2 - 1.0), seed) - f(vec2<f32>(x2 - 1.0, y2 + 1.0), seed) + f(vec2<f32>(x2 - 1.0, y2 - 1.0), seed)) / 4.0;
    
    let Q = mat4x4<f32>(
        vec4<f32>(f11, f21, f11x, f21x),
        vec4<f32>(f12, f22, f12x, f22x),
        vec4<f32>(f11y, f21y, f11xy, f21xy),
        vec4<f32>(f12y, f22y, f12xy, f22xy)
    );
    let S = mat4x4<f32>(
        vec4<f32>(1.0, 0.0, 0.0, 0.0),
        vec4<f32>(0.0, 0.0, 1.0, 0.0),
        vec4<f32>(-3.0, 3.0, -2.0, -1.0),
        vec4<f32>(2.0, -2.0, 1.0, 1.0)
    );
    let T = mat4x4<f32>(
        vec4<f32>(1.0, 0.0, -3.0, 2.0),
        vec4<f32>(0.0, 0.0, 3.0, -2.0),
        vec4<f32>(0.0, 1.0, -2.0, 1.0),
        vec4<f32>(0.0, 0.0, -1.0, 1.0)
    );
    let A = T * Q * S;
    let t = fract(p.x);
    let uu = fract(p.y);
    let tv = vec4<f32>(1.0, t, t * t, t * t * t);
    let uv = vec4<f32>(1.0, uu, uu * uu, uu * uu * uu);
    return dot(tv * A, uv);
}

fn map(value: f32, inMin: f32, inMax: f32, outMin: f32, outMax: f32) -> f32 {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

fn periodicFunction(p: f32) -> f32 {
    return map(sin(p * TAU), -1.0, 1.0, 0.0, 1.0);
}

fn scanlines(color: vec4<f32>, st: vec2<f32>, resolution: vec2<f32>, scanlinesAmt: f32, time: f32, seed: i32) -> vec4<f32> {
    let centerDistance = length(vec2<f32>(0.5) - st) * PI * 0.5;
    let noise = periodicFunction(bicubic(st * 4.0, seed) - time) * map(scanlinesAmt, 0.0, 100.0, 0.0, 0.5);
    let hatch = (sin(mix(st.y, st.y + noise, pow(centerDistance, 8.0)) * resolution.y * 1.5) + 1.0) * 0.5;
    var result = color;
    result = vec4<f32>(mix(color.rgb, color.rgb * hatch, map(scanlinesAmt, 0.0, 100.0, 0.0, 0.5)), color.a);
    return result;
}

fn snow(color: vec4<f32>, fragCoord: vec2<f32>, snowAmt: f32, time: f32) -> vec4<f32> {
    let amt = snowAmt / 100.0;
    let noise = prng(vec3<f32>(fragCoord, time * 1000.0)).x;
    
    let maskNoise = prng(vec3<f32>(fragCoord + 10.0, time * 1000.0)).x;
    let maskNoiseSparse = clamp(maskNoise - 0.93875, 0.0, 0.06125) * 16.0;
    
    var mask: f32;
    if (amt < 0.5) {
        mask = mix(0.0, maskNoiseSparse, amt * 2.0);
    } else {
        mask = mix(maskNoiseSparse, maskNoise * maskNoise, map(amt, 0.5, 1.0, 0.0, 1.0));
        if (amt > 0.75) {
            mask = mix(mask, 1.0, map(amt, 0.75, 1.0, 0.0, 1.0));
        }
    }
    
    return vec4<f32>(mix(color.rgb, vec3<f32>(noise), mask), color.a);
}

fn offsets(st: vec2<f32>) -> f32 {
    return prng(vec3<f32>(floor(st), 0.0)).x;
}

fn glitch(st_in: vec2<f32>, aspectRatio: f32, time: f32, xChonk: f32, yChonk: f32, glitchiness: f32, aspectLens: f32, distortion: f32, aberration: f32) -> vec4<f32> {
    var st = st_in;
    // Zero glitchiness gives zero refraction, so st is unchanged in [0, 1).
    if (glitchiness != 0.0) {
        var freq = vec2<f32>(1.0);
        freq.x = freq.x * map(xChonk, 1.0, 100.0, 50.0, 1.0);
        freq.y = freq.y * map(yChonk, 1.0, 100.0, 50.0, 1.0);
    
        freq = freq * vec2<f32>(periodicFunction(prng(vec3<f32>(floor(st * freq), 0.0)).x - time));
    
        let g = map(glitchiness, 0.0, 100.0, 0.0, 1.0);
    
        // get drift value from somewhere far away
        let xDrift = prng(vec3<f32>(floor(st * freq) + 10.0, 0.0)).x * g;
        let yDrift = prng(vec3<f32>(floor(st * freq) - 10.0, 0.0)).x * g;
    
        let sparseness = map(glitchiness, 0.0, 100.0, 8.0, 2.0);
    
        // clamp for sparseness
        let rand = prng(vec3<f32>(floor(st * freq), 0.0)).x;
        let xOffset = clamp((periodicFunction(rand + xDrift - time) - periodicFunction(xDrift - time) * sparseness) * 4.0, 0.0, 1.0);
        let yOffset = clamp((periodicFunction(rand + yDrift - time) - periodicFunction(yDrift - time) * sparseness) * 4.0, 0.0, 1.0);
    
        let refract = g * 0.125;
    
        st.x = fract(st.x + sin(xOffset * TAU) * refract);
        st.y = fract(st.y + sin(yOffset * TAU) * refract);
    }
    
    // aberration and lensing
    var diff = vec2<f32>(0.5 - st.x, 0.5 - st.y);
    if (aspectLens > 0.5) {
        diff = vec2<f32>(0.5 * aspectRatio, 0.5) - vec2<f32>(st.x * aspectRatio, st.y);
    }
    let centerDist = length(diff);
    
    var distort: f32 = 0.0;
    var zoom: f32 = 1.0;
    if (distortion < 0.0) {
        distort = map(distortion, -100.0, 0.0, -0.5, 0.0);
        zoom = map(distortion, -100.0, 0.0, 0.01, 0.0);
    } else {
        distort = map(distortion, 0.0, 100.0, 0.0, 0.5);
        zoom = map(distortion, 0.0, 100.0, 0.0, -0.25);
    }
    
    let lensedCoords = fract((st - diff * zoom) - diff * centerDist * centerDist * distort);
    
    let aberrationOffset = map(aberration, 0.0, 100.0, 0.0, 0.05) * centerDist * PI * 0.5;
    
    let redOffset = mix(clamp(lensedCoords.x + aberrationOffset, 0.0, 1.0), lensedCoords.x, lensedCoords.x);
    let red = textureSample(inputTex, samp, vec2<f32>(redOffset, lensedCoords.y));
    
    let green = textureSample(inputTex, samp, lensedCoords);
    
    let blueOffset = mix(lensedCoords.x, clamp(lensedCoords.x - aberrationOffset, 0.0, 1.0), lensedCoords.x);
    let blue = textureSample(inputTex, samp, vec2<f32>(blueOffset, lensedCoords.y));
    
    return vec4<f32>(red.r, green.g, blue.b, green.a);
}

@fragment
fn main(@builtin(position) fragCoord: vec4<f32>) -> @location(0) vec4<f32> {
    let resolution = u.resolution;
    let aspectRatio = resolution.x / resolution.y;
    
    var uv = fragCoord.xy / resolution;
    
    var color = glitch(uv, aspectRatio, u.time, u.xChonk, u.yChonk, u.glitchiness, u.aspectLens, u.distortion, u.aberration);
    color = vec4<f32>(floor(clamp(color.rgb, vec3<f32>(0.0), vec3<f32>(1.0)) * 255.0 + vec3<f32>(0.5)) / 255.0, color.a);
    // Zero amounts mix the effect in with weight 0; skip the noise work.
    if (u.scanlinesAmt != 0.0) {
        color = scanlines(color, uv, resolution, u.scanlinesAmt, u.time, u.seed);
    }
    if (u.snowAmt != 0.0) {
        color = snow(color, fragCoord.xy, u.snowAmt, u.time);
    }
    
    // vignette
    if (u.vignetteAmt < 0.0) {
        color = vec4<f32>(
            mix(color.rgb * 1.0 - pow(length(vec2<f32>(0.5) - uv) * 1.125, 2.0), color.rgb, map(u.vignetteAmt, -100.0, 0.0, 0.0, 1.0)),
            max(color.a, length(vec2<f32>(0.5) - uv) * map(u.vignetteAmt, -100.0, 0.0, 1.0, 0.0))
        );
    } else {
        color = vec4<f32>(
            mix(color.rgb, 1.0 - (1.0 - color.rgb * 1.0 - pow(length(vec2<f32>(0.5) - uv) * 1.125, 2.0)), map(u.vignetteAmt, 0.0, 100.0, 0.0, 1.0)),
            max(color.a, length(vec2<f32>(0.5) - uv) * map(u.vignetteAmt, -100.0, 0.0, 1.0, 0.0))
        );
    }
    
    return color;
}
`}},f=`# glitch

Digital glitch effects

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| glitchiness | float | 0 | 0-100 | Glitchiness |
| aberration | float | 0 | 0-100 | Aberration |
| xChonk | int | 1 | 1-100 | Width |
| yChonk | int | 1 | 1-100 | Height |
| seed | int | 1 | 1-100 | Seed |
| scanlinesAmt | int | 0 | 0-100 | Scanlines |
| snowAmt | float | 0 | 0-100 | Snow |
| vignetteAmt | float | 0 | -100-100 | Vignette |
| distortion | float | 0 | -100-100 | Lens |
| aspectLens | boolean | false | - | 1:1 aspect |

## Usage

\`\`\`
search classicNoisedeck, synth

noise(seed: 1, ridges: true)
  .glitch()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(s).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(s))t.shaders[i]={...n}}t&&f&&(t.help=f);var u="classicNoisedeck/glitch",v="classicNoisedeck",m="glitch",x=t;export{x as default,u as effectId,m as effectName,f as help,v as namespace};
