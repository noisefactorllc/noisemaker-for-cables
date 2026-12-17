/* vj/squidChoir */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Squid Choir",func:"squidChoir",namespace:"vj",description:"Squid pulse above a coral reef. Bass spreads their fins and mids increase the sway of their arms.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.62,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba32f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjSquidChoir",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

squidChoir(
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
`},vjSquidChoir:{glsl:`#version 300 es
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

    // Refracted light and suspended motes pass behind the silhouette.
    float veil = p.x - 0.26 * p.y + 0.21 * sin(3.7 * p.y + 2.0 * t);
    float ray = 8.0 * veil + 1.1 * sin(4.5 * veil - t) - 2.0 * t;
    float shaft = ridge(cos(ray)) + 0.49 * ridge(cos(13.0 * veil + 1.76 * sin(4.5 * veil - t) - 3.0 * t + 0.6 * sin(17.0 * veil + t)));
    vec2 dust = p * 5.0 + vec2(0.34 * sin(2.0 * t + p.y), 8.0 * t / TAU);
    vec2 tile = floor(dust);
    vec2 grain = fract(vec2(tile.x, fract(tile.y * 0.125) * 8.0) * vec2(0.1977, 0.1643));
    grain += vec2(dot(grain, grain.yx + vec2(15.19)));
    float scatter = 18.0 * fract((grain.x + grain.y) * grain.y);
    vec2 mote = fract(dust) - vec2(0.5) - 0.26 * sin(vec2(scatter, 2.3 * scatter));
    float sparks = (1.0 - smoothstep(0.08, 0.237, length(mote))) * bell(length(mote) * (17.0 + 10.0 * sin(scatter))) * ridge(cos(4.0 * scatter - 2.0 * t));
    col = pigment(0.935) * (0.14 + 0.14 * shaft) * bell(1.6 * (p.y - 0.76));
    col += pigment(0.138) * (0.16 * bell(1.57 * length(p)) + (0.34 + 0.37 * treble) * sparks);

    // Sun shafts spread from a moving lens on the surface of the water.
    vec2 driftUV = p + vec2(0.21 * sin(t), -0.073 * cos(2.0 * t));
    float depthUV = max(0.15, 1.47 - p.y);
    float beamUV = (p.x + 1.13 + 0.28 * cos(t)) / depthUV;
    float mist = relief(3.7 * driftUV + 0.47 * vec2(cos(t), sin(t)));
    float shaftField = relief(vec2(6.3 * beamUV, 9.87 + 0.89 * sin(t)));
    float lensLight = smoothstep(0.472, 0.97, shaftField + 0.25 * mist) * bell(0.63 * beamUV);
    vec2 surface = vec2(4.1 * beamUV + 0.46 * cos(t), 7.24 / depthUV + 0.57 * sin(2.0 * t));
    float caustics = relief(surface + vec2(mist, shaftField));
    float laceLight = bell(16.4 * (caustics - 0.528));
    vec3 sunlight = mix(pigment(0.867), vec3(0.89, 0.95, 1.0), 0.233);
    col += sunlight * (0.09 + 1.07 * lensLight + 0.4 * mist) * bell(1.23 * depthUV);
    col += sunlight * (0.26 + 1.42 * lensLight) * laceLight * smoothstep(0.31, 1.16, p.y);
    col += pigment(0.935) * (0.26 + lensLight) * bell((mist - 0.58) * 9.2) * bell(1.8 * p.y);

    // Build a reef of standing corals with a staggered shoal moving between them.
    vec3 rd = normalize(vec3(p,2.83));
    vec3 key = normalize(vec3(-0.48+0.31*sin(t),0.89,-0.38));
    float nearest = 90.0;
    for (int j = 0; j < 3; j++) {
        float layer = float(j);
        float z = 2.18+layer*1.35;
        float offset = 0.19*sin(t)+0.16*layer;
        // Leaning tips can cross a cell edge. Compare depths even where
        // adjacent stems overlap, including the oblique rays near the edges.
        float nearestId = floor((p.x*z/2.83-offset)*5.13+0.5);
        float reach = 0.247 + 0.145 * abs(rd.x / rd.z);
        int count = int(floor(reach * 5.13 + 0.5));
        for (int k = -count; k <= count; k++) {
            float id = nearestId + float(k);
            float seed = grit(vec2(id,7.3*layer));
            vec3 axis = normalize(vec3(0.09*sin(t*2.0+id),1.0,0.038));
            vec3 foot = vec3(id/5.13+offset+0.072*(seed-0.5),-1.11*z/2.83,z);
            vec3 tip = foot+axis*(0.085+0.51*seed*seed+0.28*layer);
            vec4 coral = spineHit(rd,foot,tip,0.058+seed*0.033);
            if (coral.w<nearest) {
                nearest = coral.w;
                float ridgeLine = cos(61.0*dot(rd*nearest-foot,axis)+0.83*coral.x);
                float openTop = max(0.0,dot(axis,coral.xyz));
                vec3 skin = pigment(0.852+0.04*seed)*(0.275+0.171*ridgeLine);
                col = glazeSurface(skin,coral.xyz,rd,key,seed)*(1.0-0.83*openTop);
                col += sunlight*bell(17.0*(openTop-0.56))*(0.62+treble);
                col *= 0.29+0.33*seed;
            }
        }
    }
    for (int j = 0; j < 2; j++) {
        float layer = float(j);
        float z = 2.56+1.66*layer;
        float drift = 0.43*sin(t+layer);
        float stepX = 1.06-0.27*layer;
        float across = p.x * z / 2.83 - drift;
        float nearestId = floor(across / stepX + 0.5);
        float span = 0.65 + 0.81 * abs(rd.x / rd.z);
        int neighbours = int(floor(span / stepX + 0.5));
        for (int neighbour = -neighbours; neighbour <= neighbours; neighbour++) {
            float id = nearestId + float(neighbour);
            if (abs(across - id * stepX) > span) { continue; }
            float beat = 4.0*t+id*2.14+1.6*layer;
            float kick = pulse(beat);
            float spin = t+0.65*id;
            vec3 pos = vec3(id*stepX+drift,0.16+0.39*sin(2.0*t+id)+0.118*kick,z+0.137*cos(spin));
            vec3 rayGap = cross(pos, rd);
            if (dot(rayGap, rayGap) > 0.95) { continue; }
            vec3 axis = normalize(vec3(0.29*cos(spin),1.0,0.423*sin(spin*2.0)));
            vec3 finAxis = normalize(cross(axis,vec3(sin(spin)*0.67,0.0,1.0)));
            vec3 muzzle = cross(axis,finAxis);
            float tint = 0.094+0.092*cos(id);
            vec3 radii = vec3(0.303+0.062*kick,0.177-0.039*kick+0.036*bass,0.161);
            vec4 mantle = ovalHit(rd,pos,axis,finAxis,radii);
            float fog = 1.0-0.63*layer;
            if (mantle.w<nearest) {
                nearest = mantle.w;
                vec3 n = ovalNormal(mantle.xyz,axis,finAxis,radii);
                float meridian = atan(mantle.y,mantle.z+0.00001);
                float patches = relief(mantle.xy*7.8+vec2(1.71*mantle.z));
                float fleck = smoothstep(0.63,0.81,patches);
                float line = ridge(cos(11.0*meridian+1.63*sin(mantle.x*4.0-beat)));
                vec3 skin = pigment(tint)*(0.23+0.63*line+0.33*patches);
                skin += pigment(-0.071)*(0.36+0.79*fleck)*pulse(19.0*mantle.x-beat);
                // A chevron of photophores sits under the translucent mantle.
                float lateral = abs(mantle.y)-0.43;
                float fold = mantle.x+0.51-0.28*lateral-0.28*lateral*lateral;
                float socket = abs(fold)+0.31*abs(lateral);
                float inset = (1.0-smoothstep(0.053,0.139,socket))*smoothstep(0.18,0.41,mantle.z);
                vec3 slope = axis-finAxis*sign(mantle.y)*(0.28+0.56*lateral);
                vec3 facet = normalize(n-0.56*slope*inset*clamp(fold*22.0,-1.0,1.0));
                float strand = bell(48.0*(fold-0.013))*bell(5.1*lateral);
                float twinkle = pulse(9.0*meridian-beat);
                float pearls = bell(4.8*sin(28.0*lateral))*bell(33.0*(fold+0.053));
                vec3 gleam = (sunlight+vec3(0.21))*(strand+0.49*pearls)*(0.56+0.71*twinkle+0.27*treble);
                vec3 coat = glazeSurface(skin,facet,rd,key,patches)+sunlight*fleck*(0.73+treble);
                col = fog*(coat*(1.0-0.83*inset)+gleam*inset);
            }
            for (int k = 0; k < 2; k++) {
                float side = float(k)*2.0-1.0;
                vec3 sail = normalize(axis+side*(0.34+0.34*kick)*finAxis);
                vec3 edge = cross(muzzle,sail);
                vec3 gill = pos+side*0.162*finAxis+0.124*axis;
                vec3 size = vec3(0.183,0.054+0.036*bass,0.044);
                vec4 wing = ovalHit(rd,gill,sail,edge,size);
                if (wing.w<nearest) {
                    nearest = wing.w;
                    vec3 n = ovalNormal(wing.xyz,sail,edge,size);
                    float ribs = ridge(cos(23.0*wing.x-beat));
                    col = glazeSurface(pigment(0.216)*(0.21+ribs),n,rd,key,ribs)*fog;
                }
            }
            // Only rays near the trailing cone need the articulated arms.
            vec3 hub = pos - axis * 0.48;
            vec3 delta = cross(hub, rd);
            if (dot(delta, delta) < 0.48) {
                for (int k = 0; k < 6; k++) {
                    float strand = TAU*float(k)/6.0+spin;
                    vec3 radial = finAxis*cos(strand)+muzzle*sin(strand);
                    vec3 end = pos-0.186*axis+0.084*radial;
                    // Bound the swept strand around the projected axis.
                    vec3 perpendicular = cross(rd, axis);
                    float gap = dot(perpendicular, end);
                    if (gap * gap > 0.069 * dot(perpendicular, perpendicular)) { continue; }
                    for (int m = 0; m < 5; m++) {
                        float f = float(m+1)*0.2;
                        vec3 start = end;
                        end = pos-axis*(0.18+0.615*f)+radial*(0.092+0.079*f*sin(4.1*f-beat+strand));
                        end += finAxis*(0.097+0.055*mid)*f*sin(4.93*f-beat+0.81*sin(strand)+1.31*layer);
                        vec4 arm = spineHit(rd,start,end,0.021-0.012*f);
                        if (arm.w<nearest) {
                            nearest = arm.w;
                            float distanceAlong = dot(rd * arm.w - start, end - start) / dot(end - start, end - start);
                            float lengthwise = f - 0.2 * (1.0 - clamp(distanceAlong, 0.0, 1.0));
                            float glint = ridge(cos(lengthwise * 5.3 - beat + strand));
                            vec3 armSkin = pigment(tint + 0.036 * float(k)) * (0.33 + 0.33 * glint);
                            col = fog * (glazeSurface(armSkin, arm.xyz, rd, key, glint) + sunlight * glint * (0.38 + treble));
                            col *= smoothstep(-0.037, 0.31, lengthwise);
                        }
                    }
                }
            }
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

    // Refracted light and suspended motes pass behind the silhouette.
    var veil: f32 = p.x - 0.26 * p.y + 0.21 * sin(3.7 * p.y + 2.0 * t);
    var ray: f32 = 8.0 * veil + 1.1 * sin(4.5 * veil - t) - 2.0 * t;
    var shaft: f32 = ridge(cos(ray)) + 0.49 * ridge(cos(13.0 * veil + 1.76 * sin(4.5 * veil - t) - 3.0 * t + 0.6 * sin(17.0 * veil + t)));
    var dust: vec2f = p * 5.0 + vec2f(0.34 * sin(2.0 * t + p.y), 8.0 * t / TAU);
    var tile: vec2f = floor(dust);
    var grain: vec2f = fract(vec2f(tile.x, fract(tile.y * 0.125) * 8.0) * vec2f(0.1977, 0.1643));
    grain += vec2f(dot(grain, grain.yx + vec2f(15.19)));
    var scatter: f32 = 18.0 * fract((grain.x + grain.y) * grain.y);
    var mote: vec2f = fract(dust) - vec2f(0.5) - 0.26 * sin(vec2f(scatter, 2.3 * scatter));
    var sparks: f32 = (1.0 - smoothstep(0.08, 0.237, length(mote))) * bell(length(mote) * (17.0 + 10.0 * sin(scatter))) * ridge(cos(4.0 * scatter - 2.0 * t));
    col = pigment(0.935) * (0.14 + 0.14 * shaft) * bell(1.6 * (p.y - 0.76));
    col += pigment(0.138) * (0.16 * bell(1.57 * length(p)) + (0.34 + 0.37 * treble) * sparks);

    // Sun shafts spread from a moving lens on the surface of the water.
    var driftUV: vec2f = p + vec2f(0.21 * sin(t), -0.073 * cos(2.0 * t));
    var depthUV: f32 = max(0.15, 1.47 - p.y);
    var beamUV: f32 = (p.x + 1.13 + 0.28 * cos(t)) / depthUV;
    var mist: f32 = relief(3.7 * driftUV + 0.47 * vec2f(cos(t), sin(t)));
    var shaftField: f32 = relief(vec2f(6.3 * beamUV, 9.87 + 0.89 * sin(t)));
    var lensLight: f32 = smoothstep(0.472, 0.97, shaftField + 0.25 * mist) * bell(0.63 * beamUV);
    var surface: vec2f = vec2f(4.1 * beamUV + 0.46 * cos(t), 7.24 / depthUV + 0.57 * sin(2.0 * t));
    var caustics: f32 = relief(surface + vec2f(mist, shaftField));
    var laceLight: f32 = bell(16.4 * (caustics - 0.528));
    var sunlight: vec3f = mix(pigment(0.867), vec3f(0.89, 0.95, 1.0), 0.233);
    col += sunlight * (0.09 + 1.07 * lensLight + 0.4 * mist) * bell(1.23 * depthUV);
    col += sunlight * (0.26 + 1.42 * lensLight) * laceLight * smoothstep(0.31, 1.16, p.y);
    col += pigment(0.935) * (0.26 + lensLight) * bell((mist - 0.58) * 9.2) * bell(1.8 * p.y);

    // Build a reef of standing corals with a staggered shoal moving between them.
    var rd: vec3f = normalize(vec3f(p,2.83));
    var key: vec3f = normalize(vec3f(-0.48+0.31*sin(t),0.89,-0.38));
    var nearest: f32 = 90.0;
    for (var j: i32 = 0; j < 3; j++) {
        var layer: f32 = f32(j);
        var z: f32 = 2.18+layer*1.35;
        var offset: f32 = 0.19*sin(t)+0.16*layer;
        // Leaning tips can cross a cell edge. Compare depths even where
        // adjacent stems overlap, including the oblique rays near the edges.
        var nearestId: f32 = floor((p.x*z/2.83-offset)*5.13+0.5);
        var reach: f32 = 0.247 + 0.145 * abs(rd.x / rd.z);
        var count: i32 = i32(floor(reach * 5.13 + 0.5));
        for (var k: i32 = -count; k <= count; k++) {
            var id: f32 = nearestId + f32(k);
            var seed: f32 = grit(vec2f(id,7.3*layer));
            var axis: vec3f = normalize(vec3f(0.09*sin(t*2.0+id),1.0,0.038));
            var foot: vec3f = vec3f(id/5.13+offset+0.072*(seed-0.5),-1.11*z/2.83,z);
            var tip: vec3f = foot+axis*(0.085+0.51*seed*seed+0.28*layer);
            var coral: vec4f = spineHit(rd,foot,tip,0.058+seed*0.033);
            if (coral.w<nearest) {
                nearest = coral.w;
                var ridgeLine: f32 = cos(61.0*dot(rd*nearest-foot,axis)+0.83*coral.x);
                var openTop: f32 = max(0.0,dot(axis,coral.xyz));
                var skin: vec3f = pigment(0.852+0.04*seed)*(0.275+0.171*ridgeLine);
                col = glazeSurface(skin,coral.xyz,rd,key,seed)*(1.0-0.83*openTop);
                col += sunlight*bell(17.0*(openTop-0.56))*(0.62+treble);
                col *= 0.29+0.33*seed;
            }
        }
    }
    for (var j: i32 = 0; j < 2; j++) {
        var layer: f32 = f32(j);
        var z: f32 = 2.56+1.66*layer;
        var drift: f32 = 0.43*sin(t+layer);
        var stepX: f32 = 1.06-0.27*layer;
        var across: f32 = p.x * z / 2.83 - drift;
        var nearestId: f32 = floor(across / stepX + 0.5);
        var span: f32 = 0.65 + 0.81 * abs(rd.x / rd.z);
        var neighbours: i32 = i32(floor(span / stepX + 0.5));
        for (var neighbour: i32 = -neighbours; neighbour <= neighbours; neighbour++) {
            var id: f32 = nearestId + f32(neighbour);
            if (abs(across - id * stepX) > span) { continue; }
            var beat: f32 = 4.0*t+id*2.14+1.6*layer;
            var kick: f32 = pulse(beat);
            var spin: f32 = t+0.65*id;
            var pos: vec3f = vec3f(id*stepX+drift,0.16+0.39*sin(2.0*t+id)+0.118*kick,z+0.137*cos(spin));
            var rayGap: vec3f = cross(pos, rd);
            if (dot(rayGap, rayGap) > 0.95) { continue; }
            var axis: vec3f = normalize(vec3f(0.29*cos(spin),1.0,0.423*sin(spin*2.0)));
            var finAxis: vec3f = normalize(cross(axis,vec3f(sin(spin)*0.67,0.0,1.0)));
            var muzzle: vec3f = cross(axis,finAxis);
            var tint: f32 = 0.094+0.092*cos(id);
            var radii: vec3f = vec3f(0.303+0.062*kick,0.177-0.039*kick+0.036*bass,0.161);
            var mantle: vec4f = ovalHit(rd,pos,axis,finAxis,radii);
            var fog: f32 = 1.0-0.63*layer;
            if (mantle.w<nearest) {
                nearest = mantle.w;
                var n: vec3f = ovalNormal(mantle.xyz,axis,finAxis,radii);
                var meridian: f32 = atan2(mantle.y,mantle.z+0.00001);
                var patches: f32 = relief(mantle.xy*7.8+vec2f(1.71*mantle.z));
                var fleck: f32 = smoothstep(0.63,0.81,patches);
                var line: f32 = ridge(cos(11.0*meridian+1.63*sin(mantle.x*4.0-beat)));
                var skin: vec3f = pigment(tint)*(0.23+0.63*line+0.33*patches);
                skin += pigment(-0.071)*(0.36+0.79*fleck)*pulse(19.0*mantle.x-beat);
                // A chevron of photophores sits under the translucent mantle.
                var lateral: f32 = abs(mantle.y)-0.43;
                var fold: f32 = mantle.x+0.51-0.28*lateral-0.28*lateral*lateral;
                var socket: f32 = abs(fold)+0.31*abs(lateral);
                var inset: f32 = (1.0-smoothstep(0.053,0.139,socket))*smoothstep(0.18,0.41,mantle.z);
                var slope: vec3f = axis-finAxis*sign(mantle.y)*(0.28+0.56*lateral);
                var facet: vec3f = normalize(n-0.56*slope*inset*clamp(fold*22.0,-1.0,1.0));
                var strand: f32 = bell(48.0*(fold-0.013))*bell(5.1*lateral);
                var twinkle: f32 = pulse(9.0*meridian-beat);
                var pearls: f32 = bell(4.8*sin(28.0*lateral))*bell(33.0*(fold+0.053));
                var gleam: vec3f = (sunlight+vec3f(0.21))*(strand+0.49*pearls)*(0.56+0.71*twinkle+0.27*treble);
                var coat: vec3f = glazeSurface(skin,facet,rd,key,patches)+sunlight*fleck*(0.73+treble);
                col = fog*(coat*(1.0-0.83*inset)+gleam*inset);
            }
            for (var k: i32 = 0; k < 2; k++) {
                var side: f32 = f32(k)*2.0-1.0;
                var sail: vec3f = normalize(axis+side*(0.34+0.34*kick)*finAxis);
                var edge: vec3f = cross(muzzle,sail);
                var gill: vec3f = pos+side*0.162*finAxis+0.124*axis;
                var size: vec3f = vec3f(0.183,0.054+0.036*bass,0.044);
                var wing: vec4f = ovalHit(rd,gill,sail,edge,size);
                if (wing.w<nearest) {
                    nearest = wing.w;
                    var n: vec3f = ovalNormal(wing.xyz,sail,edge,size);
                    var ribs: f32 = ridge(cos(23.0*wing.x-beat));
                    col = glazeSurface(pigment(0.216)*(0.21+ribs),n,rd,key,ribs)*fog;
                }
            }
            // Only rays near the trailing cone need the articulated arms.
            var hub: vec3f = pos - axis * 0.48;
            var delta: vec3f = cross(hub, rd);
            if (dot(delta, delta) < 0.48) {
                for (var k: i32 = 0; k < 6; k++) {
                    var strand: f32 = TAU*f32(k)/6.0+spin;
                    var radial: vec3f = finAxis*cos(strand)+muzzle*sin(strand);
                    var end: vec3f = pos-0.186*axis+0.084*radial;
                    // Bound the swept strand around the projected axis.
                    var perpendicular: vec3f = cross(rd, axis);
                    var gap: f32 = dot(perpendicular, end);
                    if (gap * gap > 0.069 * dot(perpendicular, perpendicular)) { continue; }
                    for (var m: i32 = 0; m < 5; m++) {
                        var f: f32 = f32(m+1)*0.2;
                        var start: vec3f = end;
                        end = pos-axis*(0.18+0.615*f)+radial*(0.092+0.079*f*sin(4.1*f-beat+strand));
                        end += finAxis*(0.097+0.055*mid)*f*sin(4.93*f-beat+0.81*sin(strand)+1.31*layer);
                        var arm: vec4f = spineHit(rd,start,end,0.021-0.012*f);
                        if (arm.w<nearest) {
                            nearest = arm.w;
                            var distanceAlong: f32 = dot(rd * arm.w - start, end - start) / dot(end - start, end - start);
                            var lengthwise: f32 = f - 0.2 * (1.0 - clamp(distanceAlong, 0.0, 1.0));
                            var glint: f32 = ridge(cos(lengthwise * 5.3 - beat + strand));
                            var armSkin: vec3f = pigment(tint + 0.036 * f32(k)) * (0.33 + 0.33 * glint);
                            col = fog * (glazeSurface(armSkin, arm.xyz, rd, key, glint) + sunlight * glint * (0.38 + treble));
                            col *= smoothstep(-0.037, 0.31, lengthwise);
                        }
                    }
                }
            }
        }
    }
    // Carry linear light and coverage separately until the final resolve.
    col *= 0.86 + 0.26 * glow;
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&o&&(t.help=o);var v="vj/squidChoir",d="vj",p="squidChoir",u=t;export{u as default,v as effectId,p as effectName,o as help,d as namespace};
