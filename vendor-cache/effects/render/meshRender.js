/* render/meshRender */
var z=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var L=Object.freeze(["float","int","boolean","vec2","vec3","vec4","mat3","color","surface","volume","geometry","member","palette","button","string"]);var X=Object.freeze(["name","namespace","func","description","feature","tags","loopLevel","globals","passes","textures","textures3d","shaders","uniformLayout","uniformLayouts","paramAliases","openCategories","defaultProgram","hidden","deprecatedBy","externalTexture","externalMesh","builtinMeshes","outputTex","outputTex3d","outputGeo","outputXyz","outputVel","outputRgba","cooperatingGroups","tiling","tilingReason","samplingRadius","state","uniforms","onInit","onUpdate","onDestroy","asyncInit"]),H=Object.freeze(["onInit","onUpdate","onDestroy","asyncInit"]);var W=Object.freeze(["capabilities","includes"]);var Z="^[A-Za-z_][A-Za-z0-9_]*$",J="^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$";var D=Object.freeze(["parameters","textures"]),Q=Object.freeze(["id","version","description","options","bindings","dependencies","uploadOrientation","methods"]),ee=Object.freeze(["type","description","enum","minimum","maximum","required","properties","items"]),M=Object.freeze(["number","integer","string","boolean","object","array"]),ne=Object.freeze(["description","types","required"]),Y=Object.freeze(["parameters","resources"]),k=Object.freeze(["flipY","none"]),U=Object.freeze([...Object.getOwnPropertyNames(Object.prototype),"prototype"]);var ve=new RegExp(J),T=new RegExp(Z),xe=new Set([...H,...X,...W,...U,"starter"]),Oe=/^\s*(async\s+)?function\b|^\s*(async\s*)?\([^)]*\)\s*=>|^\s*(async\s+)?[A-Za-z_$][\w$]*\s*=>/,we=new Set(["number","integer"]);function g(n){return n!==null&&typeof n=="object"&&!Array.isArray(n)}function a(n,t,e){return{code:n,path:t,message:e}}function re(n){try{let t=n!==null&&(typeof n=="object"||typeof n=="function")?n.message:void 0;if(typeof t=="string"&&t.length>0)return t;if(t!=null)return String(t)}catch{}try{return String(n)}catch{try{return Object.prototype.toString.call(n)}catch{return"unformattable error"}}}function _(n,t){return n?`${n}.${t}`:String(t)}var te=64;function ie(n,t,e,o={copies:new Map,heights:new Map,open:new Set},r=0){if(n===null||typeof n=="boolean")return n;if(typeof n=="string"){if(Oe.test(n)){e.push(a("function-string",t,`${t||"the descriptor"} holds function source; a descriptor holds data only`));return}return n}if(typeof n=="number"){if(Number.isFinite(n))return n;e.push(a("invalid-value",t,`${t||"the descriptor"} is not a finite number`));return}if(typeof n=="function"){e.push(a("function-value",t,`${t||"the descriptor"} is a function; a descriptor holds data only`));return}if(typeof n!="object"){e.push(a("invalid-value",t,`${t||"the descriptor"} is a ${typeof n}, which is not JSON data`));return}try{return Ee(n,t,e,o,r)}catch(i){o.open.delete(n),e.push(a("invalid-value",t,`${t||"the descriptor"} could not be read: ${re(i)}`));return}}function $e(n,t){return n!==null&&typeof n=="object"?t.heights.get(n)??0:0}function Ee(n,t,e,o,r){let i=Object.getPrototypeOf(n),s=Array.isArray(n);if(!s&&i!==Object.prototype&&i!==null){e.push(a("invalid-value",t,`${t||"the descriptor"} is not a plain object`));return}if(o.open.has(n)){e.push(a("invalid-value",t,`${t||"the descriptor"} refers to itself`));return}let c=o.copies.has(n)?o.heights.get(n):0;if(r+c>=te){e.push(a("too-deep",t,`${t||"the descriptor"} nests deeper than ${te} levels`));return}if(o.copies.has(n))return o.copies.get(n);o.open.add(n);let f=s?[]:{},l=Reflect.ownKeys(n);if(s){let u=l.filter(h=>h!=="length");if(u.length!==n.length||u.some((h,O)=>h!==String(O))){e.push(a("invalid-value",t,`${t||"the descriptor"} is an array with a hole or a key that is not an index`)),o.open.delete(n);return}}for(let u of l){if(typeof u=="symbol"){e.push(a("invalid-value",t,`${t||"the descriptor"} has a symbol key, which is not JSON data`));continue}if(s&&u==="length")continue;let h=_(t,u);if(U.includes(u)){e.push(a("reserved-key",h,`${h} uses the reserved key ${u}`));continue}let O=Object.getOwnPropertyDescriptor(n,u);if(!("value"in O)){e.push(a("accessor-value",h,`${h} is an accessor; a descriptor holds data only`));continue}let $=ie(O.value,h,e,o,r+1);$!==void 0&&(f[u]=$)}o.open.delete(n);let p=0;for(let u of Object.values(f))u!==null&&typeof u=="object"&&(p=Math.max(p,1+$e(u,o)));return o.copies.set(n,f),o.heights.set(n,p),o.heights.set(f,p),f}function I(n,t=new Map){if(Array.isArray(n)){if(t.has(n))return`<Circular:${t.get(n)}>`;t.set(n,t.size);try{return`[${n.map(e=>I(e,t)).join(",")}]`}finally{t.delete(n)}}if(g(n)){if(t.has(n))return`<Circular:${t.get(n)}>`;t.set(n,t.size);try{return`{${Object.keys(n).sort().map(e=>`${JSON.stringify(e)}:${I(n[e],t)}`).join(",")}}`}finally{t.delete(n)}}return typeof n=="bigint"?`<BigInt:${n.toString()}>`:JSON.stringify(n)}function S(n,t,e,o,r){for(let i of Object.keys(n))t.includes(i)||o.push(a("unknown-field",_(e,i),`${_(e,i)} is not a field of ${r}`))}function oe(n,t){switch(t){case"integer":return Number.isInteger(n);case"number":return typeof n=="number"&&Number.isFinite(n);case"string":return typeof n=="string";case"boolean":return typeof n=="boolean";case"object":return g(n);case"array":return Array.isArray(n);default:return!1}}function F(n,t,e){if(!g(n)){e.push(a("invalid-value",t,`${t} must be an option schema object`));return}S(n,ee,t,e,"an option schema");let o=M.includes(n.type);o||e.push(a("invalid-value",`${t}.type`,`${t}.type must be one of ${M.join(", ")}`));for(let r of["minimum","maximum"])n[r]!==void 0&&(we.has(n.type)?typeof n[r]!="number"&&e.push(a("invalid-value",`${t}.${r}`,`${t}.${r} must be a number`)):e.push(a("invalid-value",`${t}.${r}`,`${t}.${r} belongs to a number or integer option`)));if(typeof n.minimum=="number"&&typeof n.maximum=="number"&&n.minimum>n.maximum&&e.push(a("invalid-value",`${t}.minimum`,`${t}.minimum is greater than its maximum`)),n.required!==void 0&&typeof n.required!="boolean"&&e.push(a("invalid-value",`${t}.required`,`${t}.required must be true or false`)),n.description!==void 0&&typeof n.description!="string"&&e.push(a("invalid-value",`${t}.description`,`${t}.description must be a string`)),n.enum!==void 0&&(!Array.isArray(n.enum)||n.enum.length===0?e.push(a("invalid-value",`${t}.enum`,`${t}.enum must be a non-empty list of values`)):o&&n.enum.forEach((r,i)=>{oe(r,n.type)||e.push(a("invalid-value",`${t}.enum.${i}`,`${t}.enum.${i} is not a ${n.type}`))})),n.properties!==void 0)if(n.type!=="object"||!g(n.properties))e.push(a("invalid-value",`${t}.properties`,`${t}.properties belongs to an object option, as an object of option schemas`));else for(let[r,i]of Object.entries(n.properties))T.test(r)||e.push(a("invalid-name",`${t}.properties.${r}`,`${t}.properties.${r}: an option name is an identifier`)),F(i,`${t}.properties.${r}`,e);n.items!==void 0&&(n.type!=="array"?e.push(a("invalid-value",`${t}.items`,`${t}.items belongs to an array option`)):F(n.items,`${t}.items`,e))}function je(n,t){(typeof n.id!="string"||!ve.test(n.id))&&t.push(a("invalid-value","id","id must be <owner>/<name>, in lower case letters, digits and hyphens")),(!Number.isInteger(n.version)||n.version<1)&&t.push(a("invalid-value","version","version must be a positive integer, the contract version"))}function ze(n,t){if(n!==void 0){if(!g(n)){t.push(a("invalid-value","bindings","bindings must be an object of binding kinds"));return}S(n,D,"bindings",t,"descriptor bindings");for(let e of D){let o=n[e];if(o!==void 0){if(!g(o)){t.push(a("invalid-value",`bindings.${e}`,`bindings.${e} must map role names to slots`));continue}for(let[r,i]of Object.entries(o)){let s=`bindings.${e}.${r}`;if(T.test(r)||t.push(a("invalid-name",s,`${s}: a role name is an identifier`)),!g(i)){t.push(a("invalid-value",s,`${s} must be a slot object`));continue}S(i,ne,s,t,"a binding slot"),i.types!==void 0&&(e!=="parameters"||!Array.isArray(i.types)||i.types.length===0||i.types.some(c=>!L.includes(c)))&&t.push(a("invalid-value",`${s}.types`,`${s}.types is a non-empty list of global types (${L.join(", ")}), for a parameter role`)),i.required!==void 0&&typeof i.required!="boolean"&&t.push(a("invalid-value",`${s}.required`,`${s}.required must be true or false`)),i.description!==void 0&&typeof i.description!="string"&&t.push(a("invalid-value",`${s}.description`,`${s}.description must be a string`))}}}}}function se(n,t,e,o){if(!Array.isArray(n)){e.push(a("invalid-value",t,`${t} must be a list of names`));return}let r=new Set;n.forEach((i,s)=>{if(r.has(i)){e.push(a("duplicate-name",`${t}.${s}`,`${t}.${s}: ${JSON.stringify(i)} is listed twice`));return}r.add(i),o(i,`${t}.${s}`)})}function Ie(n,t){let e=n.dependencies;if(e===void 0)return;if(!g(e)){t.push(a("invalid-value","dependencies","dependencies must be an object of dependency kinds"));return}S(e,Y,"dependencies",t,"descriptor dependencies");let o={parameters:g(n.bindings?.parameters)?Object.keys(n.bindings.parameters):[],resources:g(n.bindings?.textures)?Object.keys(n.bindings.textures):[]};for(let r of Y)e[r]!==void 0&&se(e[r],`dependencies.${r}`,t,(i,s)=>{o[r].includes(i)||t.push(a("unknown-binding",s,`${s}: ${JSON.stringify(i)} is not a ${r==="parameters"?"parameter":"texture"} role of bindings`))})}function B(n){let t=[],e;try{e=ie(n,"",t)}catch(r){return{descriptor:null,diagnostics:[a("invalid-value","",`the descriptor could not be read: ${re(r)}`)]}}if(t.length>0)return{descriptor:null,diagnostics:t};if(!g(e))return{descriptor:null,diagnostics:[a("invalid-value","","a capability descriptor is an object")]};if(S(e,Q,"",t,"a capability descriptor"),je(e,t),e.description!==void 0&&typeof e.description!="string"&&t.push(a("invalid-value","description","description must be a string")),e.options!==void 0)if(!g(e.options))t.push(a("invalid-value","options","options must be an object of option schemas"));else for(let[r,i]of Object.entries(e.options))T.test(r)||t.push(a("invalid-name",`options.${r}`,`options.${r}: an option name is an identifier`)),F(i,`options.${r}`,t);ze(e.bindings,t),Ie(e,t);let o=g(e.bindings?.textures)&&Object.keys(e.bindings.textures).length>0;return(e.uploadOrientation!==void 0||o)&&(k.includes(e.uploadOrientation)||t.push(a("invalid-value","uploadOrientation",`uploadOrientation must be ${k.join(" or ")}; a descriptor that binds a texture states it`))),e.methods!==void 0&&se(e.methods,"methods",t,(r,i)=>{(typeof r!="string"||!T.test(r)||xe.has(r)||r.startsWith("_"))&&t.push(a("invalid-name",i,`${i}: a method name is an identifier that is not private (no leading underscore), a lifecycle hook or a field of an effect`))}),t.length>0?{descriptor:null,diagnostics:t}:{descriptor:e,diagnostics:t}}function Ce(n,t){return I(n)===I(t)}function Se(n,t="capabilityDescriptors"){let e=[],o=[],r=typeof t=="function"?t:s=>`${t}.${s}`;if(n==null)return{descriptors:e,diagnostics:o};if(!Array.isArray(n))return{descriptors:e,diagnostics:[a("invalid-value",typeof t=="string"?t:"","capability descriptors are a list")]};let i=[];return n.forEach((s,c)=>{let f=r(c),l=B(s);for(let u of l.diagnostics)o.push({...u,path:u.path?_(f,u.path):f});if(!l.descriptor)return;let p=e.findIndex(u=>u.id===l.descriptor.id&&u.version===l.descriptor.version);if(p>=0){Ce(e[p],l.descriptor)||o.push(a("conflicting-descriptor",f,`${f}: ${l.descriptor.id} version ${l.descriptor.version} differs from its descriptor at ${i[p]}`));return}e.push(l.descriptor),i.push(f)}),{descriptors:e,diagnostics:o}}function ae(n,t,e,o,r=new Set){if(!oe(n,t.type)){o.push(a("invalid-option",e,`${e} must be ${t.type==="integer"||t.type==="object"||t.type==="array"?"an":"a"} ${t.type}`));return}if(t.enum&&!t.enum.some(i=>I(i)===I(n))&&o.push(a("invalid-option",e,`${e} must be one of ${t.enum.map(i=>JSON.stringify(i)).join(", ")}`)),t.minimum!==void 0&&n<t.minimum&&o.push(a("invalid-option",e,`${e} must be at least ${t.minimum}`)),t.maximum!==void 0&&n>t.maximum&&o.push(a("invalid-option",e,`${e} must be at most ${t.maximum}`)),t.type==="object"&&ce(n,t.properties??{},e,o,r),t.type==="array"&&t.items){if(r.has(n)){o.push(a("circular-value",e,`${e} references itself`));return}r.add(n);try{n.forEach((i,s)=>ae(i,t.items,`${e}.${s}`,o,r))}finally{r.delete(n)}}}function ce(n,t,e,o,r=new Set){if(r.has(n)){o.push(a("circular-value",e,`${e} references itself`));return}r.add(n);try{for(let i of Object.keys(n))Object.hasOwn(t,i)||o.push(a("unknown-option",`${e}.${i}`,`${e}.${i} is not an option of this capability`));for(let[i,s]of Object.entries(t))Object.hasOwn(n,i)?ae(n[i],s,`${e}.${i}`,o,r):s.required&&o.push(a("missing-option",`${e}.${i}`,`${e}.${i} is required by this capability`))}finally{r.delete(n)}}function Pe(n,t,e,o,r){for(let i of D){let s=t.bindings?.[i]??{},c=g(n.bindings?.[i])?n.bindings[i]:{};for(let[f,l]of Object.entries(c)){let p=`${o}.bindings.${i}.${f}`;if(!Object.hasOwn(s,f)){r.push(a("unknown-binding",p,`${p}: ${t.id} version ${t.version} has no ${i} role ${f}`));continue}let u=s[f].types,O=(g(e)&&Object.hasOwn(e,l)?e[l]:void 0)?.type;i==="parameters"&&u&&!u.includes(O)&&r.push(a("invalid-binding",p,`${p}: the role takes a ${u.join(" or ")} global, and ${l} is ${O}`))}for(let[f,l]of Object.entries(s))l.required&&!Object.hasOwn(c,f)&&r.push(a("missing-binding",`${o}.bindings.${i}.${f}`,`${o}.bindings.${i}.${f}: ${t.id} version ${t.version} needs this role bound`))}}function le(n,t=[],e="capabilityDescriptors"){let o=Se(t,e),r=[...o.diagnostics],i=[];return(Array.isArray(n?.capabilities)?n.capabilities:[]).forEach((c,f)=>{let l=`capabilities.${f}`;if(!g(c)){r.push(a("invalid-value",l,`${l} must be a capability declaration object`));return}let p=o.descriptors.filter(h=>h.id===c.id),u=p.find(h=>h.version===c.version);if(!u){p.length>0?r.push(a("unsupported-capability-version",`${l}.version`,`${l}.version: ${c.id} is described for version ${p.map(h=>h.version).join(", ")}, not ${c.version}`)):i.push({id:c.id,version:c.version});return}ce(g(c.options)?c.options:{},u.options??{},`${l}.options`,r),Pe(c,u,n.globals,l,r)}),{diagnostics:r,complete:r.length===0&&i.length===0,unresolved:i,descriptors:o.descriptors}}function C(n,t,e){return{code:n,path:t,message:e}}function fe(n){let t=new Error(`Portable capability: ${n.map(e=>e.path?`${e.message} (${e.path})`:e.message).join("; ")}`);return t.diagnostics=n,t}var V=(n,t)=>`${n}@${t}`;function De(){let n=new Map;return Object.freeze({register(t={}){let{id:e,version:o,descriptor:r,create:i}=t&&typeof t=="object"?t:{},s=B(r);if(!s.descriptor)throw fe(s.diagnostics.map(l=>({...l,path:l.path?`descriptor.${l.path}`:"descriptor"})));let c=[];if((s.descriptor.id!==e||s.descriptor.version!==o)&&c.push(C("invalid-descriptor","descriptor",`the descriptor describes ${s.descriptor.id} version ${s.descriptor.version}, not ${e} version ${o}`)),typeof i!="function"&&c.push(C("invalid-provider","create","create must be a function")),n.has(V(e,o))&&c.push(C("duplicate-provider","id",`a provider of ${e} version ${o} is already registered`)),c.length>0)throw fe(c);let f=Object.freeze({id:e,version:o,descriptor:Object.freeze(s.descriptor),create:i});return n.set(V(e,o),f),f},get(t,e){return n.get(V(t,e))??null},versions(t){return[...n.values()].filter(e=>e.id===t).map(e=>e.version)},list(){return[...n.values()].map(({id:t,version:e,descriptor:o})=>({id:t,version:e,descriptor:o}))}})}var E=De();function pe(n,t=E){let e=t??E;if(typeof e!="object"||typeof e.get!="function")throw new TypeError("resolvePortableCapabilities requires a capability registry");let o=Array.isArray(n?.capabilities)?n.capabilities:[],r=[],i=[];return o.forEach((s,c)=>{if(!s||typeof s!="object"){i.push(C("invalid-capability",`capabilities.${c}`,"capability declaration must be an object"));return}let f=e.get(s.id,s.version);if(f){r.push({declaration:s,provider:f});return}let l=typeof e.versions=="function"?e.versions(s.id):[];i.push(l.length>0?C("incompatible-provider",`capabilities.${c}.version`,`${s.id} is provided for version ${l.join(", ")}, not ${s.version}`):C("missing-provider",`capabilities.${c}`,`no provider is registered for capability ${s.id} version ${s.version}`))}),i.length===0&&i.push(...le(n,r.map(s=>s.provider.descriptor)).diagnostics),{resolved:i.length===0?r:[],diagnostics:i}}var Te=new WeakMap;function ue(n,{dependencies:t,resources:e=[]}){Te.set(n,Object.freeze({dependencies:Object.freeze([...t]),resources:Object.freeze([...e])}))}function de(n,t){if(!n||typeof n!="object")throw new TypeError("providerContext requires an asyncInit context object");let e=t&&typeof t=="object"?t.uploadOrientation??"flipY":"flipY";return{...n,updateTexture:(o,r)=>n.updateTexture(o,r,{orientation:e})}}function me(n,t){let e=Array.isArray(t?.dependencies?.parameters)?t.dependencies.parameters:[],o=n?.bindings?.parameters&&typeof n.bindings.parameters=="object"?n.bindings.parameters:{};return e.filter(r=>Object.hasOwn(o,r)).map(r=>o[r])}function he(n,t){let e=Array.isArray(t?.dependencies?.resources)?t.dependencies.resources:[],o=n?.bindings?.textures&&typeof n.bindings.textures=="object"?n.bindings.textures:{};return e.filter(r=>Object.hasOwn(o,r)).map(r=>o[r])}var _e=new WeakMap;var Ze=Object.freeze({catalog:!0}),Ae=["onInit","onUpdate","asyncInit","onDestroy"];function Re(n){if(typeof n=="string")return n;if(typeof n=="symbol")return n.toString();try{return String(n)}catch{try{let t=JSON.stringify(n);if(typeof t=="string")return t}catch{}try{return Object.prototype.toString.call(n)}catch{return"[unformattable]"}}}function Ne(n){let t=n;try{n!=null&&n.message!==void 0&&(t=n.message)}catch{t=n}return Re(t)}function A(n){let t=new Error(`Portable effect: ${n.map(e=>e.path?`${e.message} (${e.path})`:e.message).join("; ")}`);return t.diagnostics=n,t}function Le(n,t,e){let o=`capabilities.${e}`,r=`${t.id} version ${t.version}`;if(n===null||typeof n!="object"||Array.isArray(n))return[{code:"invalid-provider",path:o,message:`the provider of ${r} returned no lifecycle object`}];let i=[];for(let p of Ae)n[p]!==void 0&&typeof n[p]!="function"&&i.push({code:"invalid-provider",path:o,message:`the provider of ${r} gave a ${p} that is not a function`});let s=Array.isArray(t.descriptor?.methods)?t.descriptor.methods:[],c=n.methods!==void 0,f=c&&n.methods!==null&&typeof n.methods=="object"&&!Array.isArray(n.methods)?n.methods:null;c&&!f&&i.push({code:"invalid-provider",path:o,message:`the provider of ${r} gave methods that is not an object`});let l=f?Object.keys(f):[];for(let p of s)typeof f?.[p]!="function"&&i.push({code:"invalid-provider",path:o,message:`the provider of ${r} does not give the method ${p} that its descriptor names`});for(let p of l)s.includes(p)||i.push({code:"invalid-provider",path:o,message:`the provider of ${r} gives a method ${p} that its descriptor does not name`});return i}function ge(n){let{fields:t,hooks:e,methods:o,attach:r}=Me(n,{capabilities:E,host:{},recordEmptyUse:!1});return{fields:t,hooks:e,methods:o,attach:r}}function Me(n,{capabilities:t,host:e,recordEmptyUse:o}){let{resolved:r,diagnostics:i}=pe(n,t);if(i.length>0)throw A(i);let s=[],c=[];try{r.forEach(({declaration:m,provider:d},y)=>{let b=new AbortController;s.push(b);let x=Object.fromEntries(Object.entries(m.bindings?.parameters??{}).map(([N,q])=>[N,n.globals?.[q]?.uniform??q])),v=d.create({options:structuredClone(m.options??{}),bindings:structuredClone(m.bindings??{}),uniforms:x,host:e,signal:b.signal}),j=Le(v,d,y);if(j.length>0)throw A(j);c.push(v)})}catch(m){for(let b of s)b.abort();let d=!1;try{d=!!m?.diagnostics}catch{d=!1}if(d)throw m;let y=Ne(m);throw A([{code:"failed-provider",path:`capabilities.${c.length}`,message:`a provider failed to create its lifecycle: ${y}`}])}let f=m=>c.some(d=>typeof d[m]=="function"),l={...n};delete l.capabilities,delete l.includes,delete l.starter;let p={};f("onInit")&&(p.onInit=function(){for(let d of c)d.onInit?.call(this)}),f("onUpdate")&&(p.onUpdate=function(d){let y={};for(let b of c){let x=b.onUpdate?.call(this,d);if(x&&typeof x=="object")for(let[v,j]of Object.entries(x))Object.defineProperty(y,v,{value:j,writable:!0,enumerable:!0,configurable:!0})}return y}),f("asyncInit")&&(p.asyncInit=async function(d){for(let[y,b]of c.entries()){if(y>0&&d.isCancelled())return;b.asyncInit&&await b.asyncInit.call(this,de(d,r[y].provider.descriptor))}}),f("onDestroy")&&(p.onDestroy=function(){for(let d of[...c].reverse())d.onDestroy?.call(this)});let u={},h=new Map,O=[],$;try{let m=new z({...l,...p});if(c.forEach((b,x)=>{for(let v of Object.keys(b.methods??{}))if(v.startsWith("_")||v in m)O.push({code:"invalid-provider",path:`capabilities.${x}`,message:`the method ${v} would replace a member of the effect`});else if(h.has(v))O.push({code:"duplicate-method",path:`capabilities.${x}`,message:`the method ${v} is also added by capabilities.${h.get(v)}`});else{h.set(v,x);let j=b.methods[v];u[v]=function(...N){return j.apply(this,N)}}}),O.length>0)throw A(O);let d=[...new Set(r.flatMap(({declaration:b,provider:x})=>me(b,x.descriptor)))],y=[...new Set(r.flatMap(({declaration:b,provider:x})=>he(b,x.descriptor)))];$=r.length>0&&(o||d.length||y.length)?{dependencies:d,resources:y}:null}catch(m){for(let d of s)d.abort();throw m}return{fields:l,hooks:p,methods:u,controllers:s,attach(m){for(let[d,y]of Object.entries(u))d in m||(m[d]=y);$&&ue(m,{dependencies:[...$.dependencies],resources:[...$.resources]}),_e.set(m,s)}}}var P=Object.freeze({id:"noisemaker/program-camera",version:1,description:"Renderer-owned program camera matrices and view scalars in backend clip space",dependencies:{parameters:[],resources:[]},methods:[]}),Ye=[["viewMatrix",16],["projectionMatrix",16],["inverseViewProjection",16],["viewPosition",3]],ke=["viewNear","viewFar","viewTanHalfFov","viewOrthoHeight"];function G(n){let t=new Error(`ERR_PORTABLE_EXECUTION_CAPABILITY: noisemaker/program-camera@1 requires renderer global ${n}`);throw t.code="ERR_PORTABLE_EXECUTION_CAPABILITY",t.capability=P.id,t.version=P.version,t.uniform=n,t}var R=Object.freeze({id:P.id,version:P.version,descriptor:P,create(){return{onUpdate(n){let t=n?.uniforms;for(let[e,o]of Ye){let r=t?.[e];(!Array.isArray(r)&&!ArrayBuffer.isView(r)||r.length!==o)&&G(e);for(let i=0;i<o;i++)Number.isFinite(r[i])||G(e)}for(let e of ke)Number.isFinite(t?.[e])||G(e)}}}});E.get(R.id,R.version)||E.register(R);var K=ge({name:"Mesh Render",namespace:"render",func:"meshRender",description:"Render meshes with Blinn-Phong lighting",tags:["mesh","geometry"],globals:{scale:{type:"float",default:1,min:.01,max:10,randMin:.1,randMax:1,uniform:"meshScale",ui:{label:"mesh scale",control:"slider",category:"mesh"}},offset:{type:"vec3",default:[0,0,0],min:-5,max:5,step:.01,randChance:0,uniform:"meshOffset",ui:{label:"mesh offset",control:"vector3",category:"mesh"}},rotation:{type:"vec3",default:[0,0,0],min:-180,max:180,step:.1,uniform:"rotation",ui:{label:"rotation",control:"vector3",category:"view"}},translation:{type:"vec3",default:[0,0,0],min:-100,max:100,step:.01,randChance:0,uniform:"translation",ui:{label:"translation",control:"vector3",category:"view"}},zoom:{type:"float",default:1,min:.01,max:100,step:.01,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},lightDirection:{type:"vec3",default:[.5,.7,.5],uniform:"lightDirection",ui:{label:"direction",control:"vector3",category:"lighting"}},diffuseColor:{type:"color",default:[1,1,1],uniform:"diffuseColor",ui:{label:"color",control:"color",category:"diffuse"}},diffuseIntensity:{type:"float",default:.7,min:0,max:2,step:.01,uniform:"diffuseIntensity",ui:{label:"intensity",control:"slider",category:"diffuse"}},specularColor:{type:"color",default:[1,1,1],uniform:"specularColor",ui:{label:"color",control:"color",category:"specular"}},specularIntensity:{type:"float",default:.3,min:0,max:2,step:.01,uniform:"specularIntensity",ui:{label:"intensity",control:"slider",category:"specular"}},shininess:{type:"int",default:32,min:1,max:256,step:1,uniform:"shininess",ui:{label:"shininess",control:"slider",category:"specular"}},ambientColor:{type:"color",default:[.1,.1,.1],uniform:"ambientColor",ui:{label:"ambient color",control:"color",category:"ambient"}},rimIntensity:{type:"float",default:.15,min:0,max:1,step:.01,uniform:"rimIntensity",ui:{label:"rim intensity",control:"slider",category:"rim"}},rimPower:{type:"float",default:3,min:.5,max:8,step:.1,uniform:"rimPower",ui:{label:"rim power",control:"slider",category:"rim"}},meshColor:{type:"color",default:[.8,.8,.8],uniform:"meshColor",ui:{label:"base color",control:"color",category:"material"}},bgColor:{type:"color",default:[.1,.1,.15],uniform:"bgColor",ui:{label:"bg color",control:"color",category:"material"}},bgAlpha:{type:"float",default:1,min:0,max:1,step:.01,uniform:"bgAlpha",ui:{label:"bg opacity",control:"slider",category:"material"}},wireframe:{type:"int",default:0,uniform:"wireframe",choices:{solid:0,wireframe:1},ui:{label:"render mode",control:"dropdown",category:"material"}}},passes:[{name:"clear",program:"clear",inputs:{},uniforms:{bgColor:"bgColor",bgAlpha:"bgAlpha"},outputs:{fragColor:"outputTex"}},{name:"render",program:"render",drawMode:"triangles",count:"input",blend:!1,inputs:{inputTex:"inputTex",meshPositions:"global_mesh0_positions",meshNormals:"global_mesh0_normals"},uniforms:{meshScale:"meshScale",meshOffset:"meshOffset",rotation:"rotation",translation:"translation",zoom:"zoom",lightDirection:"lightDirection",diffuseColor:"diffuseColor",diffuseIntensity:"diffuseIntensity",specularColor:"specularColor",specularIntensity:"specularIntensity",shininess:"shininess",ambientColor:"ambientColor",rimIntensity:"rimIntensity",rimPower:"rimPower",meshColor:"meshColor",wireframe:"wireframe"},outputs:{fragColor:"outputTex"}}],textures:{},defaultProgram:`search render
migration 10
camera(pos: [0, 0, 10], target: [0, 0, 0], up: [0, 1, 0], fov: 60, height: 2)

meshLoader()
  .meshRender(offset: vec3(0.35, 0.2, 0), rotation: vec3(-20, 30, 0), translation: vec3(0, 0, 0), zoom: 1, specularIntensity: 0.5, shininess: 16)
  .write(o0)`,capabilities:[{id:"noisemaker/program-camera",version:1}],tiling:"none",tilingReason:"reads shared mesh buffers and rasterizes triangles across the full frame",cooperatingGroups:[{group:"mesh",role:"reader",resources:{global_mesh0_positions:"read",global_mesh0_normals:"read"}}],loopLevel:"exact"}),Ue=new class extends z{constructor(){super(),Object.assign(this,structuredClone(K.fields)),K.attach(this)}onUpdate(...n){return K.hooks.onUpdate.apply(this,n)}},w=Ue;var be={clear:{glsl:`#version 300 es
precision highp float;

// Clear pass - fill with background color (premultiplied alpha)

uniform vec3 bgColor;
uniform float bgAlpha;

out vec4 fragColor;

void main() {
    fragColor = vec4(bgColor * bgAlpha, bgAlpha);
}
`,wgsl:`// Clear pass - fill with background color (premultiplied alpha)

struct Uniforms {
    bgColor: vec3<f32>,
    bgAlpha: f32,
};

@group(0) @binding(0) var<uniform> u: Uniforms;

@fragment
fn main(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
    return vec4<f32>(u.bgColor * u.bgAlpha, u.bgAlpha);
}
`},render:{vertex:`#version 300 es
precision highp float;

// Mesh Render Vertex Shader
// Reads vertex data from mesh textures and projects through the program camera

uniform sampler2D meshPositions;
uniform sampler2D meshNormals;
uniform vec2 resolution;
uniform float aspect;

// Mesh model transform uniforms
uniform float meshScale;
uniform vec3 meshOffset;
uniform vec3 rotation;
uniform vec3 translation;
uniform float zoom;

// Program camera view globals (VIEW_GLOBALS)
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float viewNear;
uniform float viewFar;
uniform float viewTanHalfFov;
uniform float viewOrthoHeight;

// Output to fragment shader
out vec3 vNormal;
out vec2 vUV;
out vec3 vPosition;
out vec3 vViewDir;

// Prevent FMA contraction and algebraic reassociation across backends.
float pin(float x) {
    float bound = 1e30 * resolution.x;
    return min(max(x, -bound), bound);
}

vec3 pin3(vec3 v) {
    vec3 bound = vec3(1e30 * resolution.x);
    return min(max(v, -bound), bound);
}

// Sine and cosine of an angle in degrees, matching across GLSL and WGSL.
vec2 sinCosDegrees(float degrees) {
    float q = floor(pin(degrees * 0.011111111111111112) + 0.5);
    float x = pin(pin(degrees - pin(q * 90.0)) * 0.017453292519943295);
    float z = pin(x * x);
    float p = pin(pin(-1.9515295891e-4 * z) + 8.3321608736e-3);
    p = pin(pin(p * z) - 1.6666654611e-1);
    float s = pin(pin(p * pin(z * x)) + x);
    p = pin(pin(2.443315711809948e-5 * z) - 1.388731625493765e-3);
    p = pin(pin(p * z) + 4.166664568298827e-2);
    float c = pin(pin(pin(p * pin(z * z)) - pin(0.5 * z)) + 1.0);
    int quarter = int(q) - 4 * int(floor(q * 0.25));
    if (quarter == 1) return vec2(c, -s);
    if (quarter == 2) return vec2(-s, -c);
    if (quarter == 3) return vec2(-c, s);
    return vec2(s, c);
}

// Right-handed Euler rotation about X, then Y, then Z (R = Rz * Ry * Rx), in degrees.
vec3 rotateXYZ(vec3 p, vec3 deg) {
    vec2 ax = sinCosDegrees(deg.x);
    vec2 ay = sinCosDegrees(deg.y);
    vec2 az = sinCosDegrees(deg.z);
    vec3 s = vec3(ax.x, ay.x, az.x);
    vec3 c = vec3(ax.y, ay.y, az.y);
    p = pin3(vec3(p.x, pin(p.y * c.x) - pin(p.z * s.x), pin(p.y * s.x) + pin(p.z * c.x)));
    p = pin3(vec3(pin(p.x * c.y) + pin(p.z * s.y), p.y, pin(p.z * c.y) - pin(p.x * s.y)));
    return pin3(vec3(pin(p.x * c.z) - pin(p.y * s.z), pin(p.x * s.z) + pin(p.y * c.z), p.z));
}

void main() {
    // Get texture dimensions to compute texel coordinates
    ivec2 texSize = textureSize(meshPositions, 0);
    int texWidth = texSize.x;

    // Compute texel coordinate from vertex ID
    int x = gl_VertexID % texWidth;
    int y = gl_VertexID / texWidth;

    // Read vertex data from textures
    vec4 posData = texelFetch(meshPositions, ivec2(x, y), 0);
    vec4 normalData = texelFetch(meshNormals, ivec2(x, y), 0);

    // Model transform: scale, pre-rotation offset, right-handed object rotation, world translation
    vec3 position = posData.xyz * meshScale + meshOffset;
    vec3 worldPos = rotateXYZ(position, rotation) + translation;
    vec3 worldNormal = rotateXYZ(normalData.xyz, rotation);

    // Transform into the program camera's view space
    vec3 viewPos = (viewMatrix * vec4(worldPos, 1.0)).xyz;

    // Orthographic projection using the program camera's height, aspect and zoom,
    // routed through projectionMatrix for tiled sub-frustum and backend clip conversion.
    vec2 ndc = (2.0 * viewPos.xy / (max(viewOrthoHeight, 0.0001) * vec2(aspect, 1.0))) * zoom;
    vec4 tileXY = projectionMatrix * vec4(ndc.x * aspect * viewTanHalfFov, ndc.y * viewTanHalfFov, -1.0, 1.0);
    float zGL = (-2.0 * viewPos.z - (viewFar + viewNear)) / max(viewFar - viewNear, 0.0001);

    gl_Position = vec4(tileXY.xy, zGL * tileXY.w, tileXY.w);
    vNormal = worldNormal;
    vUV = vec2(float(x) / float(texWidth), float(y) / float(texSize.y));
    vPosition = worldPos;
    vViewDir = normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]));
}
`,fragment:`#version 300 es
precision highp float;

// Mesh Render Fragment Shader
// Blinn-Phong lighting with diffuse, specular, ambient, and rim

// Lighting uniforms
uniform vec3 lightDirection;
uniform vec3 diffuseColor;
uniform float diffuseIntensity;
uniform vec3 specularColor;
uniform float specularIntensity;
uniform float shininess;
uniform vec3 ambientColor;
uniform float rimIntensity;
uniform float rimPower;
uniform vec3 meshColor;
uniform int wireframe;

in vec3 vNormal;
in vec2 vUV;
in vec3 vPosition;
in vec3 vViewDir;

out vec4 fragColor;

void main() {
    // Normalize inputs
    vec3 normal = normalize(vNormal);
    vec3 lightDir = dot(lightDirection, lightDirection) > 0.000001
        ? normalize(lightDirection)
        : vec3(0.0, 1.0, 0.0);

    // View direction from the program camera (pointing toward the camera)
    vec3 viewDir = normalize(vViewDir);

    // Ambient lighting
    vec3 ambient = ambientColor * meshColor;

    // Diffuse lighting (Lambertian)
    float diffuseFactor = max(dot(normal, lightDir), 0.0);
    vec3 diffuse = diffuseColor * diffuseFactor * meshColor * diffuseIntensity;

    // Specular lighting (Blinn-Phong)
    vec3 halfVec = lightDir + viewDir;
    float specularFactor = 0.0;
    if (dot(halfVec, halfVec) > 0.000001) {
        float specAngle = max(dot(normalize(halfVec), normal), 0.0);
        specularFactor = specAngle > 0.0 ? pow(specAngle, shininess) : 0.0;
    }
    vec3 specular = specularColor * specularFactor * specularIntensity;

    // Fresnel rim lighting
    float rimBase = max(1.0 - max(dot(normal, viewDir), 0.0), 0.0);
    float rim = rimBase > 0.0 ? pow(rimBase, rimPower) : 0.0;
    vec3 rimLight = vec3(rim) * rimIntensity;

    // Combine lighting
    vec3 color = ambient + diffuse + specular + rimLight;

    // Wireframe mode: draw edges only
    if (wireframe == 1) {
        // Use screen-space derivatives to detect edges
        vec3 ndx = dFdx(vNormal);
        vec3 ndy = dFdy(vNormal);
        float normalEdge = length(ndx) + length(ndy);

        if (normalEdge < 0.1) {
            discard;  // Discard interior pixels
        }
        color = meshColor;  // Wireframe is flat colored
    }

    // Gamma correction
    color = pow(max(color, vec3(0.0)), vec3(1.0 / 2.2));

    fragColor = vec4(color, 1.0);
}
`,wgsl:`// Mesh Render Shader - Combined vertex and fragment
// Blinn-Phong lighting with diffuse, specular, ambient, and rim

struct Uniforms {
    resolution: vec2<f32>,
    aspect: f32,
    meshScale: f32,
    meshOffset: vec3<f32>,
    zoom: f32,
    rotation: vec3<f32>,
    viewNear: f32,
    translation: vec3<f32>,
    viewFar: f32,
    lightDirection: vec3<f32>,
    viewTanHalfFov: f32,
    diffuseColor: vec3<f32>,
    viewOrthoHeight: f32,
    specularColor: vec3<f32>,
    diffuseIntensity: f32,
    ambientColor: vec3<f32>,
    specularIntensity: f32,
    meshColor: vec3<f32>,
    shininess: f32,
    rimIntensity: f32,
    rimPower: f32,
    wireframe: i32,
    viewMatrix: mat4x4<f32>,
    projectionMatrix: mat4x4<f32>,
};

struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) @interpolate(perspective, center) normal: vec3<f32>,
    @location(1) @interpolate(perspective, center) uv: vec2<f32>,
    @location(2) @interpolate(perspective, center) worldPos: vec3<f32>,
    @location(3) @interpolate(perspective, center) viewDir: vec3<f32>,
};

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var meshPositions: texture_2d<f32>;
@group(0) @binding(2) var meshNormals: texture_2d<f32>;

// Prevent FMA contraction and algebraic reassociation across backends.
fn pin(x: f32) -> f32 {
    let bound = 1e30 * u.resolution.x;
    return min(max(x, -bound), bound);
}

fn pin3(v: vec3<f32>) -> vec3<f32> {
    let bound = vec3<f32>(1e30 * u.resolution.x);
    return min(max(v, -bound), bound);
}

// Sine and cosine of an angle in degrees, matching across GLSL and WGSL.
fn sinCosDegrees(degrees: f32) -> vec2<f32> {
    let q = floor(pin(degrees * 0.011111111111111112) + 0.5);
    let x = pin(pin(degrees - pin(q * 90.0)) * 0.017453292519943295);
    let z = pin(x * x);
    var p = pin(pin(-1.9515295891e-4 * z) + 8.3321608736e-3);
    p = pin(pin(p * z) - 1.6666654611e-1);
    let s = pin(pin(p * pin(z * x)) + x);
    p = pin(pin(2.443315711809948e-5 * z) - 1.388731625493765e-3);
    p = pin(pin(p * z) + 4.166664568298827e-2);
    let c = pin(pin(pin(p * pin(z * z)) - pin(0.5 * z)) + 1.0);
    let quarter = i32(q) - 4 * i32(floor(q * 0.25));
    if (quarter == 1) { return vec2<f32>(c, -s); }
    if (quarter == 2) { return vec2<f32>(-s, -c); }
    if (quarter == 3) { return vec2<f32>(-c, s); }
    return vec2<f32>(s, c);
}

// Right-handed Euler rotation about X, then Y, then Z (R = Rz * Ry * Rx), in degrees.
fn rotateXYZ(input: vec3<f32>, deg: vec3<f32>) -> vec3<f32> {
    let ax = sinCosDegrees(deg.x);
    let ay = sinCosDegrees(deg.y);
    let az = sinCosDegrees(deg.z);
    let s = vec3<f32>(ax.x, ay.x, az.x);
    let c = vec3<f32>(ax.y, ay.y, az.y);
    var p = pin3(vec3<f32>(input.x, pin(input.y * c.x) - pin(input.z * s.x), pin(input.y * s.x) + pin(input.z * c.x)));
    p = pin3(vec3<f32>(pin(p.x * c.y) + pin(p.z * s.y), p.y, pin(p.z * c.y) - pin(p.x * s.y)));
    return pin3(vec3<f32>(pin(p.x * c.z) - pin(p.y * s.z), pin(p.x * s.z) + pin(p.y * c.z), p.z));
}

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
    var out: VertexOutput;

    // Get texture dimensions
    let texSize = textureDimensions(meshPositions, 0);
    let texWidth = i32(texSize.x);

    // Compute texel coordinate from vertex ID
    let vertexID = i32(vertexIndex);
    let x = vertexID % texWidth;
    let y = vertexID / texWidth;

    // Read vertex data
    let posData = textureLoad(meshPositions, vec2<i32>(x, y), 0);
    let normalData = textureLoad(meshNormals, vec2<i32>(x, y), 0);

    // Model transform: scale, pre-rotation offset, right-handed object rotation, world translation
    let position = posData.xyz * u.meshScale + u.meshOffset;
    let worldPos = rotateXYZ(position, u.rotation) + u.translation;
    let worldNormal = rotateXYZ(normalData.xyz, u.rotation);

    // Transform into the program camera's view space
    let viewPos = (u.viewMatrix * vec4<f32>(worldPos, 1.0)).xyz;

    // Orthographic projection using the program camera's height, aspect and zoom,
    // routed through projectionMatrix for tiled sub-frustum and backend clip conversion.
    let ndc = (2.0 * viewPos.xy / (max(u.viewOrthoHeight, 0.0001) * vec2<f32>(u.aspect, 1.0))) * u.zoom;
    let tileXY = u.projectionMatrix * vec4<f32>(ndc.x * u.aspect * u.viewTanHalfFov, ndc.y * u.viewTanHalfFov, -1.0, 1.0);
    let zGL = (-2.0 * viewPos.z - (u.viewFar + u.viewNear)) / max(u.viewFar - u.viewNear, 0.0001);
    let clipZ = (zGL + 1.0) * 0.5;

    out.position = vec4<f32>(tileXY.xy, clipZ * tileXY.w, tileXY.w);
    out.normal = worldNormal;
    out.uv = vec2<f32>(f32(x) / f32(texWidth), f32(y) / f32(i32(texSize.y)));
    out.worldPos = worldPos;
    out.viewDir = normalize(vec3<f32>(u.viewMatrix[0][2], u.viewMatrix[1][2], u.viewMatrix[2][2]));

    return out;
}

@fragment
fn main(in: VertexOutput) -> @location(0) vec4<f32> {
    // Normalize inputs
    let normal = normalize(in.normal);
    var lightDir = vec3<f32>(0.0, 1.0, 0.0);
    if (dot(u.lightDirection, u.lightDirection) > 0.000001) {
        lightDir = normalize(u.lightDirection);
    }

    // View direction from the program camera (pointing toward the camera)
    let viewDir = normalize(in.viewDir);

    // Ambient lighting
    let ambient = u.ambientColor * u.meshColor;

    // Diffuse lighting (Lambertian)
    let diffuseFactor = max(dot(normal, lightDir), 0.0);
    let diffuse = u.diffuseColor * diffuseFactor * u.meshColor * u.diffuseIntensity;

    // Specular lighting (Blinn-Phong)
    let halfVec = lightDir + viewDir;
    var specularFactor = 0.0;
    if (dot(halfVec, halfVec) > 0.000001) {
        let specAngle = max(dot(normalize(halfVec), normal), 0.0);
        if (specAngle > 0.0) {
            specularFactor = pow(specAngle, u.shininess);
        }
    }
    let specular = u.specularColor * specularFactor * u.specularIntensity;

    // Fresnel rim lighting
    let rimBase = max(1.0 - max(dot(normal, viewDir), 0.0), 0.0);
    var rim = 0.0;
    if (rimBase > 0.0) {
        rim = pow(rimBase, u.rimPower);
    }
    let rimLight = vec3<f32>(rim) * u.rimIntensity;

    // Combine lighting
    var color = ambient + diffuse + specular + rimLight;

    // Wireframe mode (simplified - just flat color)
    if (u.wireframe == 1) {
        color = u.meshColor;
    }

    // Gamma correction
    color = pow(max(color, vec3<f32>(0.0)), vec3<f32>(1.0 / 2.2));

    return vec4<f32>(color, 1.0);
}
`}},ye=`# Mesh Render

**Note:** Mesh rendering is a proof of concept. The mesh loader currently only supports OBJ format.

Renders the triangle mesh that the host uploaded to the \`mesh0\` mesh surface textures, using the triangles draw mode, viewed orthographically through the program camera.

## Usage

\`\`\`
meshLoader().meshRender(scale: 1.5, offset: vec3(0, -0.5, 0)).write(o0)
\`\`\`

## Parameters

### Mesh Transform
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| scale | float | 1.0 | Mesh scale factor |
| offset | vec3 | 0, 0, 0 | Pre-rotation mesh offset in model space |

### View
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| rotation | vec3 | 0, 0, 0 | Right-handed object rotation about X, then Y, then Z (degrees) |
| translation | vec3 | 0, 0, 0 | Post-rotation world translation |
| zoom | float | 1.0 | Orthographic image scale about its centre |

### Lighting
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| lightDirection | vec3 | 0.5, 0.7, 0.5 | Light direction in world space |
| diffuseColor | color | [1.0, 1.0, 1.0] | Diffuse color |
| diffuseIntensity | float | 0.7 | Diffuse intensity (0.0-2.0) |
| specularColor | color | [1.0, 1.0, 1.0] | Specular color |
| specularIntensity | float | 0.3 | Specular intensity (0.0-2.0) |
| shininess | int | 32 | Specular exponent (1.0-256.0) |
| ambientColor | color | [0.1, 0.1, 0.1] | Ambient color |
| rimIntensity | float | 0.15 | Rim light intensity (0.0-1.0) |
| rimPower | float | 3.0 | Rim light falloff exponent (0.5-8.0) |

### Appearance
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| meshColor | color | [0.8, 0.8, 0.8] | Mesh surface color |
| bgColor | color | [0.1, 0.1, 0.15] | Background color |
| bgAlpha | float | 1.0 | Background opacity (0.0-1.0) |
| wireframe | int | solid | Render mode: solid or wireframe |

## Draw Mode

Uses \`drawMode: "triangles"\` - vertices are read from mesh textures via \`texelFetch\`
in the vertex shader, similar to how \`drawMode: "points"\` works for particle systems.
Projection reads the program camera (\`viewMatrix\`, \`projectionMatrix\`, \`viewOrthoHeight\`,
\`viewNear\`, \`viewFar\`, \`viewTanHalfFov\`, \`aspect\`) and fragment lighting tracks the
program camera's view direction.

## Pipeline Integration

meshRender draws the mesh in \`mesh0\`, which the host uploads with \`loadOBJFromURL()\` or \`loadOBJFromString()\`, or which the demo UI uploads from its mesh picker. It first fills the frame with the background color, so the image from earlier stages does not show.

\`meshLoader()\` before it is optional. It marks the pipeline for the demo UI mesh picker, and meshRender does not read its output:

\`\`\`
// Load and render with transform
meshLoader().meshRender(scale: 0.5, rotation: vec3(0, 30, 0)).write(o0)
\`\`\`

Can also be chained with filters:

\`\`\`
meshLoader().meshRender().bloom(radius: 0.02).write(o0)
\`\`\`

## Usage

\`\`\`
search synth, filter, render

noise(seed: 1, ridges: true)
  .meshRender()
  .write(o0)

render(o0)
\`\`\`
`;if(w&&Object.keys(be).length>0){w.shaders||(w.shaders={});for(let[n,t]of Object.entries(be))w.shaders[n]={...t}}w&&ye&&(w.help=ye);var cn="render/meshRender",ln="render",fn="meshRender",pn=w;export{pn as default,cn as effectId,fn as effectName,ye as help,ln as namespace};
