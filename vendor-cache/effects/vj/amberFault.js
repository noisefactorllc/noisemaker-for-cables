/* vj/amberFault */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Amber Fault",func:"amberFault",namespace:"vj",description:"A glass-winged insect banks over a fissure in amber. Bass widens the fissure and deepens each wingbeat.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.975,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjAmberFault",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

amberFault(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var r={diffuse:{glsl:`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D hotTex;
out vec4 fragColor;

vec4 fetchPixel(highp sampler2D tex, vec2 p, vec2 dims) {
    return texelFetch(tex, ivec2(clamp(p, vec2(0.0), dims - vec2(1.0))), 0);
}

void main() {
    // Two scales of veiling light and a narrow diffraction streak.
    vec2 dims = vec2(textureSize(hotTex, 0));
    vec2 center = floor(gl_FragCoord.xy);
    vec3 light = vec3(0.0);
    float mass = 0.0;
    for (int j = -2; j <= 2; j++) {
        for (int i = -2; i <= 2; i++) {
            vec2 v = vec2(float(i), float(j));
            float weight = 1.0 / (1.0 + dot(v, v));
            light += fetchPixel(hotTex, center + v, dims).rgb * weight;
            mass += weight;
        }
    }
    vec3 streak = vec3(0.0);
    for (int i = 1; i <= 6; i++) {
        float d = float(i);
        vec2 offset = vec2(floor(0.5 + d * (0.62 + d * 0.36)), 0.0);
        vec3 pair = fetchPixel(hotTex, center + offset, dims).rgb
            + fetchPixel(hotTex, center - offset, dims).rgb;
        streak += pair / (1.0 + d);
    }
    fragColor = vec4(0.83 * light / mass + 0.054 * streak, 1.0);
}
`,wgsl:`@group(0) @binding(0) var hotTex: texture_2d<f32>;

fn fetchPixel(tex: texture_2d<f32>, p: vec2f, dims: vec2f) -> vec4f {
    return textureLoad(tex, vec2i(clamp(p, vec2f(0.0), dims - vec2f(1.0))), 0);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    // Two scales of veiling light and a narrow diffraction streak.
    var dims: vec2f = vec2f(textureDimensions(hotTex, 0));
    var center: vec2f = floor(position.xy);
    var light: vec3f = vec3f(0.0);
    var mass: f32 = 0.0;
    for (var j: i32 = -2; j <= 2; j++) {
        for (var i: i32 = -2; i <= 2; i++) {
            var v: vec2f = vec2f(f32(i), f32(j));
            var weight: f32 = 1.0 / (1.0 + dot(v, v));
            light += fetchPixel(hotTex, center + v, dims).rgb * weight;
            mass += weight;
        }
    }
    var streak: vec3f = vec3f(0.0);
    for (var i: i32 = 1; i <= 6; i++) {
        var d: f32 = f32(i);
        var offset: vec2f = vec2f(floor(0.5 + d * (0.62 + d * 0.36)), 0.0);
        var pair: vec3f = fetchPixel(hotTex, center + offset, dims).rgb
            + fetchPixel(hotTex, center - offset, dims).rgb;
        streak += pair / (1.0 + d);
    }
    return vec4f(0.83 * light / mass + 0.054 * streak, 1.0);
}
`},isolate:{glsl:`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D sceneTex;
out vec4 fragColor;

vec4 emitter(vec4 hit) {
    float energy = max(hit.r, max(hit.g, hit.b));
    float bright = smoothstep(0.58, 2.15, energy);
    return vec4(hit.rgb * bright, 1.0);
}

void main() {
    // Equal emitter areas must contribute equally at opposite edges.
    vec2 dims = vec2(textureSize(sceneTex, 0));
    vec2 extent = max(vec2(1.0), floor(dims * 0.125));
    vec2 bin = floor(gl_FragCoord.xy);
    vec4 sum = vec4(0.0);
    if (all(equal(dims, extent * 8.0))) {
        for (int j = 0; j < 8; j++) {
            for (int i = 0; i < 8; i++) {
                vec4 hit = texelFetch(sceneTex, ivec2(bin) * 8 + ivec2(i, j), 0);
                sum += emitter(hit);
            }
        }
        sum *= 0.015625;
    } else {
        vec2 start = bin * dims;
        vec2 end = start + dims;
        vec2 first = floor(start / extent);
        vec2 last = ceil(end / extent);
        // Work in integer multiples of the output extent until normalization.
        for (int j = int(first.y); j < int(last.y); j++) {
            float y = float(j) * extent.y;
            float dy = min(end.y, y + extent.y) - max(start.y, y);
            for (int i = int(first.x); i < int(last.x); i++) {
                float x = float(i) * extent.x;
                float dx = min(end.x, x + extent.x) - max(start.x, x);
                vec4 hit = texelFetch(sceneTex, ivec2(i, j), 0);
                sum += emitter(hit) * (dx * dy);
            }
        }
        sum /= dims.x * dims.y;
    }
    fragColor = sum;
}
`,wgsl:`@group(0) @binding(0) var sceneTex: texture_2d<f32>;

fn emitter(hit: vec4f) -> vec4f {
    var energy: f32 = max(hit.r, max(hit.g, hit.b));
    var bright: f32 = smoothstep(0.58, 2.15, energy);
    return vec4f(hit.rgb * bright, 1.0);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    // Equal emitter areas must contribute equally at opposite edges.
    var dims: vec2f = vec2f(textureDimensions(sceneTex, 0));
    var extent: vec2f = max(vec2f(1.0), floor(dims * 0.125));
    var bin: vec2f = floor(position.xy);
    var sum: vec4f = vec4f(0.0);
    if (all(dims == extent * 8.0)) {
        for (var j: i32 = 0; j < 8; j++) {
            for (var i: i32 = 0; i < 8; i++) {
                var hit: vec4f = textureLoad(sceneTex, vec2i(bin) * 8 + vec2i(i, j), 0);
                sum += emitter(hit);
            }
        }
        sum *= 0.015625;
    } else {
        var start: vec2f = bin * dims;
        var end: vec2f = start + dims;
        var first: vec2f = floor(start / extent);
        var last: vec2f = ceil(end / extent);
        // Work in integer multiples of the output extent until normalization.
        for (var j: i32 = i32(first.y); j < i32(last.y); j++) {
            var y: f32 = f32(j) * extent.y;
            var dy: f32 = min(end.y, y + extent.y) - max(start.y, y);
            for (var i: i32 = i32(first.x); i < i32(last.x); i++) {
                var x: f32 = f32(i) * extent.x;
                var dx: f32 = min(end.x, x + extent.x) - max(start.x, x);
                var hit: vec4f = textureLoad(sceneTex, vec2i(i, j), 0);
                sum += emitter(hit) * (dx * dy);
            }
        }
        sum /= dims.x * dims.y;
    }
    return sum;
}
`},resolve:{glsl:`#version 300 es
precision highp float;
precision highp sampler2D;
uniform float glow;
uniform float backdrop;
uniform sampler2D sceneTex;
uniform sampler2D veilTex;
out vec4 fragColor;

vec4 fetchPixel(highp sampler2D tex, vec2 p, vec2 dims) {
    return texelFetch(tex, ivec2(clamp(p, vec2(0.0), dims - vec2(1.0))), 0);
}

void main() {
    vec2 screen = vec2(textureSize(sceneTex, 0));
    vec2 uv = gl_FragCoord.xy / screen;
    vec4 surface = fetchPixel(sceneTex, floor(gl_FragCoord.xy), screen);
    // Reconstruct the scattered light continuously across the reduced buffer.
    vec2 dims = vec2(textureSize(veilTex, 0));
    vec2 coords = uv * dims - vec2(0.5);
    vec2 base = floor(coords);
    vec2 weight = fract(coords);
    vec3 a = mix(fetchPixel(veilTex, base, dims).rgb, fetchPixel(veilTex, base + vec2(1.0, 0.0), dims).rgb, weight.x);
    vec3 b = mix(fetchPixel(veilTex, base + vec2(0.0, 1.0), dims).rgb, fetchPixel(veilTex, base + vec2(1.0), dims).rgb, weight.x);
    vec3 haze = mix(a, b, weight.y);
    vec3 source = surface.rgb;
    vec2 fieldUV = uv * 2.0 - vec2(1.0);
    float vignette = 1.0 - 0.22 * smoothstep(0.41, 1.91, dot(fieldUV, fieldUV));
    // An isolated specular glint carries farther than an evenly lit panel.
    float head = max(source.r, max(source.g, source.b));
    float ambient = max(haze.r, max(haze.g, haze.b));
    float glint = head / (0.35 + head + 5.0 * ambient);
    vec3 col = vignette * (source * (0.9 + 0.69 * glint) + glow * haze * (0.93 + 0.58 * glint));
    // Keep shadow separation and reserve the white shoulder for the brightest emitters.
    float level = max(col.r, max(col.g, col.b));
    vec3 rgb = vec3(1.0) - exp(-1.12 * col);
    rgb = mix(rgb, vec3(1.0 - exp(-0.82 * level)), 0.29 * smoothstep(1.3, 6.2, level));
    float peak = max(rgb.r, max(rgb.g, rgb.b));
    float alpha = mix(peak, 1.0, backdrop);
    fragColor = vec4(rgb, alpha) * surface.a;
}
`,wgsl:`@group(0) @binding(0) var<uniform> glow: f32;
@group(0) @binding(1) var<uniform> backdrop: f32;
@group(0) @binding(2) var sceneTex: texture_2d<f32>;
@group(0) @binding(3) var veilTex: texture_2d<f32>;

fn fetchPixel(tex: texture_2d<f32>, p: vec2f, dims: vec2f) -> vec4f {
    return textureLoad(tex, vec2i(clamp(p, vec2f(0.0), dims - vec2f(1.0))), 0);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var screen: vec2f = vec2f(textureDimensions(sceneTex, 0));
    var uv: vec2f = position.xy / screen;
    var surface: vec4f = fetchPixel(sceneTex, floor(position.xy), screen);
    // Reconstruct the scattered light continuously across the reduced buffer.
    var dims: vec2f = vec2f(textureDimensions(veilTex, 0));
    var coords: vec2f = uv * dims - vec2f(0.5);
    var base: vec2f = floor(coords);
    var weight: vec2f = fract(coords);
    var a: vec3f = mix(fetchPixel(veilTex, base, dims).rgb, fetchPixel(veilTex, base + vec2f(1.0, 0.0), dims).rgb, weight.x);
    var b: vec3f = mix(fetchPixel(veilTex, base + vec2f(0.0, 1.0), dims).rgb, fetchPixel(veilTex, base + vec2f(1.0), dims).rgb, weight.x);
    var haze: vec3f = mix(a, b, weight.y);
    var source: vec3f = surface.rgb;
    var fieldUV: vec2f = uv * 2.0 - vec2f(1.0);
    var vignette: f32 = 1.0 - 0.22 * smoothstep(0.41, 1.91, dot(fieldUV, fieldUV));
    // An isolated specular glint carries farther than an evenly lit panel.
    var head: f32 = max(source.r, max(source.g, source.b));
    var ambient: f32 = max(haze.r, max(haze.g, haze.b));
    var glint: f32 = head / (0.35 + head + 5.0 * ambient);
    var col: vec3f = vignette * (source * (0.9 + 0.69 * glint) + glow * haze * (0.93 + 0.58 * glint));
    // Keep shadow separation and reserve the white shoulder for the brightest emitters.
    var level: f32 = max(col.r, max(col.g, col.b));
    var rgb: vec3f = vec3f(1.0) - exp(-1.12 * col);
    rgb = mix(rgb, vec3f(1.0 - exp(-0.82 * level)), 0.29 * smoothstep(1.3, 6.2, level));
    var peak: f32 = max(rgb.r, max(rgb.g, rgb.b));
    var alpha: f32 = mix(peak, 1.0, backdrop);
    return vec4f(rgb, alpha) * surface.a;
}
`},vjAmberFault:{glsl:`#version 300 es
precision highp float;

uniform vec2 resolution;
uniform float time;
uniform float zoom;
uniform float phase;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float hue;
uniform float glow;
out vec4 fragColor;

const float TAU = 6.28318530718;

float cell(float x) {
    return fract(x + 0.5) - 0.5;
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float pulse(float t) {
    return 0.5 + 0.5 * cos(t);
}

float ridge(float x) {
    float v = max(0.0, x);
    float v2 = v * v;
    return v2 * v2 * v2;
}

vec3 pigment(float tint) {
    vec3 dye = vec3(0.5) + 0.5 * cos(TAU * (vec3(hue + tint) + vec3(0.0, 0.67, 0.33)));
    return dye * dye + vec3(0.016, 0.008, 0.028);
}

// Pixel footprint controls the core. The wider optical halo stays in field units.
vec3 neon(float d, float width, float tint) {
    float span = max(width, 0.55 * fwidth(d));
    float core = bell(d / span) * (width / span);
    float halo = bell(d / (span + 4.0 * width)) * (width / span);
    return pigment(tint) * (1.95 * core + 0.55 * glow * halo) + vec3(0.55 * core * core);
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // Amber strata shear above the slower, dark bed of the fissure.
    float shear = 0.18 * sin(2.0 * t);
    vec2 eye = vec2(p.x, p.y + shear * p.x - 0.152 * sin(2.46 * p.x - 2.0 * t));
    float vein = 0.04 * sin(7.2 * eye.x + 2.0 * t) + 0.017 * cos(16.0 * eye.x - 3.0 * t);
    float y = eye.y - vein;
    float side = 2.0 * smoothstep(-0.04, 0.04, y) - 1.0;
    float fault = abs(y) - 0.102 - 0.139 * bass - 0.046 * cos(5.1 * eye.x - 3.0 * t);
    col = pigment(0.636) * (0.026 + 0.072 * bell(8.0 * y));
    col += pigment(0.065) * 0.35 * bell(32.0 * (fault + 0.043));
    for (int i = 0; i < 4; i++) {
        float k = float(i);
        float z = 0.33333 * k;
        float drift = 2.0 * t + 1.318 * k;
        float x = p.x + side * (0.21 + 0.31 * z) * sin(drift) + 0.122 * mid;
        float bank = fault - 0.49 * z - 0.124 * z * cos(3.9 * x + drift);
        float crackle = sin(8.8 * x + drift) * cos(17.4 * x - 2.0 * t);
        bank += 0.053 * crackle + 0.013 * sin(49.0 * x + 3.0 * drift);
        float cap = 1.0 - smoothstep(-0.012, 0.012, -bank);
        float strata = 8.0 * bank + 0.47 * sin(7.1 * x + 1.51 * bank - 2.0 * t);
        float film = 0.43 + 0.57 * pulse(strata + 1.16 * crackle);
        float fleck = ridge(cos(17.37 * x - 3.0 * t + 4.0 * bank));
        float scratch = cell(4.1 * strata + 0.16 * cos(9.9 * x + drift));
        float line = bell(26.0 * scratch) * (1.0 - smoothstep(0.21, 0.51, fwidth(strata)));
        float flare = ridge(cos(2.4 * x + 4.0 * bank - 3.0 * t));
        vec3 stone = pigment(0.061 + 0.05 * film) * (0.123 + 0.37 * film + 0.19 * fleck);
        stone += pigment(0.712) * 0.102 * (1.0 - film);
        stone *= 0.53 + 0.51 * line + 0.23 * pulse(11.0 * strata);
        stone += pigment(0.133) * bell(16.0 * bank) * (0.28 + 0.66 * flare + 0.43 * fleck);
        stone += vec3(0.69, 0.43, 0.184) * bell(11.0 * (bank - 0.122)) * (0.23 + flare);
        float profile = clamp(bank * 9.3,0.0,1.0);
        float bevel = sqrt(max(0.0,profile * (2.0 - profile)));
        stone *= 0.36 + 0.64 * bevel;
        stone += pigment(0.137) * bell(11.0 * (bevel - 0.81)) * (0.41 + flare) * cap;
        col = mix(col, stone, cap * (0.83 + 0.14 * z));
        col += neon(bank, 0.005 + 0.003 * treble, 0.149) * (0.22 + 0.47 * flare + 0.38 * fleck);
    }

    // Unproject each membrane onto its own banked spar. The rear pair lags the forewings.
    vec2 center = vec2(0.29 * cos(t),0.061 + 0.18 * sin(2.0 * t));
    vec2 local = (p - center) * (0.94 + 0.19 * sin(t - 0.48));
    float roll = 0.391 * cos(2.0 * t) + 0.21 * mid;
    vec2 bug = local * cos(roll) + vec2(-local.y, local.x) * sin(roll);
    float bank = 0.38 * cos(t + 0.1);
    float pitch = 0.47 * sin(t - 0.66);
    float wingSide = sign(bug.x);
    float shaft = abs(bug.x);
    vec3 light = normalize(vec3(-0.63 + 0.43 * sin(t),0.62,0.68));
    col *= 1.0 - 0.78 * bell(6.4 * length(vec2(bug.x - 0.045,0.38 * bug.y + 0.06)));
    for (int wing = 0; wing < 2; wing++) {
        float pairIndex = float(wing);
        float beat = 4.0 * t - 0.83 * pairIndex;
        float hinge = bank * wingSide + 0.26 + (0.49 + 0.13 * bass) * sin(beat);
        float along = shaft / max(0.23,cos(hinge) + 0.38 * shaft * sin(hinge));
        float elevation = along * sin(hinge);
        float sag = 0.053 * along * along * sin(beat + 2.0 * along);
        float localY = (bug.y * (1.0 - 0.38 * elevation) + sin(pitch) * (elevation + sag)) / cos(pitch);
        float span = 0.337 + 0.052 * pairIndex;
        float slope = mix(-0.18,0.26,pairIndex) + 0.073 * sin(beat + 1.94);
        float chord = localY - slope * along + 0.077 - 0.139 * pairIndex;
        vec2 wingUV = vec2((along - span) / span,chord / 0.117);
        float outline = length(wingUV) - 1.0;
        float arch = sqrt(max(0.0,1.0 - dot(wingUV,wingUV)));
        float tissue = chord + 0.023 * arch;
        float veinU = cell(10.2 * along - 3.8 * tissue + 0.43 * sin(7.8 * along));
        float veinV = cell(19.0 * tissue - 0.47 * abs(veinU) + 0.17 * sin(14.1 * along));
        float lattice = bell(21.0 * veinU) + 0.52 * bell(19.0 * veinV);
        float corrugation = 0.09 * sin(veinU * TAU);
        vec3 normal = normalize(vec3(wingSide * (-sin(hinge) + 0.14 * wingUV.x + corrugation),-sin(pitch) + 0.42 * wingUV.y,cos(hinge) * cos(pitch)));
        float shine = ridge(clamp(dot(normal, light),0.0,1.0));
        float membrane = 1.0 - smoothstep(-0.034,0.038,outline);
        float film = pulse(24.0 * tissue + 9.3 * elevation - 3.9 * normal.z - beat);
        float lead = bell(14.0 * (outline + 0.114));
        vec3 resin = pigment(0.079 + 0.16 * film) * (0.12 + 0.19 * arch + 0.53 * film + 0.38 * lead);
        resin += (pigment(0.157) + vec3(0.3)) * (1.84 + treble) * shine * shine;
        float shadow = bell(18.0 * (outline - 0.32 - elevation));
        col *= 1.0 - 0.34 * shadow;
        col = mix(col,(0.41 * col + resin) * (1.0 - 0.58 * lattice),membrane);
        col += vec3(0.82,0.57,0.33) * (0.19 + 0.75 * shine) * bell(21.0 * outline);
    }
    // The abdomen flexes from the thorax. The eye facets take the same light as the wings.
    float v = bug.y / cos(pitch);
    float u = bug.x + 0.23 * v * v * sin(3.0 * t - 6.0 * v);
    float bestZ = -1.0;
    vec3 lacquer = vec3(0.0);
    float body = 1.0;
    for (int part = 0; part < 4; part++) {
        vec2 uv = vec2(u / 0.049,(v + 0.218) / 0.349);
        float radius = 0.049;
        float offset = 0.0;
        if (part == 1) {
            uv = vec2(u,v - 0.04) / vec2(0.089,0.126);
            radius = 0.092;
        }
        if (part == 2) {
            uv = vec2(u,v - 0.181) / 0.073;
            radius = 0.073;
        }
        if (part == 3) {
            uv = vec2(abs(u) - 0.051,v - 0.209) / 0.043;
            radius = 0.043;
            offset = 0.046;
        }
        float r2 = dot(uv,uv);
        float z = sqrt(max(0.0,1.0 - r2));
        float depth = radius * z + offset;
        body = min(body,(sqrt(r2) - 1.0) * radius);
        if (r2 < 1.28 && depth > bestZ) {
            bestZ = depth;
            vec3 n = vec3(uv,z);
            float reflectance = ridge(dot(n,light));
            float band = bell(12.0 * cell(19.0 * (v + depth * sin(pitch)) + 0.38 * z));
            lacquer = pigment(0.049) * (0.027 + 0.21 * z + 0.28 * band);
            if (part == 3) {
            lacquer = pigment(0.169) * (0.21 + z * 0.62 + 0.16 * cos(19.0 * uv.x) * cos(23.0 * uv.y));
        }
            lacquer += vec3(1.61,1.08,0.59) * reflectance * reflectance;
        }
    }
    col = mix(lacquer,col,smoothstep(-0.006,0.002,body));
    col += neon(body,0.003,0.142) * 0.19;
    float filmLight = bell(21.0 * (bug.y + 0.57 * shaft * shaft + 0.16 * sin(2.0 * t)));
    col += vec3(0.54,0.31,0.131) * filmLight * bell(2.58 * length(bug));

    // Flecks in the foreground drift at a different speed from the surface.
    for (int j = 0; j < 3; j++) {
        float depth = 1.0 + float(j);
        vec2 stream = eye + vec2(0.36 * side * sin(t + depth), 0.27 * sin(2.0 * t + depth));
        vec2 grid = stream * (3.17 * depth);
        vec3 tile = vec3(floor(grid), depth);
        vec3 seed = fract(tile * vec3(0.28, 0.51, 0.63) + vec3(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3(3.43, 5.91, 11.7)));
        vec2 fleck = fract(grid) - vec2(0.21) - 0.58 * seed.xy;
        float size = 0.017 + 0.026 * seed.z;
        float blur = 0.43 * length(fwidth(grid)) + 0.026 / depth;
        float distanceToFleck = length(fleck * vec2(1.4, 0.66)) / (size + blur);
        float dust = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        float twinkle = 0.18 + 0.82 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(0.122) + vec3(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * 1.31;
    }
    col *= 0.37 + 0.72 * bell(0.58 * length(p));

    // Carry linear light and coverage separately until the final resolve.
    fragColor = vec4(clamp(col, vec3(0.0), vec3(128.0)), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> resolution: vec2f;
@group(0) @binding(1) var<uniform> time: f32;
@group(0) @binding(2) var<uniform> zoom: f32;
@group(0) @binding(3) var<uniform> phase: f32;
@group(0) @binding(4) var<uniform> bass: f32;
@group(0) @binding(5) var<uniform> mid: f32;
@group(0) @binding(6) var<uniform> treble: f32;
@group(0) @binding(7) var<uniform> hue: f32;
@group(0) @binding(8) var<uniform> glow: f32;

const TAU: f32 = 6.28318530718;

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn pulse(t: f32) -> f32 {
    return 0.5 + 0.5 * cos(t);
}

fn ridge(x: f32) -> f32 {
    var v: f32 = max(0.0, x);
    var v2: f32 = v * v;
    return v2 * v2 * v2;
}

fn pigment(tint: f32) -> vec3f {
    var dye: vec3f = vec3f(0.5) + 0.5 * cos(TAU * (vec3f(hue + tint) + vec3f(0.0, 0.67, 0.33)));
    return dye * dye + vec3f(0.016, 0.008, 0.028);
}

// Pixel footprint controls the core. The wider optical halo stays in field units.
fn neon(d: f32, width: f32, tint: f32) -> vec3f {
    var span: f32 = max(width, 0.55 * fwidth(d));
    var core: f32 = bell(d / span) * (width / span);
    var halo: f32 = bell(d / (span + 4.0 * width)) * (width / span);
    return pigment(tint) * (1.95 * core + 0.55 * glow * halo) + vec3f(0.55 * core * core);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // Amber strata shear above the slower, dark bed of the fissure.
    var shear: f32 = 0.18 * sin(2.0 * t);
    var eye: vec2f = vec2f(p.x, p.y + shear * p.x - 0.152 * sin(2.46 * p.x - 2.0 * t));
    var vein: f32 = 0.04 * sin(7.2 * eye.x + 2.0 * t) + 0.017 * cos(16.0 * eye.x - 3.0 * t);
    var y: f32 = eye.y - vein;
    var side: f32 = 2.0 * smoothstep(-0.04, 0.04, y) - 1.0;
    var fault: f32 = abs(y) - 0.102 - 0.139 * bass - 0.046 * cos(5.1 * eye.x - 3.0 * t);
    col = pigment(0.636) * (0.026 + 0.072 * bell(8.0 * y));
    col += pigment(0.065) * 0.35 * bell(32.0 * (fault + 0.043));
    for (var i: i32 = 0; i < 4; i++) {
        var k: f32 = f32(i);
        var z: f32 = 0.33333 * k;
        var drift: f32 = 2.0 * t + 1.318 * k;
        var x: f32 = p.x + side * (0.21 + 0.31 * z) * sin(drift) + 0.122 * mid;
        var bank: f32 = fault - 0.49 * z - 0.124 * z * cos(3.9 * x + drift);
        var crackle: f32 = sin(8.8 * x + drift) * cos(17.4 * x - 2.0 * t);
        bank += 0.053 * crackle + 0.013 * sin(49.0 * x + 3.0 * drift);
        var cap: f32 = 1.0 - smoothstep(-0.012, 0.012, -bank);
        var strata: f32 = 8.0 * bank + 0.47 * sin(7.1 * x + 1.51 * bank - 2.0 * t);
        var film: f32 = 0.43 + 0.57 * pulse(strata + 1.16 * crackle);
        var fleck: f32 = ridge(cos(17.37 * x - 3.0 * t + 4.0 * bank));
        var scratch: f32 = cell(4.1 * strata + 0.16 * cos(9.9 * x + drift));
        var line: f32 = bell(26.0 * scratch) * (1.0 - smoothstep(0.21, 0.51, fwidth(strata)));
        var flare: f32 = ridge(cos(2.4 * x + 4.0 * bank - 3.0 * t));
        var stone: vec3f = pigment(0.061 + 0.05 * film) * (0.123 + 0.37 * film + 0.19 * fleck);
        stone += pigment(0.712) * 0.102 * (1.0 - film);
        stone *= 0.53 + 0.51 * line + 0.23 * pulse(11.0 * strata);
        stone += pigment(0.133) * bell(16.0 * bank) * (0.28 + 0.66 * flare + 0.43 * fleck);
        stone += vec3f(0.69, 0.43, 0.184) * bell(11.0 * (bank - 0.122)) * (0.23 + flare);
        var profile: f32 = clamp(bank * 9.3,0.0,1.0);
        var bevel: f32 = sqrt(max(0.0,profile * (2.0 - profile)));
        stone *= 0.36 + 0.64 * bevel;
        stone += pigment(0.137) * bell(11.0 * (bevel - 0.81)) * (0.41 + flare) * cap;
        col = mix(col, stone, cap * (0.83 + 0.14 * z));
        col += neon(bank, 0.005 + 0.003 * treble, 0.149) * (0.22 + 0.47 * flare + 0.38 * fleck);
    }

    // Unproject each membrane onto its own banked spar. The rear pair lags the forewings.
    var center: vec2f = vec2f(0.29 * cos(t),0.061 + 0.18 * sin(2.0 * t));
    var local: vec2f = (p - center) * (0.94 + 0.19 * sin(t - 0.48));
    var roll: f32 = 0.391 * cos(2.0 * t) + 0.21 * mid;
    var bug: vec2f = local * cos(roll) + vec2f(-local.y, local.x) * sin(roll);
    var bank: f32 = 0.38 * cos(t + 0.1);
    var pitch: f32 = 0.47 * sin(t - 0.66);
    var wingSide: f32 = sign(bug.x);
    var shaft: f32 = abs(bug.x);
    var light: vec3f = normalize(vec3f(-0.63 + 0.43 * sin(t),0.62,0.68));
    col *= 1.0 - 0.78 * bell(6.4 * length(vec2f(bug.x - 0.045,0.38 * bug.y + 0.06)));
    for (var wing: i32 = 0; wing < 2; wing++) {
        var pairIndex: f32 = f32(wing);
        var beat: f32 = 4.0 * t - 0.83 * pairIndex;
        var hinge: f32 = bank * wingSide + 0.26 + (0.49 + 0.13 * bass) * sin(beat);
        var along: f32 = shaft / max(0.23,cos(hinge) + 0.38 * shaft * sin(hinge));
        var elevation: f32 = along * sin(hinge);
        var sag: f32 = 0.053 * along * along * sin(beat + 2.0 * along);
        var localY: f32 = (bug.y * (1.0 - 0.38 * elevation) + sin(pitch) * (elevation + sag)) / cos(pitch);
        var span: f32 = 0.337 + 0.052 * pairIndex;
        var slope: f32 = mix(-0.18,0.26,pairIndex) + 0.073 * sin(beat + 1.94);
        var chord: f32 = localY - slope * along + 0.077 - 0.139 * pairIndex;
        var wingUV: vec2f = vec2f((along - span) / span,chord / 0.117);
        var outline: f32 = length(wingUV) - 1.0;
        var arch: f32 = sqrt(max(0.0,1.0 - dot(wingUV,wingUV)));
        var tissue: f32 = chord + 0.023 * arch;
        var veinU: f32 = cell(10.2 * along - 3.8 * tissue + 0.43 * sin(7.8 * along));
        var veinV: f32 = cell(19.0 * tissue - 0.47 * abs(veinU) + 0.17 * sin(14.1 * along));
        var lattice: f32 = bell(21.0 * veinU) + 0.52 * bell(19.0 * veinV);
        var corrugation: f32 = 0.09 * sin(veinU * TAU);
        var normal: vec3f = normalize(vec3f(wingSide * (-sin(hinge) + 0.14 * wingUV.x + corrugation),-sin(pitch) + 0.42 * wingUV.y,cos(hinge) * cos(pitch)));
        var shine: f32 = ridge(clamp(dot(normal, light),0.0,1.0));
        var membrane: f32 = 1.0 - smoothstep(-0.034,0.038,outline);
        var film: f32 = pulse(24.0 * tissue + 9.3 * elevation - 3.9 * normal.z - beat);
        var lead: f32 = bell(14.0 * (outline + 0.114));
        var resin: vec3f = pigment(0.079 + 0.16 * film) * (0.12 + 0.19 * arch + 0.53 * film + 0.38 * lead);
        resin += (pigment(0.157) + vec3f(0.3)) * (1.84 + treble) * shine * shine;
        var shadow: f32 = bell(18.0 * (outline - 0.32 - elevation));
        col *= 1.0 - 0.34 * shadow;
        col = mix(col,(0.41 * col + resin) * (1.0 - 0.58 * lattice),membrane);
        col += vec3f(0.82,0.57,0.33) * (0.19 + 0.75 * shine) * bell(21.0 * outline);
    }
    // The abdomen flexes from the thorax. The eye facets take the same light as the wings.
    var v: f32 = bug.y / cos(pitch);
    var u: f32 = bug.x + 0.23 * v * v * sin(3.0 * t - 6.0 * v);
    var bestZ: f32 = -1.0;
    var lacquer: vec3f = vec3f(0.0);
    var body: f32 = 1.0;
    for (var part: i32 = 0; part < 4; part++) {
        var uv: vec2f = vec2f(u / 0.049,(v + 0.218) / 0.349);
        var radius: f32 = 0.049;
        var offset: f32 = 0.0;
        if (part == 1) {
            uv = vec2f(u,v - 0.04) / vec2f(0.089,0.126);
            radius = 0.092;
        }
        if (part == 2) {
            uv = vec2f(u,v - 0.181) / 0.073;
            radius = 0.073;
        }
        if (part == 3) {
            uv = vec2f(abs(u) - 0.051,v - 0.209) / 0.043;
            radius = 0.043;
            offset = 0.046;
        }
        var r2: f32 = dot(uv,uv);
        var z: f32 = sqrt(max(0.0,1.0 - r2));
        var depth: f32 = radius * z + offset;
        body = min(body,(sqrt(r2) - 1.0) * radius);
        if (r2 < 1.28 && depth > bestZ) {
            bestZ = depth;
            var n: vec3f = vec3f(uv,z);
            var reflectance: f32 = ridge(dot(n,light));
            var band: f32 = bell(12.0 * cell(19.0 * (v + depth * sin(pitch)) + 0.38 * z));
            lacquer = pigment(0.049) * (0.027 + 0.21 * z + 0.28 * band);
            if (part == 3) {
            lacquer = pigment(0.169) * (0.21 + z * 0.62 + 0.16 * cos(19.0 * uv.x) * cos(23.0 * uv.y));
        }
            lacquer += vec3f(1.61,1.08,0.59) * reflectance * reflectance;
        }
    }
    col = mix(lacquer,col,smoothstep(-0.006,0.002,body));
    col += neon(body,0.003,0.142) * 0.19;
    var filmLight: f32 = bell(21.0 * (bug.y + 0.57 * shaft * shaft + 0.16 * sin(2.0 * t)));
    col += vec3f(0.54,0.31,0.131) * filmLight * bell(2.58 * length(bug));

    // Flecks in the foreground drift at a different speed from the surface.
    for (var j: i32 = 0; j < 3; j++) {
        var depth: f32 = 1.0 + f32(j);
        var stream: vec2f = eye + vec2f(0.36 * side * sin(t + depth), 0.27 * sin(2.0 * t + depth));
        var grid: vec2f = stream * (3.17 * depth);
        var tile: vec3f = vec3f(floor(grid), depth);
        var seed: vec3f = fract(tile * vec3f(0.28, 0.51, 0.63) + vec3f(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3f(3.43, 5.91, 11.7)));
        var fleck: vec2f = fract(grid) - vec2f(0.21) - 0.58 * seed.xy;
        var size: f32 = 0.017 + 0.026 * seed.z;
        var blur: f32 = 0.43 * length(fwidth(grid)) + 0.026 / depth;
        var distanceToFleck: f32 = length(fleck * vec2f(1.4, 0.66)) / (size + blur);
        var dust: f32 = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        var twinkle: f32 = 0.18 + 0.82 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(0.122) + vec3f(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * 1.31;
    }
    col *= 0.37 + 0.72 * bell(0.58 * length(p));

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(r))t.shaders[a]={...n}}t&&o&&(t.help=o);var v="vj/amberFault",d="vj",u="amberFault",h=t;export{h as default,v as effectId,u as effectName,o as help,d as namespace};
