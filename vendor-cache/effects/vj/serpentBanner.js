/* vj/serpentBanner */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Serpent Banner",func:"serpentBanner",namespace:"vj",description:"A pair of hooded serpents rise from braided spines. Midrange motion controls the sway.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.378,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjSerpentBanner",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

serpentBanner(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var i={diffuse:{glsl:`#version 300 es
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
`},vjSerpentBanner:{glsl:`#version 300 es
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

float ridge(float x) {
    float v = max(0.0, x);
    float v2 = v * v;
    return v2 * v2 * v2;
}

vec3 pigment(float tint) {
    vec3 dye = vec3(0.5) + 0.5 * cos(TAU * (vec3(hue + tint) + vec3(0.0, 0.67, 0.33)));
    return dye * dye + vec3(0.016, 0.008, 0.028);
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

// Clip the ray to the finite cylinder, then resolve its rounded caps.
vec4 spineHit(vec3 rayDir, vec3 a, vec3 b, float radius) {
    vec3 path = b - a;
    float axial = dot(rayDir, path);
    vec3 screen = path - rayDir * axial;
    float screen2 = dot(screen, screen);
    float u = -dot(screen, a) / max(0.0000001, screen2);
    vec3 centre = a + path * clamp(u, 0.0, 1.0);
    vec3 miss = cross(centre, rayDir);
    vec4 emptyHit = vec4(0.0, 0.0, 0.0, 99.0);
    if (dot(miss, miss) >= radius * radius) { return emptyHit; }

    float end = 0.0;
    if (screen2 > 0.0000001) {
        float path2 = dot(path, path);
        vec3 foot = a + path * u;
        vec3 offset = rayDir * dot(rayDir, foot) - foot;
        float halfChord = sqrt(max(0.0, radius * radius - dot(offset, offset)) * path2 / screen2);
        float joint = u - halfChord * axial / path2;
        if (joint >= 0.0 && joint <= 1.0) {
            float z = dot(rayDir, foot) - halfChord;
            return vec4((z * rayDir - a - joint * path) / radius, z);
        }
        end = step(1.0, joint);
    } else if (axial < 0.0) {
        end = 1.0;
    }
    centre = a + end * path;
    float depth = dot(centre, rayDir);
    vec3 offset = depth * rayDir - centre;
    float h = radius * radius - dot(offset, offset);
    if (h <= 0.0) { return emptyHit; }
    float z = sqrt(h);
    return vec4((offset - rayDir * z) / radius, depth - z);
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    float x = abs(p.x) + 0.16 * sin(4.0 * p.y - 3.0 * t);
    float wave = cell(2.3 * x - 0.17 * cos(6.0 * x - 4.0 * p.y + 3.0 * t) + t / TAU);
    col = pigment(0.68) * (0.056 + 0.45 * bell(2.9 * (x - 0.87))) * (0.49 + 0.88 * bell(13.0 * wave));
    // The far vault refracts the central light through successive layers of vapour.
    float radial = length(p);
    float bearing = atan(p.y, p.x + 0.000001);
    float spiralFlow = 0.43 * radial + t + 0.238 * sin(3.0 * bearing - 2.0 * t);
    vec2 sootUV = 3.7 * (cos(spiralFlow) * p + sin(spiralFlow) * vec2(-p.y, p.x));
    float soot = relief(sootUV);
    float patina = relief(4.86 * sootUV + vec2(1.29 * soot));
    float fume = bell(13.5 * (soot + 0.26 * patina - 0.71));
    float beam = ridge(cos(7.0 * bearing - 3.0 * t + 2.3 * soot + 0.71 * patina));
    vec3 bronze = mix(pigment(0.688), vec3(1.0, 0.95, 0.66), 0.18);
    vec3 indigo = mix(pigment(0.123), vec3(0.86, 0.91, 1.0), 0.083);
    float descent = bell(1.79 * (radial - 1.123));
    vec3 vault = indigo * (0.073 + 0.312 * soot + 0.293 * fume * patina);
    vault += bronze * (0.17 * fume + 0.21 * beam) * (soot + patina * 0.39);
    col = (0.74 + 0.61 * patina) * col + vault * descent;
    // Opposite phases turn the two spines through the same opening.
    vec3 rd = normalize(vec3(p,3.12));
    vec3 key = normalize(vec3(-0.48+0.44*cos(2.0*t),0.75,-0.42));
    float nearT = 90.0;
    for (int j = 0; j < 2; j++) {
        float side = 1.0-2.0*float(j);
        float cycle = 3.0*t+side*0.73;
        vec3 neck = vec3(0.0,-1.42,3.27);
        vec3 last = neck;
        float tint = 0.053*side;
        for (int k = 0; k < 16; k++) {
            float f = float(k+1)/16.0;
            float a = 12.1*f-4.0*t;
            float spread = smoothstep(0.53,0.94,f);
            float lateral = mix(0.347*sin(a),0.61+(0.206+mid*0.156)*sin(cycle+2.7*f),spread);
            float deep = mix(0.46*cos(a),0.59*cos(2.0*t+0.91*f),spread);
            last = neck;
            neck = vec3(side*lateral+0.16*sin(6.0*f+t),-1.42+1.86*f+0.097*f*sin(cycle),3.23+side*deep);
            float girth = 0.059+f*0.068+0.024*bass;
            vec4 h = spineHit(rd,last,neck,girth);
            if (h.w<nearT) {
                nearT = h.w;
                vec3 hit = rd*h.w;
                float longitude = atan(h.x,h.z+0.00001);
                float tileY = hit.y*17.0+0.18*cos(8.0*longitude);
                float scales = bell(13.0*(abs(cell(tileY))+0.54*abs(cell(6.0*longitude/TAU))-0.411));
                float charge = ridge(cos(hit.y*12.1-5.0*t+side));
                vec3 jade = pigment(tint+0.051*sin(longitude))*0.46+bronze*scales*0.79;
                col = glazeSurface(jade,h.xyz,rd,key,charge)*0.69+indigo*charge*(0.24+treble);
            }
        }
        vec3 rise = normalize(vec3(0.31*cos(cycle),1.0,-0.31));
        vec3 widthAxis = normalize(cross(rise,vec3(0.53*sin(cycle)+0.42*side,0.0,1.0)));
        vec3 face = cross(rise,widthAxis);
        vec3 radii = vec3(0.357,0.263+0.064*bass+0.038*cos(4.0*t),0.136);
        vec4 hood = ovalHit(rd,neck,rise,widthAxis,radii);
        if (hood.w<nearT) {
            nearT = hood.w;
            vec3 n = ovalNormal(hood.xyz,rise,widthAxis,radii);
            float ribs = ridge(cos(45.0*hood.x+8.0*abs(hood.y)));
            float lace = bell(22.0*(abs(hood.y)+0.39*abs(hood.x)-0.74));
            vec3 skin = pigment(tint)*(0.33+0.25*ribs)+bronze*(0.21+0.87*lace);
            col = glazeSurface(skin,n,rd,key,ribs);
            col += indigo*bell(91.0*(abs(hood.y)-0.676))*treble;
        }
        vec3 skull = neck+rise*0.119+face*0.166;
        vec3 size = vec3(0.198,0.161,0.212);
        vec4 head = ovalHit(rd,skull,rise,widthAxis,size);
        if (head.w<nearT) {
            nearT = head.w;
            vec3 n = ovalNormal(head.xyz,rise,widthAxis,size);
            float gem = ridge(cos(16.0*head.x+3.0*cos(9.0*head.y)));
            // Slender recesses in the scales catch light along one lip.
            float lateral = abs(head.y)-0.548;
            float furrow = head.x-0.193-0.46*lateral+0.62*lateral*lateral;
            float bevel = abs(furrow)+0.39*abs(lateral);
            float hollow = (1.0-smoothstep(0.066,0.164,bevel))*smoothstep(0.17,0.46,head.z);
            vec3 slope = rise*(1.0-0.28*abs(lateral))-widthAxis*sign(head.y)*(0.46-1.24*lateral);
            vec3 facet = normalize(n-0.62*hollow*clamp(furrow*19.0,-1.0,1.0)*slope);
            float ripple = ridge(cos(34.0*head.x-4.0*cos(9.0*head.y)));
            vec3 scales = pigment(tint-0.153)*(0.41+0.34*gem+0.17*ripple)+bronze*0.21*gem;
            col = glazeSurface(scales,facet,rd,key,gem)*(1.0-0.86*hollow);
            float incision = bell(44.0*(furrow+0.011))*bell(6.4*lateral);
            float iridescence = 0.26+0.51*ridge(cos(7.0*lateral-2.0*t+side));
            col += (pigment(tint+0.038)+vec3(0.17))*incision*hollow*(0.67+iridescence+0.42*treble);
            float jaw = head.x + 0.39 - 0.17 * head.z + 0.19 * head.y * head.y;
            col *= 1.0 - 0.83 * bell(34.0 * jaw) * smoothstep(-0.36, 0.54, head.z);
            col += bronze * (0.36 + treble) * bell(46.0 * (jaw + 0.071));
            col += bronze * bell(42.0 * (bevel - 0.112)) * hollow * (0.29 + 0.38 * gem);
        }
    }
    // Carry linear light and coverage separately until the final resolve.
    col *= 0.86 + 0.26 * glow;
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

fn ridge(x: f32) -> f32 {
    var v: f32 = max(0.0, x);
    var v2: f32 = v * v;
    return v2 * v2 * v2;
}

fn pigment(tint: f32) -> vec3f {
    var dye: vec3f = vec3f(0.5) + 0.5 * cos(TAU * (vec3f(hue + tint) + vec3f(0.0, 0.67, 0.33)));
    return dye * dye + vec3f(0.016, 0.008, 0.028);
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

// Clip the ray to the finite cylinder, then resolve its rounded caps.
fn spineHit(rayDir: vec3f, a: vec3f, b: vec3f, radius: f32) -> vec4f {
    var path: vec3f = b - a;
    var axial: f32 = dot(rayDir, path);
    var screen: vec3f = path - rayDir * axial;
    var screen2: f32 = dot(screen, screen);
    var u: f32 = -dot(screen, a) / max(0.0000001, screen2);
    var centre: vec3f = a + path * clamp(u, 0.0, 1.0);
    var miss: vec3f = cross(centre, rayDir);
    var emptyHit: vec4f = vec4f(0.0, 0.0, 0.0, 99.0);
    if (dot(miss, miss) >= radius * radius) { return emptyHit; }

    var end: f32 = 0.0;
    if (screen2 > 0.0000001) {
        var path2: f32 = dot(path, path);
        var foot: vec3f = a + path * u;
        var offset: vec3f = rayDir * dot(rayDir, foot) - foot;
        var halfChord: f32 = sqrt(max(0.0, radius * radius - dot(offset, offset)) * path2 / screen2);
        var joint: f32 = u - halfChord * axial / path2;
        if (joint >= 0.0 && joint <= 1.0) {
            var z: f32 = dot(rayDir, foot) - halfChord;
            return vec4f((z * rayDir - a - joint * path) / radius, z);
        }
        end = step(1.0, joint);
    } else if (axial < 0.0) {
        end = 1.0;
    }
    centre = a + end * path;
    var depth: f32 = dot(centre, rayDir);
    var offset: vec3f = depth * rayDir - centre;
    var h: f32 = radius * radius - dot(offset, offset);
    if (h <= 0.0) { return emptyHit; }
    var z: f32 = sqrt(h);
    return vec4f((offset - rayDir * z) / radius, depth - z);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    var x: f32 = abs(p.x) + 0.16 * sin(4.0 * p.y - 3.0 * t);
    var wave: f32 = cell(2.3 * x - 0.17 * cos(6.0 * x - 4.0 * p.y + 3.0 * t) + t / TAU);
    col = pigment(0.68) * (0.056 + 0.45 * bell(2.9 * (x - 0.87))) * (0.49 + 0.88 * bell(13.0 * wave));
    // The far vault refracts the central light through successive layers of vapour.
    var radial: f32 = length(p);
    var bearing: f32 = atan2(p.y, p.x + 0.000001);
    var spiralFlow: f32 = 0.43 * radial + t + 0.238 * sin(3.0 * bearing - 2.0 * t);
    var sootUV: vec2f = 3.7 * (cos(spiralFlow) * p + sin(spiralFlow) * vec2f(-p.y, p.x));
    var soot: f32 = relief(sootUV);
    var patina: f32 = relief(4.86 * sootUV + vec2f(1.29 * soot));
    var fume: f32 = bell(13.5 * (soot + 0.26 * patina - 0.71));
    var beam: f32 = ridge(cos(7.0 * bearing - 3.0 * t + 2.3 * soot + 0.71 * patina));
    var bronze: vec3f = mix(pigment(0.688), vec3f(1.0, 0.95, 0.66), 0.18);
    var indigo: vec3f = mix(pigment(0.123), vec3f(0.86, 0.91, 1.0), 0.083);
    var descent: f32 = bell(1.79 * (radial - 1.123));
    var vault: vec3f = indigo * (0.073 + 0.312 * soot + 0.293 * fume * patina);
    vault += bronze * (0.17 * fume + 0.21 * beam) * (soot + patina * 0.39);
    col = (0.74 + 0.61 * patina) * col + vault * descent;
    // Opposite phases turn the two spines through the same opening.
    var rd: vec3f = normalize(vec3f(p,3.12));
    var key: vec3f = normalize(vec3f(-0.48+0.44*cos(2.0*t),0.75,-0.42));
    var nearT: f32 = 90.0;
    for (var j: i32 = 0; j < 2; j++) {
        var side: f32 = 1.0-2.0*f32(j);
        var cycle: f32 = 3.0*t+side*0.73;
        var neck: vec3f = vec3f(0.0,-1.42,3.27);
        var last: vec3f = neck;
        var tint: f32 = 0.053*side;
        for (var k: i32 = 0; k < 16; k++) {
            var f: f32 = f32(k+1)/16.0;
            var a: f32 = 12.1*f-4.0*t;
            var spread: f32 = smoothstep(0.53,0.94,f);
            var lateral: f32 = mix(0.347*sin(a),0.61+(0.206+mid*0.156)*sin(cycle+2.7*f),spread);
            var deep: f32 = mix(0.46*cos(a),0.59*cos(2.0*t+0.91*f),spread);
            last = neck;
            neck = vec3f(side*lateral+0.16*sin(6.0*f+t),-1.42+1.86*f+0.097*f*sin(cycle),3.23+side*deep);
            var girth: f32 = 0.059+f*0.068+0.024*bass;
            var h: vec4f = spineHit(rd,last,neck,girth);
            if (h.w<nearT) {
                nearT = h.w;
                var hit: vec3f = rd*h.w;
                var longitude: f32 = atan2(h.x,h.z+0.00001);
                var tileY: f32 = hit.y*17.0+0.18*cos(8.0*longitude);
                var scales: f32 = bell(13.0*(abs(cell(tileY))+0.54*abs(cell(6.0*longitude/TAU))-0.411));
                var charge: f32 = ridge(cos(hit.y*12.1-5.0*t+side));
                var jade: vec3f = pigment(tint+0.051*sin(longitude))*0.46+bronze*scales*0.79;
                col = glazeSurface(jade,h.xyz,rd,key,charge)*0.69+indigo*charge*(0.24+treble);
            }
        }
        var rise: vec3f = normalize(vec3f(0.31*cos(cycle),1.0,-0.31));
        var widthAxis: vec3f = normalize(cross(rise,vec3f(0.53*sin(cycle)+0.42*side,0.0,1.0)));
        var face: vec3f = cross(rise,widthAxis);
        var radii: vec3f = vec3f(0.357,0.263+0.064*bass+0.038*cos(4.0*t),0.136);
        var hood: vec4f = ovalHit(rd,neck,rise,widthAxis,radii);
        if (hood.w<nearT) {
            nearT = hood.w;
            var n: vec3f = ovalNormal(hood.xyz,rise,widthAxis,radii);
            var ribs: f32 = ridge(cos(45.0*hood.x+8.0*abs(hood.y)));
            var lace: f32 = bell(22.0*(abs(hood.y)+0.39*abs(hood.x)-0.74));
            var skin: vec3f = pigment(tint)*(0.33+0.25*ribs)+bronze*(0.21+0.87*lace);
            col = glazeSurface(skin,n,rd,key,ribs);
            col += indigo*bell(91.0*(abs(hood.y)-0.676))*treble;
        }
        var skull: vec3f = neck+rise*0.119+face*0.166;
        var size: vec3f = vec3f(0.198,0.161,0.212);
        var head: vec4f = ovalHit(rd,skull,rise,widthAxis,size);
        if (head.w<nearT) {
            nearT = head.w;
            var n: vec3f = ovalNormal(head.xyz,rise,widthAxis,size);
            var gem: f32 = ridge(cos(16.0*head.x+3.0*cos(9.0*head.y)));
            // Slender recesses in the scales catch light along one lip.
            var lateral: f32 = abs(head.y)-0.548;
            var furrow: f32 = head.x-0.193-0.46*lateral+0.62*lateral*lateral;
            var bevel: f32 = abs(furrow)+0.39*abs(lateral);
            var hollow: f32 = (1.0-smoothstep(0.066,0.164,bevel))*smoothstep(0.17,0.46,head.z);
            var slope: vec3f = rise*(1.0-0.28*abs(lateral))-widthAxis*sign(head.y)*(0.46-1.24*lateral);
            var facet: vec3f = normalize(n-0.62*hollow*clamp(furrow*19.0,-1.0,1.0)*slope);
            var ripple: f32 = ridge(cos(34.0*head.x-4.0*cos(9.0*head.y)));
            var scales: vec3f = pigment(tint-0.153)*(0.41+0.34*gem+0.17*ripple)+bronze*0.21*gem;
            col = glazeSurface(scales,facet,rd,key,gem)*(1.0-0.86*hollow);
            var incision: f32 = bell(44.0*(furrow+0.011))*bell(6.4*lateral);
            var iridescence: f32 = 0.26+0.51*ridge(cos(7.0*lateral-2.0*t+side));
            col += (pigment(tint+0.038)+vec3f(0.17))*incision*hollow*(0.67+iridescence+0.42*treble);
            var jaw: f32 = head.x + 0.39 - 0.17 * head.z + 0.19 * head.y * head.y;
            col *= 1.0 - 0.83 * bell(34.0 * jaw) * smoothstep(-0.36, 0.54, head.z);
            col += bronze * (0.36 + treble) * bell(46.0 * (jaw + 0.071));
            col += bronze * bell(42.0 * (bevel - 0.112)) * hollow * (0.29 + 0.38 * gem);
        }
    }
    // Carry linear light and coverage separately until the final resolve.
    col *= 0.86 + 0.26 * glow;
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(i))t.shaders[r]={...n}}t&&o&&(t.help=o);var v="vj/serpentBanner",d="vj",h="serpentBanner",u=t;export{u as default,v as effectId,h as effectName,o as help,d as namespace};
