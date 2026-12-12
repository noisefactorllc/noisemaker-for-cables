/* classicNoisedeck/colorLab */
var s=Object.defineProperty;var f=(t,n,e)=>n in t?s(t,n,{enumerable:!0,configurable:!0,writable:!0,value:e}):t[n]=e;var o=(t,n,e)=>f(t,typeof n!="symbol"?n+"":n,e);var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var l=class extends a{constructor(){super(...arguments);o(this,"name","ColorLab");o(this,"namespace","classicNoisedeck");o(this,"func","colorLab");o(this,"tags",["color"]);o(this,"openCategories",["general","color"]);o(this,"description","Color manipulation lab");o(this,"globals",{colorMode:{type:"int",default:2,uniform:"colorMode",choices:{mono:0,linearRgb:1,srgbDefault:2,oklab:3,palette:4},ui:{label:"color mode",control:"dropdown"}},palette:{type:"palette",default:46,uniform:"palette",choices:{none:0,seventiesShirt:1,fiveG:2,afterimage:3,barstow:4,bloob:5,blueSkies:6,brushedMetal:7,burningSky:8,california:9,columbia:10,cottonCandy:11,darkSatin:12,dealerHat:13,dreamy:14,eventHorizon:15,ghostly:16,grayscale:17,hazySunset:18,heatmap:19,hypercolor:20,jester:21,justBlue:22,justCyan:23,justGreen:24,justPurple:25,justRed:26,justYellow:27,mars:28,modesto:29,moss:30,neptune:31,netOfGems:32,organic:33,papaya:34,radioactive:35,royal:36,santaCruz:37,sherbet:38,sherbetDouble:39,silvermane:40,skykissed:41,solaris:42,spooky:43,springtime:44,sproingtime:45,sulphur:46,summoning:47,superhero:48,toxic:49,tropicalia:50,tungsten:51,vaporwave:52,vibrant:53,vintage:54,vintagePhoto:55},ui:{label:"palette",control:"dropdown",category:"palette",enabledBy:{param:"colorMode",eq:4}}},paletteMode:{type:"int",default:0,uniform:"paletteMode",ui:{control:!1}},paletteOffset:{type:"vec3",default:[.83,.6,.63],uniform:"paletteOffset",ui:{label:"palette offset",control:"slider",hidden:!0}},paletteAmp:{type:"vec3",default:[.5,.5,.5],uniform:"paletteAmp",ui:{label:"palette amplitude",control:"slider",hidden:!0}},paletteFreq:{type:"vec3",default:[1,1,1],uniform:"paletteFreq",ui:{label:"palette frequency",control:"slider",hidden:!0}},palettePhase:{type:"vec3",default:[.3,.1,0],uniform:"palettePhase",ui:{label:"palette phase",control:"slider",hidden:!0}},cyclePalette:{type:"int",default:1,uniform:"cyclePalette",choices:{off:0,forward:1,backward:-1},ui:{label:"cycle palette",control:"dropdown",category:"palette",enabledBy:{param:"colorMode",eq:4}}},rotatePalette:{type:"float",default:0,uniform:"rotatePalette",min:0,max:100,ui:{label:"rotate palette",control:"slider",category:"palette",enabledBy:{param:"colorMode",eq:4}}},repeatPalette:{type:"int",default:1,uniform:"repeatPalette",min:1,max:10,randMax:5,ui:{label:"repeat palette",control:"slider",category:"palette",enabledBy:{param:"colorMode",eq:4}}},hueRotation:{type:"float",default:0,uniform:"hueRotation",min:0,max:360,ui:{label:"hue rotate",control:"slider",category:"color"}},hueRange:{type:"float",default:100,uniform:"hueRange",min:0,max:200,ui:{label:"hue range",control:"slider",category:"color"}},saturation:{type:"float",default:0,uniform:"saturation",min:-100,max:100,ui:{label:"saturation",control:"slider",category:"color"}},invert:{type:"boolean",default:!1,uniform:"invert",ui:{label:"invert",control:"checkbox",category:"color"}},brightness:{type:"float",default:0,uniform:"brightness",min:-100,max:100,ui:{label:"brightness",control:"slider",category:"color"}},contrast:{type:"float",default:50,uniform:"contrast",min:0,max:100,ui:{label:"contrast",control:"slider",category:"color"}},levels:{type:"int",default:0,uniform:"levels",min:0,max:32,ui:{label:"posterize",control:"slider",category:"effects"}},dither:{type:"int",default:0,uniform:"dither",choices:{none:0,threshold:1,random:2,randomTime:3,bayer:4},ui:{label:"dither",control:"dropdown",category:"effects"}}});o(this,"passes",[{name:"render",program:"colorLab",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}]);o(this,"tiling","exact");o(this,"loopLevel","exact")}},r=l;var i={colorLab:{glsl:`#version 300 es

/*
 * Color lab shader.
 * Offers HSL, RGB, and curve adjustments in a single pass for rapid color grading.
 * Curves are remapped to normalized control points to ensure predictable broadcast-safe output.
 */

precision highp float;
precision highp int;

uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float renderScale;
uniform float time;
uniform float levels;
uniform int dither;
uniform float hueRotation;
uniform float hueRange;
uniform bool invert;
uniform float brightness;
uniform float contrast;
uniform float saturation;
uniform int colorMode;
uniform int paletteMode;
uniform vec3 paletteOffset;
uniform vec3 paletteAmp;
uniform vec3 paletteFreq;
uniform vec3 palettePhase;
uniform int cyclePalette;
uniform float rotatePalette;
uniform float repeatPalette;
out vec4 fragColor;

#define PI 3.14159265359
#define TAU 6.28318530718
#define aspectRatio fullResolution.x / fullResolution.y

// PCG PRNG from https://github.com/riccardoscalco/glsl-pcg-prng, MIT license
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

float random(vec2 st) {
    return prng(vec3(st, 1.0)).x;
}

float map(float value, float inMin, float inMax, float outMin, float outMax) {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

vec3 posterize(vec3 color, float lev) {
    if (lev == 0.0) {
        return color;
    } else if (lev == 1.0) {
        lev = 2.0;
    }

    float gamma = 0.65;
    color = pow(color, vec3(gamma));
    color = floor(color * lev) / lev;
    color = pow(color, vec3(1.0 / gamma));

    return color;
}

vec3 brightnessContrast(vec3 color) {
    float bright = map(brightness, -100.0, 100.0, -1.0, 1.0);
    float cont = map(contrast, 0.0, 100.0, 0.0, 2.0);

    color = (color - 0.5) * cont + 0.5 + bright;
    return color;
}

vec3 saturate(vec3 color) {
    float sat = map(saturation, -100.0, 100.0, -1.0, 1.0);
    float avg = (color.r + color.g + color.b) / 3.0;
    color -= (avg - color) * sat;
    return color;
}

vec3 desaturate(vec3 color) {
    float avg = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
    return vec3(avg);
}

float periodicFunction(float p) {
    float x = TAU * p;
    float func = sin(x);
    return map(func, -1.0, 1.0, 0.0, 1.0);
}

float offsets(vec2 st) {
    return distance(st, vec2(0.5));
}

vec3 hsv2rgb(vec3 hsv) {
    float h = fract(hsv.x);
    float s = hsv.y;
    float v = hsv.z;
    
    float c = v * s; // Chroma
    float x = c * (1.0 - abs(mod(h * 6.0, 2.0) - 1.0));
    float m = v - c;

    vec3 rgb;

    if (0.0 <= h && h < 1.0/6.0) {
        rgb = vec3(c, x, 0.0);
    } else if (1.0/6.0 <= h && h < 2.0/6.0) {
        rgb = vec3(x, c, 0.0);
    } else if (2.0/6.0 <= h && h < 3.0/6.0) {
        rgb = vec3(0.0, c, x);
    } else if (3.0/6.0 <= h && h < 4.0/6.0) {
        rgb = vec3(0.0, x, c);
    } else if (4.0/6.0 <= h && h < 5.0/6.0) {
        rgb = vec3(x, 0.0, c);
    } else {
        rgb = vec3(c, 0.0, x);
    }

    return rgb + vec3(m, m, m);
}

vec3 rgb2hsv(vec3 rgb) {
    float r = rgb.r;
    float g = rgb.g;
    float b = rgb.b;
    
    float max = max(r, max(g, b));
    float min = min(r, min(g, b));
    float delta = max - min;

    float h = 0.0;
    if (delta != 0.0) {
        if (max == r) {
            h = mod((g - b) / delta, 6.0) / 6.0;
        } else if (max == g) {
            h = ((b - r) / delta + 2.0) / 6.0;
        } else if (max == b) {
            h = ((r - g) / delta + 4.0) / 6.0;
        }
    }
    
    float s = (max == 0.0) ? 0.0 : delta / max;
    float v = max;

    return vec3(h, s, v);
}

vec3 linearToSrgb(vec3 linear) {
    vec3 srgb;
    for (int i = 0; i < 3; ++i) {
        if (linear[i] <= 0.0031308) {
            srgb[i] = linear[i] * 12.92;
        } else {
            srgb[i] = 1.055 * pow(linear[i], 1.0 / 2.4) - 0.055;
        }
    }
    return srgb;
}

vec3 srgbToLinear(vec3 srgb) {
    vec3 linear;
    for (int i = 0; i < 3; ++i) {
        if (srgb[i] <= 0.04045) {
            linear[i] = srgb[i] / 12.92;
        } else {
            linear[i] = pow((srgb[i] + 0.055) / 1.055, 2.4);
        }
    }
    return linear;
}

// oklab transform and inverse - Public Domain/MIT License
// https://bottosson.github.io/posts/oklab/

const mat3 fwdA = mat3(1.0, 1.0, 1.0,
                       0.3963377774, -0.1055613458, -0.0894841775,
                       0.2158037573, -0.0638541728, -1.2914855480);

const mat3 fwdB = mat3(4.0767245293, -1.2681437731, -0.0041119885,
                       -3.3072168827, 2.6093323231, -0.7034763098,
                       0.2307590544, -0.3411344290,  1.7068625689);

const mat3 invB = mat3(0.4121656120, 0.2118591070, 0.0883097947,
                       0.5362752080, 0.6807189584, 0.2818474174,
                       0.0514575653, 0.1074065790, 0.6302613616);

const mat3 invA = mat3(0.2104542553, 1.9779984951, 0.0259040371,
                       0.7936177850, -2.4285922050, 0.7827717662,
                       -0.0040720468, 0.4505937099, -0.8086757660);

vec3 oklab_from_linear_srgb(vec3 c) {
    vec3 lms = invB * c;

    return invA * (sign(lms)*pow(abs(lms), vec3(0.3333333333333)));
}

vec3 linear_srgb_from_oklab(vec3 c) {
    vec3 lms = fwdA * c;

    return fwdB * (lms * lms * lms);
}
// end oklab

vec3 pal(float t) {
    vec3 a = paletteOffset;
    vec3 b = paletteAmp;
    vec3 c = paletteFreq;
    vec3 d = palettePhase;

    t = t * repeatPalette + rotatePalette * 0.01;

    vec3 color = a + b * cos(6.28318 * (c * t + d));

    // convert to rgb if palette is in hsv or oklab mode
    // 1 = hsv, 2 = oklab, 3 = rgb
    if (paletteMode == 1) {
        color = hsv2rgb(color);
    } else if (paletteMode == 2) {
        color.g = color.g * -.509 + .276;
        color.b = color.b * -.509 + .198;
        color = linear_srgb_from_oklab(color);
        color = linearToSrgb(color.rgb);
    } 

    return color;
}

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 uv = globalCoord / fullResolution;

    vec4 color = vec4(0.0);

    float blendy = periodicFunction(time - offsets(uv));

    color = texture(inputTex, gl_FragCoord.xy / vec2(textureSize(inputTex, 0)));

    if (levels != 0.0) {
        color.rgb = posterize(color.rgb, levels);
    }

    float bright = rgb2hsv(color.rgb)[2];

    if (dither == 1) {
        // threshold
        color.rgb *= vec3(step(0.5, bright));

    } else if (dither == 2) {
        // random
        color.rgb *= vec3(step(random(globalCoord), bright));

    } else if (dither == 3) {
        // random + time
        color.rgb *= vec3(step(periodicFunction(random(globalCoord) + time), bright));

    } else if (dither == 4) {
        // bayer
        vec2 coord = mod(globalCoord / renderScale, 4.0).xy - 0.5;

        if (bright < 0.12) {
            color.rgb = vec3(0.0);
        } else if (bright < 0.24) {
            color.rgb *= (coord.xy == vec2(1.0)) ? vec3(1.0) : vec3(0.0);
        } else if (bright < 0.36) {
            color.rgb *= (coord.xy == vec2(1.0) || coord.xy == vec2(3.0)) ? vec3(1.0) : vec3(0.0);
        } else if (bright < 0.48) {
            color.rgb *= ((coord.x == 1.0 || coord.x == 3.0) && (coord.y == 1.0 || coord.y == 3.0)) ? vec3(1.0) : vec3(0.0);
        } else if (bright < 0.60) {
            color.rgb *= ((coord.x == 1.0 || coord.x == 3.0) && (coord.y == 1.0 || coord.y == 3.0)) ? vec3(0.0) : vec3(1.0);
        } else if (bright < 0.72) {
            color.rgb *= (coord.xy == vec2(1.0) || coord.xy == vec2(3.0)) ? vec3(0.0) : vec3(1.0);
        } else if (bright < 0.84) {
            color.rgb *= (coord.xy == vec2(1.0)) ? vec3(0.0) : vec3(1.0);
        }
    }

    // color fun
    if (colorMode == 0) {
        // grayscale
        color.rgb = vec3(rgb2hsv(color.rgb).b);
    } else if (colorMode == 1) {
        // linear rgb
        color.rgb = srgbToLinear(color.rgb);
    } else if (colorMode == 3) {
        // oklab
        // magic values from py-noisemaker - MIT License
        // https://github.com/noisefactorllc/noisemaker/blob/main/noisemaker/generators.py
        color.g = color.g * -.509 + .276;
        color.b = color.b * -.509 + .198;

        color.rgb = linear_srgb_from_oklab(color.rgb);
        color.rgb = linearToSrgb(color.rgb);
    } else if (colorMode == 4) {
        // palette
        float d = rgb2hsv(color.rgb).b;
        if (cyclePalette == -1) {
            d += time;
        } else if (cyclePalette == 1) {
            d -= time;
        }
        color.rgb = pal(d);
    }

    vec3 hsv = rgb2hsv(color.rgb);
    hsv[0] = mod(hsv[0] * map(hueRange, 0.0, 200.0, 0.0, 2.0)
                 + (hueRotation / 360.0), 1.0);
    color.rgb = hsv2rgb(hsv);

    if (invert) {
        color.rgb = 1.0 - color.rgb;
    }

    // brightness/contrast/saturation
    color.rgb = brightnessContrast(color.rgb);
    color.rgb = saturate(color.rgb);

    fragColor = color;
}
`,wgsl:`/*
 * Color lab shader.
 * Offers HSL, RGB, and curve adjustments in a single pass for rapid color grading.
 */

@group(0) @binding(0) var samp: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;

// Uniform struct matching runtime packing exactly
// Global uniforms first, then effect params in definition order
struct Uniforms {
    time: f32,           // offset 0
    deltaTime: f32,      // offset 4
    frame: i32,          // offset 8
    _pad0: f32,          // offset 12 (padding for vec2 alignment to 16)
    resolution: vec2f,   // offset 16 (8-byte aligned)
    aspect: f32,         // offset 24
    // effect params:
    colorMode: i32,      // offset 28
    palette: i32,        // offset 32
    paletteMode: i32,    // offset 36
    _pad1: f32,          // offset 40
    _pad2: f32,          // offset 44 (padding for vec3f alignment to 48)
    paletteOffset: vec3f, // offset 48 (16-byte aligned, 12 bytes used + 4 pad)
    _padOff: f32,        // padding to 16 bytes
    paletteAmp: vec3f,   // offset 64
    _padAmp: f32,
    paletteFreq: vec3f,  // offset 80
    _padFreq: f32,
    palettePhase: vec3f, // offset 96
    _padPhase: f32,
    cyclePalette: i32,   // offset 112
    rotatePalette: f32,  // offset 116
    repeatPalette: i32,  // offset 120
    hueRotation: f32,    // offset 124
    hueRange: f32,       // offset 128
    saturation: f32,     // offset 132
    invert: i32,         // offset 136
    brightness: i32,     // offset 140
    contrast: i32,       // offset 144
    levels: i32,         // offset 148
    dither: i32,         // offset 152
}

@group(0) @binding(2) var<uniform> u: Uniforms;

const PI: f32 = 3.14159265359;
const TAU: f32 = 6.28318530718;

// PCG PRNG
fn pcg3(v_in: vec3u) -> vec3u {
    var v = v_in * 1664525u + 1013904223u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    v ^= v >> vec3u(16u);
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    return v;
}

fn prng(p: vec3f) -> vec3f {
    return vec3f(pcg3(vec3u(p))) / f32(0xffffffffu);
}

fn random(st: vec2f) -> f32 {
    return prng(vec3f(st, 1.0)).x;
}

fn mapVal(value: f32, inMin: f32, inMax: f32, outMin: f32, outMax: f32) -> f32 {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

fn posterize(color: vec3f, lev: f32) -> vec3f {
    if (lev == 0.0) {
        return color;
    }
    var lvl = lev;
    if (lvl == 1.0) {
        lvl = 2.0;
    }
    let gamma = 0.65;
    var c = pow(color, vec3f(gamma));
    c = floor(c * lvl) / lvl;
    c = pow(c, vec3f(1.0 / gamma));
    return c;
}

fn brightnessContrast(color: vec3f) -> vec3f {
    let bright = mapVal(f32(u.brightness), -100.0, 100.0, -1.0, 1.0);
    let cont = mapVal(f32(u.contrast), 0.0, 100.0, 0.0, 2.0);
    return (color - 0.5) * cont + 0.5 + bright;
}

fn saturateColor(color: vec3f) -> vec3f {
    let sat = mapVal(u.saturation, -100.0, 100.0, -1.0, 1.0);
    let avg = (color.r + color.g + color.b) / 3.0;
    return color - (avg - color) * sat;
}

fn periodicFunction(p: f32) -> f32 {
    let x = TAU * p;
    return mapVal(sin(x), -1.0, 1.0, 0.0, 1.0);
}

fn hsv2rgb(hsv: vec3f) -> vec3f {
    let h = fract(hsv.x);
    let s = hsv.y;
    let v = hsv.z;
    
    let c = v * s;
    let x = c * (1.0 - abs((h * 6.0) % 2.0 - 1.0));
    let m = v - c;

    var rgb: vec3f;
    if (h < 1.0/6.0) {
        rgb = vec3f(c, x, 0.0);
    } else if (h < 2.0/6.0) {
        rgb = vec3f(x, c, 0.0);
    } else if (h < 3.0/6.0) {
        rgb = vec3f(0.0, c, x);
    } else if (h < 4.0/6.0) {
        rgb = vec3f(0.0, x, c);
    } else if (h < 5.0/6.0) {
        rgb = vec3f(x, 0.0, c);
    } else {
        rgb = vec3f(c, 0.0, x);
    }

    return rgb + vec3f(m, m, m);
}

// GLSL mod(x, y) = x - y * floor(x / y); WGSL \`%\` truncates toward zero, so a
// red-dominant hue with g < b came out negative. rgb2hsv takes that hue with
// the GLSL definition, as the GLSL's mod((g - b) / delta, 6.0) does.
fn glslMod(x: f32, y: f32) -> f32 {
    return x - y * floor(x / y);
}

fn rgb2hsv(rgb: vec3f) -> vec3f {
    let r = rgb.r;
    let g = rgb.g;
    let b = rgb.b;
    
    let maxC = max(r, max(g, b));
    let minC = min(r, min(g, b));
    let delta = maxC - minC;

    var h: f32 = 0.0;
    if (delta != 0.0) {
        if (maxC == r) {
            h = glslMod((g - b) / delta, 6.0) / 6.0;
        } else if (maxC == g) {
            h = ((b - r) / delta + 2.0) / 6.0;
        } else {
            h = ((r - g) / delta + 4.0) / 6.0;
        }
    }

    var s: f32 = 0.0;
    if (maxC != 0.0) {
        s = delta / maxC;
    }
    let v = maxC;

    return vec3f(h, s, v);
}

fn linearToSrgb(linear: vec3f) -> vec3f {
    var srgb: vec3f;
    if (linear.r <= 0.0031308) { srgb.r = linear.r * 12.92; } 
    else { srgb.r = 1.055 * pow(linear.r, 1.0 / 2.4) - 0.055; }
    if (linear.g <= 0.0031308) { srgb.g = linear.g * 12.92; }
    else { srgb.g = 1.055 * pow(linear.g, 1.0 / 2.4) - 0.055; }
    if (linear.b <= 0.0031308) { srgb.b = linear.b * 12.92; }
    else { srgb.b = 1.055 * pow(linear.b, 1.0 / 2.4) - 0.055; }
    return srgb;
}

fn srgbToLinear(srgb: vec3f) -> vec3f {
    var linear: vec3f;
    if (srgb.r <= 0.04045) { linear.r = srgb.r / 12.92; }
    else { linear.r = pow((srgb.r + 0.055) / 1.055, 2.4); }
    if (srgb.g <= 0.04045) { linear.g = srgb.g / 12.92; }
    else { linear.g = pow((srgb.g + 0.055) / 1.055, 2.4); }
    if (srgb.b <= 0.04045) { linear.b = srgb.b / 12.92; }
    else { linear.b = pow((srgb.b + 0.055) / 1.055, 2.4); }
    return linear;
}

// oklab transform
fn linear_srgb_from_oklab(c: vec3f) -> vec3f {
    let fwdA = mat3x3f(
        1.0, 1.0, 1.0,
        0.3963377774, -0.1055613458, -0.0894841775,
        0.2158037573, -0.0638541728, -1.2914855480
    );
    let fwdB = mat3x3f(
        4.0767245293, -1.2681437731, -0.0041119885,
        -3.3072168827, 2.6093323231, -0.7034763098,
        0.2307590544, -0.3411344290, 1.7068625689
    );
    let lms = fwdA * c;
    return fwdB * (lms * lms * lms);
}

fn pal(t_in: f32) -> vec3f {
    let a = u.paletteOffset;
    let b = u.paletteAmp;
    let c = u.paletteFreq;
    let d = u.palettePhase;

    let t = t_in * f32(u.repeatPalette) + u.rotatePalette * 0.01;
    var color = a + b * cos(6.28318 * (c * t + d));

    if (u.paletteMode == 1) {
        color = hsv2rgb(color);
    } else if (u.paletteMode == 2) {
        color.y = color.y * -0.509 + 0.276;
        color.z = color.z * -0.509 + 0.198;
        color = linear_srgb_from_oklab(color);
        color = linearToSrgb(color);
    }

    return color;
}

@fragment
fn main(@builtin(position) fragCoord: vec4f) -> @location(0) vec4f {
    var uv = fragCoord.xy / u.resolution;

    var color = textureSample(inputTex, samp, uv);

    if (f32(u.levels) != 0.0) {
        color = vec4f(posterize(color.rgb, f32(u.levels)), color.a);
    }

    let bright = rgb2hsv(color.rgb).b;

    if (u.dither == 1) {
        color = vec4f(color.rgb * vec3f(step(0.5, bright)), color.a);
    } else if (u.dither == 2) {
        color = vec4f(color.rgb * vec3f(step(random(fragCoord.xy), bright)), color.a);
    } else if (u.dither == 3) {
        color = vec4f(color.rgb * vec3f(step(periodicFunction(random(fragCoord.xy) + u.time), bright)), color.a);
    } else if (u.dither == 4) {
        let coord = (fragCoord.xy % 4.0) - 0.5;
        if (bright < 0.12) {
            color = vec4f(vec3f(0.0), color.a);
        } else if (bright < 0.24) {
            if (coord.x == 1.0 && coord.y == 1.0) { } else { color = vec4f(vec3f(0.0), color.a); }
        } else if (bright < 0.36) {
            if ((coord.x == 1.0 && coord.y == 1.0) || (coord.x == 3.0 && coord.y == 3.0)) { } else { color = vec4f(vec3f(0.0), color.a); }
        } else if (bright < 0.48) {
            if ((coord.x == 1.0 || coord.x == 3.0) && (coord.y == 1.0 || coord.y == 3.0)) { } else { color = vec4f(vec3f(0.0), color.a); }
        } else if (bright < 0.60) {
            if ((coord.x == 1.0 || coord.x == 3.0) && (coord.y == 1.0 || coord.y == 3.0)) { color = vec4f(vec3f(0.0), color.a); }
        } else if (bright < 0.72) {
            if ((coord.x == 1.0 && coord.y == 1.0) || (coord.x == 3.0 && coord.y == 3.0)) { color = vec4f(vec3f(0.0), color.a); }
        } else if (bright < 0.84) {
            if (coord.x == 1.0 && coord.y == 1.0) { color = vec4f(vec3f(0.0), color.a); }
        }
    }

    // color mode
    if (u.colorMode == 0) {
        color = vec4f(vec3f(rgb2hsv(color.rgb).b), color.a);
    } else if (u.colorMode == 1) {
        color = vec4f(srgbToLinear(color.rgb), color.a);
    } else if (u.colorMode == 3) {
        var c = color.rgb;
        c.g = c.g * -0.509 + 0.276;
        c.b = c.b * -0.509 + 0.198;
        c = linear_srgb_from_oklab(c);
        c = linearToSrgb(c);
        color = vec4f(c, color.a);
    } else if (u.colorMode == 4) {
        var d = rgb2hsv(color.rgb).b;
        if (u.cyclePalette == -1) {
            d += u.time;
        } else if (u.cyclePalette == 1) {
            d -= u.time;
        }
        color = vec4f(pal(d), color.a);
    }

    var hsv = rgb2hsv(color.rgb);
    hsv.x = (hsv.x * mapVal(u.hueRange, 0.0, 200.0, 0.0, 2.0) + (u.hueRotation / 360.0)) % 1.0;
    color = vec4f(hsv2rgb(hsv), color.a);

    if (u.invert != 0) {
        color = vec4f(vec3f(1.0) - color.rgb, color.a);
    }

    color = vec4f(brightnessContrast(color.rgb), color.a);
    color = vec4f(saturateColor(color.rgb), color.a);

    return color;
}
`}},c=`# colorLab

Color manipulation lab

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| colorMode | int | srgbDefault | mono/linearRgb/srgbDefault/oklab/palette | Color space |
| palette | palette | sulphur | none/seventiesShirt/fiveG/afterimage/barstow/bloob/blueSkies/brushedMetal/burningSky/california/columbia/cottonCandy/darkSatin/dealerHat/dreamy/eventHorizon/ghostly/grayscale/hazySunset/heatmap/hypercolor/jester/justBlue/justCyan/justGreen/justPurple/justRed/justYellow/mars/modesto/moss/neptune/netOfGems/organic/papaya/radioactive/royal/santaCruz/sherbet/sherbetDouble/silvermane/skykissed/solaris/spooky/springtime/sproingtime/sulphur/summoning/superhero/toxic/tropicalia/tungsten/vaporwave/vibrant/vintage/vintagePhoto | Palette |
| paletteMode | int | 0 | - | - |
| paletteOffset | vec3 | 0.83,0.6,0.63 | - | Palette offset |
| paletteAmp | vec3 | 0.5,0.5,0.5 | - | Palette amplitude |
| paletteFreq | vec3 | 1,1,1 | - | Palette frequency |
| palettePhase | vec3 | 0.3,0.1,0 | - | Palette phase |
| cyclePalette | int | forward | off/forward/backward | Cycle palette |
| rotatePalette | float | 0 | 0-100 | Rotate palette |
| repeatPalette | int | 1 | 1-10 | Repeat palette |
| hueRotation | float | 0 | 0-360 | Hue rotate |
| hueRange | float | 100 | 0-200 | Hue range |
| saturation | float | 0 | -100-100 | Saturation |
| invert | boolean | false | - | Invert |
| brightness | float | 0 | -100-100 | Brightness |
| contrast | float | 50 | 0-100 | Contrast |
| levels | int | 0 | 0-32 | Posterize |
| dither | int | none | none/threshold/random/randomTime/bayer | Dither |

## Usage

\`\`\`
search classicNoisedeck, synth

noise(seed: 1, ridges: true)
  .colorLab()
  .write(o0)

render(o0)
\`\`\`
`;if(r&&Object.keys(i).length>0){r.shaders||(r.shaders={});for(let[t,n]of Object.entries(i))r.shaders[t]={...n}}r&&c&&(r.help=c);var m="classicNoisedeck/colorLab",h="classicNoisedeck",y="colorLab",x=r;export{x as default,m as effectId,y as effectName,c as help,h as namespace};
