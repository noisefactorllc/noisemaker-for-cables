/* vj/vanishingCity */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Vanishing City",func:"vanishingCity",namespace:"vj",description:"Fly between towers along a glowing highway. Mids raise the rooftops and treble lights more windows.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.814,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjVanishingCity",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

vanishingCity(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var a={diffuse:{glsl:`#version 300 es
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
`},vjVanishingCity:{glsl:`#version 300 es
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

vec2 rot(vec2 v, float a) {
    return cos(a) * v + sin(a) * vec2(-v.y, v.x);
}

float angleOf(vec2 v) {
    return atan(v.y, v.x + 0.000001);
}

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

// Smooth lattice field. Integer corner products stay inside exact float range.
float grit(vec2 p) {
    vec2 base = floor(p);
    vec2 f = fract(p);
    f = f * f * (vec2(3.0) - 2.0 * f);
    vec4 u = vec4(base.x) + vec4(0.0, 1.0, 0.0, 1.0);
    vec4 v = vec4(base.y) + vec4(0.0, 0.0, 1.0, 1.0);
    u -= 251.0 * floor(u / 251.0);
    v -= 241.0 * floor(v / 241.0);
    vec4 z = (u + vec4(57.0)) * (v + vec4(83.0)) + u * u + v * v;
    z -= 257.0 * floor(z / 257.0);
    z = fract(z * z / 263.0);
    return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
}

float relief(vec2 p) {
    vec2 q = vec2(1.69 * p.x - 1.34 * p.y, 1.34 * p.x + 1.69 * p.y);
    return 0.56 * grit(p) + 0.29 * grit(q) + 0.15 * grit(5.17 * p);
}

// Intersect all three pairs of slab faces in local coordinates.
vec4 plankHit(vec3 o, vec3 d, vec3 b) {
    vec3 inv = (2.0*step(vec3(0.0),d)-vec3(1.0))/max(vec3(0.00001),abs(d));
    vec3 nearPlane = -o*inv-b*abs(inv);
    vec3 farPlane = -o*inv+b*abs(inv);
    float nearT = max(max(nearPlane.x,nearPlane.y),nearPlane.z);
    float farT = min(min(farPlane.x,farPlane.y),farPlane.z);
    if (nearT<0.0 || nearT>farT) {
        return vec4(0.0,0.0,0.0,99.0);
    }
    return vec4((o+d*nearT)/b,nearT);
}
vec3 bevelNormal(vec3 localPoint) {
    vec3 w = smoothstep(vec3(0.93),vec3(1.0),abs(localPoint));
    return sign(localPoint)*w/max(length(w),0.00001);
}
void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);
    vec2 moon = p - vec2(0.25 * sin(t), 0.32 + 0.09 * cos(t));
    float r = length(moon);
    float a = angleOf(moon);
    col = pigment(0.08) * (0.14 * bell(4.0 * r) + 0.21 * bell(3.0 * (p.y + 0.22)));
    vec2 stars = rot(p, 0.12 * sin(t)) * 13.0;
    vec2 center = floor(stars);
    vec2 seed = fract(center * vec2(0.1317, 0.0931));
    seed += vec2(dot(seed, seed.yx + vec2(19.19)));
    float flicker = 19.0 * fract((seed.x + seed.y) * seed.y);
    float star = length(fract(stars) - vec2(0.5) - 0.36 * sin(vec2(flicker, 3.1 * flicker)));
    col += vec3(bell(star * 23.0) * ridge(sin(13.0 * flicker - 3.0 * t)) * (0.27 + 0.72 * treble));

    // Wind shears the high cirrus across a slower band of luminous haze.
    vec2 windPos = p + vec2(0.38 * sin(t), 0.052 * cos(2.0 * t));
    vec2 stratus = vec2(1.3 * windPos.x - 0.57 * windPos.y, 6.4 * windPos.y + 0.43 * sin(2.8 * windPos.x + t));
    float vapour = relief(stratus + vec2(-0.57 * sin(t), 0.43 * cos(t)));
    float wisps = relief(stratus * vec2(3.76, 3.18) + vec2(vapour, 3.9 * vapour));
    float billows = 0.72 * vapour + 0.28 * wisps;
    float threadLight = bell(16.1 * (billows - 0.553)) * smoothstep(0.314, 0.75, vapour);
    float lightReach = bell(length(moon) * 1.51);
    float thinAir = bell(2.29 * (windPos.y - 0.186));
    vec3 coldSky = mix(pigment(0.788), vec3(0.96, 0.94, 0.93), 0.096);
    vec3 sunlit = mix(pigment(0.278), vec3(1.0, 0.94, 0.84), 0.13);
    col += coldSky * (0.061 + 0.41 * billows + 0.151 * wisps) * (0.19 + thinAir);
    col += sunlit * (0.13 + 0.831 * threadLight + 0.319 * wisps) * (0.37 + 1.38 * lightReach) * thinAir;

    // Fly toward the moving vanishing point.
    float street = 0.172 * cos(2.0 * t);
    float h = -p.y - 0.16 + 0.061 * bass;
    float z = 1.0 / (0.078 + max(0.0, h));
    float side = p.x - street;
    col += pigment(0.209) * (0.49 + 0.3 * sin(5.0 * p.x + 2.0 * t)) * bell(4.31 * h);
    vec2 copper = (moon-vec2(0.219,0.051))/0.274;
    float dome = sqrt(max(0.0,1.0-dot(copper,copper)));
    float cloud = relief(copper*vec2(1.62,7.37)+vec2(2.73*dome,0.16*cos(t)));
    col += sunlit*(0.63+1.41*cloud)*(0.29+1.22*dome)*smoothstep(0.0,0.13,dome);
    col += sunlit*(0.31+0.58*threadLight)*bell(1.31*(length(copper)-1.0));
    col += coldSky * bell(7.43 * h) * (0.13 + 0.39 * wisps);
    float x = side * z;
    float lane = cell(abs(x) * 3.3);
    float reflectX = side + 0.011 * sin(56.0 * z + 8.0 * t);
    vec3 road = pigment(0.154 * sin(floor(reflectX * 7.0))) * bell(4.61 * h) * (0.26 + 0.68 * pulse(57.0 * reflectX));
    road += neon(abs(x) - 1.28, 0.019, 0.269);
    road += neon(abs(x) - 0.86, 0.009, 0.018);
    float rush = ridge(cos(4.2 * z + 15.0 * t + 2.9 * floor(abs(x) * 3.3 + 0.5)));
    road += neon(lane, 0.042, -0.195) * rush * smoothstep(0.41, 1.3, abs(x));
    float asphalt = relief(vec2(x * 6.3, z * 18.2 + 1.09 * sin(t)));
    float puddle = smoothstep(0.27, 0.72, asphalt);
    float reflection = pulse(49.3 * reflectX + 0.81 * asphalt);
    road *= 0.44 + 0.91 * asphalt;
    road += mix(sunlit, coldSky, reflection) * puddle * (0.177 + 0.43 * reflection) * bell(1.19 * h);
    float dash = smoothstep(0.19, 0.36, abs(cell(2.37 * z + 9.0 * t / TAU)));
    road += vec3(0.69, 0.58, 0.41) * bell(44.4 * (abs(x) - 0.53)) * dash;
    col = mix(col, road, smoothstep(-0.003, 0.014, h));
    col += pigment(0.222) * 0.67 * bell(h * 27.0);

    // Repeating blocks in world space. Advance by one city length per loop.
    float traverse = 16.0*t/TAU;
    vec3 rd = normalize(vec3(abs(side),-h,1.4));
    float nearest = 90.0;
    vec3 localHit = vec3(0.0);
    vec3 extent = vec3(0.0);
    float seedHit = 0.0;
    vec3 origin = vec3(0.32*sin(t)*sign(side),0.08*sin(3.0*t),fract(traverse));
    for (int i = 0; i < 22; i++) {
        float j = float(i);
        float id = 16.0*fract((j+floor(traverse))/16.0);
        float u = 0.5+0.5*sin(2.13*id+0.94*sign(side));
        float v = 0.5+0.5*cos(5.71*id+0.42*sign(side));
        float height = (1.81+3.66*u+0.61*mid);
        vec3 dims = vec3(0.53+0.72*v,height*0.5,0.41+0.07*u);
        vec3 block = vec3(1.62+0.63*v+dims.x,height*0.5-0.97,j+0.51);
        vec4 building = plankHit(origin-block,rd,dims);
        if (building.w<nearest) {
            nearest = building.w;
            localHit = building.xyz;
            extent = dims;
            seedHit = u;
        }
    }
    if (nearest<89.0) {
        vec3 n = bevelNormal(localHit);
        vec3 face = localHit*extent;
        vec3 pos = origin+rd*nearest;
        vec2 uv = vec2(face.x+face.z,face.y);
        vec2 panes = uv*vec2(8.0,12.0);
        vec2 bars = abs(fract(panes)-vec2(0.5));
        float brick = max(bars.x,bars.y);
        float lit = smoothstep(0.31-0.32*treble,0.72,grit(floor(panes)+vec2(5.71*seedHit)));
        float lines = 1.0-smoothstep(0.24,0.47,brick);
        float bevel = bell(44.0*(abs(localHit.y)-0.96))+bell(72.0*(abs(localHit.x)-abs(localHit.z)));
        float signLight = bell(15.0*(face.x+face.z+0.17))*pulse(8.0*pos.y-5.0*t);
        vec3 glass = pigment(0.38*seedHit-0.16)*(0.15+0.39*abs(n.x)+0.11*lit);
        glass += mix(sunlit,coldSky,seedHit)*(0.32+1.61*lit)*lines;
        glass += (sunlit+vec3(0.17))*(1.37*bevel+1.73*signLight);
        glass += coldSky*bell(26.0*(pos.y-0.24))*pulse(3.1*seedHit+4.0*t);
        vec3 haze = mix(glass,0.65*sunlit+0.36*coldSky,smoothstep(2.1,21.0,nearest));
        col = mix(haze,col,smoothstep(16.3,20.7,nearest));
    }
    // Solid flyover rails mark the point where the towers meet the road.
    for (int j = 0; j < 2; j++) {
        float rank = float(j);
        vec3 railBox = vec3(1.382,-0.54+0.37*rank,11.0);
        vec4 rail = plankHit(origin-railBox,rd,vec3(0.089,0.058,11.0));
        if (rail.w<nearest) {
            vec3 sideN = bevelNormal(rail.xyz);
            float panelZ = rail.w*rd.z+traverse;
            float dashLight = ridge(cos(TAU*panelZ+6.0*t));
            vec3 surface = coldSky*(0.12+0.68*abs(sideN.y))+sunlit*(0.26+1.88*dashLight)*bell(6.2*rail.y);
            col = mix(surface,col,smoothstep(15.0,20.2,rail.w));
            nearest = rail.w;
        }
    }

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

fn rot(v: vec2f, a: f32) -> vec2f {
    return cos(a) * v + sin(a) * vec2f(-v.y, v.x);
}

fn angleOf(v: vec2f) -> f32 {
    return atan2(v.y, v.x + 0.000001);
}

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

// Smooth lattice field. Integer corner products stay inside exact f32 range.
fn grit(p: vec2f) -> f32 {
    var base: vec2f = floor(p);
    var f: vec2f = fract(p);
    f = f * f * (vec2f(3.0) - 2.0 * f);
    var u: vec4f = vec4f(base.x) + vec4f(0.0, 1.0, 0.0, 1.0);
    var v: vec4f = vec4f(base.y) + vec4f(0.0, 0.0, 1.0, 1.0);
    u -= 251.0 * floor(u / 251.0);
    v -= 241.0 * floor(v / 241.0);
    var z: vec4f = (u + vec4f(57.0)) * (v + vec4f(83.0)) + u * u + v * v;
    z -= 257.0 * floor(z / 257.0);
    z = fract(z * z / 263.0);
    return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
}

fn relief(p: vec2f) -> f32 {
    var q: vec2f = vec2f(1.69 * p.x - 1.34 * p.y, 1.34 * p.x + 1.69 * p.y);
    return 0.56 * grit(p) + 0.29 * grit(q) + 0.15 * grit(5.17 * p);
}

// Intersect all three pairs of slab faces in local coordinates.
fn plankHit(o: vec3f, d: vec3f, b: vec3f) -> vec4f {
    var inv: vec3f = (2.0*step(vec3f(0.0),d)-vec3f(1.0))/max(vec3f(0.00001),abs(d));
    var nearPlane: vec3f = -o*inv-b*abs(inv);
    var farPlane: vec3f = -o*inv+b*abs(inv);
    var nearT: f32 = max(max(nearPlane.x,nearPlane.y),nearPlane.z);
    var farT: f32 = min(min(farPlane.x,farPlane.y),farPlane.z);
    if (nearT<0.0 || nearT>farT) {
        return vec4f(0.0,0.0,0.0,99.0);
    }
    return vec4f((o+d*nearT)/b,nearT);
}
fn bevelNormal(localPoint: vec3f) -> vec3f {
    var w: vec3f = smoothstep(vec3f(0.93),vec3f(1.0),abs(localPoint));
    return sign(localPoint)*w/max(length(w),0.00001);
}
@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);
    var moon: vec2f = p - vec2f(0.25 * sin(t), 0.32 + 0.09 * cos(t));
    var r: f32 = length(moon);
    var a: f32 = angleOf(moon);
    col = pigment(0.08) * (0.14 * bell(4.0 * r) + 0.21 * bell(3.0 * (p.y + 0.22)));
    var stars: vec2f = rot(p, 0.12 * sin(t)) * 13.0;
    var center: vec2f = floor(stars);
    var seed: vec2f = fract(center * vec2f(0.1317, 0.0931));
    seed += vec2f(dot(seed, seed.yx + vec2f(19.19)));
    var flicker: f32 = 19.0 * fract((seed.x + seed.y) * seed.y);
    var star: f32 = length(fract(stars) - vec2f(0.5) - 0.36 * sin(vec2f(flicker, 3.1 * flicker)));
    col += vec3f(bell(star * 23.0) * ridge(sin(13.0 * flicker - 3.0 * t)) * (0.27 + 0.72 * treble));

    // Wind shears the high cirrus across a slower band of luminous haze.
    var windPos: vec2f = p + vec2f(0.38 * sin(t), 0.052 * cos(2.0 * t));
    var stratus: vec2f = vec2f(1.3 * windPos.x - 0.57 * windPos.y, 6.4 * windPos.y + 0.43 * sin(2.8 * windPos.x + t));
    var vapour: f32 = relief(stratus + vec2f(-0.57 * sin(t), 0.43 * cos(t)));
    var wisps: f32 = relief(stratus * vec2f(3.76, 3.18) + vec2f(vapour, 3.9 * vapour));
    var billows: f32 = 0.72 * vapour + 0.28 * wisps;
    var threadLight: f32 = bell(16.1 * (billows - 0.553)) * smoothstep(0.314, 0.75, vapour);
    var lightReach: f32 = bell(length(moon) * 1.51);
    var thinAir: f32 = bell(2.29 * (windPos.y - 0.186));
    var coldSky: vec3f = mix(pigment(0.788), vec3f(0.96, 0.94, 0.93), 0.096);
    var sunlit: vec3f = mix(pigment(0.278), vec3f(1.0, 0.94, 0.84), 0.13);
    col += coldSky * (0.061 + 0.41 * billows + 0.151 * wisps) * (0.19 + thinAir);
    col += sunlit * (0.13 + 0.831 * threadLight + 0.319 * wisps) * (0.37 + 1.38 * lightReach) * thinAir;

    // Fly toward the moving vanishing point.
    var street: f32 = 0.172 * cos(2.0 * t);
    var h: f32 = -p.y - 0.16 + 0.061 * bass;
    var z: f32 = 1.0 / (0.078 + max(0.0, h));
    var side: f32 = p.x - street;
    col += pigment(0.209) * (0.49 + 0.3 * sin(5.0 * p.x + 2.0 * t)) * bell(4.31 * h);
    var copper: vec2f = (moon-vec2f(0.219,0.051))/0.274;
    var dome: f32 = sqrt(max(0.0,1.0-dot(copper,copper)));
    var cloud: f32 = relief(copper*vec2f(1.62,7.37)+vec2f(2.73*dome,0.16*cos(t)));
    col += sunlit*(0.63+1.41*cloud)*(0.29+1.22*dome)*smoothstep(0.0,0.13,dome);
    col += sunlit*(0.31+0.58*threadLight)*bell(1.31*(length(copper)-1.0));
    col += coldSky * bell(7.43 * h) * (0.13 + 0.39 * wisps);
    var x: f32 = side * z;
    var lane: f32 = cell(abs(x) * 3.3);
    var reflectX: f32 = side + 0.011 * sin(56.0 * z + 8.0 * t);
    var road: vec3f = pigment(0.154 * sin(floor(reflectX * 7.0))) * bell(4.61 * h) * (0.26 + 0.68 * pulse(57.0 * reflectX));
    road += neon(abs(x) - 1.28, 0.019, 0.269);
    road += neon(abs(x) - 0.86, 0.009, 0.018);
    var rush: f32 = ridge(cos(4.2 * z + 15.0 * t + 2.9 * floor(abs(x) * 3.3 + 0.5)));
    road += neon(lane, 0.042, -0.195) * rush * smoothstep(0.41, 1.3, abs(x));
    var asphalt: f32 = relief(vec2f(x * 6.3, z * 18.2 + 1.09 * sin(t)));
    var puddle: f32 = smoothstep(0.27, 0.72, asphalt);
    var reflection: f32 = pulse(49.3 * reflectX + 0.81 * asphalt);
    road *= 0.44 + 0.91 * asphalt;
    road += mix(sunlit, coldSky, reflection) * puddle * (0.177 + 0.43 * reflection) * bell(1.19 * h);
    var dash: f32 = smoothstep(0.19, 0.36, abs(cell(2.37 * z + 9.0 * t / TAU)));
    road += vec3f(0.69, 0.58, 0.41) * bell(44.4 * (abs(x) - 0.53)) * dash;
    col = mix(col, road, smoothstep(-0.003, 0.014, h));
    col += pigment(0.222) * 0.67 * bell(h * 27.0);

    // Repeating blocks in world space. Advance by one city length per loop.
    var traverse: f32 = 16.0*t/TAU;
    var rd: vec3f = normalize(vec3f(abs(side),-h,1.4));
    var nearest: f32 = 90.0;
    var localHit: vec3f = vec3f(0.0);
    var extent: vec3f = vec3f(0.0);
    var seedHit: f32 = 0.0;
    var origin: vec3f = vec3f(0.32*sin(t)*sign(side),0.08*sin(3.0*t),fract(traverse));
    for (var i: i32 = 0; i < 22; i++) {
        var j: f32 = f32(i);
        var id: f32 = 16.0*fract((j+floor(traverse))/16.0);
        var u: f32 = 0.5+0.5*sin(2.13*id+0.94*sign(side));
        var v: f32 = 0.5+0.5*cos(5.71*id+0.42*sign(side));
        var height: f32 = (1.81+3.66*u+0.61*mid);
        var dims: vec3f = vec3f(0.53+0.72*v,height*0.5,0.41+0.07*u);
        var block: vec3f = vec3f(1.62+0.63*v+dims.x,height*0.5-0.97,j+0.51);
        var building: vec4f = plankHit(origin-block,rd,dims);
        if (building.w<nearest) {
            nearest = building.w;
            localHit = building.xyz;
            extent = dims;
            seedHit = u;
        }
    }
    if (nearest<89.0) {
        var n: vec3f = bevelNormal(localHit);
        var face: vec3f = localHit*extent;
        var pos: vec3f = origin+rd*nearest;
        var uv: vec2f = vec2f(face.x+face.z,face.y);
        var panes: vec2f = uv*vec2f(8.0,12.0);
        var bars: vec2f = abs(fract(panes)-vec2f(0.5));
        var brick: f32 = max(bars.x,bars.y);
        var lit: f32 = smoothstep(0.31-0.32*treble,0.72,grit(floor(panes)+vec2f(5.71*seedHit)));
        var lines: f32 = 1.0-smoothstep(0.24,0.47,brick);
        var bevel: f32 = bell(44.0*(abs(localHit.y)-0.96))+bell(72.0*(abs(localHit.x)-abs(localHit.z)));
        var signLight: f32 = bell(15.0*(face.x+face.z+0.17))*pulse(8.0*pos.y-5.0*t);
        var glass: vec3f = pigment(0.38*seedHit-0.16)*(0.15+0.39*abs(n.x)+0.11*lit);
        glass += mix(sunlit,coldSky,seedHit)*(0.32+1.61*lit)*lines;
        glass += (sunlit+vec3f(0.17))*(1.37*bevel+1.73*signLight);
        glass += coldSky*bell(26.0*(pos.y-0.24))*pulse(3.1*seedHit+4.0*t);
        var haze: vec3f = mix(glass,0.65*sunlit+0.36*coldSky,smoothstep(2.1,21.0,nearest));
        col = mix(haze,col,smoothstep(16.3,20.7,nearest));
    }
    // Solid flyover rails mark the point where the towers meet the road.
    for (var j: i32 = 0; j < 2; j++) {
        var rank: f32 = f32(j);
        var railBox: vec3f = vec3f(1.382,-0.54+0.37*rank,11.0);
        var rail: vec4f = plankHit(origin-railBox,rd,vec3f(0.089,0.058,11.0));
        if (rail.w<nearest) {
            var sideN: vec3f = bevelNormal(rail.xyz);
            var panelZ: f32 = rail.w*rd.z+traverse;
            var dashLight: f32 = ridge(cos(TAU*panelZ+6.0*t));
            var surface: vec3f = coldSky*(0.12+0.68*abs(sideN.y))+sunlit*(0.26+1.88*dashLight)*bell(6.2*rail.y);
            col = mix(surface,col,smoothstep(15.0,20.2,rail.w));
            nearest = rail.w;
        }
    }

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(a))t.shaders[r]={...n}}t&&o&&(t.help=o);var v="vj/vanishingCity",d="vj",u="vanishingCity",h=t;export{h as default,v as effectId,u as effectName,o as help,d as namespace};
