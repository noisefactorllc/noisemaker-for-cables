/* tiles/pleatedDrums */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Pleated Drums",func:"pleatedDrums",namespace:"tiles",description:"Corrugated drums rise in waves on a hexagonal lattice. Change the fold depth along their sides and watch the rings stretch.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"fold depth",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tilePleatedDrums",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

pleatedDrums().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tilePleatedDrums:{glsl:`#version 300 es
precision highp float;
precision highp int;

uniform vec2 fullResolution;
uniform vec2 tileOffset;
uniform float time;
uniform float zoom;
uniform float angle;
uniform float phase;
uniform float shape;
uniform float relief;
uniform float motion;
uniform float hue;
out vec4 fragColor;

const float TAU = 6.28318530718;

float px() {
    return 2.0 / (fullResolution.y * zoom);
}

vec2 rot(vec2 p, float a) {
    return cos(a) * p + sin(a) * vec2(-p.y, p.x);
}

float cell(float x) {
    return fract(x + 0.5) - 0.5;
}

vec2 wrap2(vec2 p) {
    return fract(p + vec2(0.5)) - vec2(0.5);
}

float hash21(ivec2 id) {
    uint x = uint(id.x) * 1597334677u + uint(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

float noise2(vec2 p) {
    ivec2 a = ivec2(floor(p));
    vec2 f = fract(p);
    vec2 u = f * f * (vec2(3.0) - 2.0 * f);
    float b = mix(hash21(a), hash21(a + ivec2(1, 0)), u.x);
    float c = mix(hash21(a + ivec2(0, 1)), hash21(a + ivec2(1)), u.x);
    return mix(b, c, u.y);
}

float fbm(vec2 p) {
    vec2 q = p;
    float value = 0.0;
    float scale = 0.5333333;
    for (int i = 0; i < 4; i++) {
        value += scale * noise2(q);
        q = vec2(q.x * 1.72 - q.y * 1.13, q.x * 1.13 + q.y * 1.72) + vec2(8.4, 4.6);
        scale *= 0.5;
    }
    return value;
}

float box2(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float angleOf(vec2 p) {
    return atan(p.y, p.x + 0.0000001);
}

float aa(float dist, float width) {
    float w = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

vec3 lacquer(float h) {
    vec3 a = vec3(0.5) + 0.5 * cos(TAU * (vec3(h) + vec3(0.0, -0.33333, 0.33333)));
    return a * a + vec3(0.022, 0.012, 0.031);
}

float crest(float x) {
    float a = clamp(x, 0.0, 1.0);
    float b = a * a;
    return b * b * b;
}

float stripe(float x, float softness) {
    return bell(cell(x) / softness);
}

vec2 honey(vec2 p) {
    vec2 period = vec2(1.0, 1.73205081);
    vec2 a = wrap2(p / period) * period;
    vec2 b = (fract(p / period) - vec2(0.5)) * period;
    if (dot(a, a) < dot(b, b)) { return a; }
    return b;
}

vec3 glassSky(vec3 d, float t, float h) {
    vec2 uv = vec2(d.x - 0.28 * d.z, d.y);
    vec2 flow = vec2(0.19 * cos(t), 0.16 * sin(t));
    float wisps = fbm(uv * vec2(2.78, 8.3) + flow);
    float band = 0.23 * sin(7.0 * uv.x + 3.0 * uv.y + t) + 0.24 * wisps;
    float clouds = bell(4.3 * (uv.y - band));
    float thread = stripe(4.3 * wisps + 0.41 * sin(7.0 * uv.y + t), 0.079);
    vec3 air = lacquer(h) * (0.019 + 0.21 * wisps + 0.27 * thread * clouds);
    return air + lacquer(h + 0.179) * clouds * (0.049 + 0.39 * wisps * wisps);
}

vec3 lensRay(vec2 p, float lens, vec3 forward) {
    vec3 w = normalize(forward);
    vec3 u = normalize(cross(w, vec3(0.0, 1.0, 0.0)));
    return normalize(u * p.x + cross(u, w) * p.y + lens * w);
}

// Cell boundaries limit the ray step but have no material or shadow.
vec2 tileSample(vec3 point, float t) {
    vec2 q = honey(point.xy);
    vec2 id = point.xy - q;
    float wave = sin(dot(id, vec2(1.47, -1.56)) + 4.0 * t);
    float h = 0.446 + 0.36 * wave;
    float r = length(q);
    float bellows = abs(cell(point.z * 5.73 + 0.41 * wave));
    float shell = r - 0.389 + (0.067 + 0.19 * shape) * bellows;
    float plinth = length(vec2(r - 0.344, point.z - h)) - 0.052;
    float skin = max(shell * 0.54, point.z - h);
    skin = max(skin, min(abs(h - point.z) - 0.044, 0.029 - abs(r - 0.264)));
    float button = length(vec2(r - 0.211, point.z - h + 0.012)) - 0.026;
    float nextBound = max(0.081, 0.5 - r);
    float localD = min(min(plinth, button), skin);
    float drums = min(localD, max(nextBound, point.z - 0.87));
    float surface = min(localD, point.z + 0.117);
    return vec2(surface, min(drums, point.z + 0.117));
}

float tileField(vec3 point, float t) {
    return tileSample(point, t).x;
}

vec3 pattern(vec2 p, float t) {
    float swing = travelAmount() * sin(t);
    float sway = travelAmount() * cos(t);
    vec2 film = rot(p, -0.27 + 0.19 * swing);
    vec3 ro = vec3(1.26 * swing, -1.89 + 0.78 * sway, 2.13 + 0.49 * sway);
    vec3 forward = vec3(0.084 - 0.46 * swing, 0.98 - 0.29 * sway, -1.0);
    vec3 rd = lensRay(film, 1.7, forward);
    vec3 sun = normalize(vec3(0.82, -0.48, 0.43));
    float tone = 0.728;
    vec3 sky = 0.64 * (glassSky(rd, t, 0.711));
    float travel = 0.013;
    float epsilon = 0.001;
    float closest = 2.0;
    float volume = 0.0;
    float distanceToTile = 1.0;
    for (int i = 0; i < 65; i++) {
        vec2 samplePair = tileSample(ro + rd * travel, t);
        distanceToTile = samplePair.x;
        epsilon = max(0.00074, 0.467 * px() * travel / 1.7);
        closest = min(closest, distanceToTile / epsilon);
        if (i == 64 || distanceToTile <= epsilon || travel > 13.0) { break; }
        float d = distanceToTile * 11.0;
        volume += (samplePair.y * 11.0) * bell(d) / (1.0 + 0.15 * travel * travel);
        travel += samplePair.y * 0.89;
    }
    vec3 col = sky;
    if (distanceToTile < 1.43 * epsilon && travel < 13.0) {
        vec3 pos = ro + rd * travel;
        vec2 e = vec2(1.0, -1.0) * clamp(epsilon * 1.27, 0.0011, 0.014);
        vec3 g = e.xyy * tileField(pos + e.xyy, t) + e.yyx * tileField(pos + e.yyx, t)
            + e.yxy * tileField(pos + e.yxy, t) + e.xxx * tileField(pos + e.xxx, t);
        vec3 n = g / max(length(g), 0.000001);
        vec3 mirror = reflect(rd, n);
        float facing = max(0.0, dot(-rd, n));
        float rim = 1.0 - min(facing, 1.0);
        float footprint = travel * px() / 1.7;
        float detail = 1.0 - smoothstep(0.012, 0.051, footprint);
        // Compensate for conservative field scaling on unobstructed faces.
        float slope = clamp(length(g) / (4.0 * e.x), 0.46, 1.0);
        float contact = clamp((0.62 * tileField(pos + 0.062 * n, t) / 0.062
            + 0.38 * tileField(pos + 0.179 * n, t) / 0.179) / slope, 0.0, 1.0);
        float vis = min(tileField(pos + 0.048 * n + 0.154 * sun, t) * 8.0,
            tileField(pos + 0.074 * n + 0.41 * sun, t) * 4.8);
        // Sample the short occluders nearest a seam before the distant key.
        float k0 = tileField(pos + n * 0.016 + 0.071 * sun, t);
        float k1 = tileField(pos + n * 0.051 + 0.264 * sun, t);
        vis = min(vis, min(21.0 * k0, 7.1 * k1));
        float diffuse = max(0.0, dot(sun, n));
        float key = diffuse * (0.21 + 0.79 * clamp(vis, 0.0, 1.0));
        float fill = max(0.0, dot(n, vec3(-0.47, 0.37, 0.79)));
        float highlight = crest(dot(sun, mirror));
        vec2 panel = rot(mirror.xy, 0.33 * sway + 1.73 * tone);
        float strip = panel.y + 0.127 * panel.x - 0.21 * sin(2.0 * t) - 0.219 * mirror.z;
        float reflection = bell(23.0 * strip) + 0.41 * bell(44.0 * (strip + 0.087)) + 0.37 * bell(16.0 * (mirror.x + 0.36));
        vec2 pane = vec2(panel.x - 0.46 * swing, panel.y - 0.37);
        float trimD = box2(pane, vec2(0.44, 0.132));
        float frameLight = bell(57.0 * trimD) + 0.49 * aa(trimD, 0.018) * stripe(pane.x * 6.0, 0.162);
        float reflectedRoom = tileField(pos + 0.046 * n + 0.186 * mirror, t);
        float openRay = smoothstep(0.0, 0.13, reflectedRoom);
        reflection *= 0.32 + 0.68 * openRay;
        vec3 base = lacquer(tone);
        vec3 lit = vec3(0.0);
        float gloss = 0.69;
        vec2 q = honey(pos.xy);
        vec2 id = pos.xy - q;
        float r = length(q);
        float a = angleOf(q);
        float wave = sin(dot(id, vec2(1.47, -1.56)) + 4.0 * t);
        float crestHeight = pos.z - 0.446 - 0.36 * wave;
        float inner = smoothstep(0.031, 0.071, r);
        float visible = smoothstep(1.9 * footprint, 5.73 * footprint, r);
        float engraving = stripe(12.0 * a / TAU + 2.3 * r + 0.39 * wave, 0.121) * inner * visible;
        float rimGold = aa(abs(r - 0.344) - 0.066, epsilon) * smoothstep(-0.077, -0.049, crestHeight);
        float core = aa(r - 0.24, epsilon);
        float ring = bell(96.0 * (r - 0.212)) + 0.59 * bell(146.0 * (r - 0.312));
        float sideStripe = stripe(pos.z * 5.73 + 0.41 * wave - 0.15, 0.102);
        base = mix(vec3(0.089, 0.031, 0.142) * (0.28 + 1.17 * sideStripe), vec3(0.93, 0.36, 0.105), rimGold);
        base = mix(base, lacquer(0.43 + 0.083 * wave) * (0.17 + 0.62 * engraving), core);
        lit = lacquer(0.831 + 0.081 * wave) * (0.13 + 0.53 * smoothstep(-0.03, 0.84, pos.z)) * sideStripe * (1.0 - core);
        lit += vec3(0.15, 0.96, 0.51) * ring * (0.18 + 0.97 * crest(wave));
        float flank = bell(144.0 * (r - 0.368));
        base *= 1.0 - 0.61 * flank * rimGold;
        base += vec3(0.87, 0.48, 0.057) * (1.0 - inner);
        gloss = 0.49 + 0.71 * core + rimGold * 0.39;
        float shade = mix(0.49, 0.043 + 1.41 * key + 0.29 * fill, relief);
        float shine = relief * gloss * (1.58 * highlight * highlight + (0.34 + 1.23 * rim) * reflection);
        vec3 surface = base * shade + (vec3(0.53) + 0.62 * base) * shine;
        surface += (vec3(0.41) + lacquer(tone + 0.143)) * frameLight * (0.31 + 0.68 * openRay) * relief * gloss * detail;
        surface += lacquer(tone + 0.22) * gloss * relief * rim * rim * (0.39 + 0.74 * fill);
        // A cool bounce on the reverse faces separates overlapping layers.
        float back = max(0.0, dot(n, -sun));
        surface += relief * (0.026 + 0.26 * back) * lacquer(tone - 0.37) * (base + vec3(0.17));
        surface *= 1.0 - relief * 0.83 * (1.0 - contact);
        surface += lit * (0.61 + 0.58 * relief);
        float grazing = 1.0 - smoothstep(0.0, 0.17, facing);
        float edgeFade = 1.0 - smoothstep(1.0 - 0.48 * grazing, 1.43, distanceToTile / epsilon);
        float veil = exp(-0.46 * 0.063 * travel);
        vec3 haze = mix(sky * 0.28, sky, smoothstep(0.42, 0.86, 1.0 - veil));
        col = mix(sky, mix(haze, surface, veil), edgeFade * (1.0 - smoothstep(0.77 * 13.0, 13.0, travel)));
    }
    col += lacquer(tone + 0.09) * 0.047 * (0.041 * volume + 0.11 * bell(closest));

    vec3 mapped = clamp(vec3(1.0) - exp(-1.18 * max(col, vec3(0.0))), vec3(0.0), vec3(1.0));
    return sqrt(mapped) * (vec3(0.67) + 0.4 * smoothstep(vec3(0.014), vec3(0.63), mapped));
}

void main() {
    vec2 p = (2.0 * (gl_FragCoord.xy + tileOffset) - fullResolution) / (fullResolution.y * zoom);
    float t = TAU * fract(time + phase);
    if (motion == 0.0) { t = TAU * fract(phase); }
    vec3 color = pattern(rot(p, -angle * TAU), t);
    // Rotate chroma around the neutral axis without changing the grays.
    vec3 axis = vec3(0.57735026919);
    float a = TAU * hue;
    vec3 shifted = color * cos(a) + cross(axis, color) * sin(a) + axis * dot(axis, color) * (1.0 - cos(a));
    fragColor = vec4(clamp(shifted, vec3(0.0), vec3(1.0)), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> fullResolution: vec2f;
@group(0) @binding(1) var<uniform> time: f32;
@group(0) @binding(2) var<uniform> zoom: f32;
@group(0) @binding(3) var<uniform> angle: f32;
@group(0) @binding(4) var<uniform> phase: f32;
@group(0) @binding(5) var<uniform> shape: f32;
@group(0) @binding(6) var<uniform> relief: f32;
@group(0) @binding(7) var<uniform> motion: f32;
@group(0) @binding(8) var<uniform> hue: f32;
@group(0) @binding(9) var<uniform> tileOffset: vec2f;

const TAU: f32 = 6.28318530718;

fn px() -> f32 {
    return 2.0 / (fullResolution.y * zoom);
}

fn rot(p: vec2f, a: f32) -> vec2f {
    return cos(a) * p + sin(a) * vec2f(-p.y, p.x);
}

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
}

fn wrap2(p: vec2f) -> vec2f {
    return fract(p + vec2f(0.5)) - vec2f(0.5);
}

fn hash21(id: vec2i) -> f32 {
    var x: u32 = u32(id.x) * 1597334677u + u32(id.y) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

fn noise2(p: vec2f) -> f32 {
    let a = vec2i(floor(p));
    var f: vec2f = fract(p);
    var u: vec2f = f * f * (vec2f(3.0) - 2.0 * f);
    var b: f32 = mix(hash21(a), hash21(a + vec2i(1, 0)), u.x);
    var c: f32 = mix(hash21(a + vec2i(0, 1)), hash21(a + vec2i(1)), u.x);
    return mix(b, c, u.y);
}

fn fbm(p: vec2f) -> f32 {
    var q: vec2f = p;
    var value: f32 = 0.0;
    var scale: f32 = 0.5333333;
    for (var i: i32 = 0; i < 4; i++) {
        value += scale * noise2(q);
        q = vec2f(q.x * 1.72 - q.y * 1.13, q.x * 1.13 + q.y * 1.72) + vec2f(8.4, 4.6);
        scale *= 0.5;
    }
    return value;
}

fn box2(p: vec2f, b: vec2f) -> f32 {
    var q: vec2f = abs(p) - b;
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn angleOf(p: vec2f) -> f32 {
    return atan2(p.y, p.x + 0.0000001);
}

fn aa(dist: f32, width: f32) -> f32 {
    var w: f32 = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn lacquer(h: f32) -> vec3f {
    var a: vec3f = vec3f(0.5) + 0.5 * cos(TAU * (vec3f(h) + vec3f(0.0, -0.33333, 0.33333)));
    return a * a + vec3f(0.022, 0.012, 0.031);
}

fn crest(x: f32) -> f32 {
    var a: f32 = clamp(x, 0.0, 1.0);
    var b: f32 = a * a;
    return b * b * b;
}

fn stripe(x: f32, softness: f32) -> f32 {
    return bell(cell(x) / softness);
}

fn honey(p: vec2f) -> vec2f {
    var period: vec2f = vec2f(1.0, 1.73205081);
    var a: vec2f = wrap2(p / period) * period;
    var b: vec2f = (fract(p / period) - vec2f(0.5)) * period;
    if (dot(a, a) < dot(b, b)) { return a; }
    return b;
}

fn glassSky(d: vec3f, t: f32, h: f32) -> vec3f {
    var uv: vec2f = vec2f(d.x - 0.28 * d.z, d.y);
    var flow: vec2f = vec2f(0.19 * cos(t), 0.16 * sin(t));
    var wisps: f32 = fbm(uv * vec2f(2.78, 8.3) + flow);
    var band: f32 = 0.23 * sin(7.0 * uv.x + 3.0 * uv.y + t) + 0.24 * wisps;
    var clouds: f32 = bell(4.3 * (uv.y - band));
    var thread: f32 = stripe(4.3 * wisps + 0.41 * sin(7.0 * uv.y + t), 0.079);
    var air: vec3f = lacquer(h) * (0.019 + 0.21 * wisps + 0.27 * thread * clouds);
    return air + lacquer(h + 0.179) * clouds * (0.049 + 0.39 * wisps * wisps);
}

fn lensRay(p: vec2f, lens: f32, forward: vec3f) -> vec3f {
    var w: vec3f = normalize(forward);
    var u: vec3f = normalize(cross(w, vec3f(0.0, 1.0, 0.0)));
    return normalize(u * p.x + cross(u, w) * p.y + lens * w);
}

// Cell boundaries limit the ray step but have no material or shadow.
fn tileSample(point: vec3f, t: f32) -> vec2f {
    var q: vec2f = honey(point.xy);
    var id: vec2f = point.xy - q;
    var wave: f32 = sin(dot(id, vec2f(1.47, -1.56)) + 4.0 * t);
    var h: f32 = 0.446 + 0.36 * wave;
    var r: f32 = length(q);
    var bellows: f32 = abs(cell(point.z * 5.73 + 0.41 * wave));
    var shell: f32 = r - 0.389 + (0.067 + 0.19 * shape) * bellows;
    var plinth: f32 = length(vec2f(r - 0.344, point.z - h)) - 0.052;
    var skin: f32 = max(shell * 0.54, point.z - h);
    skin = max(skin, min(abs(h - point.z) - 0.044, 0.029 - abs(r - 0.264)));
    var button: f32 = length(vec2f(r - 0.211, point.z - h + 0.012)) - 0.026;
    var nextBound: f32 = max(0.081, 0.5 - r);
    var localD: f32 = min(min(plinth, button), skin);
    var drums: f32 = min(localD, max(nextBound, point.z - 0.87));
    var surface: f32 = min(localD, point.z + 0.117);
    return vec2f(surface, min(drums, point.z + 0.117));
}

fn tileField(point: vec3f, t: f32) -> f32 {
    return tileSample(point, t).x;
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var swing: f32 = travelAmount() * sin(t);
    var sway: f32 = travelAmount() * cos(t);
    var film: vec2f = rot(p, -0.27 + 0.19 * swing);
    var ro: vec3f = vec3f(1.26 * swing, -1.89 + 0.78 * sway, 2.13 + 0.49 * sway);
    var forward: vec3f = vec3f(0.084 - 0.46 * swing, 0.98 - 0.29 * sway, -1.0);
    var rd: vec3f = lensRay(film, 1.7, forward);
    var sun: vec3f = normalize(vec3f(0.82, -0.48, 0.43));
    var tone: f32 = 0.728;
    var sky: vec3f = 0.64 * (glassSky(rd, t, 0.711));
    var travel: f32 = 0.013;
    var epsilon: f32 = 0.001;
    var closest: f32 = 2.0;
    var volume: f32 = 0.0;
    var distanceToTile: f32 = 1.0;
    for (var i: i32 = 0; i < 65; i++) {
        var samplePair: vec2f = tileSample(ro + rd * travel, t);
        distanceToTile = samplePair.x;
        epsilon = max(0.00074, 0.467 * px() * travel / 1.7);
        closest = min(closest, distanceToTile / epsilon);
        if (i == 64 || distanceToTile <= epsilon || travel > 13.0) { break; }
        var d: f32 = distanceToTile * 11.0;
        volume += (samplePair.y * 11.0) * bell(d) / (1.0 + 0.15 * travel * travel);
        travel += samplePair.y * 0.89;
    }
    var col: vec3f = sky;
    if (distanceToTile < 1.43 * epsilon && travel < 13.0) {
        var pos: vec3f = ro + rd * travel;
        var e: vec2f = vec2f(1.0, -1.0) * clamp(epsilon * 1.27, 0.0011, 0.014);
        var g: vec3f = e.xyy * tileField(pos + e.xyy, t) + e.yyx * tileField(pos + e.yyx, t)
            + e.yxy * tileField(pos + e.yxy, t) + e.xxx * tileField(pos + e.xxx, t);
        var n: vec3f = g / max(length(g), 0.000001);
        var mirror: vec3f = reflect(rd, n);
        var facing: f32 = max(0.0, dot(-rd, n));
        var rim: f32 = 1.0 - min(facing, 1.0);
        var footprint: f32 = travel * px() / 1.7;
        var detail: f32 = 1.0 - smoothstep(0.012, 0.051, footprint);
        // Compensate for conservative field scaling on unobstructed faces.
        var slope: f32 = clamp(length(g) / (4.0 * e.x), 0.46, 1.0);
        var contact: f32 = clamp((0.62 * tileField(pos + 0.062 * n, t) / 0.062
            + 0.38 * tileField(pos + 0.179 * n, t) / 0.179) / slope, 0.0, 1.0);
        var vis: f32 = min(tileField(pos + 0.048 * n + 0.154 * sun, t) * 8.0,
            tileField(pos + 0.074 * n + 0.41 * sun, t) * 4.8);
        // Sample the short occluders nearest a seam before the distant key.
        var k0: f32 = tileField(pos + n * 0.016 + 0.071 * sun, t);
        var k1: f32 = tileField(pos + n * 0.051 + 0.264 * sun, t);
        vis = min(vis, min(21.0 * k0, 7.1 * k1));
        var diffuse: f32 = max(0.0, dot(sun, n));
        var key: f32 = diffuse * (0.21 + 0.79 * clamp(vis, 0.0, 1.0));
        var fill: f32 = max(0.0, dot(n, vec3f(-0.47, 0.37, 0.79)));
        var highlight: f32 = crest(dot(sun, mirror));
        var panel: vec2f = rot(mirror.xy, 0.33 * sway + 1.73 * tone);
        var strip: f32 = panel.y + 0.127 * panel.x - 0.21 * sin(2.0 * t) - 0.219 * mirror.z;
        var reflection: f32 = bell(23.0 * strip) + 0.41 * bell(44.0 * (strip + 0.087)) + 0.37 * bell(16.0 * (mirror.x + 0.36));
        var pane: vec2f = vec2f(panel.x - 0.46 * swing, panel.y - 0.37);
        var trimD: f32 = box2(pane, vec2f(0.44, 0.132));
        var frameLight: f32 = bell(57.0 * trimD) + 0.49 * aa(trimD, 0.018) * stripe(pane.x * 6.0, 0.162);
        var reflectedRoom: f32 = tileField(pos + 0.046 * n + 0.186 * mirror, t);
        var openRay: f32 = smoothstep(0.0, 0.13, reflectedRoom);
        reflection *= 0.32 + 0.68 * openRay;
        var base: vec3f = lacquer(tone);
        var lit: vec3f = vec3f(0.0);
        var gloss: f32 = 0.69;
        var q: vec2f = honey(pos.xy);
        var id: vec2f = pos.xy - q;
        var r: f32 = length(q);
        var a: f32 = angleOf(q);
        var wave: f32 = sin(dot(id, vec2f(1.47, -1.56)) + 4.0 * t);
        var crestHeight: f32 = pos.z - 0.446 - 0.36 * wave;
        var inner: f32 = smoothstep(0.031, 0.071, r);
        var visible: f32 = smoothstep(1.9 * footprint, 5.73 * footprint, r);
        var engraving: f32 = stripe(12.0 * a / TAU + 2.3 * r + 0.39 * wave, 0.121) * inner * visible;
        var rimGold: f32 = aa(abs(r - 0.344) - 0.066, epsilon) * smoothstep(-0.077, -0.049, crestHeight);
        var core: f32 = aa(r - 0.24, epsilon);
        var ring: f32 = bell(96.0 * (r - 0.212)) + 0.59 * bell(146.0 * (r - 0.312));
        var sideStripe: f32 = stripe(pos.z * 5.73 + 0.41 * wave - 0.15, 0.102);
        base = mix(vec3f(0.089, 0.031, 0.142) * (0.28 + 1.17 * sideStripe), vec3f(0.93, 0.36, 0.105), rimGold);
        base = mix(base, lacquer(0.43 + 0.083 * wave) * (0.17 + 0.62 * engraving), core);
        lit = lacquer(0.831 + 0.081 * wave) * (0.13 + 0.53 * smoothstep(-0.03, 0.84, pos.z)) * sideStripe * (1.0 - core);
        lit += vec3f(0.15, 0.96, 0.51) * ring * (0.18 + 0.97 * crest(wave));
        var flank: f32 = bell(144.0 * (r - 0.368));
        base *= 1.0 - 0.61 * flank * rimGold;
        base += vec3f(0.87, 0.48, 0.057) * (1.0 - inner);
        gloss = 0.49 + 0.71 * core + rimGold * 0.39;
        var shade: f32 = mix(0.49, 0.043 + 1.41 * key + 0.29 * fill, relief);
        var shine: f32 = relief * gloss * (1.58 * highlight * highlight + (0.34 + 1.23 * rim) * reflection);
        var surface: vec3f = base * shade + (vec3f(0.53) + 0.62 * base) * shine;
        surface += (vec3f(0.41) + lacquer(tone + 0.143)) * frameLight * (0.31 + 0.68 * openRay) * relief * gloss * detail;
        surface += lacquer(tone + 0.22) * gloss * relief * rim * rim * (0.39 + 0.74 * fill);
        // A cool bounce on the reverse faces separates overlapping layers.
        var back: f32 = max(0.0, dot(n, -sun));
        surface += relief * (0.026 + 0.26 * back) * lacquer(tone - 0.37) * (base + vec3f(0.17));
        surface *= 1.0 - relief * 0.83 * (1.0 - contact);
        surface += lit * (0.61 + 0.58 * relief);
        var grazing: f32 = 1.0 - smoothstep(0.0, 0.17, facing);
        var edgeFade: f32 = 1.0 - smoothstep(1.0 - 0.48 * grazing, 1.43, distanceToTile / epsilon);
        var veil: f32 = exp(-0.46 * 0.063 * travel);
        var haze: vec3f = mix(sky * 0.28, sky, smoothstep(0.42, 0.86, 1.0 - veil));
        col = mix(sky, mix(haze, surface, veil), edgeFade * (1.0 - smoothstep(0.77 * 13.0, 13.0, travel)));
    }
    col += lacquer(tone + 0.09) * 0.047 * (0.041 * volume + 0.11 * bell(closest));

    var mapped: vec3f = clamp(vec3f(1.0) - exp(-1.18 * max(col, vec3f(0.0))), vec3f(0.0), vec3f(1.0));
    return sqrt(mapped) * (vec3f(0.67) + 0.4 * smoothstep(vec3f(0.014), vec3f(0.63), mapped));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * (position.xy + tileOffset) - fullResolution) / (fullResolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    if (motion == 0.0) { t = TAU * fract(phase); }
    var color: vec3f = pattern(rot(p, -angle * TAU), t);
    // Rotate chroma around the neutral axis without changing the grays.
    var axis: vec3f = vec3f(0.57735026919);
    var a: f32 = TAU * hue;
    var shifted: vec3f = color * cos(a) + cross(axis, color) * sin(a) + axis * dot(axis, color) * (1.0 - cos(a));
    return vec4f(clamp(shifted, vec3f(0.0), vec3f(1.0)), 1.0);
}
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(i))t.shaders[o]={...n}}t&&r&&(t.help=r);var v="tiles/pleatedDrums",p="tiles",u="pleatedDrums",m=t;export{m as default,v as effectId,u as effectName,r as help,p as namespace};
