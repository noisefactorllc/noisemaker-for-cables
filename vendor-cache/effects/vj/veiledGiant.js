/* vj/veiledGiant */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Veiled Giant",func:"veiledGiant",namespace:"vj",description:"A ringed planet drifts above lava pools and basalt columns. Mids tilt the planet and its belt of orbiting debris.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.055,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjVeiledGiant",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

veiledGiant(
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
`},vjVeiledGiant:{glsl:`#version 300 es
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

// Signed profile of a rounded band with a moving reflection and two cut edges.
vec3 enamel(float d, float width, float tint, float light) {
    float v = d / width;
    float aa = max(fwidth(v), 0.001);
    float cover = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(v));
    float sheen = ridge(cos(3.6 * v + light)) + 0.22 * ridge(cos(11.0 * v - light));
    vec3 metal = pigment(tint + 0.1 * v) * (0.14 + 0.96 * sheen);
    return cover * (metal + vec3(0.34 * sheen * sheen)) + 0.64 * neon(abs(d) - width, width * 0.065, tint + 0.14);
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

// Ray parameter and local coordinates on the nearest face of an oriented ellipsoid.
vec4 ovalHit(vec3 rayDir, vec3 center, vec3 axis, vec3 flank, vec3 radii) {
    vec3 up = cross(axis,flank);
    vec3 o = -vec3(dot(center,axis),dot(center,flank),dot(center,up))/radii;
    vec3 d = vec3(dot(rayDir,axis),dot(rayDir,flank),dot(rayDir,up))/radii;
    float inv = 1.0/dot(d,d);
    float closeT = -dot(o,d)*inv;
    vec3 foot = o+closeT*d;
    float delta = 1.0-dot(foot,foot);
    if (delta <= 0.0) {
        return vec4(0.0,0.0,0.0,99.0);
    }
    float nearT = closeT-sqrt(delta*inv);
    return vec4(o+d*nearT,nearT);
}

vec3 ovalNormal(vec3 localPos, vec3 axis, vec3 flank, vec3 radii) {
    vec3 v = localPos/radii;
    return normalize(axis*v.x+flank*v.y+cross(axis,flank)*v.z);
}

vec3 glazeSurface(vec3 tint, vec3 n, vec3 rayDir, vec3 key, float grain) {
    vec3 view = reflect(rayDir,n);
    float rim = 1.0-clamp(-dot(rayDir,n),0.0,1.0);
    float lamp = ridge(max(dot(view,key),0.0));
    float panel = bell(21.0*(view.y+0.29*view.x-0.43));
    vec3 enamelLight = tint*(0.29+0.97*max(0.0,dot(n,key))+0.37*grain);
    enamelLight += (vec3(0.22)+tint)*(rim*rim*1.27+0.41*panel);
    return enamelLight+vec3(1.4*lamp*lamp*lamp+0.181*panel);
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
    vec2 moon = p - vec2(-0.228 + 0.354 * sin(t), 0.17 + 0.119 * cos(2.0 * t));
    float r = length(moon);
    float radius = 0.613 + 0.066 * bass;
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
    vec2 stratus = vec2(1.43 * windPos.x + 0.32 * windPos.y, 9.2 * windPos.y + 0.52 * sin(2.5 * windPos.x + t));
    float vapour = relief(stratus + vec2(0.32 * sin(t), 0.52 * cos(t)));
    float wisps = relief(stratus * vec2(3.76, 3.18) + vec2(vapour, 3.9 * vapour));
    float billows = 0.72 * vapour + 0.28 * wisps;
    float threadLight = bell(16.1 * (billows - 0.553)) * smoothstep(0.314, 0.75, vapour);
    float lightReach = bell(length(moon) * 1.34);
    float thinAir = bell(2.29 * (windPos.y - 0.186));
    vec3 coldSky = mix(pigment(0.539), vec3(0.96, 0.94, 0.93), 0.096);
    vec3 sunlit = mix(pigment(0.026), vec3(1.0, 0.94, 0.84), 0.13);
    col += coldSky * (0.061 + 0.41 * billows + 0.151 * wisps) * (0.19 + thinAir);
    col += sunlit * (0.13 + 0.831 * threadLight + 0.319 * wisps) * (0.37 + 1.38 * lightReach) * thinAir;

    vec2 q = rot(moon, 0.219 + 0.19 * mid + 0.115 * sin(2.0 * t));
    float disc = 1.0 - smoothstep(-0.005, 0.0, r - radius);
    col *= 1.0 - disc;
    float limb = sqrt(max(0.0, 1.0 - r * r / (radius * radius)));
    float longitude = angleOf(vec2(limb + 0.003, q.x / radius));
    float cloud = 3.0 * longitude + 5.0 * t + 6.9 * q.y;
    float latitude = q.y + 0.031 * sin(cloud) + 0.058 * limb + 0.009 * sin(4.0 * cloud + 31.0 * q.y);
    float band = 17.0 * latitude + 1.21 * sin(7.4 * latitude + 0.38 * sin(cloud));
    float lit = smoothstep(-0.06, 0.631, q.x + 0.346 * limb);
    // Curl the cloud belts into the eye of a long-lived anticyclone.
    vec2 vortex = vec2(sin(longitude + t) * 0.72, 2.11 * (latitude - 0.148));
    float vortexR = length(vortex);
    vec2 cloudUV = rot(vortex, 3.27 * bell(4.13 * vortexR));
    float stormField = relief(cloudUV * vec2(6.2, 17.1));
    float vortices = relief(vec2(14.71 * cloudUV.x + stormField, 42.13 * cloudUV.y + 1.74 * stormField));
    band += 0.74 * stormField + 0.58 * vortices;
    col += pigment(0.024 + 0.088 * cos(band)) * disc * (0.136 + 0.87 * lit) * (0.28 + 0.89 * pulse(band) + 0.19 * pulse(6.0 * band));
    col += pigment(0.471) * (0.091 + 0.67 * bell(16.2 * (r - radius))) * (1.0 - disc);
    col += neon(r - radius, 0.0062, 0.132) * (0.39 + lit);
    col += sunlit * disc * lit * ((0.26 + stormField) * vortices + 0.82 * bell((vortexR - 0.171) * 24.0));
    col += coldSky * disc * (0.18 + 0.41 * lit) * bell(15.47 * (vortices - 0.694));
    vec2 ellipse = q * vec2(1.0, 4.1 - mid + 0.91 * sin(2.0 * t));
    float orbit = length(ellipse) - 1.228;
    float path = angleOf(ellipse);
    float debris = 0.14 + 0.67 * pulse(71.0 * path - 19.0 * t + 4.0 * mid) + 0.42 * pulse(37.0 * path - 11.0 * t);
    float cover = 1.0 - disc * smoothstep(-0.04, 0.04, q.y);
    float umbra = bell(21.0 * (q.y + 0.116 + 0.18 * limb));
    col *= 1.0 - 0.71 * disc * umbra;
    float glacier = grit(rot(ellipse, 2.0 * t) * 26.9);
    float ice = bell(7.81 * orbit) * (0.35 + 0.58 * cos(70.0 * orbit)) * (0.42 + glacier);
    col += sunlit * cover * max(0.0, ice) * (0.57 + 0.67 * debris);
    col += debris * cover * enamel(orbit, 0.137, 0.114, 3.0 * path - 5.0 * t);
    col += cover * neon(orbit - 0.21, 0.007, 0.436) * (0.23 + 0.77 * pulse(6.0 * path + 5.0 * t));
    vec3 sight = normalize(vec3(q,3.0));
    float nearestStone = 90.0;
    for (int i = 0; i < 14; i++) {
        float j = float(i);
        float arc = 3.0*t+j*TAU/14.0;
        float wobble = sin(2.31*j+3.0*t);
        float spin = 3.14*j-3.0*t;
        vec3 axis = vec3(cos(spin),0.0,sin(spin));
        vec3 flank = vec3(-sin(spin)*sin(arc),cos(arc),cos(spin)*sin(arc));
        vec3 extent = mix(vec3(0.122),vec3(0.033,0.042+0.011*wobble,0.043),step(0.51,j));
        vec3 place = vec3(1.471*cos(arc),1.471*sin(arc)/(4.1-mid+0.91*sin(2.0*t))+0.042*wobble,3.0+0.54*sin(arc));
        vec4 rock = ovalHit(sight,place,axis,flank,extent);
        if (rock.w<nearestStone && (place.z<3.0 || r>radius)) {
            nearestStone = rock.w;
            vec3 sn = ovalNormal(rock.xyz,axis,flank,extent);
            vec3 material = mix(coldSky,sunlit,0.5+0.5*wobble);
            col = glazeSurface(material,sn,sight,normalize(vec3(-0.68,0.42,-0.56)),0.66);
        }
    }
    // Sulphur pools separate the terraces. Reflections break against the cooling crust.
    float coast = p.y + 0.651 - 0.033 * sin(3.17 * p.x + t) - 0.073 * wisps;
    float poolDepth = 1.0 / (0.29 + max(-coast, 0.0));
    vec2 sulphur = vec2(3.57 * p.x * poolDepth + 0.81 * cos(t), 5.73 * poolDepth + 0.49 * sin(t));
    float lava = relief(sulphur);
    float cooling = relief(sulphur * vec2(2.71, 1.73) + vec2(lava * 2.7));
    float split = bell(21.11 * (0.71 * lava + 0.29 * cooling - 0.51));
    float reflected = bell(3.06 * (moon.x + 0.41 * lava - 0.19));
    vec3 mirage = coldSky * (0.063 + 0.26 * cooling) + sunlit * (0.047 + 1.16 * reflected) * (0.24 + 0.78 * lava);
    mirage += pigment(0.961) * split * (0.41 + 1.07 * reflected);
    float slag = smoothstep(0.19, 0.43, -coast) * smoothstep(0.36, 0.58, lava);
    mirage = mix(mirage, coldSky * (0.021 + 0.074 * cooling) + sunlit * split, slag);
    col = mix(col, mirage, 1.0 - smoothstep(-0.021, 0.01, coast));
    col += sunlit * bell(39.1 * coast) * (0.156 + 0.56 * lava);

    vec3 bankRay = normalize(vec3(abs(p.x),p.y+0.376,1.41));
    vec3 bankOrigin = vec3(sign(p.x)*0.31*sin(t),0.06*cos(2.0*t),0.51*cos(t));
    float nearest = 90.0;
    vec3 localHit = vec3(0.0);
    vec3 normalHit = vec3(0.0);
    float tintHit = 0.0;
    for (int i = 0; i < 19; i++) {
        float j = float(i);
        float u = 0.5+0.5*sin(4.31*j+2.4*sign(p.x));
        float v = 0.5+0.5*cos(j*1.86+u*1.98);
        float az = j*0.71+0.21*cos(t);
        float lean = 0.071*cos(5.11*j);
        float sizeY = 0.48+0.437*v;
        vec3 halfSize = vec3(0.286+0.27*u,sizeY,0.36);
        vec3 anchor = vec3(1.46+0.62*u-0.036*j,-1.37+sizeY*0.88,1.12+0.218*j);
        vec3 base = bankOrigin-anchor;
        vec3 o = vec3(rot(base.xy,lean),base.z);
        vec3 d = vec3(rot(bankRay.xy,lean),bankRay.z);
        vec2 oa = rot(o.xz,az);
        vec2 da = rot(d.xz,az);
        vec4 hit = plankHit(vec3(oa.x,o.y,oa.y),vec3(da.x,d.y,da.y),halfSize);
        if (hit.w<nearest) {
            nearest = hit.w;
            localHit = hit.xyz;
            tintHit = u;
            vec3 face = bevelNormal(hit.xyz);
            vec2 flatN = rot(face.xz,-az);
            normalHit = vec3(rot(vec2(flatN.x,face.y),-lean),flatN.y);
        }
    }
    if (nearest<89.0) {
        vec3 world = bankRay*nearest+bankOrigin;
        vec2 uv = vec2(world.x+0.61*world.z,world.y);
        float rock = relief(uv*vec2(7.3,17.0));
        float nDotL = max(0.0,dot(normalHit,normalize(vec3(-0.73,0.68,0.47))));
        float shade = 0.19+0.81*smoothstep(-0.99,0.71,world.y);
        vec3 view = reflect(bankRay,normalHit);
        float rimGlow = bell(13.0*(view.y+0.32*view.x-0.26));
        float chip = bell(27.0*(rock-0.57));
        float fissure = bell(9.0*sin(21.0*world.y+4.21*rock-2.0*t));
        vec3 block = coldSky*(0.19+0.28*rock)+sunlit*(0.14+0.51*rock+0.86*rimGlow)*nDotL;
        block += pigment(0.951)*(chip+fissure)*(0.21+1.78*bell(2.46*(world.y+0.37)));
        col = mix(block*shade,0.56*sunlit+0.32*coldSky,0.67*smoothstep(2.1,7.41,nearest));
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

// Signed profile of a rounded band with a moving reflection and two cut edges.
fn enamel(d: f32, width: f32, tint: f32, light: f32) -> vec3f {
    var v: f32 = d / width;
    var aa: f32 = max(fwidth(v), 0.001);
    var cover: f32 = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(v));
    var sheen: f32 = ridge(cos(3.6 * v + light)) + 0.22 * ridge(cos(11.0 * v - light));
    var metal: vec3f = pigment(tint + 0.1 * v) * (0.14 + 0.96 * sheen);
    return cover * (metal + vec3f(0.34 * sheen * sheen)) + 0.64 * neon(abs(d) - width, width * 0.065, tint + 0.14);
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

// Ray parameter and local coordinates on the nearest face of an oriented ellipsoid.
fn ovalHit(rayDir: vec3f, center: vec3f, axis: vec3f, flank: vec3f, radii: vec3f) -> vec4f {
    var up: vec3f = cross(axis,flank);
    var o: vec3f = -vec3f(dot(center,axis),dot(center,flank),dot(center,up))/radii;
    var d: vec3f = vec3f(dot(rayDir,axis),dot(rayDir,flank),dot(rayDir,up))/radii;
    var inv: f32 = 1.0/dot(d,d);
    var closeT: f32 = -dot(o,d)*inv;
    var foot: vec3f = o+closeT*d;
    var delta: f32 = 1.0-dot(foot,foot);
    if (delta <= 0.0) {
        return vec4f(0.0,0.0,0.0,99.0);
    }
    var nearT: f32 = closeT-sqrt(delta*inv);
    return vec4f(o+d*nearT,nearT);
}

fn ovalNormal(localPos: vec3f, axis: vec3f, flank: vec3f, radii: vec3f) -> vec3f {
    var v: vec3f = localPos/radii;
    return normalize(axis*v.x+flank*v.y+cross(axis,flank)*v.z);
}

fn glazeSurface(tint: vec3f, n: vec3f, rayDir: vec3f, key: vec3f, grain: f32) -> vec3f {
    var view: vec3f = reflect(rayDir,n);
    var rim: f32 = 1.0-clamp(-dot(rayDir,n),0.0,1.0);
    var lamp: f32 = ridge(max(dot(view,key),0.0));
    var panel: f32 = bell(21.0*(view.y+0.29*view.x-0.43));
    var enamelLight: vec3f = tint*(0.29+0.97*max(0.0,dot(n,key))+0.37*grain);
    enamelLight += (vec3f(0.22)+tint)*(rim*rim*1.27+0.41*panel);
    return enamelLight+vec3f(1.4*lamp*lamp*lamp+0.181*panel);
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
    var moon: vec2f = p - vec2f(-0.228 + 0.354 * sin(t), 0.17 + 0.119 * cos(2.0 * t));
    var r: f32 = length(moon);
    var radius: f32 = 0.613 + 0.066 * bass;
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
    var stratus: vec2f = vec2f(1.43 * windPos.x + 0.32 * windPos.y, 9.2 * windPos.y + 0.52 * sin(2.5 * windPos.x + t));
    var vapour: f32 = relief(stratus + vec2f(0.32 * sin(t), 0.52 * cos(t)));
    var wisps: f32 = relief(stratus * vec2f(3.76, 3.18) + vec2f(vapour, 3.9 * vapour));
    var billows: f32 = 0.72 * vapour + 0.28 * wisps;
    var threadLight: f32 = bell(16.1 * (billows - 0.553)) * smoothstep(0.314, 0.75, vapour);
    var lightReach: f32 = bell(length(moon) * 1.34);
    var thinAir: f32 = bell(2.29 * (windPos.y - 0.186));
    var coldSky: vec3f = mix(pigment(0.539), vec3f(0.96, 0.94, 0.93), 0.096);
    var sunlit: vec3f = mix(pigment(0.026), vec3f(1.0, 0.94, 0.84), 0.13);
    col += coldSky * (0.061 + 0.41 * billows + 0.151 * wisps) * (0.19 + thinAir);
    col += sunlit * (0.13 + 0.831 * threadLight + 0.319 * wisps) * (0.37 + 1.38 * lightReach) * thinAir;

    var q: vec2f = rot(moon, 0.219 + 0.19 * mid + 0.115 * sin(2.0 * t));
    var disc: f32 = 1.0 - smoothstep(-0.005, 0.0, r - radius);
    col *= 1.0 - disc;
    var limb: f32 = sqrt(max(0.0, 1.0 - r * r / (radius * radius)));
    var longitude: f32 = angleOf(vec2f(limb + 0.003, q.x / radius));
    var cloud: f32 = 3.0 * longitude + 5.0 * t + 6.9 * q.y;
    var latitude: f32 = q.y + 0.031 * sin(cloud) + 0.058 * limb + 0.009 * sin(4.0 * cloud + 31.0 * q.y);
    var band: f32 = 17.0 * latitude + 1.21 * sin(7.4 * latitude + 0.38 * sin(cloud));
    var lit: f32 = smoothstep(-0.06, 0.631, q.x + 0.346 * limb);
    // Curl the cloud belts into the eye of a long-lived anticyclone.
    var vortex: vec2f = vec2f(sin(longitude + t) * 0.72, 2.11 * (latitude - 0.148));
    var vortexR: f32 = length(vortex);
    var cloudUV: vec2f = rot(vortex, 3.27 * bell(4.13 * vortexR));
    var stormField: f32 = relief(cloudUV * vec2f(6.2, 17.1));
    var vortices: f32 = relief(vec2f(14.71 * cloudUV.x + stormField, 42.13 * cloudUV.y + 1.74 * stormField));
    band += 0.74 * stormField + 0.58 * vortices;
    col += pigment(0.024 + 0.088 * cos(band)) * disc * (0.136 + 0.87 * lit) * (0.28 + 0.89 * pulse(band) + 0.19 * pulse(6.0 * band));
    col += pigment(0.471) * (0.091 + 0.67 * bell(16.2 * (r - radius))) * (1.0 - disc);
    col += neon(r - radius, 0.0062, 0.132) * (0.39 + lit);
    col += sunlit * disc * lit * ((0.26 + stormField) * vortices + 0.82 * bell((vortexR - 0.171) * 24.0));
    col += coldSky * disc * (0.18 + 0.41 * lit) * bell(15.47 * (vortices - 0.694));
    var ellipse: vec2f = q * vec2f(1.0, 4.1 - mid + 0.91 * sin(2.0 * t));
    var orbit: f32 = length(ellipse) - 1.228;
    var path: f32 = angleOf(ellipse);
    var debris: f32 = 0.14 + 0.67 * pulse(71.0 * path - 19.0 * t + 4.0 * mid) + 0.42 * pulse(37.0 * path - 11.0 * t);
    var cover: f32 = 1.0 - disc * smoothstep(-0.04, 0.04, q.y);
    var umbra: f32 = bell(21.0 * (q.y + 0.116 + 0.18 * limb));
    col *= 1.0 - 0.71 * disc * umbra;
    var glacier: f32 = grit(rot(ellipse, 2.0 * t) * 26.9);
    var ice: f32 = bell(7.81 * orbit) * (0.35 + 0.58 * cos(70.0 * orbit)) * (0.42 + glacier);
    col += sunlit * cover * max(0.0, ice) * (0.57 + 0.67 * debris);
    col += debris * cover * enamel(orbit, 0.137, 0.114, 3.0 * path - 5.0 * t);
    col += cover * neon(orbit - 0.21, 0.007, 0.436) * (0.23 + 0.77 * pulse(6.0 * path + 5.0 * t));
    var sight: vec3f = normalize(vec3f(q,3.0));
    var nearestStone: f32 = 90.0;
    for (var i: i32 = 0; i < 14; i++) {
        var j: f32 = f32(i);
        var arc: f32 = 3.0*t+j*TAU/14.0;
        var wobble: f32 = sin(2.31*j+3.0*t);
        var spin: f32 = 3.14*j-3.0*t;
        var axis: vec3f = vec3f(cos(spin),0.0,sin(spin));
        var flank: vec3f = vec3f(-sin(spin)*sin(arc),cos(arc),cos(spin)*sin(arc));
        var extent: vec3f = mix(vec3f(0.122),vec3f(0.033,0.042+0.011*wobble,0.043),step(0.51,j));
        var place: vec3f = vec3f(1.471*cos(arc),1.471*sin(arc)/(4.1-mid+0.91*sin(2.0*t))+0.042*wobble,3.0+0.54*sin(arc));
        var rock: vec4f = ovalHit(sight,place,axis,flank,extent);
        if (rock.w<nearestStone && (place.z<3.0 || r>radius)) {
            nearestStone = rock.w;
            var sn: vec3f = ovalNormal(rock.xyz,axis,flank,extent);
            var material: vec3f = mix(coldSky,sunlit,0.5+0.5*wobble);
            col = glazeSurface(material,sn,sight,normalize(vec3f(-0.68,0.42,-0.56)),0.66);
        }
    }
    // Sulphur pools separate the terraces. Reflections break against the cooling crust.
    var coast: f32 = p.y + 0.651 - 0.033 * sin(3.17 * p.x + t) - 0.073 * wisps;
    var poolDepth: f32 = 1.0 / (0.29 + max(-coast, 0.0));
    var sulphur: vec2f = vec2f(3.57 * p.x * poolDepth + 0.81 * cos(t), 5.73 * poolDepth + 0.49 * sin(t));
    var lava: f32 = relief(sulphur);
    var cooling: f32 = relief(sulphur * vec2f(2.71, 1.73) + vec2f(lava * 2.7));
    var split: f32 = bell(21.11 * (0.71 * lava + 0.29 * cooling - 0.51));
    var reflected: f32 = bell(3.06 * (moon.x + 0.41 * lava - 0.19));
    var mirage: vec3f = coldSky * (0.063 + 0.26 * cooling) + sunlit * (0.047 + 1.16 * reflected) * (0.24 + 0.78 * lava);
    mirage += pigment(0.961) * split * (0.41 + 1.07 * reflected);
    var slag: f32 = smoothstep(0.19, 0.43, -coast) * smoothstep(0.36, 0.58, lava);
    mirage = mix(mirage, coldSky * (0.021 + 0.074 * cooling) + sunlit * split, slag);
    col = mix(col, mirage, 1.0 - smoothstep(-0.021, 0.01, coast));
    col += sunlit * bell(39.1 * coast) * (0.156 + 0.56 * lava);

    var bankRay: vec3f = normalize(vec3f(abs(p.x),p.y+0.376,1.41));
    var bankOrigin: vec3f = vec3f(sign(p.x)*0.31*sin(t),0.06*cos(2.0*t),0.51*cos(t));
    var nearest: f32 = 90.0;
    var localHit: vec3f = vec3f(0.0);
    var normalHit: vec3f = vec3f(0.0);
    var tintHit: f32 = 0.0;
    for (var i: i32 = 0; i < 19; i++) {
        var j: f32 = f32(i);
        var u: f32 = 0.5+0.5*sin(4.31*j+2.4*sign(p.x));
        var v: f32 = 0.5+0.5*cos(j*1.86+u*1.98);
        var az: f32 = j*0.71+0.21*cos(t);
        var lean: f32 = 0.071*cos(5.11*j);
        var sizeY: f32 = 0.48+0.437*v;
        var halfSize: vec3f = vec3f(0.286+0.27*u,sizeY,0.36);
        var anchor: vec3f = vec3f(1.46+0.62*u-0.036*j,-1.37+sizeY*0.88,1.12+0.218*j);
        var base: vec3f = bankOrigin-anchor;
        var o: vec3f = vec3f(rot(base.xy,lean),base.z);
        var d: vec3f = vec3f(rot(bankRay.xy,lean),bankRay.z);
        var oa: vec2f = rot(o.xz,az);
        var da: vec2f = rot(d.xz,az);
        var hit: vec4f = plankHit(vec3f(oa.x,o.y,oa.y),vec3f(da.x,d.y,da.y),halfSize);
        if (hit.w<nearest) {
            nearest = hit.w;
            localHit = hit.xyz;
            tintHit = u;
            var face: vec3f = bevelNormal(hit.xyz);
            var flatN: vec2f = rot(face.xz,-az);
            normalHit = vec3f(rot(vec2f(flatN.x,face.y),-lean),flatN.y);
        }
    }
    if (nearest<89.0) {
        var world: vec3f = bankRay*nearest+bankOrigin;
        var uv: vec2f = vec2f(world.x+0.61*world.z,world.y);
        var rock: f32 = relief(uv*vec2f(7.3,17.0));
        var nDotL: f32 = max(0.0,dot(normalHit,normalize(vec3f(-0.73,0.68,0.47))));
        var shade: f32 = 0.19+0.81*smoothstep(-0.99,0.71,world.y);
        var view: vec3f = reflect(bankRay,normalHit);
        var rimGlow: f32 = bell(13.0*(view.y+0.32*view.x-0.26));
        var chip: f32 = bell(27.0*(rock-0.57));
        var fissure: f32 = bell(9.0*sin(21.0*world.y+4.21*rock-2.0*t));
        var block: vec3f = coldSky*(0.19+0.28*rock)+sunlit*(0.14+0.51*rock+0.86*rimGlow)*nDotL;
        block += pigment(0.951)*(chip+fissure)*(0.21+1.78*bell(2.46*(world.y+0.37)));
        col = mix(block*shade,0.56*sunlit+0.32*coldSky,0.67*smoothstep(2.1,7.41,nearest));
    }
    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&o&&(t.help=o);var v="vj/veiledGiant",d="vj",u="veiledGiant",m=t;export{m as default,v as effectId,u as effectName,o as help,d as namespace};
