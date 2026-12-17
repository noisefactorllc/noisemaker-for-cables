/* vj/frostVault */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Frost Vault",func:"frostVault",namespace:"vj",description:"Diamond crystals hang like stalactites. Bass drops each tip while the midrange sways between rows.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.595,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjFrostVault",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

frostVault(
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
`},vjFrostVault:{glsl:`#version 300 es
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

// Surface distance, inlay coordinate and material mask.
vec3 field(vec3 atPoint, float t) {
    // Offset the two beds of crystals so the tips slide past each other.
    float bank = smoothstep(-0.25, 0.25, atPoint.y);
    float z = atPoint.z + 0.48 * bank;
    float x = atPoint.x + 0.36 * bank + 0.12 * sin(TAU * z / 8.0);
    vec2 grid = abs(vec2(cell(1.39 * x), cell(z)));
    float depth = 0.758 + 0.164 * cos(3.41 * x + TAU * z / 4.0) - 0.238 * bass;
    float facet = max(grid.x, grid.y) + 0.48 * min(grid.x, grid.y);
    float cone = 1.54 * facet + depth - abs(atPoint.y);
    // Shorter split points between the large crystals break up the silhouettes.
    vec2 splinter = abs(grid - vec2(0.36, 0.45));
    float barb = 2.08 * max(splinter.x, splinter.y) + 0.44 * min(splinter.x, splinter.y);
    cone = min(cone, barb + 0.34 + depth - abs(atPoint.y));
    float wall = 1.7 - abs(atPoint.x) - 0.22 * abs(cell(z));
    float d = min(cone * 0.31, wall);
    // Opposing banks of side crystals reach toward the aurora.
    float stepZ = abs(cell(atPoint.z * 0.5));
    float rib = abs(atPoint.y + 0.33 * sin(TAU * atPoint.z / 4.0));
    float shelf = 1.059 + 2.11 * rib + 1.42 * stepZ - abs(atPoint.x);
    float shard = max(0.42 * shelf, max(rib - 0.163, stepZ - 0.167));
    d = min(d, shard * 0.68);
    float mark = grid.x - grid.y + 0.37 * atPoint.y;
    return vec3(d, mark, 1.0 - smoothstep(0.01, 0.165, cone));
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    vec2 sway = vec2((0.46 + 0.18 * mid) * sin(2.0 * t), 0.18 * sin(3.0 * t));
    vec3 origin = vec3(sway, (16.0 * t + 2.01 * sin(2.0 * t)) / TAU);
    float bank = 0.22 * cos(2.0 * t);
    vec2 view = p * cos(bank) + vec2(-p.y, p.x) * sin(bank) - 0.42 * sway;
    vec3 rd = normalize(vec3(view, 1.24));
    float travel = 0.055;
    float haze = 0.0;
    float pixel = 0.0;
    vec3 pos = vec3(0.0);
    vec3 hit = vec3(1.0);
    for (int i = 0; i < 67; i++) {
        pos = origin + rd * travel;
        pixel = max(0.00078, 1.38 * travel / (resolution.y * zoom));
        hit = field(pos, t);
        if (hit.x < 0.49 * pixel || travel > 11.0) { break; }
        float stride = max(0.34 * pixel, hit.x * 0.88);
        // Haze is integrated over distance, independent of local step density.
        haze += stride * bell(hit.x * 18.0) / (0.41 + travel * 0.42);
        travel += stride;
    }
    float fog = exp(-0.258 * travel);
    float north = bell(9.0 * view.y + 0.66 * sin(7.0 * view.x + t));
    col = pigment(0.047) * (0.012 + 0.42 * haze * glow);
    col += (pigment(-0.174) + vec3(0.21)) * 0.682 * north * (1.0 - fog);
    if (travel < 11.0 && hit.x < 1.34 * pixel) {
        float coverage = 1.0 - smoothstep(0.49, 1.34, hit.x / pixel);
        pos += 0.68 * hit.x * rd;
        vec2 e = vec2(1.0, -1.0) * clamp(1.07 * pixel, 0.0019, 0.019);
        vec3 grad = e.xyy * field(pos + e.xyy, t).x + e.yyx * field(pos + e.yyx, t).x
            + e.yxy * field(pos + e.yxy, t).x + e.xxx * field(pos + e.xxx, t).x;
        vec3 normal = grad / max(0.000001, length(grad));
        float contact = clamp(field(pos + normal * 0.118, t).x / 0.089, 0.0, 1.0);
        vec3 key = normalize(vec3(0.38 + 0.35 * cos(t), 0.78, -0.36));
        float diffuse = max(0.0, dot(normal, key));
        float facing = clamp(dot(normal, -rd), 0.0, 1.0);
        float rim = (1.0 - facing) * (1.0 - facing);
        vec3 reflection = reflect(rd, normal);
        float specular = ridge(dot(reflection, key));
        float sheen = bell(6.7 * (reflection.y - 0.51));
        float mark = hit.y;
        float material = hit.z;
        float glint = ridge(cos(11.0 * mark - 2.0 * t + TAU * pos.z / 4.0));
        float fault = bell(26.0 * cell(3.0 * mark + 0.066 * cos(17.0 * pos.y)));
        float aurora = 0.5 + 0.5 * cos(2.7 * pos.x + 0.25 * TAU * pos.z + t);
        float cut = abs(normal.x) - abs(normal.z);
        vec3 quartz = mix(pigment(0.125), pigment(-0.138), aurora);
        vec3 surface = quartz * (0.16 + diffuse + 0.64 * ridge(max(0.0, 0.4 + cut)) + 0.36 * glint);
        surface += pigment(0.05 + 0.21 * cut) * (0.29 + rim + 0.31 * sheen);
        surface += vec3(0.31, 0.64, 0.69) * (0.41 * sheen + 0.96 * specular + 0.4 * fault);
        surface *= 0.26 + 0.77 * material;
        surface += (vec3(0.58) + quartz) * (0.58 + 1.7 * treble) * fault * glint;
        surface += (vec3(0.4) + pigment(-0.139)) * (1.0 - material) * ridge(aurora) * (0.34 + rim);

        // The reflected strip narrows across the polished face and broadens at grazing incidence.
        float bevelWidth = pixel / max(0.22, facing);
        float spreadLight = 0.014 + bevelWidth * 1.8;
        float stripPos = reflection.y + 0.22 * reflection.x - 0.15 * reflection.z - 0.48;
        float strip = 0.014 * (bell(stripPos / spreadLight) + 0.52 * bell((stripPos - 0.054) / spreadLight)) / spreadLight;
        float louvers = 0.54 + 0.46 * cos(24.0 * reflection.z) * (1.0 - smoothstep(0.006, 0.047, bevelWidth));
        surface += (pigment(-0.074) + vec3(0.65)) * strip * (0.47 + 1.62 * rim) * louvers;
        // A secondary, tinted highlight travels across the interior facet.
        vec3 transmitted = refract(rd, normal, 0.68);
        float internal = transmitted.z + 0.27 * transmitted.y + 0.21 * transmitted.x - 0.48;
        vec3 split = vec3(internal) + vec3(-0.026, 0.0, 0.029) * (0.26 + rim);
        vec3 caustic = exp(-abs(split) * (1.0 / spreadLight));
        float fracture = ridge(cos(47.0 * mark - 1.6 * cos(14.0 * mark) + TAU * pos.z));
        surface += caustic * material * (0.41 + 1.13 * rim);
        surface += pigment(0.164) * 0.51 * fracture * (1.0 - smoothstep(0.013, 0.028, bevelWidth));
        float fineZ = pos.z + 0.48 * smoothstep(-0.25, 0.25, pos.y);
        float fineX = pos.x + 0.36 * smoothstep(-0.25, 0.25, pos.y) + 0.12 * sin(TAU * fineZ / 8.0);
        vec2 prism = abs(vec2(cell(1.39 * fineX), cell(fineZ)));
        float bevel = min(abs(prism.x - prism.y), min(prism.x, prism.y));
        float edgeLight = bell(bevel / (0.008 + 1.41 * bevelWidth)) * 0.008 / (0.008 + 1.41 * bevelWidth);
        float ribbon = ridge(cos(11.0 * pos.y + 7.3 * pos.x + TAU * pos.z / 4.0 + 2.0 * t));
        float slab = smoothstep(0.95, 1.29, abs(pos.x));
        float crystal = 1.0 - smoothstep(0.12, 0.45, abs(pos.y));
        surface *= 0.796 - 0.12 * slab;
        surface += (pigment(-0.098) + vec3(0.59)) * edgeLight * (0.41 + 0.73 * ribbon) * material;
        surface += pigment(0.161) * slab * (0.162 + 0.56 * crystal) * (0.42 + ribbon);
        surface += vec3(0.62, 0.83, 1.12) * specular * ribbon * 0.68;
        col += coverage * (0.41 + 0.73 * contact) * (0.92 + 0.51 * glow) * fog * surface;
    }

    // Stable world-space motes cross the focal plane and vanish behind the first hit.
    vec3 dustTint = (pigment(-0.069) + vec3(0.42)) * (0.68 + 1.46 * treble);
    for (int j = 0; j < 5; j++) {
        float planeZ = floor(origin.z) + 1.0 + float(j);
        float depth = planeZ - origin.z;
        float layerIndex = floor(fract((planeZ + 0.25) / 16.0) * 16.0);
        float depthGate = smoothstep(0.17, 0.49, depth) * (1.0 - smoothstep(3.65, 5.0, depth));
        depthGate *= smoothstep(0.0, 0.15, travel * rd.z - depth);
        vec2 cloud = origin.xy + (depth / rd.z) * rd.xy;
        vec2 wind = vec2(cos(2.0 * t + layerIndex), sin(3.0 * t - layerIndex));
        vec2 dustGrid = cloud / 0.154 + 0.23 * wind;
        vec3 tile = vec3(floor(dustGrid), layerIndex);
        vec3 seed = fract(tile * vec3(0.173, 0.291, 0.443) + vec3(0.371, 0.83, 0.16));
        seed = fract((seed.xxy + seed.yzz) * (seed.zyx + vec3(7.15, 5.93, 12.4)));
        vec2 speck = (fract(dustGrid) - vec2(0.18) - 0.64 * seed.xy) * 0.154;
        float dustRadius = 0.0048 * (0.53 + 0.92 * seed.z);
        float spread = depth / (resolution.y * zoom) + 0.0044 * abs(depth - 1.58);
        float focus = dustRadius / (dustRadius + spread);
        float dist = (abs(speck.x) + abs(speck.y)) / (dustRadius + spread);
        float mote = (1.0 - smoothstep(0.45, 1.25, dist)) * focus;
        float twinkle = 0.29 + 0.71 * ridge(cos(3.0 * t + 27.0 * seed.x));
        col += dustTint * depthGate * mote * twinkle * smoothstep(0.26, 0.968, seed.z) * 2.63;
    }
    col *= 0.46 + 0.7 * bell(0.61 * length(p));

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

fn ridge(x: f32) -> f32 {
    var v: f32 = max(0.0, x);
    var v2: f32 = v * v;
    return v2 * v2 * v2;
}

fn pigment(tint: f32) -> vec3f {
    var dye: vec3f = vec3f(0.5) + 0.5 * cos(TAU * (vec3f(hue + tint) + vec3f(0.0, 0.67, 0.33)));
    return dye * dye + vec3f(0.016, 0.008, 0.028);
}

// Surface distance, inlay coordinate and material mask.
fn field(atPoint: vec3f, t: f32) -> vec3f {
    // Offset the two beds of crystals so the tips slide past each other.
    var bank: f32 = smoothstep(-0.25, 0.25, atPoint.y);
    var z: f32 = atPoint.z + 0.48 * bank;
    var x: f32 = atPoint.x + 0.36 * bank + 0.12 * sin(TAU * z / 8.0);
    var grid: vec2f = abs(vec2f(cell(1.39 * x), cell(z)));
    var depth: f32 = 0.758 + 0.164 * cos(3.41 * x + TAU * z / 4.0) - 0.238 * bass;
    var facet: f32 = max(grid.x, grid.y) + 0.48 * min(grid.x, grid.y);
    var cone: f32 = 1.54 * facet + depth - abs(atPoint.y);
    // Shorter split points between the large crystals break up the silhouettes.
    var splinter: vec2f = abs(grid - vec2f(0.36, 0.45));
    var barb: f32 = 2.08 * max(splinter.x, splinter.y) + 0.44 * min(splinter.x, splinter.y);
    cone = min(cone, barb + 0.34 + depth - abs(atPoint.y));
    var wall: f32 = 1.7 - abs(atPoint.x) - 0.22 * abs(cell(z));
    var d: f32 = min(cone * 0.31, wall);
    // Opposing banks of side crystals reach toward the aurora.
    var stepZ: f32 = abs(cell(atPoint.z * 0.5));
    var rib: f32 = abs(atPoint.y + 0.33 * sin(TAU * atPoint.z / 4.0));
    var shelf: f32 = 1.059 + 2.11 * rib + 1.42 * stepZ - abs(atPoint.x);
    var shard: f32 = max(0.42 * shelf, max(rib - 0.163, stepZ - 0.167));
    d = min(d, shard * 0.68);
    var mark: f32 = grid.x - grid.y + 0.37 * atPoint.y;
    return vec3f(d, mark, 1.0 - smoothstep(0.01, 0.165, cone));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    var sway: vec2f = vec2f((0.46 + 0.18 * mid) * sin(2.0 * t), 0.18 * sin(3.0 * t));
    var origin: vec3f = vec3f(sway, (16.0 * t + 2.01 * sin(2.0 * t)) / TAU);
    var bank: f32 = 0.22 * cos(2.0 * t);
    var view: vec2f = p * cos(bank) + vec2f(-p.y, p.x) * sin(bank) - 0.42 * sway;
    var rd: vec3f = normalize(vec3f(view, 1.24));
    var travel: f32 = 0.055;
    var haze: f32 = 0.0;
    var pixel: f32 = 0.0;
    var pos: vec3f = vec3f(0.0);
    var hit: vec3f = vec3f(1.0);
    for (var i: i32 = 0; i < 67; i++) {
        pos = origin + rd * travel;
        pixel = max(0.00078, 1.38 * travel / (resolution.y * zoom));
        hit = field(pos, t);
        if (hit.x < 0.49 * pixel || travel > 11.0) { break; }
        var stride: f32 = max(0.34 * pixel, hit.x * 0.88);
        // Haze is integrated over distance, independent of local step density.
        haze += stride * bell(hit.x * 18.0) / (0.41 + travel * 0.42);
        travel += stride;
    }
    var fog: f32 = exp(-0.258 * travel);
    var north: f32 = bell(9.0 * view.y + 0.66 * sin(7.0 * view.x + t));
    col = pigment(0.047) * (0.012 + 0.42 * haze * glow);
    col += (pigment(-0.174) + vec3f(0.21)) * 0.682 * north * (1.0 - fog);
    if (travel < 11.0 && hit.x < 1.34 * pixel) {
        var coverage: f32 = 1.0 - smoothstep(0.49, 1.34, hit.x / pixel);
        pos += 0.68 * hit.x * rd;
        var e: vec2f = vec2f(1.0, -1.0) * clamp(1.07 * pixel, 0.0019, 0.019);
        var grad: vec3f = e.xyy * field(pos + e.xyy, t).x + e.yyx * field(pos + e.yyx, t).x
            + e.yxy * field(pos + e.yxy, t).x + e.xxx * field(pos + e.xxx, t).x;
        var normal: vec3f = grad / max(0.000001, length(grad));
        var contact: f32 = clamp(field(pos + normal * 0.118, t).x / 0.089, 0.0, 1.0);
        var key: vec3f = normalize(vec3f(0.38 + 0.35 * cos(t), 0.78, -0.36));
        var diffuse: f32 = max(0.0, dot(normal, key));
        var facing: f32 = clamp(dot(normal, -rd), 0.0, 1.0);
        var rim: f32 = (1.0 - facing) * (1.0 - facing);
        var reflection: vec3f = reflect(rd, normal);
        var specular: f32 = ridge(dot(reflection, key));
        var sheen: f32 = bell(6.7 * (reflection.y - 0.51));
        var mark: f32 = hit.y;
        var material: f32 = hit.z;
        var glint: f32 = ridge(cos(11.0 * mark - 2.0 * t + TAU * pos.z / 4.0));
        var fault: f32 = bell(26.0 * cell(3.0 * mark + 0.066 * cos(17.0 * pos.y)));
        var aurora: f32 = 0.5 + 0.5 * cos(2.7 * pos.x + 0.25 * TAU * pos.z + t);
        var cut: f32 = abs(normal.x) - abs(normal.z);
        var quartz: vec3f = mix(pigment(0.125), pigment(-0.138), aurora);
        var surface: vec3f = quartz * (0.16 + diffuse + 0.64 * ridge(max(0.0, 0.4 + cut)) + 0.36 * glint);
        surface += pigment(0.05 + 0.21 * cut) * (0.29 + rim + 0.31 * sheen);
        surface += vec3f(0.31, 0.64, 0.69) * (0.41 * sheen + 0.96 * specular + 0.4 * fault);
        surface *= 0.26 + 0.77 * material;
        surface += (vec3f(0.58) + quartz) * (0.58 + 1.7 * treble) * fault * glint;
        surface += (vec3f(0.4) + pigment(-0.139)) * (1.0 - material) * ridge(aurora) * (0.34 + rim);

        // The reflected strip narrows across the polished face and broadens at grazing incidence.
        var bevelWidth: f32 = pixel / max(0.22, facing);
        var spreadLight: f32 = 0.014 + bevelWidth * 1.8;
        var stripPos: f32 = reflection.y + 0.22 * reflection.x - 0.15 * reflection.z - 0.48;
        var strip: f32 = 0.014 * (bell(stripPos / spreadLight) + 0.52 * bell((stripPos - 0.054) / spreadLight)) / spreadLight;
        var louvers: f32 = 0.54 + 0.46 * cos(24.0 * reflection.z) * (1.0 - smoothstep(0.006, 0.047, bevelWidth));
        surface += (pigment(-0.074) + vec3f(0.65)) * strip * (0.47 + 1.62 * rim) * louvers;
        // A secondary, tinted highlight travels across the interior facet.
        var transmitted: vec3f = refract(rd, normal, 0.68);
        var internal: f32 = transmitted.z + 0.27 * transmitted.y + 0.21 * transmitted.x - 0.48;
        var split: vec3f = vec3f(internal) + vec3f(-0.026, 0.0, 0.029) * (0.26 + rim);
        var caustic: vec3f = exp(-abs(split) * (1.0 / spreadLight));
        var fracture: f32 = ridge(cos(47.0 * mark - 1.6 * cos(14.0 * mark) + TAU * pos.z));
        surface += caustic * material * (0.41 + 1.13 * rim);
        surface += pigment(0.164) * 0.51 * fracture * (1.0 - smoothstep(0.013, 0.028, bevelWidth));
        var fineZ: f32 = pos.z + 0.48 * smoothstep(-0.25, 0.25, pos.y);
        var fineX: f32 = pos.x + 0.36 * smoothstep(-0.25, 0.25, pos.y) + 0.12 * sin(TAU * fineZ / 8.0);
        var prism: vec2f = abs(vec2f(cell(1.39 * fineX), cell(fineZ)));
        var bevel: f32 = min(abs(prism.x - prism.y), min(prism.x, prism.y));
        var edgeLight: f32 = bell(bevel / (0.008 + 1.41 * bevelWidth)) * 0.008 / (0.008 + 1.41 * bevelWidth);
        var ribbon: f32 = ridge(cos(11.0 * pos.y + 7.3 * pos.x + TAU * pos.z / 4.0 + 2.0 * t));
        var slab: f32 = smoothstep(0.95, 1.29, abs(pos.x));
        var crystal: f32 = 1.0 - smoothstep(0.12, 0.45, abs(pos.y));
        surface *= 0.796 - 0.12 * slab;
        surface += (pigment(-0.098) + vec3f(0.59)) * edgeLight * (0.41 + 0.73 * ribbon) * material;
        surface += pigment(0.161) * slab * (0.162 + 0.56 * crystal) * (0.42 + ribbon);
        surface += vec3f(0.62, 0.83, 1.12) * specular * ribbon * 0.68;
        col += coverage * (0.41 + 0.73 * contact) * (0.92 + 0.51 * glow) * fog * surface;
    }

    // Stable world-space motes cross the focal plane and vanish behind the first hit.
    var dustTint: vec3f = (pigment(-0.069) + vec3f(0.42)) * (0.68 + 1.46 * treble);
    for (var j: i32 = 0; j < 5; j++) {
        var planeZ: f32 = floor(origin.z) + 1.0 + f32(j);
        var depth: f32 = planeZ - origin.z;
        var layerIndex: f32 = floor(fract((planeZ + 0.25) / 16.0) * 16.0);
        var depthGate: f32 = smoothstep(0.17, 0.49, depth) * (1.0 - smoothstep(3.65, 5.0, depth));
        depthGate *= smoothstep(0.0, 0.15, travel * rd.z - depth);
        var cloud: vec2f = origin.xy + (depth / rd.z) * rd.xy;
        var wind: vec2f = vec2f(cos(2.0 * t + layerIndex), sin(3.0 * t - layerIndex));
        var dustGrid: vec2f = cloud / 0.154 + 0.23 * wind;
        var tile: vec3f = vec3f(floor(dustGrid), layerIndex);
        var seed: vec3f = fract(tile * vec3f(0.173, 0.291, 0.443) + vec3f(0.371, 0.83, 0.16));
        seed = fract((seed.xxy + seed.yzz) * (seed.zyx + vec3f(7.15, 5.93, 12.4)));
        var speck: vec2f = (fract(dustGrid) - vec2f(0.18) - 0.64 * seed.xy) * 0.154;
        var dustRadius: f32 = 0.0048 * (0.53 + 0.92 * seed.z);
        var spread: f32 = depth / (resolution.y * zoom) + 0.0044 * abs(depth - 1.58);
        var focus: f32 = dustRadius / (dustRadius + spread);
        var dist: f32 = (abs(speck.x) + abs(speck.y)) / (dustRadius + spread);
        var mote: f32 = (1.0 - smoothstep(0.45, 1.25, dist)) * focus;
        var twinkle: f32 = 0.29 + 0.71 * ridge(cos(3.0 * t + 27.0 * seed.x));
        col += dustTint * depthGate * mote * twinkle * smoothstep(0.26, 0.968, seed.z) * 2.63;
    }
    col *= 0.46 + 0.7 * bell(0.61 * length(p));

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[a,t]of Object.entries(r))n.shaders[a]={...t}}n&&o&&(n.help=o);var v="vj/frostVault",d="vj",p="frostVault",m=n;export{m as default,v as effectId,p as effectName,o as help,d as namespace};
