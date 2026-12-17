/* vj/drownedFresco */
var a=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new a({name:"Drowned Fresco",func:"drownedFresco",namespace:"vj",description:"Ripples bend a compass rose and a map of islands set in glazed tile. Bass expands the islands and mids deepen the ripples.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.358,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjDrownedFresco",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

drownedFresco(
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
`},vjDrownedFresco:{glsl:`#version 300 es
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

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // Surface ripples refract the submerged tilework at different depths.
    float yaw = 0.37 * sin(t);
    float pitch = 0.32 + 0.17 * cos(2.0 * t);
    vec2 eye = vec2(0.37 * sin(t),0.29 * cos(2.0 * t));
    vec2 water = p;
    float wave = 0.141 + 0.064 * mid;
    for (int i = 0; i < 5; i++) {
        float f = float(i) + 1.0;
        float clock = 2.0 * t + 0.623 * f;
        vec2 origin = vec2(0.42 * cos(clock), 0.297 * sin(clock + t));
        float lens = sin((3.4 + f * 2.1) * length(water - origin) - 3.0 * t);
        water += wave * vec2(cos(2.3 * f * water.y + clock), lens);
        wave *= 0.61;
    }
    vec2 tide = water - p;
    vec2 sight = p + 0.47 * tide;
    float depth = 1.0 / max(0.57,1.0 + 0.427 * (sight.x * yaw - sight.y * pitch));
    vec2 q = eye + sight * depth * (1.16 + 0.14 * cos(2.0 * t)) / vec2(cos(yaw),cos(pitch));
    float cliff = sin(3.46 * q.x + 0.76 * sin(4.0 * q.y)) + 0.83 * cos(5.4 * q.y + 1.48 * cos(2.99 * q.x));
    float reef = 0.29 * cos(9.0 * q.x + 7.0 * q.y) + 0.11 * sin(24.0 * q.y - 4.1 * q.x);
    float coast = cliff + reef + 0.294 * bass - 0.36;
    float foam = pulse(4.66 * coast + 4.0 * t);
    float sand = smoothstep(-0.03, 0.006, coast);
    float shelf = smoothstep(-0.69, 0.08, coast);
    vec3 sea = mix(pigment(0.236) * 0.31, pigment(0.116) * 0.811, shelf);
    float strata = pulse(8.1 * coast + 0.45 * cos(12.0 * q.x));
    vec3 earth = pigment(-0.261 + 0.047 * strata) * (0.41 + 0.29 * strata);
    earth += vec3(0.32, 0.23, 0.126) * (0.61 + reef);
    col = mix(sea, earth, sand);
    vec2 tile = q * vec2(8.67,9.26);
    vec2 laid = tile + vec2(0.36 * floor(tile.y), 0.0);
    vec2 gap = abs(fract(laid) - vec2(0.5));
    float mortar = smoothstep(0.419, 0.495, max(gap.x, gap.y));
    float fleck = fract(dot(floor(laid), vec2(0.428, 0.318)));
    col *= 0.72 + 0.39 * fleck - 0.28 * mortar;
    // A broken compass mosaic sits below the moving caustics.
    vec2 plate = q * 0.893;
    float bearing = angleOf(plate);
    float radial = length(plate);
    float mark = abs(cell(8.0 * bearing / TAU));
    float cardinal = pulse(4.0 * bearing);
    float spoke = radial * (0.86 + 3.84 * mark) - 0.386 - 0.177 * cardinal;
    float rim = abs(radial - 0.741) - 0.081;
    float etch = abs(cell(64.0 * bearing / TAU)) * 0.063;
    float carve = max(etch - 0.006, abs(radial - 0.741) - 0.046);
    float cracks = sin(11.9 * plate.x + 1.47 * cos(18.1 * plate.y)) + 0.72 * cos(14.2 * plate.y + 2.4 * plate.x);
    float chip = smoothstep(-1.3, -1.08, cracks + 0.096 * fleck);
    float cover = chip * (1.0 - smoothstep(0.819, 0.832, radial));
    float facets = smoothstep(-0.018, 0.018, sin(8.0 * bearing));
    vec3 copper = pigment(-0.266) * (0.49 + 0.26 * facets + 0.18 * fleck);
    vec3 tileLight = pigment(0.194) * (0.18 + 0.29 * fleck);
    vec3 compass = mix(copper, tileLight, smoothstep(-0.006, 0.006, min(rim, spoke)));
    compass *= 1.0 - 0.44 * mortar;
    compass += neon(rim, 0.004, -0.249) * 0.39;
    compass += neon(spoke, 0.004, -0.247) * 0.44;
    compass += neon(carve, 0.003, 0.192) * 0.33;
    compass += neon(radial - 0.143, 0.008, -0.216) * 0.42;
    vec3 key = normalize(vec3(-0.36 + yaw,0.52,0.67));
    float high = sqrt(max(0.0,1.0 - 148.0 * (radial - 0.741) * (radial - 0.741)));
    vec2 arm = vec2(cos(bearing),sin(bearing));
    vec3 rimN = normalize(vec3(arm * (radial - 0.741) * 12.1,high + 0.001));
    vec3 spokeN = normalize(vec3(vec2(-arm.y,arm.x) * (facets - 0.5) * 1.77,0.79));
    vec3 normal = mix(spokeN,rimN,smoothstep(0.623,0.669,radial));
    float glimmer = ridge(dot(normal,key));
    compass *= 0.49 + 0.42 * max(0.0,dot(normal,key)) + 0.38 * high;
    compass += (pigment(-0.197) + vec3(0.26)) * glimmer * glimmer * (0.66 + 0.79 * fleck);
    vec2 st = plate / 0.143;
    float gemZ = sqrt(max(0.0,1.0 - dot(st,st)));
    float specular = ridge(dot(vec3(st,gemZ),key));
    vec3 gem = pigment(0.14 - 0.16 * gemZ) * (0.12 + 0.74 * gemZ) + vec3(2.69 * specular * specular);
    compass = mix(gem,compass,smoothstep(0.139,0.146,radial));
    col *= 1.0 - 0.71 * bell(17.0 * (length(plate - vec2(0.036,-0.09)) - 0.79)) * chip;
    col = mix(col,compass,cover);
    vec2 corner = fract(laid) - vec2(0.5);
    vec2 lip = vec2(smoothstep(0.28,0.45,gap.x),smoothstep(0.28,0.45,gap.y)) * sign(corner);
    vec3 ceramic = normalize(vec3(lip + vec2(yaw,-pitch),1.0));
    float mirror = ridge(dot(key,ceramic));
    col += vec3(0.44,0.51,0.62) * mirror * mirror * (1.0 - mortar) * (0.23 + fleck);
    col += pigment(0.122) * 0.22 * bell(cracks * 17.0) * shelf;
    float current = sin(6.72 * water.x + 2.0 * t) + cos(7.71 * water.y - 3.0 * t) + 0.28 * sin(8.0 * water.x + 9.9 * water.y);
    float glint = bell(7.82 * current);
    float shaft = ridge(cos(6.7 * p.x + 1.6 * p.y + 0.51 * sin(p.y + 2.0 * t)));
    col += pigment(0.111) * (0.083 + 0.23 * shaft) * (1.0 - 0.66 * sand);
    col += neon(coast, 0.022, -0.182) * (0.16 + 0.33 * foam);
    col += vec3(0.44, 0.76, 0.82) * (0.26 + 0.41 * treble + 0.32 * shaft) * glint;
    col += pigment(0.136) * bell(12.0 * cell(coast * 0.77 + t / TAU)) * 0.267 * (1.0 - sand);

    // Flecks in the foreground drift at a different speed from the surface.
    for (int j = 0; j < 3; j++) {
        float depth = 1.0 + float(j);
        vec2 stream = p + 0.19 * vec2(sin(t + depth), cos(2.0 * t + depth));
        vec2 dustGrid = stream * (3.17 * depth);
        vec3 dustTile = vec3(floor(dustGrid), depth);
        vec3 seed = fract(dustTile * vec3(0.28, 0.51, 0.63) + vec3(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3(3.43, 5.91, 11.7)));
        vec2 dustFleck = fract(dustGrid) - vec2(0.21) - 0.58 * seed.xy;
        float size = 0.024 + 0.043 * seed.z;
        float blur = 0.43 * length(fwidth(dustGrid)) + 0.026 / depth;
        float distanceToFleck = length(dustFleck) / (size + blur);
        float dust = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        float hull = bell(6.8 * (distanceToFleck - 0.813));
        float internalGlint = bell(4.9 * length(dustFleck / (size + blur) - vec2(-0.31, 0.49)));
        dust *= 0.22 + 0.64 * hull + 1.28 * internalGlint;
        float twinkle = 0.29 + 0.71 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(0.142) + vec3(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * 1.12;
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

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // Surface ripples refract the submerged tilework at different depths.
    var yaw: f32 = 0.37 * sin(t);
    var pitch: f32 = 0.32 + 0.17 * cos(2.0 * t);
    var eye: vec2f = vec2f(0.37 * sin(t),0.29 * cos(2.0 * t));
    var water: vec2f = p;
    var wave: f32 = 0.141 + 0.064 * mid;
    for (var i: i32 = 0; i < 5; i++) {
        var f: f32 = f32(i) + 1.0;
        var clock: f32 = 2.0 * t + 0.623 * f;
        var origin: vec2f = vec2f(0.42 * cos(clock), 0.297 * sin(clock + t));
        var lens: f32 = sin((3.4 + f * 2.1) * length(water - origin) - 3.0 * t);
        water += wave * vec2f(cos(2.3 * f * water.y + clock), lens);
        wave *= 0.61;
    }
    var tide: vec2f = water - p;
    var sight: vec2f = p + 0.47 * tide;
    var depth: f32 = 1.0 / max(0.57,1.0 + 0.427 * (sight.x * yaw - sight.y * pitch));
    var q: vec2f = eye + sight * depth * (1.16 + 0.14 * cos(2.0 * t)) / vec2f(cos(yaw),cos(pitch));
    var cliff: f32 = sin(3.46 * q.x + 0.76 * sin(4.0 * q.y)) + 0.83 * cos(5.4 * q.y + 1.48 * cos(2.99 * q.x));
    var reef: f32 = 0.29 * cos(9.0 * q.x + 7.0 * q.y) + 0.11 * sin(24.0 * q.y - 4.1 * q.x);
    var coast: f32 = cliff + reef + 0.294 * bass - 0.36;
    var foam: f32 = pulse(4.66 * coast + 4.0 * t);
    var sand: f32 = smoothstep(-0.03, 0.006, coast);
    var shelf: f32 = smoothstep(-0.69, 0.08, coast);
    var sea: vec3f = mix(pigment(0.236) * 0.31, pigment(0.116) * 0.811, shelf);
    var strata: f32 = pulse(8.1 * coast + 0.45 * cos(12.0 * q.x));
    var earth: vec3f = pigment(-0.261 + 0.047 * strata) * (0.41 + 0.29 * strata);
    earth += vec3f(0.32, 0.23, 0.126) * (0.61 + reef);
    col = mix(sea, earth, sand);
    var tile: vec2f = q * vec2f(8.67,9.26);
    var laid: vec2f = tile + vec2f(0.36 * floor(tile.y), 0.0);
    var gap: vec2f = abs(fract(laid) - vec2f(0.5));
    var mortar: f32 = smoothstep(0.419, 0.495, max(gap.x, gap.y));
    var fleck: f32 = fract(dot(floor(laid), vec2f(0.428, 0.318)));
    col *= 0.72 + 0.39 * fleck - 0.28 * mortar;
    // A broken compass mosaic sits below the moving caustics.
    var plate: vec2f = q * 0.893;
    var bearing: f32 = angleOf(plate);
    var radial: f32 = length(plate);
    var mark: f32 = abs(cell(8.0 * bearing / TAU));
    var cardinal: f32 = pulse(4.0 * bearing);
    var spoke: f32 = radial * (0.86 + 3.84 * mark) - 0.386 - 0.177 * cardinal;
    var rim: f32 = abs(radial - 0.741) - 0.081;
    var etch: f32 = abs(cell(64.0 * bearing / TAU)) * 0.063;
    var carve: f32 = max(etch - 0.006, abs(radial - 0.741) - 0.046);
    var cracks: f32 = sin(11.9 * plate.x + 1.47 * cos(18.1 * plate.y)) + 0.72 * cos(14.2 * plate.y + 2.4 * plate.x);
    var chip: f32 = smoothstep(-1.3, -1.08, cracks + 0.096 * fleck);
    var cover: f32 = chip * (1.0 - smoothstep(0.819, 0.832, radial));
    var facets: f32 = smoothstep(-0.018, 0.018, sin(8.0 * bearing));
    var copper: vec3f = pigment(-0.266) * (0.49 + 0.26 * facets + 0.18 * fleck);
    var tileLight: vec3f = pigment(0.194) * (0.18 + 0.29 * fleck);
    var compass: vec3f = mix(copper, tileLight, smoothstep(-0.006, 0.006, min(rim, spoke)));
    compass *= 1.0 - 0.44 * mortar;
    compass += neon(rim, 0.004, -0.249) * 0.39;
    compass += neon(spoke, 0.004, -0.247) * 0.44;
    compass += neon(carve, 0.003, 0.192) * 0.33;
    compass += neon(radial - 0.143, 0.008, -0.216) * 0.42;
    var key: vec3f = normalize(vec3f(-0.36 + yaw,0.52,0.67));
    var high: f32 = sqrt(max(0.0,1.0 - 148.0 * (radial - 0.741) * (radial - 0.741)));
    var arm: vec2f = vec2f(cos(bearing),sin(bearing));
    var rimN: vec3f = normalize(vec3f(arm * (radial - 0.741) * 12.1,high + 0.001));
    var spokeN: vec3f = normalize(vec3f(vec2f(-arm.y,arm.x) * (facets - 0.5) * 1.77,0.79));
    var normal: vec3f = mix(spokeN,rimN,smoothstep(0.623,0.669,radial));
    var glimmer: f32 = ridge(dot(normal,key));
    compass *= 0.49 + 0.42 * max(0.0,dot(normal,key)) + 0.38 * high;
    compass += (pigment(-0.197) + vec3f(0.26)) * glimmer * glimmer * (0.66 + 0.79 * fleck);
    var st: vec2f = plate / 0.143;
    var gemZ: f32 = sqrt(max(0.0,1.0 - dot(st,st)));
    var specular: f32 = ridge(dot(vec3f(st,gemZ),key));
    var gem: vec3f = pigment(0.14 - 0.16 * gemZ) * (0.12 + 0.74 * gemZ) + vec3f(2.69 * specular * specular);
    compass = mix(gem,compass,smoothstep(0.139,0.146,radial));
    col *= 1.0 - 0.71 * bell(17.0 * (length(plate - vec2f(0.036,-0.09)) - 0.79)) * chip;
    col = mix(col,compass,cover);
    var corner: vec2f = fract(laid) - vec2f(0.5);
    var lip: vec2f = vec2f(smoothstep(0.28,0.45,gap.x),smoothstep(0.28,0.45,gap.y)) * sign(corner);
    var ceramic: vec3f = normalize(vec3f(lip + vec2f(yaw,-pitch),1.0));
    var mirror: f32 = ridge(dot(key,ceramic));
    col += vec3f(0.44,0.51,0.62) * mirror * mirror * (1.0 - mortar) * (0.23 + fleck);
    col += pigment(0.122) * 0.22 * bell(cracks * 17.0) * shelf;
    var current: f32 = sin(6.72 * water.x + 2.0 * t) + cos(7.71 * water.y - 3.0 * t) + 0.28 * sin(8.0 * water.x + 9.9 * water.y);
    var glint: f32 = bell(7.82 * current);
    var shaft: f32 = ridge(cos(6.7 * p.x + 1.6 * p.y + 0.51 * sin(p.y + 2.0 * t)));
    col += pigment(0.111) * (0.083 + 0.23 * shaft) * (1.0 - 0.66 * sand);
    col += neon(coast, 0.022, -0.182) * (0.16 + 0.33 * foam);
    col += vec3f(0.44, 0.76, 0.82) * (0.26 + 0.41 * treble + 0.32 * shaft) * glint;
    col += pigment(0.136) * bell(12.0 * cell(coast * 0.77 + t / TAU)) * 0.267 * (1.0 - sand);

    // Flecks in the foreground drift at a different speed from the surface.
    for (var j: i32 = 0; j < 3; j++) {
        var depth: f32 = 1.0 + f32(j);
        var stream: vec2f = p + 0.19 * vec2f(sin(t + depth), cos(2.0 * t + depth));
        var dustGrid: vec2f = stream * (3.17 * depth);
        var dustTile: vec3f = vec3f(floor(dustGrid), depth);
        var seed: vec3f = fract(dustTile * vec3f(0.28, 0.51, 0.63) + vec3f(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3f(3.43, 5.91, 11.7)));
        var dustFleck: vec2f = fract(dustGrid) - vec2f(0.21) - 0.58 * seed.xy;
        var size: f32 = 0.024 + 0.043 * seed.z;
        var blur: f32 = 0.43 * length(fwidth(dustGrid)) + 0.026 / depth;
        var distanceToFleck: f32 = length(dustFleck) / (size + blur);
        var dust: f32 = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        var hull: f32 = bell(6.8 * (distanceToFleck - 0.813));
        var internalGlint: f32 = bell(4.9 * length(dustFleck / (size + blur) - vec2f(-0.31, 0.49)));
        dust *= 0.22 + 0.64 * hull + 1.28 * internalGlint;
        var twinkle: f32 = 0.29 + 0.71 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(0.142) + vec3f(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * 1.12;
    }
    col *= 0.37 + 0.72 * bell(0.58 * length(p));

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(n&&Object.keys(i).length>0){n.shaders||(n.shaders={});for(let[r,t]of Object.entries(i))n.shaders[r]={...t}}n&&o&&(n.help=o);var v="vj/drownedFresco",m="vj",d="drownedFresco",p=n;export{p as default,v as effectId,d as effectName,o as help,m as namespace};
