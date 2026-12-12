/* synth/media */
var j=class{constructor(t={}){this.state={},this.uniforms={};let n=t&&typeof t=="object"?t:{};n.name&&(this.name=n.name),n.namespace&&(this.namespace=n.namespace),n.func&&(this.func=n.func),n.description&&(this.description=n.description),n.tags&&(this.tags=n.tags),n.globals&&(this.globals=n.globals),n.passes&&(this.passes=n.passes),n.textures&&(this.textures=n.textures),n.textures3d&&(this.textures3d=n.textures3d),n.shaders&&(this.shaders=n.shaders),n.externalTexture&&(this.externalTexture=n.externalTexture),n.externalMesh&&(this.externalMesh=n.externalMesh),n.builtinMeshes&&(this.builtinMeshes=n.builtinMeshes),n.outputTex&&(this.outputTex=n.outputTex),n.outputTex3d&&(this.outputTex3d=n.outputTex3d),n.outputGeo&&(this.outputGeo=n.outputGeo),n.outputXyz&&(this.outputXyz=n.outputXyz),n.outputVel&&(this.outputVel=n.outputVel),n.outputRgba&&(this.outputRgba=n.outputRgba),n.cooperatingGroups&&(this.cooperatingGroups=n.cooperatingGroups),n.uniformLayout&&(this.uniformLayout=n.uniformLayout),n.uniformLayouts&&(this.uniformLayouts=n.uniformLayouts),n.paramAliases&&(this.paramAliases=n.paramAliases),n.openCategories&&(this.openCategories=n.openCategories),n.defaultProgram&&(this.defaultProgram=n.defaultProgram),n.hidden&&(this.hidden=!0),n.deprecatedBy&&(this.deprecatedBy=n.deprecatedBy),n.tiling!==void 0&&(this.tiling=n.tiling),n.tilingReason!==void 0&&(this.tilingReason=n.tilingReason),n.samplingRadius!==void 0&&(this.samplingRadius=n.samplingRadius),n.loopLevel!==void 0&&(this.loopLevel=n.loopLevel),typeof n.starter=="boolean"&&Object.defineProperty(this,"starter",{value:n.starter,writable:!0,configurable:!0,enumerable:!1}),n.onInit&&(this._configOnInit=n.onInit),n.onUpdate&&(this._configOnUpdate=n.onUpdate),n.onDestroy&&(this._configOnDestroy=n.onDestroy),n.asyncInit&&(this._configAsyncInit=n.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var N=Object.freeze(["float","int","boolean","vec2","vec3","vec4","mat3","color","surface","volume","geometry","member","palette","button","string"]);var q=Object.freeze(["name","namespace","func","description","feature","tags","loopLevel","globals","passes","textures","textures3d","shaders","uniformLayout","uniformLayouts","paramAliases","openCategories","defaultProgram","hidden","deprecatedBy","externalTexture","externalMesh","builtinMeshes","outputTex","outputTex3d","outputGeo","outputXyz","outputVel","outputRgba","cooperatingGroups","tiling","tilingReason","samplingRadius","state","uniforms","onInit","onUpdate","onDestroy","asyncInit"]),H=Object.freeze(["onInit","onUpdate","onDestroy","asyncInit"]);var W=Object.freeze(["capabilities","includes"]);var J="^[A-Za-z_][A-Za-z0-9_]*$",Z="^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$";var _=Object.freeze(["parameters","textures"]),Q=Object.freeze(["id","version","description","options","bindings","dependencies","uploadOrientation","methods"]),ee=Object.freeze(["type","description","enum","minimum","maximum","required","properties","items"]),U=Object.freeze(["number","integer","string","boolean","object","array"]),te=Object.freeze(["description","types","required"]),M=Object.freeze(["parameters","resources"]),Y=Object.freeze(["flipY","none"]),k=Object.freeze([...Object.getOwnPropertyNames(Object.prototype),"prototype"]);var ze=new RegExp(Z),C=new RegExp(J),ve=new Set([...H,...q,...W,...k,"starter"]),Oe=/^\s*(async\s+)?function\b|^\s*(async\s*)?\([^)]*\)\s*=>|^\s*(async\s+)?[A-Za-z_$][\w$]*\s*=>/,Se=new Set(["number","integer"]);function g(e){return e!==null&&typeof e=="object"&&!Array.isArray(e)}function a(e,t,n){return{code:e,path:t,message:n}}function ie(e){try{let t=e!==null&&(typeof e=="object"||typeof e=="function")?e.message:void 0;if(typeof t=="string"&&t.length>0)return t;if(t!=null)return String(t)}catch{}try{return String(e)}catch{try{return Object.prototype.toString.call(e)}catch{return"unformattable error"}}}function D(e,t){return e?`${e}.${t}`:String(t)}var ne=64;function se(e,t,n,s={copies:new Map,heights:new Map,open:new Set},i=0){if(e===null||typeof e=="boolean")return e;if(typeof e=="string"){if(Oe.test(e)){n.push(a("function-string",t,`${t||"the descriptor"} holds function source; a descriptor holds data only`));return}return e}if(typeof e=="number"){if(Number.isFinite(e))return e;n.push(a("invalid-value",t,`${t||"the descriptor"} is not a finite number`));return}if(typeof e=="function"){n.push(a("function-value",t,`${t||"the descriptor"} is a function; a descriptor holds data only`));return}if(typeof e!="object"){n.push(a("invalid-value",t,`${t||"the descriptor"} is a ${typeof e}, which is not JSON data`));return}try{return Ee(e,t,n,s,i)}catch(o){s.open.delete(e),n.push(a("invalid-value",t,`${t||"the descriptor"} could not be read: ${ie(o)}`));return}}function $e(e,t){return e!==null&&typeof e=="object"?t.heights.get(e)??0:0}function Ee(e,t,n,s,i){let o=Object.getPrototypeOf(e),r=Array.isArray(e);if(!r&&o!==Object.prototype&&o!==null){n.push(a("invalid-value",t,`${t||"the descriptor"} is not a plain object`));return}if(s.open.has(e)){n.push(a("invalid-value",t,`${t||"the descriptor"} refers to itself`));return}let l=s.copies.has(e)?s.heights.get(e):0;if(i+l>=ne){n.push(a("too-deep",t,`${t||"the descriptor"} nests deeper than ${ne} levels`));return}if(s.copies.has(e))return s.copies.get(e);s.open.add(e);let f=r?[]:{},c=Reflect.ownKeys(e);if(r){let p=c.filter(y=>y!=="length");if(p.length!==e.length||p.some((y,v)=>y!==String(v))){n.push(a("invalid-value",t,`${t||"the descriptor"} is an array with a hole or a key that is not an index`)),s.open.delete(e);return}}for(let p of c){if(typeof p=="symbol"){n.push(a("invalid-value",t,`${t||"the descriptor"} has a symbol key, which is not JSON data`));continue}if(r&&p==="length")continue;let y=D(t,p);if(k.includes(p)){n.push(a("reserved-key",y,`${y} uses the reserved key ${p}`));continue}let v=Object.getOwnPropertyDescriptor(e,p);if(!("value"in v)){n.push(a("accessor-value",y,`${y} is an accessor; a descriptor holds data only`));continue}let S=se(v.value,y,n,s,i+1);S!==void 0&&(f[p]=S)}s.open.delete(e);let u=0;for(let p of Object.values(f))p!==null&&typeof p=="object"&&(u=Math.max(u,1+$e(p,s)));return s.copies.set(e,f),s.heights.set(e,u),s.heights.set(f,u),f}function R(e,t=new Map){if(Array.isArray(e)){if(t.has(e))return`<Circular:${t.get(e)}>`;t.set(e,t.size);try{return`[${e.map(n=>R(n,t)).join(",")}]`}finally{t.delete(e)}}if(g(e)){if(t.has(e))return`<Circular:${t.get(e)}>`;t.set(e,t.size);try{return`{${Object.keys(e).sort().map(n=>`${JSON.stringify(n)}:${R(e[n],t)}`).join(",")}}`}finally{t.delete(e)}}return typeof e=="bigint"?`<BigInt:${e.toString()}>`:JSON.stringify(e)}function T(e,t,n,s,i){for(let o of Object.keys(e))t.includes(o)||s.push(a("unknown-field",D(n,o),`${D(n,o)} is not a field of ${i}`))}function oe(e,t){switch(t){case"integer":return Number.isInteger(e);case"number":return typeof e=="number"&&Number.isFinite(e);case"string":return typeof e=="string";case"boolean":return typeof e=="boolean";case"object":return g(e);case"array":return Array.isArray(e);default:return!1}}function K(e,t,n){if(!g(e)){n.push(a("invalid-value",t,`${t} must be an option schema object`));return}T(e,ee,t,n,"an option schema");let s=U.includes(e.type);s||n.push(a("invalid-value",`${t}.type`,`${t}.type must be one of ${U.join(", ")}`));for(let i of["minimum","maximum"])e[i]!==void 0&&(Se.has(e.type)?typeof e[i]!="number"&&n.push(a("invalid-value",`${t}.${i}`,`${t}.${i} must be a number`)):n.push(a("invalid-value",`${t}.${i}`,`${t}.${i} belongs to a number or integer option`)));if(typeof e.minimum=="number"&&typeof e.maximum=="number"&&e.minimum>e.maximum&&n.push(a("invalid-value",`${t}.minimum`,`${t}.minimum is greater than its maximum`)),e.required!==void 0&&typeof e.required!="boolean"&&n.push(a("invalid-value",`${t}.required`,`${t}.required must be true or false`)),e.description!==void 0&&typeof e.description!="string"&&n.push(a("invalid-value",`${t}.description`,`${t}.description must be a string`)),e.enum!==void 0&&(!Array.isArray(e.enum)||e.enum.length===0?n.push(a("invalid-value",`${t}.enum`,`${t}.enum must be a non-empty list of values`)):s&&e.enum.forEach((i,o)=>{oe(i,e.type)||n.push(a("invalid-value",`${t}.enum.${o}`,`${t}.enum.${o} is not a ${e.type}`))})),e.properties!==void 0)if(e.type!=="object"||!g(e.properties))n.push(a("invalid-value",`${t}.properties`,`${t}.properties belongs to an object option, as an object of option schemas`));else for(let[i,o]of Object.entries(e.properties))C.test(i)||n.push(a("invalid-name",`${t}.properties.${i}`,`${t}.properties.${i}: an option name is an identifier`)),K(o,`${t}.properties.${i}`,n);e.items!==void 0&&(e.type!=="array"?n.push(a("invalid-value",`${t}.items`,`${t}.items belongs to an array option`)):K(e.items,`${t}.items`,n))}function je(e,t){(typeof e.id!="string"||!ze.test(e.id))&&t.push(a("invalid-value","id","id must be <owner>/<name>, in lower case letters, digits and hyphens")),(!Number.isInteger(e.version)||e.version<1)&&t.push(a("invalid-value","version","version must be a positive integer, the contract version"))}function Re(e,t){if(e!==void 0){if(!g(e)){t.push(a("invalid-value","bindings","bindings must be an object of binding kinds"));return}T(e,_,"bindings",t,"descriptor bindings");for(let n of _){let s=e[n];if(s!==void 0){if(!g(s)){t.push(a("invalid-value",`bindings.${n}`,`bindings.${n} must map role names to slots`));continue}for(let[i,o]of Object.entries(s)){let r=`bindings.${n}.${i}`;if(C.test(i)||t.push(a("invalid-name",r,`${r}: a role name is an identifier`)),!g(o)){t.push(a("invalid-value",r,`${r} must be a slot object`));continue}T(o,te,r,t,"a binding slot"),o.types!==void 0&&(n!=="parameters"||!Array.isArray(o.types)||o.types.length===0||o.types.some(l=>!N.includes(l)))&&t.push(a("invalid-value",`${r}.types`,`${r}.types is a non-empty list of global types (${N.join(", ")}), for a parameter role`)),o.required!==void 0&&typeof o.required!="boolean"&&t.push(a("invalid-value",`${r}.required`,`${r}.required must be true or false`)),o.description!==void 0&&typeof o.description!="string"&&t.push(a("invalid-value",`${r}.description`,`${r}.description must be a string`))}}}}}function re(e,t,n,s){if(!Array.isArray(e)){n.push(a("invalid-value",t,`${t} must be a list of names`));return}let i=new Set;e.forEach((o,r)=>{if(i.has(o)){n.push(a("duplicate-name",`${t}.${r}`,`${t}.${r}: ${JSON.stringify(o)} is listed twice`));return}i.add(o),s(o,`${t}.${r}`)})}function Ie(e,t){let n=e.dependencies;if(n===void 0)return;if(!g(n)){t.push(a("invalid-value","dependencies","dependencies must be an object of dependency kinds"));return}T(n,M,"dependencies",t,"descriptor dependencies");let s={parameters:g(e.bindings?.parameters)?Object.keys(e.bindings.parameters):[],resources:g(e.bindings?.textures)?Object.keys(e.bindings.textures):[]};for(let i of M)n[i]!==void 0&&re(n[i],`dependencies.${i}`,t,(o,r)=>{s[i].includes(o)||t.push(a("unknown-binding",r,`${r}: ${JSON.stringify(o)} is not a ${i==="parameters"?"parameter":"texture"} role of bindings`))})}function B(e){let t=[],n;try{n=se(e,"",t)}catch(i){return{descriptor:null,diagnostics:[a("invalid-value","",`the descriptor could not be read: ${ie(i)}`)]}}if(t.length>0)return{descriptor:null,diagnostics:t};if(!g(n))return{descriptor:null,diagnostics:[a("invalid-value","","a capability descriptor is an object")]};if(T(n,Q,"",t,"a capability descriptor"),je(n,t),n.description!==void 0&&typeof n.description!="string"&&t.push(a("invalid-value","description","description must be a string")),n.options!==void 0)if(!g(n.options))t.push(a("invalid-value","options","options must be an object of option schemas"));else for(let[i,o]of Object.entries(n.options))C.test(i)||t.push(a("invalid-name",`options.${i}`,`options.${i}: an option name is an identifier`)),K(o,`options.${i}`,t);Re(n.bindings,t),Ie(n,t);let s=g(n.bindings?.textures)&&Object.keys(n.bindings.textures).length>0;return(n.uploadOrientation!==void 0||s)&&(Y.includes(n.uploadOrientation)||t.push(a("invalid-value","uploadOrientation",`uploadOrientation must be ${Y.join(" or ")}; a descriptor that binds a texture states it`))),n.methods!==void 0&&re(n.methods,"methods",t,(i,o)=>{(typeof i!="string"||!C.test(i)||ve.has(i)||i.startsWith("_"))&&t.push(a("invalid-name",o,`${o}: a method name is an identifier that is not private (no leading underscore), a lifecycle hook or a field of an effect`))}),t.length>0?{descriptor:null,diagnostics:t}:{descriptor:n,diagnostics:t}}function Te(e,t){return R(e)===R(t)}function Ae(e,t="capabilityDescriptors"){let n=[],s=[],i=typeof t=="function"?t:r=>`${t}.${r}`;if(e==null)return{descriptors:n,diagnostics:s};if(!Array.isArray(e))return{descriptors:n,diagnostics:[a("invalid-value",typeof t=="string"?t:"","capability descriptors are a list")]};let o=[];return e.forEach((r,l)=>{let f=i(l),c=B(r);for(let p of c.diagnostics)s.push({...p,path:p.path?D(f,p.path):f});if(!c.descriptor)return;let u=n.findIndex(p=>p.id===c.descriptor.id&&p.version===c.descriptor.version);if(u>=0){Te(n[u],c.descriptor)||s.push(a("conflicting-descriptor",f,`${f}: ${c.descriptor.id} version ${c.descriptor.version} differs from its descriptor at ${o[u]}`));return}n.push(c.descriptor),o.push(f)}),{descriptors:n,diagnostics:s}}function ae(e,t,n,s,i=new Set){if(!oe(e,t.type)){s.push(a("invalid-option",n,`${n} must be ${t.type==="integer"||t.type==="object"||t.type==="array"?"an":"a"} ${t.type}`));return}if(t.enum&&!t.enum.some(o=>R(o)===R(e))&&s.push(a("invalid-option",n,`${n} must be one of ${t.enum.map(o=>JSON.stringify(o)).join(", ")}`)),t.minimum!==void 0&&e<t.minimum&&s.push(a("invalid-option",n,`${n} must be at least ${t.minimum}`)),t.maximum!==void 0&&e>t.maximum&&s.push(a("invalid-option",n,`${n} must be at most ${t.maximum}`)),t.type==="object"&&le(e,t.properties??{},n,s,i),t.type==="array"&&t.items){if(i.has(e)){s.push(a("circular-value",n,`${n} references itself`));return}i.add(e);try{e.forEach((o,r)=>ae(o,t.items,`${n}.${r}`,s,i))}finally{i.delete(e)}}}function le(e,t,n,s,i=new Set){if(i.has(e)){s.push(a("circular-value",n,`${n} references itself`));return}i.add(e);try{for(let o of Object.keys(e))Object.hasOwn(t,o)||s.push(a("unknown-option",`${n}.${o}`,`${n}.${o} is not an option of this capability`));for(let[o,r]of Object.entries(t))Object.hasOwn(e,o)?ae(e[o],r,`${n}.${o}`,s,i):r.required&&s.push(a("missing-option",`${n}.${o}`,`${n}.${o} is required by this capability`))}finally{i.delete(e)}}function _e(e,t,n,s,i){for(let o of _){let r=t.bindings?.[o]??{},l=g(e.bindings?.[o])?e.bindings[o]:{};for(let[f,c]of Object.entries(l)){let u=`${s}.bindings.${o}.${f}`;if(!Object.hasOwn(r,f)){i.push(a("unknown-binding",u,`${u}: ${t.id} version ${t.version} has no ${o} role ${f}`));continue}let p=r[f].types,v=(g(n)&&Object.hasOwn(n,c)?n[c]:void 0)?.type;o==="parameters"&&p&&!p.includes(v)&&i.push(a("invalid-binding",u,`${u}: the role takes a ${p.join(" or ")} global, and ${c} is ${v}`))}for(let[f,c]of Object.entries(r))c.required&&!Object.hasOwn(l,f)&&i.push(a("missing-binding",`${s}.bindings.${o}.${f}`,`${s}.bindings.${o}.${f}: ${t.id} version ${t.version} needs this role bound`))}}function ce(e,t=[],n="capabilityDescriptors"){let s=Ae(t,n),i=[...s.diagnostics],o=[];return(Array.isArray(e?.capabilities)?e.capabilities:[]).forEach((l,f)=>{let c=`capabilities.${f}`;if(!g(l)){i.push(a("invalid-value",c,`${c} must be a capability declaration object`));return}let u=s.descriptors.filter(y=>y.id===l.id),p=u.find(y=>y.version===l.version);if(!p){u.length>0?i.push(a("unsupported-capability-version",`${c}.version`,`${c}.version: ${l.id} is described for version ${u.map(y=>y.version).join(", ")}, not ${l.version}`)):o.push({id:l.id,version:l.version});return}le(g(l.options)?l.options:{},p.options??{},`${c}.options`,i),_e(l,p,e.globals,c,i)}),{diagnostics:i,complete:i.length===0&&o.length===0,unresolved:o,descriptors:s.descriptors}}function I(e,t,n){return{code:e,path:t,message:n}}function fe(e){let t=new Error(`Portable capability: ${e.map(n=>n.path?`${n.message} (${n.path})`:n.message).join("; ")}`);return t.diagnostics=e,t}var G=(e,t)=>`${e}@${t}`;function Ce(){let e=new Map;return Object.freeze({register(t={}){let{id:n,version:s,descriptor:i,create:o}=t&&typeof t=="object"?t:{},r=B(i);if(!r.descriptor)throw fe(r.diagnostics.map(c=>({...c,path:c.path?`descriptor.${c.path}`:"descriptor"})));let l=[];if((r.descriptor.id!==n||r.descriptor.version!==s)&&l.push(I("invalid-descriptor","descriptor",`the descriptor describes ${r.descriptor.id} version ${r.descriptor.version}, not ${n} version ${s}`)),typeof o!="function"&&l.push(I("invalid-provider","create","create must be a function")),e.has(G(n,s))&&l.push(I("duplicate-provider","id",`a provider of ${n} version ${s} is already registered`)),l.length>0)throw fe(l);let f=Object.freeze({id:n,version:s,descriptor:Object.freeze(r.descriptor),create:o});return e.set(G(n,s),f),f},get(t,n){return e.get(G(t,n))??null},versions(t){return[...e.values()].filter(n=>n.id===t).map(n=>n.version)},list(){return[...e.values()].map(({id:t,version:n,descriptor:s})=>({id:t,version:n,descriptor:s}))}})}var $=Ce();function ue(e,t=$){let n=t??$;if(typeof n!="object"||typeof n.get!="function")throw new TypeError("resolvePortableCapabilities requires a capability registry");let s=Array.isArray(e?.capabilities)?e.capabilities:[],i=[],o=[];return s.forEach((r,l)=>{if(!r||typeof r!="object"){o.push(I("invalid-capability",`capabilities.${l}`,"capability declaration must be an object"));return}let f=n.get(r.id,r.version);if(f){i.push({declaration:r,provider:f});return}let c=typeof n.versions=="function"?n.versions(r.id):[];o.push(c.length>0?I("incompatible-provider",`capabilities.${l}.version`,`${r.id} is provided for version ${c.join(", ")}, not ${r.version}`):I("missing-provider",`capabilities.${l}`,`no provider is registered for capability ${r.id} version ${r.version}`))}),o.length===0&&o.push(...ce(e,i.map(r=>r.provider.descriptor)).diagnostics),{resolved:o.length===0?i:[],diagnostics:o}}var De=new WeakMap;function pe(e,{dependencies:t,resources:n=[]}){De.set(e,Object.freeze({dependencies:Object.freeze([...t]),resources:Object.freeze([...n])}))}function de(e,t){if(!e||typeof e!="object")throw new TypeError("providerContext requires an asyncInit context object");let n=t&&typeof t=="object"?t.uploadOrientation??"flipY":"flipY";return{...e,updateTexture:(s,i)=>e.updateTexture(s,i,{orientation:n})}}function me(e,t){let n=Array.isArray(t?.dependencies?.parameters)?t.dependencies.parameters:[],s=e?.bindings?.parameters&&typeof e.bindings.parameters=="object"?e.bindings.parameters:{};return n.filter(i=>Object.hasOwn(s,i)).map(i=>s[i])}function ye(e,t){let n=Array.isArray(t?.dependencies?.resources)?t.dependencies.resources:[],s=e?.bindings?.textures&&typeof e.bindings.textures=="object"?e.bindings.textures:{};return n.filter(i=>Object.hasOwn(s,i)).map(i=>s[i])}var Le=new WeakMap;var We=Object.freeze({catalog:!0}),we=["onInit","onUpdate","asyncInit","onDestroy"];function Pe(e){if(typeof e=="string")return e;if(typeof e=="symbol")return e.toString();try{return String(e)}catch{try{let t=JSON.stringify(e);if(typeof t=="string")return t}catch{}try{return Object.prototype.toString.call(e)}catch{return"[unformattable]"}}}function Ne(e){let t=e;try{e!=null&&e.message!==void 0&&(t=e.message)}catch{t=e}return Pe(t)}function L(e){let t=new Error(`Portable effect: ${e.map(n=>n.path?`${n.message} (${n.path})`:n.message).join("; ")}`);return t.diagnostics=e,t}function Ue(e,t,n){let s=`capabilities.${n}`,i=`${t.id} version ${t.version}`;if(e===null||typeof e!="object"||Array.isArray(e))return[{code:"invalid-provider",path:s,message:`the provider of ${i} returned no lifecycle object`}];let o=[];for(let u of we)e[u]!==void 0&&typeof e[u]!="function"&&o.push({code:"invalid-provider",path:s,message:`the provider of ${i} gave a ${u} that is not a function`});let r=Array.isArray(t.descriptor?.methods)?t.descriptor.methods:[],l=e.methods!==void 0,f=l&&e.methods!==null&&typeof e.methods=="object"&&!Array.isArray(e.methods)?e.methods:null;l&&!f&&o.push({code:"invalid-provider",path:s,message:`the provider of ${i} gave methods that is not an object`});let c=f?Object.keys(f):[];for(let u of r)typeof f?.[u]!="function"&&o.push({code:"invalid-provider",path:s,message:`the provider of ${i} does not give the method ${u} that its descriptor names`});for(let u of c)r.includes(u)||o.push({code:"invalid-provider",path:s,message:`the provider of ${i} gives a method ${u} that its descriptor does not name`});return o}function ge(e){let{fields:t,hooks:n,methods:s,attach:i}=Me(e,{capabilities:$,host:{},recordEmptyUse:!1});return{fields:t,hooks:n,methods:s,attach:i}}function Me(e,{capabilities:t,host:n,recordEmptyUse:s}){let{resolved:i,diagnostics:o}=ue(e,t);if(o.length>0)throw L(o);let r=[],l=[];try{i.forEach(({declaration:m,provider:d},b)=>{let x=new AbortController;r.push(x);let z=Object.fromEntries(Object.entries(m.bindings?.parameters??{}).map(([P,X])=>[P,e.globals?.[X]?.uniform??X])),h=d.create({options:structuredClone(m.options??{}),bindings:structuredClone(m.bindings??{}),uniforms:z,host:n,signal:x.signal}),E=Ue(h,d,b);if(E.length>0)throw L(E);l.push(h)})}catch(m){for(let x of r)x.abort();let d=!1;try{d=!!m?.diagnostics}catch{d=!1}if(d)throw m;let b=Ne(m);throw L([{code:"failed-provider",path:`capabilities.${l.length}`,message:`a provider failed to create its lifecycle: ${b}`}])}let f=m=>l.some(d=>typeof d[m]=="function"),c={...e};delete c.capabilities,delete c.includes,delete c.starter;let u={};f("onInit")&&(u.onInit=function(){for(let d of l)d.onInit?.call(this)}),f("onUpdate")&&(u.onUpdate=function(d){let b={};for(let x of l){let z=x.onUpdate?.call(this,d);if(z&&typeof z=="object")for(let[h,E]of Object.entries(z))Object.defineProperty(b,h,{value:E,writable:!0,enumerable:!0,configurable:!0})}return b}),f("asyncInit")&&(u.asyncInit=async function(d){for(let[b,x]of l.entries()){if(b>0&&d.isCancelled())return;x.asyncInit&&await x.asyncInit.call(this,de(d,i[b].provider.descriptor))}}),f("onDestroy")&&(u.onDestroy=function(){for(let d of[...l].reverse())d.onDestroy?.call(this)});let p={},y=new Map,v=[],S;try{let m=new j({...c,...u});if(l.forEach((x,z)=>{for(let h of Object.keys(x.methods??{}))if(h.startsWith("_")||h in m)v.push({code:"invalid-provider",path:`capabilities.${z}`,message:`the method ${h} would replace a member of the effect`});else if(y.has(h))v.push({code:"duplicate-method",path:`capabilities.${z}`,message:`the method ${h} is also added by capabilities.${y.get(h)}`});else{y.set(h,z);let E=x.methods[h];p[h]=function(...P){return E.apply(this,P)}}}),v.length>0)throw L(v);let d=[...new Set(i.flatMap(({declaration:x,provider:z})=>me(x,z.descriptor)))],b=[...new Set(i.flatMap(({declaration:x,provider:z})=>ye(x,z.descriptor)))];S=i.length>0&&(s||d.length||b.length)?{dependencies:d,resources:b}:null}catch(m){for(let d of r)d.abort();throw m}return{fields:c,hooks:u,methods:p,controllers:r,attach(m){for(let[d,b]of Object.entries(p))d in m||(m[d]=b);S&&pe(m,{dependencies:[...S.dependencies],resources:[...S.resources]}),Le.set(m,r)}}}var F=Object.freeze({id:"noisemaker/media-dimensions",version:1,description:"The size of the media a host uploads into the effect, bound each frame to a vec2 size parameter",bindings:{parameters:{size:{types:["vec2"],required:!0}}},dependencies:{parameters:[],resources:[]},methods:["setMediaDimensions"]});function xe(e){return typeof e=="number"&&Number.isFinite(e)&&e>0?e:1}function Ye(e){let t=e&&typeof e=="object"&&e.uniforms&&typeof e.uniforms=="object"?e.uniforms.size:null;if(typeof t!="string"||!t)throw new TypeError("createMediaDimensions requires an options object with uniforms.size");return{onInit(){this.state.imageWidth=1,this.state.imageHeight=1},onUpdate(){return{[t]:[xe(this.state.imageWidth),xe(this.state.imageHeight)]}},methods:{setMediaDimensions(n,s){this.state.imageWidth=n,this.state.imageHeight=s}}}}var w=Object.freeze({id:F.id,version:F.version,descriptor:F,create:Ye});$.get(w.id,w.version)||$.register(w);var A=ge({name:"Media",namespace:"synth",func:"media",tags:["image","video"],description:"Video/camera/image input",externalTexture:"imageTex",uniformLayout:{resolution:{slot:0,components:"xy"},time:{slot:0,components:"z"},position:{slot:1,components:"x"},rotation:{slot:1,components:"y"},scaleAmt:{slot:1,components:"z"},offsetX:{slot:1,components:"w"},offsetY:{slot:2,components:"x"},tiling:{slot:2,components:"y"},flip:{slot:2,components:"z"},bgAlpha:{slot:2,components:"w"},bgColor:{slot:3,components:"xyz"},imageSize:{slot:4,components:"xy"},tileOffset:{slot:5,components:"xy"},fullResolution:{slot:5,components:"zw"}},globals:{position:{type:"int",default:4,uniform:"position",choices:{topLeft:0,topCenter:1,topRight:2,midLeft:3,midCenter:4,midRight:5,bottomLeft:6,bottomCenter:7,bottomRight:8},displayOrder:["topLeft","topCenter","topRight","midLeft","midCenter","midRight","bottomLeft","bottomCenter","bottomRight"],ui:{label:"position",control:"dropdown",category:"orientation"}},tiling:{type:"int",default:0,uniform:"tiling",choices:{none:0,horizAndVert:1,horizOnly:2,vertOnly:3},ui:{label:"tiling",control:"dropdown",category:"orientation"}},flip:{type:"int",default:0,uniform:"flip",choices:{none:0,all:1,horizontal:2,vertical:3,mirrorLtoR:11,mirrorRtoL:12,mirrorUtoD:13,mirrorDtoU:14,mirrorLtoRUtoD:15,mirrorLtoRDtoU:16,mirrorRtoLUtoD:17,mirrorRtoLDtoU:18},displayOrder:["none","all","horizontal","vertical","mirrorLtoR","mirrorRtoL","mirrorUtoD","mirrorDtoU","mirrorLtoRUtoD","mirrorLtoRDtoU","mirrorRtoLUtoD","mirrorRtoLDtoU"],ui:{label:"flip/mirror",control:"dropdown",category:"orientation"}},scaleAmt:{type:"float",default:100,min:25,max:400,uniform:"scaleAmt",ui:{label:"scale %",control:"slider",category:"transform"}},rotation:{type:"float",default:0,min:-180,max:180,uniform:"rotation",ui:{label:"rotate",control:"slider",category:"transform"}},offsetX:{type:"float",default:0,min:-100,max:100,uniform:"offsetX",ui:{label:"offset x",control:"slider",category:"transform"}},offsetY:{type:"float",default:0,min:-100,max:100,uniform:"offsetY",ui:{label:"offset y",control:"slider",category:"transform"}},bgColor:{type:"color",default:[0,0,0],uniform:"bgColor",ui:{label:"bg color",control:"color",category:"background"}},bgAlpha:{type:"float",default:0,min:0,max:1,uniform:"bgAlpha",ui:{label:"bg opacity",control:"slider",category:"background"}},imageSize:{type:"vec2",default:[1024,1024],uniform:"imageSize",ui:{control:!1}}},passes:[{name:"main",program:"mediaInput",inputs:{imageTex:"imageTex"},outputs:{fragColor:"outputTex"}}],capabilities:[{id:"noisemaker/media-dimensions",version:1,bindings:{parameters:{size:"imageSize"}}}],tiling:"exact",loopLevel:"exact"}),V=class extends j{constructor(){super(),Object.assign(this,structuredClone(A.fields)),A.attach(this)}onInit(...t){return A.hooks.onInit.apply(this,t)}onUpdate(...t){return A.hooks.onUpdate.apply(this,t)}setMediaDimensions(...t){return A.methods.setMediaDimensions.apply(this,t)}},O=V;var be={mediaInput:{glsl:`/*
 * Media input shader.
 * Normalizes camera or video textures and exposes crop controls while preserving aspect ratio.
 * Offset sliders are remapped prior to sampling so live adjustments never read outside the source texture.
 */

#ifdef GL_ES
precision highp float;
#endif

uniform sampler2D imageTex;
uniform vec2 imageSize;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float time;
uniform int position;
uniform float rotation;
uniform float scaleAmt;
uniform float offsetX;
uniform float offsetY;
uniform int tiling;
uniform int flip;
uniform vec3 bgColor;
uniform float bgAlpha;

out vec4 fragColor;

#define PI 3.14159265359
#define TAU 6.28318530718

float map(float value, float inMin, float inMax, float outMin, float outMax) {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

vec2 rotate2D(vec2 st, float rot) {
    rot = map(rot, -180.0, 180.0, 0.5, -0.5);
    float angle = rot * TAU * -1.0;

    // Handle aspect ratio of input media
    vec2 size = imageSize;
    float aspect = size.x / size.y;
    st -= vec2(0.5 * aspect, 0.5);
    st = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * st;
    st += vec2(0.5 * aspect, 0.5);
    return st;
}

vec2 tile(vec2 st) {
    if (tiling == 0) {
        // no tiling
        return st;
    } else if (tiling == 1) {
        // tile both
        return fract(st);
    } else if (tiling == 2) {
        // horiz only
        return vec2(fract(st.x), st.y);
    } else if (tiling == 3) {
        // vert only
        return vec2(st.x, fract(st.y));
    }
    return st;
}

// External uploads use straight alpha. Interpolate premultiplied texels so
// transparent pixels cannot darken edges or bleed their hidden RGB into them.
vec4 mediaTexel(ivec2 p, ivec2 size) {
    vec4 c = texelFetch(imageTex, clamp(p, ivec2(0), size - 1), 0);
    return vec4(c.rgb * c.a, c.a);
}

vec4 sampleMedia(vec2 uv) {
    ivec2 size = textureSize(imageTex, 0);
    vec2 p = uv * vec2(size) - 0.5;
    ivec2 lo = ivec2(floor(p));
    vec2 f = fract(p);
    return mix(mix(mediaTexel(lo, size), mediaTexel(lo + ivec2(1, 0), size), f.x),
               mix(mediaTexel(lo + ivec2(0, 1), size), mediaTexel(lo + ivec2(1, 1), size), f.x), f.y);
}

vec4 getImage(vec2 st) {
    vec2 size = imageSize;
    // Under tiled print export gl_FragCoord is tile-local. Add the tile's
    // global offset so every tile and the untiled reference sample the same
    // absolute image pixel. Branch on the runtime offset so the untiled
    // path keeps the original expression bit-for-bit across compilers with
    // relaxed math (tileOffset is 0 when not tiling).
    if (tileOffset.x == 0.0 && tileOffset.y == 0.0) {
        st = gl_FragCoord.xy / size;
    } else {
        st = (gl_FragCoord.xy + tileOffset) / size;
    }
    st.y = 1.0 - st.y;

    float scale = 100.0 / scaleAmt;

    if (scale == 0.0) {
        scale = 1.0;
    }
    st *= scale;

    // Keep the original untiled math exact on both backends.
    if (fullResolution.x > 0.0 && (fullResolution.x != resolution.x || fullResolution.y != resolution.y)) {
        // Position adjustments based on anchor point
        if (position == 0) {
            // top left
            st.y += (fullResolution.y / size.y * scale) - (scale - (1.0 / size.y * scale));
        } else if (position == 1) {
            // top center
            st.x -= (fullResolution.x / size.x * scale * 0.5) - (0.5 - (1.0 / size.x * scale));
            st.y += (fullResolution.y / size.y * scale) - (scale - (1.0 / size.y * scale));
        } else if (position == 2) {
            // top right
            st.x -= (fullResolution.x / size.x * scale) - (1.0 - (1.0 / size.x * scale));
            st.y += (fullResolution.y / size.y * scale) - (scale - (1.0 / size.y * scale));
        } else if (position == 3) {
            // mid left
            st.y += (fullResolution.y / size.y * scale * 0.5) + (0.5 - (1.0 / size.y * scale)) - (scale);
        } else if (position == 4) {
            // mid center
            st.x -= (fullResolution.x / size.x * scale * 0.5) - (0.5 - (1.0 / size.x * scale));
            st.y += (fullResolution.y / size.y * scale * 0.5) + (0.5 - (1.0 / size.y * scale)) - (scale);
        } else if (position == 5) {
            // mid right
            st.x -= (fullResolution.x / size.x * scale) - (1.0 - (1.0 / size.x * scale));
            st.y += (fullResolution.y / size.y * scale * 0.5) + (0.5 - (1.0 / size.y * scale)) - (scale);
        } else if (position == 6) {
            // bottom left
            st.y += 1.0 - (scale - (1.0 / size.y * scale));
        } else if (position == 7) {
            // bottom center
            st.x -= (fullResolution.x / size.x * scale * 0.5) - (0.5 - (1.0 / size.x * scale));
            st.y += 1.0 - (scale - (1.0 / size.y * scale));
        } else if (position == 8) {
            // bottom right
            st.x -= (fullResolution.x / size.x * scale) - (1.0 - (1.0 / size.x * scale));
            st.y += 1.0 - (scale - (1.0 / size.y * scale));
        }

        st.x -= map(offsetX, -100.0, 100.0, -fullResolution.x / size.x * scale, fullResolution.x / size.x * scale) * 1.5;
        st.y -= map(offsetY, -100.0, 100.0, -fullResolution.y / size.y * scale, fullResolution.y / size.y * scale) * 1.5;
    } else {
        // Position adjustments based on anchor point
        if (position == 0) {
            // top left
            st.y += (resolution.y / size.y * scale) - (scale - (1.0 / size.y * scale));
        } else if (position == 1) {
            // top center
            st.x -= (resolution.x / size.x * scale * 0.5) - (0.5 - (1.0 / size.x * scale));
            st.y += (resolution.y / size.y * scale) - (scale - (1.0 / size.y * scale));
        } else if (position == 2) {
            // top right
            st.x -= (resolution.x / size.x * scale) - (1.0 - (1.0 / size.x * scale));
            st.y += (resolution.y / size.y * scale) - (scale - (1.0 / size.y * scale));
        } else if (position == 3) {
            // mid left
            st.y += (resolution.y / size.y * scale * 0.5) + (0.5 - (1.0 / size.y * scale)) - (scale);
        } else if (position == 4) {
            // mid center
            st.x -= (resolution.x / size.x * scale * 0.5) - (0.5 - (1.0 / size.x * scale));
            st.y += (resolution.y / size.y * scale * 0.5) + (0.5 - (1.0 / size.y * scale)) - (scale);
        } else if (position == 5) {
            // mid right
            st.x -= (resolution.x / size.x * scale) - (1.0 - (1.0 / size.x * scale));
            st.y += (resolution.y / size.y * scale * 0.5) + (0.5 - (1.0 / size.y * scale)) - (scale);
        } else if (position == 6) {
            // bottom left
            st.y += 1.0 - (scale - (1.0 / size.y * scale));
        } else if (position == 7) {
            // bottom center
            st.x -= (resolution.x / size.x * scale * 0.5) - (0.5 - (1.0 / size.x * scale));
            st.y += 1.0 - (scale - (1.0 / size.y * scale));
        } else if (position == 8) {
            // bottom right
            st.x -= (resolution.x / size.x * scale) - (1.0 - (1.0 / size.x * scale));
            st.y += 1.0 - (scale - (1.0 / size.y * scale));
        }

        st.x -= map(offsetX, -100.0, 100.0, -resolution.x / size.x * scale, resolution.x / size.x * scale) * 1.5;
        st.y -= map(offsetY, -100.0, 100.0, -resolution.y / size.y * scale, resolution.y / size.y * scale) * 1.5;
    }

    // Correct for aspect ratio before rotation
    st.x *= size.x / size.y;
    // Zero rotation is an exact identity. Avoid backend-dependent rounding
    // in the remap/trigonometry path before bilinear texture filtering.
    if (rotation != 0.0) st = rotate2D(st, rotation);
    st.x /= size.x / size.y;

    st = tile(st);

    // Nudge 1px up and left to center properly
    st += 1.0 / size;

    // Flip and mirror operations
    if (flip == 1) {
       // flip both
       st.x = 1.0 - st.x;
       st.y = 1.0 - st.y;
    } else if (flip == 2) {
       // flip h
       st.x = 1.0 - st.x;
    } else if (flip == 3) {
       // flip v
       st.y = 1.0 - st.y;
    } else if (flip == 11) {
       // mirror lr
       if (st.x > 0.5) {
           st.x = 1.0 - st.x;
       }
    } else if (flip == 12) {
       // mirror rl
       if (st.x < 0.5) {
           st.x = 1.0 - st.x;
       }
    } else if (flip == 13) {
       // mirror ud
       if (st.y > 0.5) {
           st.y = 1.0 - st.y;
       }
    } else if (flip == 14) {
       // mirror du
       if (st.y < 0.5) {
           st.y = 1.0 - st.y;
       }
    } else if (flip == 15) {
       // mirror lr ud
       if (st.x > 0.5) {
           st.x = 1.0 - st.x;
       }
       if (st.y > 0.5) {
           st.y = 1.0 - st.y;
       }
    } else if (flip == 16) {
       // mirror lr du
       if (st.x > 0.5) {
           st.x = 1.0 - st.x;
       }
       if (st.y < 0.5) {
           st.y = 1.0 - st.y;
       }
    } else if (flip == 17) {
       // mirror rl ud
       if (st.x < 0.5) {
           st.x = 1.0 - st.x;
       }
       if (st.y > 0.5) {
           st.y = 1.0 - st.y;
       }
    } else if (flip == 18) {
       // mirror rl du
       if (st.x < 0.5) {
           st.x = 1.0 - st.x;
       }
       if (st.y < 0.5) {
           st.y = 1.0 - st.y;
       }
    }

    vec4 text = sampleMedia(st);

    if (st.x < 0.0 || st.x > 1.0 || st.y < 0.0 || st.y > 1.0) {
        // Don't draw texture if out of coordinate bounds
        return vec4(bgColor * bgAlpha, bgAlpha);
    }

    return text;
}


void main() {
    vec2 st = gl_FragCoord.xy / resolution;
    st.y = 1.0 - st.y;

    fragColor = getImage(st);
}
`,wgsl:`/*
 * WGSL media input shader.
 * Mirrors the GLSL normalization and crop logic for camera feeds.
 */

struct Uniforms {
    data : array<vec4<f32>, 6>,
};
@group(0) @binding(0) var<uniform> uniforms : Uniforms;
@group(0) @binding(1) var samp : sampler;
@group(0) @binding(2) var imageTex : texture_2d<f32>;

var<private> resolution : vec2<f32>;
var<private> time : f32;
var<private> posIndex : i32;
var<private> rotation : f32;
var<private> scaleAmt : f32;
var<private> offsetX : f32;
var<private> offsetY : f32;
var<private> tiling : i32;
var<private> flip : i32;
var<private> bgColor : vec3<f32>;
var<private> bgAlpha : f32;
var<private> imageSize : vec2<f32>;
var<private> tileOffset : vec2<f32>;
var<private> fullResolution : vec2<f32>;

const PI : f32 = 3.14159265359;
const TAU : f32 = 6.28318530718;

fn map(value: f32, inMin: f32, inMax: f32, outMin: f32, outMax: f32) -> f32 {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

fn rotate2D(st: vec2<f32>) -> vec2<f32> {
    var st2 = st;
    let rot = map(rotation, -180.0, 180.0, 0.5, -0.5);
    let angle = rot * TAU * -1.0;

    let aspect = imageSize.x / imageSize.y;
    st2 = st2 - vec2<f32>(0.5 * aspect, 0.5);
    let c = cos(angle);
    let s = sin(angle);
    st2 = mat2x2<f32>(c, -s, s, c) * st2;
    st2 = st2 + vec2<f32>(0.5 * aspect, 0.5);
    return st2;
}

fn tile(st: vec2<f32>) -> vec2<f32> {
    if (tiling == 0) {
        return st;
    } else if (tiling == 1) {
        return fract(st);
    } else if (tiling == 2) {
        return vec2<f32>(fract(st.x), st.y);
    } else if (tiling == 3) {
        return vec2<f32>(st.x, fract(st.y));
    }
    return st;
}

// External uploads use straight alpha; filter premultiplied texels.
fn mediaTexel(p: vec2<i32>, size: vec2<i32>) -> vec4<f32> {
    let c = textureLoad(imageTex, clamp(p, vec2<i32>(0), size - vec2<i32>(1)), 0);
    return vec4<f32>(c.rgb * c.a, c.a);
}

fn sampleMedia(uv: vec2<f32>) -> vec4<f32> {
    let size = vec2<i32>(textureDimensions(imageTex));
    let p = uv * vec2<f32>(size) - vec2<f32>(0.5);
    let lo = vec2<i32>(floor(p));
    let f = fract(p);
    return mix(mix(mediaTexel(lo, size), mediaTexel(lo + vec2<i32>(1, 0), size), f.x),
               mix(mediaTexel(lo + vec2<i32>(0, 1), size), mediaTexel(lo + vec2<i32>(1, 1), size), f.x), f.y);
}

fn getImage(pos: vec2<f32>) -> vec4<f32> {
    // Under tiled print export the fragment position is tile-local. Add the
    // tile's global offset so every tile and the untiled reference sample
    // the same absolute image pixel. Branch on the runtime offset so the
    // untiled path keeps the original expression bit-for-bit across
    // compilers with relaxed math (tileOffset is 0 when not tiling).
    var st = pos / imageSize;
    if (tileOffset.x != 0.0 || tileOffset.y != 0.0) {
        st = (pos + tileOffset) / imageSize;
    }
    st.y = 1.0 - st.y;

    var scale = 100.0 / scaleAmt;
    if (scale == 0.0) { scale = 1.0; }
    st = st * scale;

    // Keep the original untiled math exact on both backends.
    if (fullResolution.x > 0.0 && (fullResolution.x != resolution.x || fullResolution.y != resolution.y)) {
        if (posIndex == 0) {
            st.y = st.y + (fullResolution.y / imageSize.y * scale) - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 1) {
            st.x = st.x - (fullResolution.x / imageSize.x * scale * 0.5) + (0.5 - (1.0 / imageSize.x * scale));
            st.y = st.y + (fullResolution.y / imageSize.y * scale) - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 2) {
            st.x = st.x - (fullResolution.x / imageSize.x * scale) + (1.0 - (1.0 / imageSize.x * scale));
            st.y = st.y + (fullResolution.y / imageSize.y * scale) - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 3) {
            st.y = st.y + (fullResolution.y / imageSize.y * scale * 0.5) + (0.5 - (1.0 / imageSize.y * scale)) - scale;
        } else if (posIndex == 4) {
            st.x = st.x - (fullResolution.x / imageSize.x * scale * 0.5) + (0.5 - (1.0 / imageSize.x * scale));
            st.y = st.y + (fullResolution.y / imageSize.y * scale * 0.5) + (0.5 - (1.0 / imageSize.y * scale)) - scale;
        } else if (posIndex == 5) {
            st.x = st.x - (fullResolution.x / imageSize.x * scale) + (1.0 - (1.0 / imageSize.x * scale));
            st.y = st.y + (fullResolution.y / imageSize.y * scale * 0.5) + (0.5 - (1.0 / imageSize.y * scale)) - scale;
        } else if (posIndex == 6) {
            st.y = st.y + 1.0 - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 7) {
            st.x = st.x - (fullResolution.x / imageSize.x * scale * 0.5) + (0.5 - (1.0 / imageSize.x * scale));
            st.y = st.y + 1.0 - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 8) {
            st.x = st.x - (fullResolution.x / imageSize.x * scale) + (1.0 - (1.0 / imageSize.x * scale));
            st.y = st.y + 1.0 - (scale - (1.0 / imageSize.y * scale));
        }

        st.x = st.x - map(offsetX, -100.0, 100.0, -fullResolution.x / imageSize.x * scale, fullResolution.x / imageSize.x * scale) * 1.5;
        st.y = st.y - map(offsetY, -100.0, 100.0, -fullResolution.y / imageSize.y * scale, fullResolution.y / imageSize.y * scale) * 1.5;
    } else {
        if (posIndex == 0) {
            st.y = st.y + (resolution.y / imageSize.y * scale) - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 1) {
            st.x = st.x - (resolution.x / imageSize.x * scale * 0.5) + (0.5 - (1.0 / imageSize.x * scale));
            st.y = st.y + (resolution.y / imageSize.y * scale) - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 2) {
            st.x = st.x - (resolution.x / imageSize.x * scale) + (1.0 - (1.0 / imageSize.x * scale));
            st.y = st.y + (resolution.y / imageSize.y * scale) - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 3) {
            st.y = st.y + (resolution.y / imageSize.y * scale * 0.5) + (0.5 - (1.0 / imageSize.y * scale)) - scale;
        } else if (posIndex == 4) {
            st.x = st.x - (resolution.x / imageSize.x * scale * 0.5) + (0.5 - (1.0 / imageSize.x * scale));
            st.y = st.y + (resolution.y / imageSize.y * scale * 0.5) + (0.5 - (1.0 / imageSize.y * scale)) - scale;
        } else if (posIndex == 5) {
            st.x = st.x - (resolution.x / imageSize.x * scale) + (1.0 - (1.0 / imageSize.x * scale));
            st.y = st.y + (resolution.y / imageSize.y * scale * 0.5) + (0.5 - (1.0 / imageSize.y * scale)) - scale;
        } else if (posIndex == 6) {
            st.y = st.y + 1.0 - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 7) {
            st.x = st.x - (resolution.x / imageSize.x * scale * 0.5) + (0.5 - (1.0 / imageSize.x * scale));
            st.y = st.y + 1.0 - (scale - (1.0 / imageSize.y * scale));
        } else if (posIndex == 8) {
            st.x = st.x - (resolution.x / imageSize.x * scale) + (1.0 - (1.0 / imageSize.x * scale));
            st.y = st.y + 1.0 - (scale - (1.0 / imageSize.y * scale));
        }

        st.x = st.x - map(offsetX, -100.0, 100.0, -resolution.x / imageSize.x * scale, resolution.x / imageSize.x * scale) * 1.5;
        st.y = st.y - map(offsetY, -100.0, 100.0, -resolution.y / imageSize.y * scale, resolution.y / imageSize.y * scale) * 1.5;
    }

    st.x = st.x * (imageSize.x / imageSize.y);
    // Preserve exact texture coordinates for the identity transform.
    if (rotation != 0.0) { st = rotate2D(st); }
    st.x = st.x / (imageSize.x / imageSize.y);

    st = tile(st);

    st = st + 1.0 / imageSize;

    if (flip == 1) {
        st.x = 1.0 - st.x;
        st.y = 1.0 - st.y;
    } else if (flip == 2) {
        st.x = 1.0 - st.x;
    } else if (flip == 3) {
        st.y = 1.0 - st.y;
    } else if (flip == 11) {
        if (st.x > 0.5) { st.x = 1.0 - st.x; }
    } else if (flip == 12) {
        if (st.x < 0.5) { st.x = 1.0 - st.x; }
    } else if (flip == 13) {
        if (st.y > 0.5) { st.y = 1.0 - st.y; }
    } else if (flip == 14) {
        if (st.y < 0.5) { st.y = 1.0 - st.y; }
    } else if (flip == 15) {
        if (st.x > 0.5) { st.x = 1.0 - st.x; }
        if (st.y > 0.5) { st.y = 1.0 - st.y; }
    } else if (flip == 16) {
        if (st.x > 0.5) { st.x = 1.0 - st.x; }
        if (st.y < 0.5) { st.y = 1.0 - st.y; }
    } else if (flip == 17) {
        if (st.x < 0.5) { st.x = 1.0 - st.x; }
        if (st.y > 0.5) { st.y = 1.0 - st.y; }
    } else if (flip == 18) {
        if (st.x < 0.5) { st.x = 1.0 - st.x; }
        if (st.y < 0.5) { st.y = 1.0 - st.y; }
    }

    let text = sampleMedia(st);

    if (st.x < 0.0 || st.x > 1.0 || st.y < 0.0 || st.y > 1.0) {
        return vec4<f32>(bgColor * bgAlpha, bgAlpha);
    }

    return text;
}

@fragment
fn main(@builtin(position) pos : vec4<f32>) -> @location(0) vec4<f32> {
    resolution = uniforms.data[0].xy;
    time = uniforms.data[0].z;
    posIndex = i32(uniforms.data[1].x);
    rotation = uniforms.data[1].y;
    scaleAmt = uniforms.data[1].z;
    offsetX = uniforms.data[1].w;

    offsetY = uniforms.data[2].x;
    tiling = i32(uniforms.data[2].y);
    flip = i32(uniforms.data[2].z);
    bgAlpha = uniforms.data[2].w;

    bgColor = uniforms.data[3].xyz;

    imageSize = uniforms.data[4].xy;

    tileOffset = uniforms.data[5].xy;
    fullResolution = uniforms.data[5].zw;

    // Internal rows match GLSL texture rows; presentation applies the final
    // Y conversion. Keep anchor, offset and rotation in that same space.
    return getImage(pos.xy);
}
`}},he=`# media

Video/camera/image input

## Description

Displays camera or uploaded media with positioning, tiling, flip/mirror, and transform controls.

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| position | int | midCenter | topLeft/topCenter/topRight/midLeft/midCenter/midRight/bottomLeft/bottomCenter/bottomRight | Position |
| tiling | int | none | none/horizAndVert/horizOnly/vertOnly | Tiling |
| flip | int | none | none/all/horizontal/vertical/mirrorLtoR/mirrorRtoL/mirrorUtoD/mirrorDtoU/mirrorLtoRUtoD/mirrorLtoRDtoU/mirrorRtoLUtoD/mirrorRtoLDtoU | Flip/mirror |
| scaleAmt | float | 100 | 25-400 | Scale % |
| rotation | float | 0 | -180-180 | Rotate |
| offsetX | float | 0 | -100-100 | Offset x |
| offsetY | float | 0 | -100-100 | Offset y |
| bgColor | color | 0,0,0 | - | Background color |
| bgAlpha | float | 0 | 0-1 | Background opacity |
| imageSize | vec2 | 1024,1024 | - | - |

## Usage

\`\`\`
search synth

media()
  .write(o0)

render(o0)
\`\`\`
`;if(O&&Object.keys(be).length>0){O.shaders||(O.shaders={});for(let[e,t]of Object.entries(be))O.shaders[e]={...t}}O&&he&&(O.help=he);var ot="synth/media",rt="synth",at="media",lt=O;export{lt as default,ot as effectId,at as effectName,he as help,rt as namespace};
