/* render/renderLandscape3d */
var E=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var L=Object.freeze(["float","int","boolean","vec2","vec3","vec4","mat3","color","surface","volume","geometry","member","palette","button","string"]);var H=Object.freeze(["name","namespace","func","description","feature","tags","loopLevel","globals","passes","textures","textures3d","shaders","uniformLayout","uniformLayouts","paramAliases","openCategories","defaultProgram","hidden","deprecatedBy","externalTexture","externalMesh","builtinMeshes","outputTex","outputTex3d","outputGeo","outputXyz","outputVel","outputRgba","cooperatingGroups","tiling","tilingReason","samplingRadius","state","uniforms","onInit","onUpdate","onDestroy","asyncInit"]),X=Object.freeze(["onInit","onUpdate","onDestroy","asyncInit"]);var W=Object.freeze(["capabilities","includes"]);var Z="^[A-Za-z_][A-Za-z0-9_]*$",J="^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$";var I=Object.freeze(["parameters","textures"]),Q=Object.freeze(["id","version","description","options","bindings","dependencies","uploadOrientation","methods"]),ee=Object.freeze(["type","description","enum","minimum","maximum","required","properties","items"]),k=Object.freeze(["number","integer","string","boolean","object","array"]),ne=Object.freeze(["description","types","required"]),Y=Object.freeze(["parameters","resources"]),G=Object.freeze(["flipY","none"]),M=Object.freeze([...Object.getOwnPropertyNames(Object.prototype),"prototype"]);var ge=new RegExp(J),j=new RegExp(Z),xe=new Set([...X,...H,...W,...M,"starter"]),we=/^\s*(async\s+)?function\b|^\s*(async\s*)?\([^)]*\)\s*=>|^\s*(async\s+)?[A-Za-z_$][\w$]*\s*=>/,ze=new Set(["number","integer"]);function h(n){return n!==null&&typeof n=="object"&&!Array.isArray(n)}function a(n,t,e){return{code:n,path:t,message:e}}function ie(n){try{let t=n!==null&&(typeof n=="object"||typeof n=="function")?n.message:void 0;if(typeof t=="string"&&t.length>0)return t;if(t!=null)return String(t)}catch{}try{return String(n)}catch{try{return Object.prototype.toString.call(n)}catch{return"unformattable error"}}}function D(n,t){return n?`${n}.${t}`:String(t)}var te=64;function oe(n,t,e,r={copies:new Map,heights:new Map,open:new Set},i=0){if(n===null||typeof n=="boolean")return n;if(typeof n=="string"){if(we.test(n)){e.push(a("function-string",t,`${t||"the descriptor"} holds function source; a descriptor holds data only`));return}return n}if(typeof n=="number"){if(Number.isFinite(n))return n;e.push(a("invalid-value",t,`${t||"the descriptor"} is not a finite number`));return}if(typeof n=="function"){e.push(a("function-value",t,`${t||"the descriptor"} is a function; a descriptor holds data only`));return}if(typeof n!="object"){e.push(a("invalid-value",t,`${t||"the descriptor"} is a ${typeof n}, which is not JSON data`));return}try{return Te(n,t,e,r,i)}catch(o){r.open.delete(n),e.push(a("invalid-value",t,`${t||"the descriptor"} could not be read: ${ie(o)}`));return}}function Oe(n,t){return n!==null&&typeof n=="object"?t.heights.get(n)??0:0}function Te(n,t,e,r,i){let o=Object.getPrototypeOf(n),s=Array.isArray(n);if(!s&&o!==Object.prototype&&o!==null){e.push(a("invalid-value",t,`${t||"the descriptor"} is not a plain object`));return}if(r.open.has(n)){e.push(a("invalid-value",t,`${t||"the descriptor"} refers to itself`));return}let l=r.copies.has(n)?r.heights.get(n):0;if(i+l>=te){e.push(a("too-deep",t,`${t||"the descriptor"} nests deeper than ${te} levels`));return}if(r.copies.has(n))return r.copies.get(n);r.open.add(n);let p=s?[]:{},c=Reflect.ownKeys(n);if(s){let d=c.filter(v=>v!=="length");if(d.length!==n.length||d.some((v,w)=>v!==String(w))){e.push(a("invalid-value",t,`${t||"the descriptor"} is an array with a hole or a key that is not an index`)),r.open.delete(n);return}}for(let d of c){if(typeof d=="symbol"){e.push(a("invalid-value",t,`${t||"the descriptor"} has a symbol key, which is not JSON data`));continue}if(s&&d==="length")continue;let v=D(t,d);if(M.includes(d)){e.push(a("reserved-key",v,`${v} uses the reserved key ${d}`));continue}let w=Object.getOwnPropertyDescriptor(n,d);if(!("value"in w)){e.push(a("accessor-value",v,`${v} is an accessor; a descriptor holds data only`));continue}let O=oe(w.value,v,e,r,i+1);O!==void 0&&(p[d]=O)}r.open.delete(n);let f=0;for(let d of Object.values(p))d!==null&&typeof d=="object"&&(f=Math.max(f,1+Oe(d,r)));return r.copies.set(n,p),r.heights.set(n,f),r.heights.set(p,f),p}function R(n,t=new Map){if(Array.isArray(n)){if(t.has(n))return`<Circular:${t.get(n)}>`;t.set(n,t.size);try{return`[${n.map(e=>R(e,t)).join(",")}]`}finally{t.delete(n)}}if(h(n)){if(t.has(n))return`<Circular:${t.get(n)}>`;t.set(n,t.size);try{return`{${Object.keys(n).sort().map(e=>`${JSON.stringify(e)}:${R(n[e],t)}`).join(",")}}`}finally{t.delete(n)}}return typeof n=="bigint"?`<BigInt:${n.toString()}>`:JSON.stringify(n)}function C(n,t,e,r,i){for(let o of Object.keys(n))t.includes(o)||r.push(a("unknown-field",D(e,o),`${D(e,o)} is not a field of ${i}`))}function re(n,t){switch(t){case"integer":return Number.isInteger(n);case"number":return typeof n=="number"&&Number.isFinite(n);case"string":return typeof n=="string";case"boolean":return typeof n=="boolean";case"object":return h(n);case"array":return Array.isArray(n);default:return!1}}function U(n,t,e){if(!h(n)){e.push(a("invalid-value",t,`${t} must be an option schema object`));return}C(n,ee,t,e,"an option schema");let r=k.includes(n.type);r||e.push(a("invalid-value",`${t}.type`,`${t}.type must be one of ${k.join(", ")}`));for(let i of["minimum","maximum"])n[i]!==void 0&&(ze.has(n.type)?typeof n[i]!="number"&&e.push(a("invalid-value",`${t}.${i}`,`${t}.${i} must be a number`)):e.push(a("invalid-value",`${t}.${i}`,`${t}.${i} belongs to a number or integer option`)));if(typeof n.minimum=="number"&&typeof n.maximum=="number"&&n.minimum>n.maximum&&e.push(a("invalid-value",`${t}.minimum`,`${t}.minimum is greater than its maximum`)),n.required!==void 0&&typeof n.required!="boolean"&&e.push(a("invalid-value",`${t}.required`,`${t}.required must be true or false`)),n.description!==void 0&&typeof n.description!="string"&&e.push(a("invalid-value",`${t}.description`,`${t}.description must be a string`)),n.enum!==void 0&&(!Array.isArray(n.enum)||n.enum.length===0?e.push(a("invalid-value",`${t}.enum`,`${t}.enum must be a non-empty list of values`)):r&&n.enum.forEach((i,o)=>{re(i,n.type)||e.push(a("invalid-value",`${t}.enum.${o}`,`${t}.enum.${o} is not a ${n.type}`))})),n.properties!==void 0)if(n.type!=="object"||!h(n.properties))e.push(a("invalid-value",`${t}.properties`,`${t}.properties belongs to an object option, as an object of option schemas`));else for(let[i,o]of Object.entries(n.properties))j.test(i)||e.push(a("invalid-name",`${t}.properties.${i}`,`${t}.properties.${i}: an option name is an identifier`)),U(o,`${t}.properties.${i}`,e);n.items!==void 0&&(n.type!=="array"?e.push(a("invalid-value",`${t}.items`,`${t}.items belongs to an array option`)):U(n.items,`${t}.items`,e))}function Ae(n,t){(typeof n.id!="string"||!ge.test(n.id))&&t.push(a("invalid-value","id","id must be <owner>/<name>, in lower case letters, digits and hyphens")),(!Number.isInteger(n.version)||n.version<1)&&t.push(a("invalid-value","version","version must be a positive integer, the contract version"))}function Ee(n,t){if(n!==void 0){if(!h(n)){t.push(a("invalid-value","bindings","bindings must be an object of binding kinds"));return}C(n,I,"bindings",t,"descriptor bindings");for(let e of I){let r=n[e];if(r!==void 0){if(!h(r)){t.push(a("invalid-value",`bindings.${e}`,`bindings.${e} must map role names to slots`));continue}for(let[i,o]of Object.entries(r)){let s=`bindings.${e}.${i}`;if(j.test(i)||t.push(a("invalid-name",s,`${s}: a role name is an identifier`)),!h(o)){t.push(a("invalid-value",s,`${s} must be a slot object`));continue}C(o,ne,s,t,"a binding slot"),o.types!==void 0&&(e!=="parameters"||!Array.isArray(o.types)||o.types.length===0||o.types.some(l=>!L.includes(l)))&&t.push(a("invalid-value",`${s}.types`,`${s}.types is a non-empty list of global types (${L.join(", ")}), for a parameter role`)),o.required!==void 0&&typeof o.required!="boolean"&&t.push(a("invalid-value",`${s}.required`,`${s}.required must be true or false`)),o.description!==void 0&&typeof o.description!="string"&&t.push(a("invalid-value",`${s}.description`,`${s}.description must be a string`))}}}}}function se(n,t,e,r){if(!Array.isArray(n)){e.push(a("invalid-value",t,`${t} must be a list of names`));return}let i=new Set;n.forEach((o,s)=>{if(i.has(o)){e.push(a("duplicate-name",`${t}.${s}`,`${t}.${s}: ${JSON.stringify(o)} is listed twice`));return}i.add(o),r(o,`${t}.${s}`)})}function Re(n,t){let e=n.dependencies;if(e===void 0)return;if(!h(e)){t.push(a("invalid-value","dependencies","dependencies must be an object of dependency kinds"));return}C(e,Y,"dependencies",t,"descriptor dependencies");let r={parameters:h(n.bindings?.parameters)?Object.keys(n.bindings.parameters):[],resources:h(n.bindings?.textures)?Object.keys(n.bindings.textures):[]};for(let i of Y)e[i]!==void 0&&se(e[i],`dependencies.${i}`,t,(o,s)=>{r[i].includes(o)||t.push(a("unknown-binding",s,`${s}: ${JSON.stringify(o)} is not a ${i==="parameters"?"parameter":"texture"} role of bindings`))})}function F(n){let t=[],e;try{e=oe(n,"",t)}catch(i){return{descriptor:null,diagnostics:[a("invalid-value","",`the descriptor could not be read: ${ie(i)}`)]}}if(t.length>0)return{descriptor:null,diagnostics:t};if(!h(e))return{descriptor:null,diagnostics:[a("invalid-value","","a capability descriptor is an object")]};if(C(e,Q,"",t,"a capability descriptor"),Ae(e,t),e.description!==void 0&&typeof e.description!="string"&&t.push(a("invalid-value","description","description must be a string")),e.options!==void 0)if(!h(e.options))t.push(a("invalid-value","options","options must be an object of option schemas"));else for(let[i,o]of Object.entries(e.options))j.test(i)||t.push(a("invalid-name",`options.${i}`,`options.${i}: an option name is an identifier`)),U(o,`options.${i}`,t);Ee(e.bindings,t),Re(e,t);let r=h(e.bindings?.textures)&&Object.keys(e.bindings.textures).length>0;return(e.uploadOrientation!==void 0||r)&&(G.includes(e.uploadOrientation)||t.push(a("invalid-value","uploadOrientation",`uploadOrientation must be ${G.join(" or ")}; a descriptor that binds a texture states it`))),e.methods!==void 0&&se(e.methods,"methods",t,(i,o)=>{(typeof i!="string"||!j.test(i)||xe.has(i)||i.startsWith("_"))&&t.push(a("invalid-name",o,`${o}: a method name is an identifier that is not private (no leading underscore), a lifecycle hook or a field of an effect`))}),t.length>0?{descriptor:null,diagnostics:t}:{descriptor:e,diagnostics:t}}function $e(n,t){return R(n)===R(t)}function Ce(n,t="capabilityDescriptors"){let e=[],r=[],i=typeof t=="function"?t:s=>`${t}.${s}`;if(n==null)return{descriptors:e,diagnostics:r};if(!Array.isArray(n))return{descriptors:e,diagnostics:[a("invalid-value",typeof t=="string"?t:"","capability descriptors are a list")]};let o=[];return n.forEach((s,l)=>{let p=i(l),c=F(s);for(let d of c.diagnostics)r.push({...d,path:d.path?D(p,d.path):p});if(!c.descriptor)return;let f=e.findIndex(d=>d.id===c.descriptor.id&&d.version===c.descriptor.version);if(f>=0){$e(e[f],c.descriptor)||r.push(a("conflicting-descriptor",p,`${p}: ${c.descriptor.id} version ${c.descriptor.version} differs from its descriptor at ${o[f]}`));return}e.push(c.descriptor),o.push(p)}),{descriptors:e,diagnostics:r}}function ae(n,t,e,r,i=new Set){if(!re(n,t.type)){r.push(a("invalid-option",e,`${e} must be ${t.type==="integer"||t.type==="object"||t.type==="array"?"an":"a"} ${t.type}`));return}if(t.enum&&!t.enum.some(o=>R(o)===R(n))&&r.push(a("invalid-option",e,`${e} must be one of ${t.enum.map(o=>JSON.stringify(o)).join(", ")}`)),t.minimum!==void 0&&n<t.minimum&&r.push(a("invalid-option",e,`${e} must be at least ${t.minimum}`)),t.maximum!==void 0&&n>t.maximum&&r.push(a("invalid-option",e,`${e} must be at most ${t.maximum}`)),t.type==="object"&&le(n,t.properties??{},e,r,i),t.type==="array"&&t.items){if(i.has(n)){r.push(a("circular-value",e,`${e} references itself`));return}i.add(n);try{n.forEach((o,s)=>ae(o,t.items,`${e}.${s}`,r,i))}finally{i.delete(n)}}}function le(n,t,e,r,i=new Set){if(i.has(n)){r.push(a("circular-value",e,`${e} references itself`));return}i.add(n);try{for(let o of Object.keys(n))Object.hasOwn(t,o)||r.push(a("unknown-option",`${e}.${o}`,`${e}.${o} is not an option of this capability`));for(let[o,s]of Object.entries(t))Object.hasOwn(n,o)?ae(n[o],s,`${e}.${o}`,r,i):s.required&&r.push(a("missing-option",`${e}.${o}`,`${e}.${o} is required by this capability`))}finally{i.delete(n)}}function Se(n,t,e,r,i){for(let o of I){let s=t.bindings?.[o]??{},l=h(n.bindings?.[o])?n.bindings[o]:{};for(let[p,c]of Object.entries(l)){let f=`${r}.bindings.${o}.${p}`;if(!Object.hasOwn(s,p)){i.push(a("unknown-binding",f,`${f}: ${t.id} version ${t.version} has no ${o} role ${p}`));continue}let d=s[p].types,w=(h(e)&&Object.hasOwn(e,c)?e[c]:void 0)?.type;o==="parameters"&&d&&!d.includes(w)&&i.push(a("invalid-binding",f,`${f}: the role takes a ${d.join(" or ")} global, and ${c} is ${w}`))}for(let[p,c]of Object.entries(s))c.required&&!Object.hasOwn(l,p)&&i.push(a("missing-binding",`${r}.bindings.${o}.${p}`,`${r}.bindings.${o}.${p}: ${t.id} version ${t.version} needs this role bound`))}}function ce(n,t=[],e="capabilityDescriptors"){let r=Ce(t,e),i=[...r.diagnostics],o=[];return(Array.isArray(n?.capabilities)?n.capabilities:[]).forEach((l,p)=>{let c=`capabilities.${p}`;if(!h(l)){i.push(a("invalid-value",c,`${c} must be a capability declaration object`));return}let f=r.descriptors.filter(v=>v.id===l.id),d=f.find(v=>v.version===l.version);if(!d){f.length>0?i.push(a("unsupported-capability-version",`${c}.version`,`${c}.version: ${l.id} is described for version ${f.map(v=>v.version).join(", ")}, not ${l.version}`)):o.push({id:l.id,version:l.version});return}le(h(l.options)?l.options:{},d.options??{},`${c}.options`,i),Se(l,d,n.globals,c,i)}),{diagnostics:i,complete:i.length===0&&o.length===0,unresolved:o,descriptors:r.descriptors}}function $(n,t,e){return{code:n,path:t,message:e}}function pe(n){let t=new Error(`Portable capability: ${n.map(e=>e.path?`${e.message} (${e.path})`:e.message).join("; ")}`);return t.diagnostics=n,t}var q=(n,t)=>`${n}@${t}`;function Ie(){let n=new Map;return Object.freeze({register(t={}){let{id:e,version:r,descriptor:i,create:o}=t&&typeof t=="object"?t:{},s=F(i);if(!s.descriptor)throw pe(s.diagnostics.map(c=>({...c,path:c.path?`descriptor.${c.path}`:"descriptor"})));let l=[];if((s.descriptor.id!==e||s.descriptor.version!==r)&&l.push($("invalid-descriptor","descriptor",`the descriptor describes ${s.descriptor.id} version ${s.descriptor.version}, not ${e} version ${r}`)),typeof o!="function"&&l.push($("invalid-provider","create","create must be a function")),n.has(q(e,r))&&l.push($("duplicate-provider","id",`a provider of ${e} version ${r} is already registered`)),l.length>0)throw pe(l);let p=Object.freeze({id:e,version:r,descriptor:Object.freeze(s.descriptor),create:o});return n.set(q(e,r),p),p},get(t,e){return n.get(q(t,e))??null},versions(t){return[...n.values()].filter(e=>e.id===t).map(e=>e.version)},list(){return[...n.values()].map(({id:t,version:e,descriptor:r})=>({id:t,version:e,descriptor:r}))}})}var T=Ie();function fe(n,t=T){let e=t??T;if(typeof e!="object"||typeof e.get!="function")throw new TypeError("resolvePortableCapabilities requires a capability registry");let r=Array.isArray(n?.capabilities)?n.capabilities:[],i=[],o=[];return r.forEach((s,l)=>{if(!s||typeof s!="object"){o.push($("invalid-capability",`capabilities.${l}`,"capability declaration must be an object"));return}let p=e.get(s.id,s.version);if(p){i.push({declaration:s,provider:p});return}let c=typeof e.versions=="function"?e.versions(s.id):[];o.push(c.length>0?$("incompatible-provider",`capabilities.${l}.version`,`${s.id} is provided for version ${c.join(", ")}, not ${s.version}`):$("missing-provider",`capabilities.${l}`,`no provider is registered for capability ${s.id} version ${s.version}`))}),o.length===0&&o.push(...ce(n,i.map(s=>s.provider.descriptor)).diagnostics),{resolved:o.length===0?i:[],diagnostics:o}}var je=new WeakMap;function de(n,{dependencies:t,resources:e=[]}){je.set(n,Object.freeze({dependencies:Object.freeze([...t]),resources:Object.freeze([...e])}))}function ue(n,t){if(!n||typeof n!="object")throw new TypeError("providerContext requires an asyncInit context object");let e=t&&typeof t=="object"?t.uploadOrientation??"flipY":"flipY";return{...n,updateTexture:(r,i)=>n.updateTexture(r,i,{orientation:e})}}function me(n,t){let e=Array.isArray(t?.dependencies?.parameters)?t.dependencies.parameters:[],r=n?.bindings?.parameters&&typeof n.bindings.parameters=="object"?n.bindings.parameters:{};return e.filter(i=>Object.hasOwn(r,i)).map(i=>r[i])}function ve(n,t){let e=Array.isArray(t?.dependencies?.resources)?t.dependencies.resources:[],r=n?.bindings?.textures&&typeof n.bindings.textures=="object"?n.bindings.textures:{};return e.filter(i=>Object.hasOwn(r,i)).map(i=>r[i])}var De=new WeakMap;var Ze=Object.freeze({catalog:!0}),_e=["onInit","onUpdate","asyncInit","onDestroy"];function Pe(n){if(typeof n=="string")return n;if(typeof n=="symbol")return n.toString();try{return String(n)}catch{try{let t=JSON.stringify(n);if(typeof t=="string")return t}catch{}try{return Object.prototype.toString.call(n)}catch{return"[unformattable]"}}}function Ne(n){let t=n;try{n!=null&&n.message!==void 0&&(t=n.message)}catch{t=n}return Pe(t)}function _(n){let t=new Error(`Portable effect: ${n.map(e=>e.path?`${e.message} (${e.path})`:e.message).join("; ")}`);return t.diagnostics=n,t}function Le(n,t,e){let r=`capabilities.${e}`,i=`${t.id} version ${t.version}`;if(n===null||typeof n!="object"||Array.isArray(n))return[{code:"invalid-provider",path:r,message:`the provider of ${i} returned no lifecycle object`}];let o=[];for(let f of _e)n[f]!==void 0&&typeof n[f]!="function"&&o.push({code:"invalid-provider",path:r,message:`the provider of ${i} gave a ${f} that is not a function`});let s=Array.isArray(t.descriptor?.methods)?t.descriptor.methods:[],l=n.methods!==void 0,p=l&&n.methods!==null&&typeof n.methods=="object"&&!Array.isArray(n.methods)?n.methods:null;l&&!p&&o.push({code:"invalid-provider",path:r,message:`the provider of ${i} gave methods that is not an object`});let c=p?Object.keys(p):[];for(let f of s)typeof p?.[f]!="function"&&o.push({code:"invalid-provider",path:r,message:`the provider of ${i} does not give the method ${f} that its descriptor names`});for(let f of c)s.includes(f)||o.push({code:"invalid-provider",path:r,message:`the provider of ${i} gives a method ${f} that its descriptor does not name`});return o}function he(n){let{fields:t,hooks:e,methods:r,attach:i}=ke(n,{capabilities:T,host:{},recordEmptyUse:!1});return{fields:t,hooks:e,methods:r,attach:i}}function ke(n,{capabilities:t,host:e,recordEmptyUse:r}){let{resolved:i,diagnostics:o}=fe(n,t);if(o.length>0)throw _(o);let s=[],l=[];try{i.forEach(({declaration:m,provider:u},b)=>{let y=new AbortController;s.push(y);let x=Object.fromEntries(Object.entries(m.bindings?.parameters??{}).map(([N,K])=>[N,n.globals?.[K]?.uniform??K])),g=u.create({options:structuredClone(m.options??{}),bindings:structuredClone(m.bindings??{}),uniforms:x,host:e,signal:y.signal}),A=Le(g,u,b);if(A.length>0)throw _(A);l.push(g)})}catch(m){for(let y of s)y.abort();let u=!1;try{u=!!m?.diagnostics}catch{u=!1}if(u)throw m;let b=Ne(m);throw _([{code:"failed-provider",path:`capabilities.${l.length}`,message:`a provider failed to create its lifecycle: ${b}`}])}let p=m=>l.some(u=>typeof u[m]=="function"),c={...n};delete c.capabilities,delete c.includes,delete c.starter;let f={};p("onInit")&&(f.onInit=function(){for(let u of l)u.onInit?.call(this)}),p("onUpdate")&&(f.onUpdate=function(u){let b={};for(let y of l){let x=y.onUpdate?.call(this,u);if(x&&typeof x=="object")for(let[g,A]of Object.entries(x))Object.defineProperty(b,g,{value:A,writable:!0,enumerable:!0,configurable:!0})}return b}),p("asyncInit")&&(f.asyncInit=async function(u){for(let[b,y]of l.entries()){if(b>0&&u.isCancelled())return;y.asyncInit&&await y.asyncInit.call(this,ue(u,i[b].provider.descriptor))}}),p("onDestroy")&&(f.onDestroy=function(){for(let u of[...l].reverse())u.onDestroy?.call(this)});let d={},v=new Map,w=[],O;try{let m=new E({...c,...f});if(l.forEach((y,x)=>{for(let g of Object.keys(y.methods??{}))if(g.startsWith("_")||g in m)w.push({code:"invalid-provider",path:`capabilities.${x}`,message:`the method ${g} would replace a member of the effect`});else if(v.has(g))w.push({code:"duplicate-method",path:`capabilities.${x}`,message:`the method ${g} is also added by capabilities.${v.get(g)}`});else{v.set(g,x);let A=y.methods[g];d[g]=function(...N){return A.apply(this,N)}}}),w.length>0)throw _(w);let u=[...new Set(i.flatMap(({declaration:y,provider:x})=>me(y,x.descriptor)))],b=[...new Set(i.flatMap(({declaration:y,provider:x})=>ve(y,x.descriptor)))];O=i.length>0&&(r||u.length||b.length)?{dependencies:u,resources:b}:null}catch(m){for(let u of s)u.abort();throw m}return{fields:c,hooks:f,methods:d,controllers:s,attach(m){for(let[u,b]of Object.entries(d))u in m||(m[u]=b);O&&de(m,{dependencies:[...O.dependencies],resources:[...O.resources]}),De.set(m,s)}}}var S=Object.freeze({id:"noisemaker/program-camera",version:1,description:"Renderer-owned program camera matrices and view scalars in backend clip space",dependencies:{parameters:[],resources:[]},methods:[]}),Ye=[["viewMatrix",16],["projectionMatrix",16],["inverseViewProjection",16],["viewPosition",3]],Ge=["viewNear","viewFar","viewTanHalfFov","viewOrthoHeight"];function V(n){let t=new Error(`ERR_PORTABLE_EXECUTION_CAPABILITY: noisemaker/program-camera@1 requires renderer global ${n}`);throw t.code="ERR_PORTABLE_EXECUTION_CAPABILITY",t.capability=S.id,t.version=S.version,t.uniform=n,t}var P=Object.freeze({id:S.id,version:S.version,descriptor:S,create(){return{onUpdate(n){let t=n?.uniforms;for(let[e,r]of Ye){let i=t?.[e];(!Array.isArray(i)&&!ArrayBuffer.isView(i)||i.length!==r)&&V(e);for(let o=0;o<r;o++)Number.isFinite(i[o])||V(e)}for(let e of Ge)Number.isFinite(t?.[e])||V(e)}}}});T.get(P.id,P.version)||T.register(P);var B=he({name:"Render Landscape 3D",namespace:"render",func:"renderLandscape3d",description:"Isometric and perspective voxel renderer with face lighting",tags:["3d"],globals:{volumeSize:{type:"int",default:64,uniform:"volumeSize",ui:{label:"volume size",control:!1}},threshold:{type:"float",default:.5,min:0,max:1,uniform:"threshold",ui:{label:"density threshold",control:!1}},densitySource:{type:"int",default:0,choices:{geometry:0},ui:{label:"density source",control:!1}},zoom:{type:"float",default:.567012,min:.01,max:100,uniform:"zoom",ui:{label:"zoom",control:"slider"}},panX:{type:"float",default:0,min:-1,max:1,uniform:"panX",ui:{label:"pan x",control:"slider"}},panY:{type:"float",default:0,min:-1,max:1,uniform:"panY",ui:{label:"pan y",control:"slider"}},lightDirection:{type:"vec3",default:[-.634361,.549373,.543852],uniform:"lightDirection",min:-1,max:1,ui:{label:"light direction",control:"vector3"}},ambient:{type:"float",default:.35,min:0,max:1,uniform:"ambient",ui:{label:"ambient light",control:"slider"}},diffuseIntensity:{type:"float",default:.85,min:0,max:2,uniform:"diffuseIntensity",ui:{label:"diffuse light",control:"slider"}},specularIntensity:{type:"float",default:.12,min:0,max:1,uniform:"specularIntensity",ui:{label:"specular light",control:"slider"}},bgColor:{type:"color",default:[.025,.045,.075],uniform:"bgColor",ui:{label:"background color",control:"color"}},bgAlpha:{type:"float",default:1,min:0,max:1,uniform:"bgAlpha",ui:{label:"background opacity",control:"slider"}},viewMode:{type:"int",default:1,define:"VIEW_MODE",choices:{ortho:1,perspective:2},ui:{label:"view",control:"dropdown",category:"view"}},rotation:{type:"vec3",default:[45,324.73561,330],min:0,max:360,step:.1,uniform:"rotation",ui:{label:"rotation",control:"vector3",category:"view"}},translation:{type:"vec3",default:[0,0,0],min:-100,max:100,step:.01,uniform:"translation",ui:{label:"translation",control:"vector3",category:"view"}},filtering:{type:"int",default:1,define:"FILTERING",choices:{isosurface:0,voxel:1},ui:{label:"filtering",control:"dropdown"}}},passes:[{name:"render",program:"landscape",type:"compute",drawBuffers:2,inputs:{volumeCache:"inputTex3d",analyticalGeo:"inputGeo"},outputs:{color:"outputTex",geoOut:"screenGeoBuffer"}}],textures:{screenGeoBuffer:{width:"screen",height:"screen",format:"rgba16f"}},outputTex3d:"inputTex3d",outputGeo:"screenGeoBuffer",defaultProgram:`search synth, synth3d, render
migration 10
camera(pos: [0, 0, 2], target: [0, 0, 0], up: [0, 1, 0], fov: 60, height: 2)

noise(scaleX: 90, scaleY: 90, colorMode: mono, speed: 0).write(o1)
gradient(type: fourCorners, color1: #006e94, color2: #24e4ff, color3: #bcff46, color4: #efffff).write(o2)
heightmap3d(heightTex: read(o1), colorTex: read(o2)).renderLandscape3d(rotation: vec3(44.11775, 324.294112, 330.596648), translation: vec3(0, 0, -1), zoom: 1.12, lightDirection: vec3(-0.4, 0.85, 0.6), panY: -0.31, viewMode: perspective).write(o0)
render(o0)`,capabilities:[{id:"noisemaker/program-camera",version:1}],tiling:"exact",loopLevel:"exact"}),Me=new class extends E{constructor(){super(),Object.assign(this,structuredClone(B.fields)),B.attach(this)}onUpdate(...n){return B.hooks.onUpdate.apply(this,n)}},z=Me;var ye={landscape:{glsl:`#version 300 es
precision highp float;
precision highp int;

uniform sampler2D volumeCache;
uniform sampler2D analyticalGeo;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform int volumeSize;
uniform float threshold;
uniform float zoom;
uniform float panX;
uniform float panY;
uniform vec3 lightDirection;
uniform float ambient;
uniform float diffuseIntensity;
uniform float specularIntensity;
uniform vec3 bgColor;
uniform float bgAlpha;
#ifndef FILTERING
#define FILTERING 1
#endif
#ifndef VIEW_MODE
#define VIEW_MODE 1
#endif
// The content's rotation in radians. The host converts the parameter's degrees.
uniform vec3 rotation;
uniform vec3 translation;
// The program camera's view globals (VIEW_GLOBALS).
uniform mat4 viewMatrix;
uniform vec3 viewPosition;
uniform float viewTanHalfFov;
uniform float viewOrthoHeight;

layout(location = 0) out vec4 fragColor;
layout(location = 1) out vec4 geoOut;

// Prevent FMA contraction and algebraic reassociation across backends.
float pin(float x) {
    float bound = 1e30 * resolution.x;
    return min(max(x, -bound), bound);
}

vec3 pin3(vec3 v) {
    vec3 bound = vec3(1e30 * resolution.x);
    return min(max(v, -bound), bound);
}

vec4 pin4(vec4 v) {
    vec4 bound = vec4(1e30 * resolution.x);
    return min(max(v, -bound), bound);
}

// Error of the product a * b against its rounded value p (Dekker).
float productError(float a, float b, float p) {
    float sa = pin(4097.0 * a);
    float ah = pin(sa - pin(sa - a));
    float al = a - ah;
    float sb = pin(4097.0 * b);
    float bh = pin(sb - pin(sb - b));
    float bl = b - bh;
    return pin(pin(pin(pin(ah * bh) - p) + pin(ah * bl)) + pin(al * bh)) + pin(al * bl);
}

// Correctly rounded binary32 division, matching across GLSL and WGSL backends.
float divRound(float a, float b) {
    float q = pin(a / b);
    float p = pin(q * b);
    float r = pin(pin(a - p) - productError(q, b, p));
    return pin(q + pin(r / b));
}

vec3 lighting(vec3 color, vec3 normal, vec3 viewDirection) {
    vec3 light = vec3(0.0, 1.0, 0.0);
    if (dot(lightDirection, lightDirection) > 0.000001) light = normalize(lightDirection);
    vec3 halfVector = light + viewDirection;
    float specular = 0.0;
    if (dot(halfVector, halfVector) > 0.000001) {
        specular = pow(max(dot(normal, normalize(halfVector)), 0.0), 32.0) * specularIntensity;
    }
    return color * (ambient + max(dot(normal, light), 0.0) * diffuseIntensity) + specular;
}

// The landscape lattice stores samples at voxel centers. Filter the 3D
// coordinates explicitly so interpolation never crosses unrelated atlas rows.
vec4 sampleAtlasTexel(sampler2D atlas, ivec3 p, bool material) {
    ivec2 coord = ivec2(p.x, p.y + p.z * volumeSize);
    vec4 value = texelFetch(atlas, coord, 0);
    if (material) {
        // Geometry defines empty samples. Volume alpha can hold unrelated data.
        float present = texelFetch(analyticalGeo, coord, 0).a > 0.0 ? 1.0 : 0.0;
        return vec4(value.rgb * present, present);
    }
    return value;
}

// Preserve constant fields exactly so flat surfaces have zero tangential gradient.
vec4 interpolateAtlas(vec4 a, vec4 b, float weight) {
    return pin4(a + pin4(pin4(b - a) * weight));
}

struct AtlasCoords {
    ivec3 lo;
    vec3 fraction;
};

AtlasCoords atlasCoords(vec3 p) {
    vec3 texel = clamp(p - 0.5, vec3(0.0), vec3(float(volumeSize - 1)));
    return AtlasCoords(ivec3(floor(texel)), fract(texel));
}

vec4 sampleAtlasCoords(sampler2D atlas, AtlasCoords coords, bool material) {
    ivec3 lo = coords.lo;
    ivec3 hi = min(lo + 1, ivec3(volumeSize - 1));
    vec3 f = coords.fraction;
    vec4 c00 = interpolateAtlas(sampleAtlasTexel(atlas, ivec3(lo.x, lo.y, lo.z), material),
                   sampleAtlasTexel(atlas, ivec3(hi.x, lo.y, lo.z), material), f.x);
    vec4 c10 = interpolateAtlas(sampleAtlasTexel(atlas, ivec3(lo.x, hi.y, lo.z), material),
                   sampleAtlasTexel(atlas, ivec3(hi.x, hi.y, lo.z), material), f.x);
    vec4 c01 = interpolateAtlas(sampleAtlasTexel(atlas, ivec3(lo.x, lo.y, hi.z), material),
                   sampleAtlasTexel(atlas, ivec3(hi.x, lo.y, hi.z), material), f.x);
    vec4 c11 = interpolateAtlas(sampleAtlasTexel(atlas, ivec3(lo.x, hi.y, hi.z), material),
                   sampleAtlasTexel(atlas, ivec3(hi.x, hi.y, hi.z), material), f.x);
    vec4 value = interpolateAtlas(interpolateAtlas(c00, c10, f.y), interpolateAtlas(c01, c11, f.y), f.z);
    if (material && value.a > 0.0) value.rgb /= value.a;
    return value;
}

vec4 sampleAtlas(sampler2D atlas, vec3 p, bool material) {
    return sampleAtlasCoords(atlas, atlasCoords(p), material);
}

bool isSolid(AtlasCoords coords) {
    float density = sampleAtlasCoords(analyticalGeo, coords, false).a;
    return density > 0.0 && density >= threshold;
}

struct IsoHit {
    float distance;
    vec3 position;
    AtlasCoords coords;
};

IsoHit traceIsosurface(vec3 origin, vec3 direction, float start, float leave) {
    vec3 position = pin3(origin + pin3(direction * start));
    AtlasCoords coords = atlasCoords(position);
    if (isSolid(coords)) return IsoHit(start, position, coords);
    // Half-voxel steps cover the entire box, including long diagonal rays.
    float stepSize = divRound(0.5, length(direction));
    float previous = start;
    for (int step = 0; step < volumeSize * 4; step++) {
        float distance = min(pin(previous + stepSize), leave);
        position = pin3(origin + pin3(direction * distance));
        coords = atlasCoords(position);
        if (isSolid(coords)) {
            float lo = previous;
            float hi = distance;
            for (int refine = 0; refine < 8; refine++) {
                float mid = pin(pin(lo + hi) * 0.5);
                vec3 candidate = pin3(origin + pin3(direction * mid));
                AtlasCoords candidateCoords = atlasCoords(candidate);
                if (isSolid(candidateCoords)) {
                    hi = mid;
                    position = candidate;
                    coords = candidateCoords;
                } else lo = mid;
            }
            // Reuse the tested interpolation coordinates for material sampling.
            // Recomputing them from position can round onto the empty boundary.
            return IsoHit(hi, position, coords);
        }
        if (distance >= leave) break;
        previous = distance;
    }
    return IsoHit(-1.0, vec3(0.0), AtlasCoords(ivec3(0), vec3(0.0)));
}

vec3 isosurfaceNormal(vec3 p, vec3 fallback) {
    vec3 gradient = vec3(
        sampleAtlas(analyticalGeo, p - vec3(0.5, 0.0, 0.0), false).a - sampleAtlas(analyticalGeo, p + vec3(0.5, 0.0, 0.0), false).a,
        sampleAtlas(analyticalGeo, p - vec3(0.0, 0.5, 0.0), false).a - sampleAtlas(analyticalGeo, p + vec3(0.0, 0.5, 0.0), false).a,
        sampleAtlas(analyticalGeo, p - vec3(0.0, 0.0, 0.5), false).a - sampleAtlas(analyticalGeo, p + vec3(0.0, 0.0, 0.5), false).a);
    if (dot(gradient, gradient) > 1e-12) return normalize(gradient);
    return fallback;
}

// A voxel that stops the voxel ray. Cells outside the volume are empty.
bool voxelOccupied(ivec3 cell) {
    if (any(lessThan(cell, ivec3(0))) || any(greaterThanEqual(cell, ivec3(volumeSize)))) return false;
    float density = texelFetch(analyticalGeo, ivec2(cell.x, cell.y + cell.z * volumeSize), 0).a;
    return density > 0.0 && density >= threshold;
}

// A ray through a voxel edge crosses two boundaries at one distance and enters
// the cell beyond the edge, where two of its faces meet. Rounding decides
// whether the crossings compare equal. Where a neighboring voxel covers one of
// those faces, the rays on either side of the edge show the other one, so the
// cell shows the first face that its neighbors leave exposed. \`toward\` is the
// ray's step along each axis, and \`normal\` the face of the first crossed axis
// in y, x, z order.
vec3 exposedFace(ivec3 cell, bvec3 crossed, ivec3 toward, vec3 normal) {
    if (int(crossed.x) + int(crossed.y) + int(crossed.z) < 2) return normal;
    if (crossed.y && !voxelOccupied(cell - ivec3(0, toward.y, 0))) return vec3(0.0, -float(toward.y), 0.0);
    if (crossed.x && !voxelOccupied(cell - ivec3(toward.x, 0, 0))) return vec3(-float(toward.x), 0.0, 0.0);
    if (crossed.z && !voxelOccupied(cell - ivec3(0, 0, toward.z))) return vec3(0.0, 0.0, -float(toward.z));
    return normal;
}


// The sine and cosine of an angle in degrees, from additions and
// multiplications alone, each pinned: the same binary32 bits on every backend,
// where the built-in sin() and cos() can differ by an ulp between shader
// compilers and move an edge-grazing ray across a tie. The angle is reduced by
// whole quarter turns, and Cephes' sinf and cosf polynomials take the rest,
// within [-45, 45] degrees. Returns (sin, cos).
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

// The content's rotation about X, then Y, then Z (R = Rz * Ry * Rx). One pinned
// multiply turns each radian component back into degrees for sinCosDegrees.
vec3 forwardRotation(vec3 p) {
    vec2 ax = sinCosDegrees(pin(rotation.x * 57.29577951308232));
    vec2 ay = sinCosDegrees(pin(rotation.y * 57.29577951308232));
    vec2 az = sinCosDegrees(pin(rotation.z * 57.29577951308232));
    vec3 s = vec3(ax.x, ay.x, az.x);
    vec3 c = vec3(ax.y, ay.y, az.y);
    p = pin3(vec3(p.x, pin(p.y * c.x) - pin(p.z * s.x), pin(p.y * s.x) + pin(p.z * c.x)));
    p = pin3(vec3(pin(p.x * c.y) + pin(p.z * s.y), p.y, pin(p.z * c.y) - pin(p.x * s.y)));
    return pin3(vec3(pin(p.x * c.z) - pin(p.y * s.z), pin(p.x * s.z) + pin(p.y * c.z), p.z));
}

vec3 inverseRotation(vec3 p) {
    vec2 ax = sinCosDegrees(pin(rotation.x * 57.29577951308232));
    vec2 ay = sinCosDegrees(pin(rotation.y * 57.29577951308232));
    vec2 az = sinCosDegrees(pin(rotation.z * 57.29577951308232));
    vec3 s = vec3(ax.x, ay.x, az.x);
    vec3 c = vec3(ax.y, ay.y, az.y);
    p = pin3(vec3(pin(p.x * c.z) + pin(p.y * s.z), pin(p.y * c.z) - pin(p.x * s.z), p.z));
    p = pin3(vec3(pin(p.x * c.y) - pin(p.z * s.y), p.y, pin(p.x * s.y) + pin(p.z * c.y)));
    return pin3(vec3(p.x, pin(p.y * c.x) + pin(p.z * s.x), pin(p.z * c.x) - pin(p.y * s.x)));
}

// A view-space vector in world space: the transpose of the view matrix's rotation.
vec3 viewToWorld(vec3 v) {
    return pin3(vec3(
        pin(pin(viewMatrix[0][0] * v.x) + pin(viewMatrix[0][1] * v.y)) + pin(viewMatrix[0][2] * v.z),
        pin(pin(viewMatrix[1][0] * v.x) + pin(viewMatrix[1][1] * v.y)) + pin(viewMatrix[1][2] * v.z),
        pin(pin(viewMatrix[2][0] * v.x) + pin(viewMatrix[2][1] * v.y)) + pin(viewMatrix[2][2] * v.z)));
}

// Rays start at a view depth of 0.0025 world units and have no far plane. The
// ray parameter counts the content's units, 40 to the world unit, so the start
// is 0.1, as in 1.x.
const float RAY_START = 0.1;

// The landscape on the program camera (the view globals). The content's
// [-40, 40] units are the world cube [-1, 1]^3, with atlas x as X, the row
// within a slice as Y and the slice index as Z. The content is rotated about
// its centre, then translated. The ray parameter is the view depth in the
// content's units, forty times the depth in world units, in both projections.
void renderView(vec2 uv) {
    float size = float(volumeSize);
    float scale = max(zoom, 0.0001);
    vec2 framed = vec2(divRound(pin(uv.x + panX), scale), divRound(pin(uv.y + panY), scale));
#if VIEW_MODE == 2
    vec3 viewRay = vec3(pin(framed.x * pin(2.0 * viewTanHalfFov)), pin(framed.y * pin(2.0 * viewTanHalfFov)), -1.0);
    vec3 worldOrigin = viewPosition;
#else
    vec3 viewRay = vec3(0.0, 0.0, -1.0);
    vec3 worldOrigin = pin3(viewPosition + viewToWorld(vec3(pin(framed.x * viewOrthoHeight), pin(framed.y * viewOrthoHeight), 0.0)));
#endif
    vec3 worldRay = viewToWorld(viewRay);
    vec3 origin = pin3(pin3(pin3(inverseRotation(pin3(worldOrigin - translation)) * 0.5) + 0.5) * size);
    vec3 objectRay = inverseRotation(worldRay);
    vec3 direction = pin3(objectRay * (size / 80.0));
    // The same direction in cells per world unit of view depth. A component
    // under 1e-8 of those is parallel to its axis.
    vec3 worldDirection = pin3(objectRay * (0.5 * size));
    vec3 nearT = vec3(-1e30);
    vec3 farT = vec3(1e30);
    vec3 delta = vec3(1e30);
    ivec3 stepDir = ivec3(0);
    for (int axis = 0; axis < 3; axis++) {
        if (abs(worldDirection[axis]) < 1e-8) {
            if (origin[axis] < 0.0 || origin[axis] >= size) return;
        } else {
            float a = divRound(-origin[axis], direction[axis]);
            float b = divRound(pin(size - origin[axis]), direction[axis]);
            nearT[axis] = min(a, b);
            farT[axis] = max(a, b);
            delta[axis] = divRound(1.0, abs(direction[axis]));
            stepDir[axis] = direction[axis] > 0.0 ? 1 : -1;
        }
    }
    float enter = max(max(nearT.x, nearT.y), nearT.z);
    float leave = min(min(farT.x, farT.y), farT.z);
    float distance = max(enter, RAY_START);
    if (distance >= leave) return;
    ivec3 cell = clamp(ivec3(floor(pin3(pin3(origin + pin3(direction * distance)) + vec3(stepDir) * 0.0001))), ivec3(0), ivec3(volumeSize - 1));
    vec3 nextT = vec3(1e30);
    for (int axis = 0; axis < 3; axis++) {
        if (stepDir[axis] != 0) {
            float boundary = float(cell[axis]) + (stepDir[axis] > 0 ? 1.0 : 0.0);
            nextT[axis] = divRound(pin(boundary - origin[axis]), direction[axis]);
        }
    }
    vec3 viewDirection = normalize(-worldRay);
    vec3 normal = normalize(-direction);
    if (enter >= RAY_START) {
        normal = vec3(0.0);
        if (nearT.y >= nearT.x && nearT.y >= nearT.z) normal.y = -float(stepDir.y);
        else if (nearT.x >= nearT.z) normal.x = -float(stepDir.x);
        else normal.z = -float(stepDir.z);
    }
    // FILTERING is injected as a constant when the runtime compiles a variant.
    if (FILTERING == 0) {
        IsoHit hit = traceIsosurface(origin, direction, distance, leave);
        if (hit.distance < 0.0) return;
        vec3 p = hit.position;
        if (hit.distance > distance) normal = isosurfaceNormal(p, normal);
        vec3 worldNormal = forwardRotation(normal);
        fragColor = vec4(lighting(sampleAtlasCoords(volumeCache, hit.coords, true).rgb, worldNormal, viewDirection), 1.0);
        geoOut = vec4(worldNormal * 0.5 + 0.5, clamp(hit.distance / 320.0, 0.0, 1.0));
        return;
    }
    bvec3 crossed = bvec3(false);
    for (int step = 0; step < volumeSize * 3; step++) {
        if (any(lessThan(cell, ivec3(0))) || any(greaterThanEqual(cell, ivec3(volumeSize))) || distance >= leave) break;
        ivec2 atlas = ivec2(cell.x, cell.y + cell.z * volumeSize);
        float density = texelFetch(analyticalGeo, atlas, 0).a;
        if (density > 0.0 && density >= threshold) {
            vec3 worldNormal = forwardRotation(exposedFace(cell, crossed, stepDir, normal));
            fragColor = vec4(lighting(texelFetch(volumeCache, atlas, 0).rgb, worldNormal, viewDirection), 1.0);
            geoOut = vec4(worldNormal * 0.5 + 0.5, clamp(distance / 320.0, 0.0, 1.0));
            return;
        }
        distance = min(min(nextT.x, nextT.y), nextT.z);
        // Advance every tied axis so edge-only contacts cannot create stray voxels.
        crossed = lessThanEqual(nextT, vec3(distance));
        normal = vec3(0.0);
        if (crossed.y) normal.y = -float(stepDir.y);
        else if (crossed.x) normal.x = -float(stepDir.x);
        else normal.z = -float(stepDir.z);
        cell += ivec3(crossed) * stepDir;
        nextT = pin3(nextT + vec3(crossed) * delta);
    }
}

void main() {
    fragColor = vec4(bgColor * bgAlpha, bgAlpha);
    geoOut = vec4(0.5, 0.5, 1.0, 1.0);
    vec2 fullRes = fullResolution.x > 0.0 ? fullResolution : resolution;
    // The fragment over the full output height, from the full image's centre,
    // with the tile offset: aspect-correct, and correct in a tiled export.
    vec2 uv = vec2(divRound(pin(pin(gl_FragCoord.x + tileOffset.x) - pin(fullRes.x * 0.5)), fullRes.y),
                   divRound(pin(pin(gl_FragCoord.y + tileOffset.y) - pin(fullRes.y * 0.5)), fullRes.y));
    renderView(uv);
}
`,wgsl:`struct Uniforms {
    resolution: vec2f,
    tileOffset: vec2f,
    fullResolution: vec2f,
    volumeSize: i32,
    threshold: f32,
    zoom: f32,
    panX: f32,
    panY: f32,
    ambient: f32,
    lightDirection: vec3f,
    diffuseIntensity: f32,
    bgColor: vec3f,
    specularIntensity: f32,
    bgAlpha: f32,
    // The content's rotation in radians. The host converts the parameter's degrees.
    rotation: vec3f,
    translation: vec3f,
    // The program camera's view globals (VIEW_GLOBALS).
    viewPosition: vec3f,
    viewTanHalfFov: f32,
    viewOrthoHeight: f32,
    viewMatrix: mat4x4f,
}
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var volumeCache: texture_2d<f32>;
@group(0) @binding(2) var analyticalGeo: texture_2d<f32>;

struct FragmentOutput {
    @location(0) fragColor: vec4f,
    @location(1) geoOut: vec4f,
}

fn lighting(color: vec3f, normal: vec3f, viewDirection: vec3f) -> vec3f {
    var light = vec3f(0.0, 1.0, 0.0);
    if (dot(u.lightDirection, u.lightDirection) > 0.000001) { light = normalize(u.lightDirection); }
    let halfVector = light + viewDirection;
    var specular = 0.0;
    if (dot(halfVector, halfVector) > 0.000001) {
        specular = pow(max(dot(normal, normalize(halfVector)), 0.0), 32.0) * u.specularIntensity;
    }
    return color * (u.ambient + max(dot(normal, light), 0.0) * u.diffuseIntensity) + specular;
}

// Filter voxel-center coordinates explicitly, avoiding unrelated atlas rows.
fn sampleAtlasTexel(atlas: texture_2d<f32>, p: vec3i, material: bool) -> vec4f {
    let coord = vec2i(p.x, p.y + p.z * u.volumeSize);
    let value = textureLoad(atlas, coord, 0);
    if (material) {
        // Geometry defines empty samples. Volume alpha can hold unrelated data.
        let present = select(0.0, 1.0, textureLoad(analyticalGeo, coord, 0).a > 0.0);
        return vec4f(value.rgb * present, present);
    }
    return value;
}

// Preserve constant fields exactly so flat surfaces have zero tangential gradient.
fn interpolateAtlas(a: vec4f, b: vec4f, weight: f32) -> vec4f {
    return pin4(a + pin4(pin4(b - a) * weight));
}

struct AtlasCoords {
    lo: vec3i,
    fraction: vec3f,
}

fn atlasCoords(p: vec3f) -> AtlasCoords {
    let texel = clamp(p - 0.5, vec3f(0.0), vec3f(f32(u.volumeSize - 1)));
    return AtlasCoords(vec3i(floor(texel)), fract(texel));
}

fn sampleAtlasCoords(atlas: texture_2d<f32>, coords: AtlasCoords, material: bool) -> vec4f {
    let lo = coords.lo;
    let hi = min(lo + 1, vec3i(u.volumeSize - 1));
    let f = coords.fraction;
    let c00 = interpolateAtlas(sampleAtlasTexel(atlas, vec3i(lo.x, lo.y, lo.z), material),
                  sampleAtlasTexel(atlas, vec3i(hi.x, lo.y, lo.z), material), f.x);
    let c10 = interpolateAtlas(sampleAtlasTexel(atlas, vec3i(lo.x, hi.y, lo.z), material),
                  sampleAtlasTexel(atlas, vec3i(hi.x, hi.y, lo.z), material), f.x);
    let c01 = interpolateAtlas(sampleAtlasTexel(atlas, vec3i(lo.x, lo.y, hi.z), material),
                  sampleAtlasTexel(atlas, vec3i(hi.x, lo.y, hi.z), material), f.x);
    let c11 = interpolateAtlas(sampleAtlasTexel(atlas, vec3i(lo.x, hi.y, hi.z), material),
                  sampleAtlasTexel(atlas, vec3i(hi.x, hi.y, hi.z), material), f.x);
    let value = interpolateAtlas(interpolateAtlas(c00, c10, f.y), interpolateAtlas(c01, c11, f.y), f.z);
    if (material && value.a > 0.0) { return vec4f(value.rgb / value.a, value.a); }
    return value;
}

fn sampleAtlas(atlas: texture_2d<f32>, p: vec3f, material: bool) -> vec4f {
    return sampleAtlasCoords(atlas, atlasCoords(p), material);
}

fn isSolid(coords: AtlasCoords) -> bool {
    let density = sampleAtlasCoords(analyticalGeo, coords, false).a;
    return density > 0.0 && density >= u.threshold;
}

struct IsoHit {
    distance: f32,
    position: vec3f,
    coords: AtlasCoords,
}

fn traceIsosurface(origin: vec3f, direction: vec3f, start: f32, leave: f32) -> IsoHit {
    var position = pin3(origin + pin3(direction * start));
    var coords = atlasCoords(position);
    if (isSolid(coords)) { return IsoHit(start, position, coords); }
    // Half-voxel steps cover the entire box, including long diagonal rays.
    let stepSize = divRound(0.5, length(direction));
    var previous = start;
    for (var step = 0; step < u.volumeSize * 4; step++) {
        let distance = min(pin(previous + stepSize), leave);
        position = pin3(origin + pin3(direction * distance));
        coords = atlasCoords(position);
        if (isSolid(coords)) {
            var lo = previous;
            var hi = distance;
            for (var refine = 0; refine < 8; refine++) {
                let mid = pin(pin(lo + hi) * 0.5);
                let candidate = pin3(origin + pin3(direction * mid));
                let candidateCoords = atlasCoords(candidate);
                if (isSolid(candidateCoords)) {
                    hi = mid;
                    position = candidate;
                    coords = candidateCoords;
                } else { lo = mid; }
            }
            // Reuse the tested interpolation coordinates for material sampling.
            // Recomputing them from position can round onto the empty boundary.
            return IsoHit(hi, position, coords);
        }
        if (distance >= leave) { break; }
        previous = distance;
    }
    return IsoHit(-1.0, vec3f(0.0), AtlasCoords(vec3i(0), vec3f(0.0)));
}

fn isosurfaceNormal(p: vec3f, fallback: vec3f) -> vec3f {
    let gradient = vec3f(
        sampleAtlas(analyticalGeo, p - vec3f(0.5, 0.0, 0.0), false).a - sampleAtlas(analyticalGeo, p + vec3f(0.5, 0.0, 0.0), false).a,
        sampleAtlas(analyticalGeo, p - vec3f(0.0, 0.5, 0.0), false).a - sampleAtlas(analyticalGeo, p + vec3f(0.0, 0.5, 0.0), false).a,
        sampleAtlas(analyticalGeo, p - vec3f(0.0, 0.0, 0.5), false).a - sampleAtlas(analyticalGeo, p + vec3f(0.0, 0.0, 0.5), false).a);
    if (dot(gradient, gradient) > 1e-12) { return normalize(gradient); }
    return fallback;
}

// A voxel that stops the voxel ray. Cells outside the volume are empty.
fn voxelOccupied(cell: vec3i) -> bool {
    if (any(cell < vec3i(0)) || any(cell >= vec3i(u.volumeSize))) { return false; }
    let density = textureLoad(analyticalGeo, vec2i(cell.x, cell.y + cell.z * u.volumeSize), 0).a;
    return density > 0.0 && density >= u.threshold;
}

// A ray through a voxel edge crosses two boundaries at one distance and enters
// the cell beyond the edge, where two of its faces meet. Rounding decides
// whether the crossings compare equal. Where a neighboring voxel covers one of
// those faces, the rays on either side of the edge show the other one, so the
// cell shows the first face that its neighbors leave exposed. \`toward\` is the
// ray's step along each axis, and \`normal\` the face of the first crossed axis
// in y, x, z order.
fn exposedFace(cell: vec3i, crossed: vec3<bool>, toward: vec3i, normal: vec3f) -> vec3f {
    if (i32(crossed.x) + i32(crossed.y) + i32(crossed.z) < 2) { return normal; }
    if (crossed.y && !voxelOccupied(cell - vec3i(0, toward.y, 0))) { return vec3f(0.0, -f32(toward.y), 0.0); }
    if (crossed.x && !voxelOccupied(cell - vec3i(toward.x, 0, 0))) { return vec3f(-f32(toward.x), 0.0, 0.0); }
    if (crossed.z && !voxelOccupied(cell - vec3i(0, 0, toward.z))) { return vec3f(0.0, 0.0, -f32(toward.z)); }
    return normal;
}

// Prevent FMA contraction and algebraic reassociation across backends.
fn pin(x: f32) -> f32 {
    let bound = 1e30 * u.resolution.x;
    return min(max(x, -bound), bound);
}

fn pin3(v: vec3f) -> vec3f {
    let bound = vec3f(1e30 * u.resolution.x);
    return min(max(v, -bound), bound);
}

fn pin4(v: vec4f) -> vec4f {
    let bound = vec4f(1e30 * u.resolution.x);
    return min(max(v, -bound), bound);
}

// Error of the product a * b against its rounded value p (Dekker).
fn productError(a: f32, b: f32, p: f32) -> f32 {
    let sa = pin(4097.0 * a);
    let ah = pin(sa - pin(sa - a));
    let al = a - ah;
    let sb = pin(4097.0 * b);
    let bh = pin(sb - pin(sb - b));
    let bl = b - bh;
    return pin(pin(pin(pin(ah * bh) - p) + pin(ah * bl)) + pin(al * bh)) + pin(al * bl);
}

// Correctly rounded binary32 division, matching across GLSL and WGSL backends.
fn divRound(a: f32, b: f32) -> f32 {
    let q = pin(a / b);
    let p = pin(q * b);
    let r = pin(pin(a - p) - productError(q, b, p));
    return pin(q + pin(r / b));
}

// The sine and cosine of an angle in degrees, from additions and
// multiplications alone, each pinned: the same binary32 bits on every backend,
// where the built-in sin() and cos() can differ by an ulp between shader
// compilers and move an edge-grazing ray across a tie. The angle is reduced by
// whole quarter turns, and Cephes' sinf and cosf polynomials take the rest,
// within [-45, 45] degrees. Returns (sin, cos).
fn sinCosDegrees(degrees: f32) -> vec2f {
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
    if (quarter == 1) { return vec2f(c, -s); }
    if (quarter == 2) { return vec2f(-s, -c); }
    if (quarter == 3) { return vec2f(-c, s); }
    return vec2f(s, c);
}

// The content's rotation about X, then Y, then Z (R = Rz * Ry * Rx). One pinned
// multiply turns each radian component back into degrees for sinCosDegrees.
fn forwardRotation(input: vec3f) -> vec3f {
    let ax = sinCosDegrees(pin(u.rotation.x * 57.29577951308232));
    let ay = sinCosDegrees(pin(u.rotation.y * 57.29577951308232));
    let az = sinCosDegrees(pin(u.rotation.z * 57.29577951308232));
    let s = vec3f(ax.x, ay.x, az.x);
    let c = vec3f(ax.y, ay.y, az.y);
    var p = pin3(vec3f(input.x, pin(input.y * c.x) - pin(input.z * s.x), pin(input.y * s.x) + pin(input.z * c.x)));
    p = pin3(vec3f(pin(p.x * c.y) + pin(p.z * s.y), p.y, pin(p.z * c.y) - pin(p.x * s.y)));
    return pin3(vec3f(pin(p.x * c.z) - pin(p.y * s.z), pin(p.x * s.z) + pin(p.y * c.z), p.z));
}

fn inverseRotation(input: vec3f) -> vec3f {
    let ax = sinCosDegrees(pin(u.rotation.x * 57.29577951308232));
    let ay = sinCosDegrees(pin(u.rotation.y * 57.29577951308232));
    let az = sinCosDegrees(pin(u.rotation.z * 57.29577951308232));
    let s = vec3f(ax.x, ay.x, az.x);
    let c = vec3f(ax.y, ay.y, az.y);
    var p = pin3(vec3f(pin(input.x * c.z) + pin(input.y * s.z), pin(input.y * c.z) - pin(input.x * s.z), input.z));
    p = pin3(vec3f(pin(p.x * c.y) - pin(p.z * s.y), p.y, pin(p.x * s.y) + pin(p.z * c.y)));
    return pin3(vec3f(p.x, pin(p.y * c.x) + pin(p.z * s.x), pin(p.z * c.x) - pin(p.y * s.x)));
}

// A view-space vector in world space: the transpose of the view matrix's rotation.
fn viewToWorld(v: vec3f) -> vec3f {
    let m = u.viewMatrix;
    return pin3(vec3f(
        pin(pin(m[0][0] * v.x) + pin(m[0][1] * v.y)) + pin(m[0][2] * v.z),
        pin(pin(m[1][0] * v.x) + pin(m[1][1] * v.y)) + pin(m[1][2] * v.z),
        pin(pin(m[2][0] * v.x) + pin(m[2][1] * v.y)) + pin(m[2][2] * v.z)));
}

// Rays start at a view depth of 0.0025 world units and have no far plane. The
// ray parameter counts the content's units, 40 to the world unit, so the start
// is 0.1, as in 1.x.
const RAY_START: f32 = 0.1;

// The landscape on the program camera (the view globals). The content's
// [-40, 40] units are the world cube [-1, 1]^3, with atlas x as X, the row
// within a slice as Y and the slice index as Z. The content is rotated about
// its centre, then translated. The ray parameter is the view depth in the
// content's units, forty times the depth in world units, in both projections.
fn renderView(uv: vec2f) -> FragmentOutput {
    var out: FragmentOutput;
    out.fragColor = vec4f(u.bgColor * u.bgAlpha, u.bgAlpha);
    out.geoOut = vec4f(0.5, 0.5, 1.0, 1.0);
    let size = f32(u.volumeSize);
    let scale = max(u.zoom, 0.0001);
    let framed = vec2f(divRound(pin(uv.x + u.panX), scale), divRound(pin(uv.y + u.panY), scale));
    var viewRay = vec3f(0.0, 0.0, -1.0);
    var worldOrigin = pin3(u.viewPosition + viewToWorld(vec3f(pin(framed.x * u.viewOrthoHeight), pin(framed.y * u.viewOrthoHeight), 0.0)));
    // VIEW_MODE is a module constant; the compiler removes the inactive path.
    if (VIEW_MODE == 2) {
        viewRay = vec3f(pin(framed.x * pin(2.0 * u.viewTanHalfFov)), pin(framed.y * pin(2.0 * u.viewTanHalfFov)), -1.0);
        worldOrigin = u.viewPosition;
    }
    let worldRay = viewToWorld(viewRay);
    let origin = pin3(pin3(pin3(inverseRotation(pin3(worldOrigin - u.translation)) * 0.5) + 0.5) * size);
    let objectRay = inverseRotation(worldRay);
    let direction = pin3(objectRay * (size / 80.0));
    // The same direction in cells per world unit of view depth. A component
    // under 1e-8 of those is parallel to its axis.
    let worldDirection = pin3(objectRay * (0.5 * size));
    var nearT = vec3f(-1e30);
    var farT = vec3f(1e30);
    var delta = vec3f(1e30);
    var stepDir = vec3i(0);
    for (var axis = 0; axis < 3; axis++) {
        if (abs(worldDirection[axis]) < 1e-8) {
            if (origin[axis] < 0.0 || origin[axis] >= size) { return out; }
        } else {
            let a = divRound(-origin[axis], direction[axis]);
            let b = divRound(pin(size - origin[axis]), direction[axis]);
            nearT[axis] = min(a, b);
            farT[axis] = max(a, b);
            delta[axis] = divRound(1.0, abs(direction[axis]));
            stepDir[axis] = select(-1, 1, direction[axis] > 0.0);
        }
    }
    let enter = max(max(nearT.x, nearT.y), nearT.z);
    let leave = min(min(farT.x, farT.y), farT.z);
    var distance = max(enter, RAY_START);
    if (distance >= leave) { return out; }
    var cell = clamp(vec3i(floor(pin3(pin3(origin + pin3(direction * distance)) + vec3f(stepDir) * 0.0001))), vec3i(0), vec3i(u.volumeSize - 1));
    var nextT = vec3f(1e30);
    for (var axis = 0; axis < 3; axis++) {
        if (stepDir[axis] != 0) {
            let boundary = f32(cell[axis]) + select(0.0, 1.0, stepDir[axis] > 0);
            nextT[axis] = divRound(pin(boundary - origin[axis]), direction[axis]);
        }
    }
    let viewDirection = normalize(-worldRay);
    var normal = normalize(-direction);
    if (enter >= RAY_START) {
        normal = vec3f(0.0);
        if (nearT.y >= nearT.x && nearT.y >= nearT.z) { normal.y = -f32(stepDir.y); }
        else if (nearT.x >= nearT.z) { normal.x = -f32(stepDir.x); }
        else { normal.z = -f32(stepDir.z); }
    }
    // FILTERING is a module constant; the compiler removes the inactive path.
    if (FILTERING == 0) {
        let hit = traceIsosurface(origin, direction, distance, leave);
        if (hit.distance < 0.0) { return out; }
        let p = hit.position;
        if (hit.distance > distance) { normal = isosurfaceNormal(p, normal); }
        let worldNormal = forwardRotation(normal);
        out.fragColor = vec4f(lighting(sampleAtlasCoords(volumeCache, hit.coords, true).rgb, worldNormal, viewDirection), 1.0);
        out.geoOut = vec4f(worldNormal * 0.5 + 0.5, clamp(hit.distance / 320.0, 0.0, 1.0));
        return out;
    }
    var crossed = vec3<bool>(false);
    for (var step = 0; step < u.volumeSize * 3; step++) {
        if (any(cell < vec3i(0)) || any(cell >= vec3i(u.volumeSize)) || distance >= leave) { break; }
        let atlas = vec2i(cell.x, cell.y + cell.z * u.volumeSize);
        let density = textureLoad(analyticalGeo, atlas, 0).a;
        if (density > 0.0 && density >= u.threshold) {
            let worldNormal = forwardRotation(exposedFace(cell, crossed, stepDir, normal));
            out.fragColor = vec4f(lighting(textureLoad(volumeCache, atlas, 0).rgb, worldNormal, viewDirection), 1.0);
            out.geoOut = vec4f(worldNormal * 0.5 + 0.5, clamp(distance / 320.0, 0.0, 1.0));
            return out;
        }
        distance = min(min(nextT.x, nextT.y), nextT.z);
        // Advance every tied axis so edge-only contacts cannot create stray voxels.
        crossed = nextT <= vec3f(distance);
        normal = vec3f(0.0);
        if (crossed.y) { normal.y = -f32(stepDir.y); }
        else if (crossed.x) { normal.x = -f32(stepDir.x); }
        else { normal.z = -f32(stepDir.z); }
        cell += select(vec3i(0), vec3i(1), crossed) * stepDir;
        nextT = pin3(nextT + select(vec3f(0.0), vec3f(1.0), crossed) * delta);
    }
    return out;
}

@fragment
fn main(@builtin(position) position: vec4f) -> FragmentOutput {
    let fullRes = select(u.resolution, u.fullResolution, u.fullResolution.x > 0.0);
    // The fragment over the full output height, from the full image's centre,
    // with the tile offset: aspect-correct, and correct in a tiled export.
    let uv = vec2f(divRound(pin(pin(position.x + u.tileOffset.x) - pin(fullRes.x * 0.5)), fullRes.y),
                   divRound(pin(pin(position.y + u.tileOffset.y) - pin(fullRes.y * 0.5)), fullRes.y));
    return renderView(uv);
}
`}},be=`# renderLandscape3d

Raymarch a voxel volume (from \`heightmap3d\`, or any other volume/geometry generator) as a lit landscape, seen through the program camera in an orthographic or a perspective view. Voxel mode shades flat faces; isosurface mode interpolates geometry density and diffuse color, refines threshold crossings, and shades smooth normals. The background shows through where the ray never hits geometry.

The landscape's volume is the world cube from -1 to 1 on each axis: atlas x is X, the row within a slice is Y and the slice index is Z, with +Y up. \`rotation\` turns it about its centre and \`translation\` then moves it; both act in either view. The camera itself is the program's camera, which every renderer in the program shares.

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| volumeSize | int | 64 | - | Voxel grid resolution; inherited from the upstream 3D generator |
| threshold | float | 0.5 | 0-1 | Density cutoff below which a voxel is treated as empty |
| densitySource | int | geometry | geometry | Reserved; occupancy always comes from the volume's geometry buffer |
| zoom | float | 0.567012 | 0.01-100 | Scales the projected image about its centre; the default fits the isometric view |
| panX | float | 0 | -1-1 | Horizontal pan, applied before the zoom |
| panY | float | 0 | -1-1 | Vertical pan, applied before the zoom |
| lightDirection | vec3 | -0.634361, 0.549373, 0.543852 | -1-1 | Direction toward the light source, in world space |
| ambient | float | 0.35 | 0-1 | Ambient light applied to every voxel regardless of orientation |
| diffuseIntensity | float | 0.85 | 0-2 | Lambertian shading strength from the face normal and light direction |
| specularIntensity | float | 0.12 | 0-1 | Specular highlight strength |
| bgColor | color | 0.025, 0.045, 0.075 | - | Color shown where the ray misses all geometry |
| bgAlpha | float | 1 | 0-1 | Background opacity |
| viewMode | int | ortho | ortho/perspective | The camera's orthographic view, with its height, or its perspective view, with its field of view |
| rotation | vec3 | 45, 324.73561, 330 | 0-360 | Rotates the content about its centre, in degrees, about X, then Y, then Z; the default is the isometric view |
| translation | vec3 | 0, 0, 0 | -100-100 | Moves the rotated content, in world units |
| filtering | int | voxel | isosurface/voxel | Smooth interpolated surface or flat voxel faces; changing modes compiles a shader variant that prunes the inactive path |

The geometry output holds the normal in world space and the view depth over 8 world units. Rays start 0.0025 world units in front of the camera and have no far plane. \`threshold\` and \`volumeSize\` normally come from the upstream generator (e.g. \`heightmap3d\`) and rarely need overriding by hand.

## Usage

\`\`\`
search synth, filter, render

renderLandscape3d()
  .write(o0)

render(o0)
\`\`\`
`;if(z&&Object.keys(ye).length>0){z.shaders||(z.shaders={});for(let[n,t]of Object.entries(ye))z.shaders[n]={...t}}z&&be&&(z.help=be);var ln="render/renderLandscape3d",cn="render",pn="renderLandscape3d",fn=z;export{fn as default,ln as effectId,pn as effectName,be as help,cn as namespace};
