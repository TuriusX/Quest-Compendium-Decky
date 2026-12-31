// Also used in the Decky client. Match a collection, never infer a title from an app ID alone for a named installment.
export type Focus = { installment?: string; area?: string; generalAdvice?: boolean; fresh?:boolean; since?:number };
export type FocusInput = { game:string; appId?:number; quick?:string; question:string; place?:string; photo?:boolean; answered?:boolean; objective?:boolean; voice?:boolean };
const ffx=['Final Fantasy X','Final Fantasy X-2'];
const me=['Mass Effect 1','Mass Effect 2','Mass Effect 3'];
const kh=['Kingdom Hearts Final Mix','Kingdom Hearts Re:Chain of Memories','Kingdom Hearts II Final Mix','Kingdom Hearts Birth by Sleep Final Mix','Kingdom Hearts 358/2 Days','Kingdom Hearts Re:coded'];
export function installments(game:string, appId?:number): string[] {
  const name=game.replace(/[™®]/g,'').trim();
  if([...ffx,...kh,...me].some(g=>g.toLowerCase()===name.toLowerCase()) || /mass effect [123] \(/i.test(name))return [];
  if(appId===359870 || /(?:final fantasy|ff)\s*x\s*[/&+]\s*(?:ff)?x-?2/i.test(name))return ffx;
  if(appId===1328670 || /mass effect\s*:?\s*legendary edition/i.test(name))return me;
  if(appId===2552430 || /kingdom hearts.*1\.5.*2\.5/i.test(name))return kh;
  return [];
}
export function collection(game:string,appId?:number) {
  return installments(game,appId).length>0 || /\b(?:trilogy|anthology|compilation|collection|double pack|double feature|duology)\b/i.test(game);
}
export function specificTitle(titles:string[],question:string) {
  const q=question.toLowerCase().replace(/\bff\s*x\b/g,'final fantasy x').replace(/\bme([123])\b/g,'mass effect $1').replace(/final fantasy x[ ‑–-]+2\b/g,'final fantasy x-2');
  const matches=titles.filter(title=>{
    const name=title.toLowerCase();
    const i=q.indexOf(name);
    if(i<0 || /[a-z0-9]/.test(q[i-1]||'') || /[a-z0-9]/.test(q[i+name.length]||''))return false;
    return !titles.some(t=>t.startsWith(title+'-') && q.startsWith(t.toLowerCase(),i));
  });
  return matches.length===1?matches[0]:undefined;
}
/** The collection's game a question is for: named in it, else the one just picked, else the last question's. Undefined when
 * nothing says so: the question is asked all the same, and the answer works it out (AGENTS.md: never a question
 * instead of an answer). `since`: the conversation counts from there, so one game's questions aren't read as another's. */
export type Installment = { installment:string; since:number };
export function installmentFor(o:{titles:string[];question:string;retry?:string;picked?:string;prior?:Installment|null;now?:number}):(Installment&{fresh:boolean})|undefined {
  const installment=o.retry||specificTitle(o.titles,o.question)||o.picked||o.prior?.installment;
  if(!installment)return undefined;
  const fresh=installment!==o.prior?.installment;
  return {installment,fresh,since:fresh?o.now??Date.now():o.prior!.since};
}
export function needsArea(o:FocusInput) {
  if(o.quick==='after'||o.photo||o.place?.trim()||o.objective||o.voice)return false;
  return ['missable','gear','next','stuck','leave','here','fight','choice','keep'].includes(o.quick||'') ||
    /^(?:(?:is there )?anything (?:i can miss|missable) here|best gear (?:for where i am|here)|what (?:should|do) i do (?:here|next)|where (?:should|do) i go (?:from here|next)|i['’]?m stuck)[.!? ]*$/i.test(o.question.trim());
}
export function completedAnswer(m?:{role?:string;text?:string;isStreaming?:boolean;kind?:string;modelUsed?:string;chat?:boolean;aside?:unknown;asideMoved?:unknown;signInNudge?:boolean;premiumNudge?:boolean;getAppNudge?:boolean}) {
  return !!(m?.role==='assistant' && !m.kind && m.text?.trim() && !m.isStreaming && !m.chat && !m.aside && !m.asideMoved && !m.signInNudge && !m.premiumNudge && !m.getAppNudge &&
    !/error|limit reached|offline|session expired|failed|cancelled|timeout|unavailable/i.test(m.modelUsed||''));
}
const all: Record<string,string[]> = {
    en:['Which game?','Where are you now?','Area, mission or boss','Use this area','Add a photo','Give general advice','Cancel','Waiting for the previous answer.','Stop this answer?','Keep waiting','Stop','Still working on that question.','Finish an answer first.','Earlier answers stay on this device.','A location or photo helps me give you the right next step.'],
    es:['¿Qué juego?','¿Dónde estás?','Zona, misión o jefe','Usar esta zona','Añadir foto','Consejos generales','Cancelar','Esperando la respuesta anterior.','¿Detener la respuesta?','Seguir esperando','Detener','Ya estoy respondiendo.','Espera una respuesta primero.','Las respuestas quedan en este dispositivo.','Indica la zona o añade una foto para recibir ayuda más precisa.'],
    pt:['Qual jogo?','Onde você está?','Área, missão ou chefe','Usar esta área','Adicionar foto','Dicas gerais','Cancelar','Aguardando a resposta anterior.','Parar a resposta?','Continuar esperando','Parar','Já estou respondendo.','Aguarde uma resposta primeiro.','As respostas ficam neste dispositivo.','Informe a área ou envie uma foto para receber ajuda mais precisa.'],
    fr:['Quel jeu ?','Où êtes-vous ?','Zone, mission ou boss','Utiliser cette zone','Ajouter une photo','Conseils généraux','Annuler','En attente de la réponse.','Arrêter la réponse ?','Attendre','Arrêter','Réponse en cours.','Attendez la première réponse.','Les réponses restent sur cet appareil.','Une zone ou une photo permet de mieux vous guider.'],
    de:['Welches Spiel?','Wo bist du gerade?','Gebiet, Mission oder Boss','Gebiet verwenden','Foto hinzufügen','Allgemeine Tipps','Abbrechen','Warte auf die vorige Antwort.','Antwort stoppen?','Weiter warten','Stoppen','Diese Frage wird schon beantwortet.','Warte zuerst auf eine Antwort.','Antworten bleiben auf diesem Gerät.','Ein Ort oder Foto hilft beim nächsten Schritt.'],
    ru:['Какая игра?','Где вы сейчас?','Локация, задание или босс','Выбрать место','Добавить фото','Общие советы','Отмена','Жду предыдущий ответ.','Остановить ответ?','Ждать','Остановить','Ответ уже готовится.','Сначала дождитесь ответа.','Ответы остаются на устройстве.','Укажите место или добавьте фото для точной подсказки.'],
    ja:['どのゲームですか？','今どこにいますか？','エリア、任務、ボス','この場所を使う','写真を追加','全般的なヒント','キャンセル','前の回答を待っています。','回答を停止しますか？','待つ','停止','この質問に回答中です。','先に回答をお待ちください。','回答は端末に残ります。','場所や写真があると次の行動を案内できます。'],
    ko:['어떤 게임인가요?','지금 어디에 있나요?','지역, 임무 또는 보스','이 지역 사용','사진 추가','일반적인 조언','취소','이전 답변을 기다리는 중입니다.','답변을 중지할까요?','계속 기다리기','중지','이미 답변 중입니다.','먼저 답변을 기다려 주세요.','답변은 이 기기에 남습니다.','위치나 사진이 있으면 다음 단계를 정확히 안내할 수 있어요.'],
    zh:['哪款游戏？','你现在在哪里？','区域、任务或首领','使用此区域','添加照片','通用建议','取消','正在等待上一个回答。','停止回答吗？','继续等待','停止','正在回答这个问题。','请先等待回答。','回答保留在此设备。','提供位置或照片能帮助我指引下一步。'],
  };
export function focusText(locale:string) {
  const [game,where,hint,use,photo,general,cancel,waiting,stopAsk,wait,stop,pending,first,device,help]=all[locale]||all.en;
  return {game,where,hint,use,photo,general,cancel,waiting,stopAsk,wait,stop,pending,first,device,help};
}
