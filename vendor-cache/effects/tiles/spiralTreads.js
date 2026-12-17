/* tiles/spiralTreads */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Spiral Treads",func:"spiralTreads",namespace:"tiles",description:"Look down a spiral stair made of marble treads and gold risers. Light runs around the inner edge as the flights turn.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"stair width",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileSpiralTreads",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

spiralTreads().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var i={tileSpiralTreads:{glsl:`#version 300 es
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
    float r = length(point.xz);
    float row = floor(point.y * 4.0 + 0.5);
    float y = point.y - row * 0.25;
    vec2 q = rot(point.xz, row * TAU / 12.0 + t);
    float bore = abs(r - 1.146) - (0.197 + 0.391 * shape);
    float tread = max(max(bore, abs(y) - 0.073), 0.8660254 * abs(q.y) - 0.5 * abs(q.x));
    float stepBound = max(0.046, 0.125 - abs(y));
    float stepD = max(bore, min(stepBound, tread));
    float sconce = length(vec2(r - 1.72, 0.75 * cell(point.y / 0.75))) - 0.051;
    float surface = min(tread, sconce);
    return vec2(surface, min(stepD, sconce));
}

float tileField(vec3 point, float t) {
    return tileSample(point, t).x;
}

vec3 pattern(vec2 p, float t) {
    float swing = travelAmount() * sin(t);
    float sway = travelAmount() * cos(t);
    vec2 film = rot(p, -t + 0.29 * swing);
    vec3 ro = vec3(0.18 * sway, -3.0 * t / TAU, 0.22 * swing);
    vec3 forward = vec3(0.13 + 0.091 * swing, -1.0, -0.13);
    vec3 rd = lensRay(film, 1.18, forward);
    vec3 sun = normalize(vec3(0.37, 0.74, 0.32));
    float tone = 0.092;
    vec3 sky = 0.64 * (glassSky(rd, t, 0.463) + vec3(0.73, 0.46, 0.19) * bell(5.3 * length(rd.xz)));
    float travel = 0.013;
    float epsilon = 0.001;
    float closest = 2.0;
    float volume = 0.0;
    float distanceToTile = 1.0;
    for (int i = 0; i < 72; i++) {
        vec2 samplePair = tileSample(ro + rd * travel, t);
        distanceToTile = samplePair.x;
        epsilon = max(0.00074, 0.467 * px() * travel / 1.18);
        closest = min(closest, distanceToTile / epsilon);
        if (i == 71 || distanceToTile <= epsilon || travel > 8.0) { break; }
        float d = distanceToTile * 11.0;
        volume += (samplePair.y * 11.0) * bell(d) / (1.0 + 0.15 * travel * travel);
        travel += samplePair.y * 0.95;
    }
    vec3 col = sky;
    if (distanceToTile < 1.43 * epsilon && travel < 8.0) {
        vec3 pos = ro + rd * travel;
        vec2 e = vec2(1.0, -1.0) * clamp(epsilon * 1.27, 0.0011, 0.014);
        vec3 g = e.xyy * tileField(pos + e.xyy, t) + e.yyx * tileField(pos + e.yyx, t)
            + e.yxy * tileField(pos + e.yxy, t) + e.xxx * tileField(pos + e.xxx, t);
        vec3 n = g / max(length(g), 0.000001);
        vec3 mirror = reflect(rd, n);
        float facing = max(0.0, dot(-rd, n));
        float rim = 1.0 - min(facing, 1.0);
        float footprint = travel * px() / 1.18;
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
        float y = cell(pos.y * 4.0);
        float radius = length(pos.xz);
        float glint = crest(cos(TAU * pos.y / 3.0 + 5.0 * t));
        float grain = fbm(pos.xz * vec2(3.1, 8.4) + vec2(y));
        float gold = smoothstep(0.09, 0.14, abs(n.y));
        float vein = stripe(grain * 3.41, 0.071);
        float fluting = stripe(radius * 21.0, 0.149);
        float teeth = stripe(angleOf(pos.xz) * 36.0 / TAU + 36.0 * t / TAU, 0.167);
        float rivets = bell(10.4 * length(vec2(cell(radius * 7.0), y * 1.31)));
        float fillet = bell(53.0 * (abs(radius - 1.146) - (0.169 + 0.391 * shape)));
        base = mix(vec3(0.88, 0.41, 0.079) * (0.36 + 0.46 * fluting), vec3(0.082, 0.31, 0.277) * (0.29 + grain + 0.61 * vein), gold);
        lit = vec3(1.0, 0.39, 0.043) * fillet * (0.24 + 0.86 * glint);
        base *= 1.0 - detail * (0.46 * teeth * gold + 0.74 * rivets * (1.0 - gold));
        gloss = 1.03 - 0.51 * gold;
        float bead = bell(92.0 * (radius - 0.981 + 0.391 * shape));
        lit += vec3(1.0, 0.52, 0.166) * (0.19 + 1.71 * glint) * (bead + 0.72 * smoothstep(1.65, 1.73, radius));
        // Align the engraved fan with the rotating tread, including the riser.
        float arc = angleOf(pos.xz) + t + floor(4.0 * pos.y + 0.5) * TAU / 12.0;
        float socket = length(vec2(cell(arc * 12.0 / TAU), 5.7 * (radius - 1.146)));
        float enamel = aa(socket - 0.136, 2.1 * footprint);
        float studs = bell(41.0 * (socket - 0.154));
        float engraving = stripe(arc * 12.0 / TAU + 0.13 * sin(31.4 * radius), 0.069);
        base = mix(base, vec3(0.084, 0.19, 0.31), enamel);
        base += vec3(0.49, 0.18, 0.047) * gold * detail * engraving;
        lit += vec3(0.61, 0.73, 0.41) * (studs + 0.71 * enamel) * detail * (0.21 + glint);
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
        float veil = exp(-0.46 * 0.113 * travel);
        vec3 haze = mix(sky * 0.28, sky, smoothstep(0.42, 0.86, 1.0 - veil));
        col = mix(sky, mix(haze, surface, veil), edgeFade * (1.0 - smoothstep(0.77 * 8.0, 8.0, travel)));
    }
    col += lacquer(tone + 0.09) * 0.053 * (0.041 * volume + 0.11 * bell(closest));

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
    var r: f32 = length(point.xz);
    var row: f32 = floor(point.y * 4.0 + 0.5);
    var y: f32 = point.y - row * 0.25;
    var q: vec2f = rot(point.xz, row * TAU / 12.0 + t);
    var bore: f32 = abs(r - 1.146) - (0.197 + 0.391 * shape);
    var tread: f32 = max(max(bore, abs(y) - 0.073), 0.8660254 * abs(q.y) - 0.5 * abs(q.x));
    var stepBound: f32 = max(0.046, 0.125 - abs(y));
    var stepD: f32 = max(bore, min(stepBound, tread));
    var sconce: f32 = length(vec2f(r - 1.72, 0.75 * cell(point.y / 0.75))) - 0.051;
    var surface: f32 = min(tread, sconce);
    return vec2f(surface, min(stepD, sconce));
}

fn tileField(point: vec3f, t: f32) -> f32 {
    return tileSample(point, t).x;
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var swing: f32 = travelAmount() * sin(t);
    var sway: f32 = travelAmount() * cos(t);
    var film: vec2f = rot(p, -t + 0.29 * swing);
    var ro: vec3f = vec3f(0.18 * sway, -3.0 * t / TAU, 0.22 * swing);
    var forward: vec3f = vec3f(0.13 + 0.091 * swing, -1.0, -0.13);
    var rd: vec3f = lensRay(film, 1.18, forward);
    var sun: vec3f = normalize(vec3f(0.37, 0.74, 0.32));
    var tone: f32 = 0.092;
    var sky: vec3f = 0.64 * (glassSky(rd, t, 0.463) + vec3f(0.73, 0.46, 0.19) * bell(5.3 * length(rd.xz)));
    var travel: f32 = 0.013;
    var epsilon: f32 = 0.001;
    var closest: f32 = 2.0;
    var volume: f32 = 0.0;
    var distanceToTile: f32 = 1.0;
    for (var i: i32 = 0; i < 72; i++) {
        var samplePair: vec2f = tileSample(ro + rd * travel, t);
        distanceToTile = samplePair.x;
        epsilon = max(0.00074, 0.467 * px() * travel / 1.18);
        closest = min(closest, distanceToTile / epsilon);
        if (i == 71 || distanceToTile <= epsilon || travel > 8.0) { break; }
        var d: f32 = distanceToTile * 11.0;
        volume += (samplePair.y * 11.0) * bell(d) / (1.0 + 0.15 * travel * travel);
        travel += samplePair.y * 0.95;
    }
    var col: vec3f = sky;
    if (distanceToTile < 1.43 * epsilon && travel < 8.0) {
        var pos: vec3f = ro + rd * travel;
        var e: vec2f = vec2f(1.0, -1.0) * clamp(epsilon * 1.27, 0.0011, 0.014);
        var g: vec3f = e.xyy * tileField(pos + e.xyy, t) + e.yyx * tileField(pos + e.yyx, t)
            + e.yxy * tileField(pos + e.yxy, t) + e.xxx * tileField(pos + e.xxx, t);
        var n: vec3f = g / max(length(g), 0.000001);
        var mirror: vec3f = reflect(rd, n);
        var facing: f32 = max(0.0, dot(-rd, n));
        var rim: f32 = 1.0 - min(facing, 1.0);
        var footprint: f32 = travel * px() / 1.18;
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
        var y: f32 = cell(pos.y * 4.0);
        var radius: f32 = length(pos.xz);
        var glint: f32 = crest(cos(TAU * pos.y / 3.0 + 5.0 * t));
        var grain: f32 = fbm(pos.xz * vec2f(3.1, 8.4) + vec2f(y));
        var gold: f32 = smoothstep(0.09, 0.14, abs(n.y));
        var vein: f32 = stripe(grain * 3.41, 0.071);
        var fluting: f32 = stripe(radius * 21.0, 0.149);
        var teeth: f32 = stripe(angleOf(pos.xz) * 36.0 / TAU + 36.0 * t / TAU, 0.167);
        var rivets: f32 = bell(10.4 * length(vec2f(cell(radius * 7.0), y * 1.31)));
        var fillet: f32 = bell(53.0 * (abs(radius - 1.146) - (0.169 + 0.391 * shape)));
        base = mix(vec3f(0.88, 0.41, 0.079) * (0.36 + 0.46 * fluting), vec3f(0.082, 0.31, 0.277) * (0.29 + grain + 0.61 * vein), gold);
        lit = vec3f(1.0, 0.39, 0.043) * fillet * (0.24 + 0.86 * glint);
        base *= 1.0 - detail * (0.46 * teeth * gold + 0.74 * rivets * (1.0 - gold));
        gloss = 1.03 - 0.51 * gold;
        var bead: f32 = bell(92.0 * (radius - 0.981 + 0.391 * shape));
        lit += vec3f(1.0, 0.52, 0.166) * (0.19 + 1.71 * glint) * (bead + 0.72 * smoothstep(1.65, 1.73, radius));
        // Align the engraved fan with the rotating tread, including the riser.
        var arc: f32 = angleOf(pos.xz) + t + floor(4.0 * pos.y + 0.5) * TAU / 12.0;
        var socket: f32 = length(vec2f(cell(arc * 12.0 / TAU), 5.7 * (radius - 1.146)));
        var enamel: f32 = aa(socket - 0.136, 2.1 * footprint);
        var studs: f32 = bell(41.0 * (socket - 0.154));
        var engraving: f32 = stripe(arc * 12.0 / TAU + 0.13 * sin(31.4 * radius), 0.069);
        base = mix(base, vec3f(0.084, 0.19, 0.31), enamel);
        base += vec3f(0.49, 0.18, 0.047) * gold * detail * engraving;
        lit += vec3f(0.61, 0.73, 0.41) * (studs + 0.71 * enamel) * detail * (0.21 + glint);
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
        var veil: f32 = exp(-0.46 * 0.113 * travel);
        var haze: vec3f = mix(sky * 0.28, sky, smoothstep(0.42, 0.86, 1.0 - veil));
        col = mix(sky, mix(haze, surface, veil), edgeFade * (1.0 - smoothstep(0.77 * 8.0, 8.0, travel)));
    }
    col += lacquer(tone + 0.09) * 0.053 * (0.041 * volume + 0.11 * bell(closest));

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
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(i))t.shaders[o]={...n}}t&&r&&(t.help=r);var v="tiles/spiralTreads",u="tiles",p="spiralTreads",d=t;export{d as default,v as effectId,p as effectName,r as help,u as namespace};
