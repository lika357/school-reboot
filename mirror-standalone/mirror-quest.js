// Pure, deterministic educational state machine. A visual theme never changes physics.
import {runExperiment, challenge, assess} from './mirror-lesson.js';
import {validatePlan,parameters,independentTask} from './mirror-plan.js';
export const stages = ['meet','initial','reason','basics','cabinet','take','place','predict','launch','observe','remove','return','force','launch2','observe2','principle','transfer','reward','complete'];
export const parts = ['prism','seal','key'];
export const partLabels = {prism:'Линза наблюдения',seal:'Корпус прибора',key:'Крепление'};
export const inventories = {archive:'Линза исследователя',atelier:'Королевские весы',arcade:'Пульт испытателя',garden:'Экспедиционная лупа'};
export const directions = {slower:'Медленнее',same:'Одинаково',faster:'Быстрее',unsure:'Пока не знаю'};
export const initialReasons = {mass:'При одинаковой силе более тяжёлую тележку труднее разогнать',force:'Сила одинаковая, значит и разгон одинаковый',heavy:'Чем тяжелее тележка, тем быстрее она разгоняется',unknown:'Не знаю или просто догадался'};
export const objectives = {meet:'guide',initial:'guide',reason:'guide',basics:'guide',cabinet:'cabinet',take:'weight',place:'cart',predict:'console',launch:'switch',observe:'board',remove:'cart',return:'cabinet',force:'console',launch2:'switch',observe2:'board',principle:'board',transfer:'guide',reward:'stairs',complete:'museum'};
export const instructions = {meet:'Подойди к наставнику и познакомься.',initial:'Ответь на первый вопрос наставника.',reason:'Расскажи, почему ты так думаешь.',basics:'Познакомься с понятиями массы, силы и ускорения.',cabinet:'Подойди к шкафу и открой дверцу.',take:'Возьми груз с полки.',place:'Перенеси груз к правой тележке и положи его.',predict:'Подойди к пульту и запиши свой прогноз.',launch:'Нажми кнопку пуска на стенде.',observe:'Подойди к доске и сравни показания двух тележек.',remove:'Сними груз с правой тележки.',return:'Отнеси груз обратно в шкаф.',force:'На пульте увеличь силу правой тележки до 16 Н.',launch2:'Запусти второй опыт.',observe2:'Подойди к доске и сравни новые результаты.',principle:'Объясни, от чего зависит ускорение.',transfer:'Вернись к наставнику для новой самостоятельной задачи.',reward:'Поднимись по лестнице в музей и собери прибор.',complete:'Твой прибор готов. Музей открыт для исследования.'};
export function conceptChallenge(index=0){return [{text:'Лёгкая тележка весит 2 кг, тяжёлая — 6 кг. На обе действует одна и та же сила. Как разгоняется тяжёлая?',direction:'slower',reason:'mass'},{text:'Два одинаковых робота весят по 5 кг. Второй получает вдвое большую равнодействующую силу. Как разгоняется второй?',direction:'faster',reason:'force'},{text:'Две тележки получают по 18 Н. Первая весит 9 кг, вторая — 3 кг. Как разгоняется вторая?',direction:'faster',reason:'mass'},{text:'Две одинаковые тележки весят по 6 кг. На вторую действует меньшая равнодействующая сила. Как разгоняется вторая?',direction:'slower',reason:'force'}][index%4];}
export function conceptTask(q){if(validatePlan(q.plan)&&q.attempts.length===0){const m=q.plan.challenge.mass,heavy=m+2;return {text:`Две новые тележки получают одинаковую силу ${q.plan.challenge.mass*2} Н. Масса первой ${m} кг, второй ${heavy} кг. Как разгоняется вторая?`,direction:'slower',reason:'mass'};}return conceptChallenge(q.attempts.length);}
export function fresh(plan=null){return {plan:validatePlan(plan)?structuredClone(plan):null,stage:'meet',initial:null,reason:null,route:null,level:null,prediction:null,experiment:null,experiment2:null,firstIndependent:null,attempts:[],hints:0,parts:[],assembled:0,heldPart:null,events:[],hasWeight:false,cabinetOpen:false,loaded:false,force:validatePlan(plan)?plan.force:12};}
function log(s,type,data={}){s.events.push({type,...data}); if(s.events.length>300)s.events.shift();}
function earn(s,p){if(!s.parts.includes(p)){s.parts.push(p);log(s,'part',{part:p});}}
export function validQuest(s){return !!s&&stages.includes(s.stage)&&(!s.plan||validatePlan(s.plan))&&Array.isArray(s.parts)&&s.parts.every(p=>parts.includes(p))&&Array.isArray(s.events)&&Array.isArray(s.attempts)&&Number.isInteger(s.assembled)&&s.assembled>=0&&s.assembled<=3;}
export function next(s,action,value){if(!validQuest(s))throw Error('Invalid quest'); const q=structuredClone(s);const plan=parameters(q);const ok=(to,type=action,data={})=>{q.stage=to;log(q,type,data);return q;};
 if(action==='toggleCabinet'&&!['cabinet','take','return'].includes(q.stage)){q.cabinetOpen=!q.cabinetOpen;return q;}
 if(action==='hint'&&!['meet','initial','reason','transfer','reward','complete'].includes(q.stage)){q.hints++;log(q,'hint',{stage:q.stage});return q;}
 switch(q.stage){
 case 'meet':if(action==='meet')return ok('initial');break;
 case 'initial':if(action==='initial'&&Object.hasOwn(directions,value)){q.initial=value;return ok('reason','initial',{answer:value});}break;
 case 'reason':if(action==='reason'&&Object.hasOwn(initialReasons,value)){q.reason=value;q.route=q.initial==='slower'&&value==='mass'?'understood':value==='force'&&q.initial==='same'?'force_only':value==='heavy'&&q.initial==='faster'?'heavy_faster':value==='unknown'||q.initial==='unsure'?'basics':'uncertain';q.level=q.route==='understood'?'numeric':'concept';log(q,'diagnosis',{route:q.route,evidence:{answer:q.initial,reason:value}});if(q.route==='understood'){earn(q,'prism');earn(q,'seal');return ok('transfer','initial_explanation_verified');}return ok(q.route==='basics'||q.route==='uncertain'?'basics':'cabinet');}break;
 case 'basics':if(action==='basics')return ok('cabinet');break;
 case 'cabinet':if(action==='open'){q.cabinetOpen=true;return ok('take');}break;
 case 'take':if(action==='take'){q.hasWeight=true;return ok('place');}break;
 case 'place':if(action==='place'){q.hasWeight=false;q.loaded=true;return ok('predict');}break;
 case 'predict':if(action==='predict'&&Object.hasOwn(directions,value)){q.prediction=value;return ok('launch','prediction',{answer:value});}break;
 case 'launch':if(action==='launch'){q.experiment=runExperiment('mass',q.prediction,plan);return ok('observe','experiment',{change:'mass',matches:q.experiment.matches});}break;
 case 'observe':if(action==='observe'&&value==='left'){earn(q,'prism');return ok('remove','observation',{correct:true});}if(action==='observe'){log(q,'observation',{correct:false});return q;}break;
 case 'remove':if(action==='remove'){q.loaded=false;q.hasWeight=true;return ok('return');}break;
 case 'return':if(action==='return'){q.hasWeight=false;q.cabinetOpen=true;return ok('force');}break;
 case 'force':if(action==='force'&&(!q.plan||Number(value)===plan.stronger)){q.force=plan.stronger;return ok('launch2');}break;
 case 'launch2':if(action==='launch'){q.experiment2=runExperiment('force','faster',plan);return ok('observe2','experiment',{change:'force'});}break;
 case 'observe2':if(action==='observe2'&&value==='right')return ok('principle','observation',{correct:true});if(action==='observe2'){log(q,'observation',{correct:false});return q;}break;
 case 'principle':if(action==='principle'&&(!q.plan?value==='both':value?.claim==='both'&&Math.abs(Number(String(value.first).replace(',','.'))-q.experiment.second.acceleration)<.0001&&Math.abs(Number(String(value.second).replace(',','.'))-q.experiment2.second.acceleration)<.0001)){earn(q,'seal');return ok('transfer','principle',{correct:true});}if(action==='principle'){log(q,'principle',{correct:false});return q;}break;
 case 'transfer':if(action==='transfer'){let result;if(q.level==='numeric'){result=assess(independentTask(q,challenge),value||{});}else{const task=conceptTask(q);result={direction:value?.direction===task.direction,reason:value?.reason===task.reason};result.passed=result.direction&&result.reason;}const attempt={...result,level:q.level,answer:value};q.attempts.push(attempt);if(!q.firstIndependent)q.firstIndependent=attempt;log(q,'independent',{passed:result.passed,attempt:q.attempts.length});if(result.passed){earn(q,'key');return ok('reward');}if(q.level==='numeric'){q.level='concept';q.review='needs_concept_review';}q.cabinetOpen=false;q.hasWeight=false;q.loaded=false;q.force=plan.force;q.experiment=q.experiment2=null;q.prediction=null;return ok('cabinet','review_required');}break;
 case 'reward':if(action==='takePart'&&q.parts.length===3&&q.assembled<3&&(q.heldPart==null)&&Number(value)===q.assembled){q.heldPart=q.assembled;log(q,'carry_part',{part:q.heldPart});return q;}if(action==='assemble'&&q.parts.length===3&&q.assembled<3&&q.heldPart===q.assembled){q.heldPart=null;q.assembled++;log(q,'assemble',{part:q.assembled});return q.assembled===3?ok('complete','artifact_completed'):q;}break;
 }
 return s;
}
// Walking logic shared with unit tests. Ground, actual stairs, and gallery are distinct surfaces.
export const layout={minX:-7.35,maxX:7.35,minZ:-9.35,maxZ:9.55,stairMin:5.15,stairMax:7.15,stairBottom:3,stairTop:-4.6,upperEdge:-4.6,wingEdge:-4.25,wingEnd:7.0,height:3.2};
export function upperWalkable(x,z){return z<=layout.upperEdge || (x<=layout.wingEdge && z<=layout.wingEnd);}
export function elevation(p){const l=layout;return p.level===2?l.height:p.level===1?0:Math.max(0,Math.min(l.height,(l.stairBottom-p.z)/(l.stairBottom-l.stairTop)*l.height));}
export function stepPosition(p,x,z,blocks=[]){const l=layout;x=Math.max(l.minX,Math.min(l.maxX,x));z=Math.max(l.minZ,Math.min(l.maxZ,z));let level=p.level;const inStair=x>=l.stairMin&&x<=l.stairMax;const inRun=z<l.stairBottom&&z>l.stairTop;
 if(level===1&&inStair&&inRun){if(p.z>=l.stairBottom)level=0;else return p;}
 if(level===2&&!upperWalkable(x,z)){if(inStair&&p.z<=l.stairTop)level=0;else return p;}
 if(level===0){x=Math.max(l.stairMin+.12,Math.min(l.stairMax-.12,x));if(z>=l.stairBottom)level=1;else if(z<=l.stairTop)level=2;}
 if(blocks.some(b=>b.level===level&&x>b.x-b.w/2-.24&&x<b.x+b.w/2+.24&&z>b.z-b.d/2-.24&&z<b.z+b.d/2+.24))return p;
 return {x,z,level};}
