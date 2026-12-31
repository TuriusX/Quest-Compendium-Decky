import type { Locale } from './i18n';

const games = {
  1245620: 'elden', 1086940: 'baldur', 1091500: 'cyberpunk', 367520: 'hollow',
} as const;
type Game = typeof games[keyof typeof games] | 'other';

export function starterQuestions(locale: Locale, game: { appId: number; name: string }) {
  return starterCopy[locale][starterGame(game.appId, game.name)]
    .map(text => text.replace('{game}', () => game.name));
}

export function starterGame(id: number, name: string): Game {
  if (id) return games[id as keyof typeof games] || 'other';
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (key === 'eldenring') return 'elden';
  if (['bg3', 'baldursgate3', 'baldursgateiii'].includes(key)) return 'baldur';
  if (key === 'cyberpunk2077') return 'cyberpunk';
  if (key === 'hollowknight') return 'hollow';
  return 'other';
}

type Pair = [string, string];
type Copy = Record<Game, Pair> & {
  title: string; hint: string; noGame: string; anyGame: string; changed: string; demo: string; free: string; back: string;
  erDemo: Pair; bgDemo: Pair;
};

// Local examples only. Opening one never captures a screen or creates a chat turn.
export const starterCopy: Record<Locale, Copy> = {
  en: {
    title: 'What do you want to know?', hint: 'Choose a question to edit before sending.', changed: "The game changed. Open the question again.",
    noGame: "Start a game and I'll know what you're playing. Or ask about any game: just name it in your question.",
    anyGame: "Ask about any game",
    demo: 'See how screenshots work', free: 'Illustrated example · No question used', back: 'Back to questions',
    elden: ['What should I pick up in Limgrave before Margit?', 'Where is the Whetstone Knife and how do I use it?'],
    baldur: ['How do I get into the ruins without fighting everyone?', 'Which companions can I recruit near the beach?'],
    cyberpunk: ['Which early upgrades help with stealth?', 'How do I get a better cyberdeck in Watson?'],
    hollow: ['Where can I buy a map of the Forgotten Crossroads?', 'How do I reach Greenpath?'],
    other: ['What should I do first in {game}?', 'What can I easily miss early in {game}?'],
    erDemo: ['What should I get before heading to that castle?', 'Stop at Gatefront Ruins. Take the stairs down into the cellar and open the chest for the Whetstone Knife and Storm Stomp. Rest at a Site of Grace to equip the skill.'],
    bgDemo: ['Do I have to fight the eagles here for the hammer?', 'No. At Rosymorn Monastery, an ordinary warhammer works on Dawnmaster Seed’s pedestal. Check your inventory before you climb to the nest.'],
  },
  es: {
    title: '¿Qué quieres saber?', hint: 'Elige una pregunta y edítala antes de enviarla.', changed: "El juego cambió. Vuelve a abrir la pregunta.",
    noGame: "Abre un juego y sabré a qué juegas. O pregunta por cualquier juego: solo nómbralo en tu pregunta.",
    anyGame: "Preguntar por cualquier juego",
    demo: 'Cómo usar las capturas', free: 'Ejemplo ilustrado · No consume preguntas', back: 'Volver a las preguntas',
    elden: ['¿Qué recojo en Necrolimbo antes de Margit?', '¿Dónde consigo el cuchillo de afilar y cómo lo uso?'],
    baldur: ['¿Cómo entro en las ruinas sin luchar contra todos?', '¿A quién puedo reclutar cerca de la playa?'],
    cyberpunk: ['¿Qué mejoras iniciales sirven para el sigilo?', '¿Cómo consigo un ciberterminal mejor en Watson?'],
    hollow: ['¿Dónde compro un mapa de Cruces Olvidados?', '¿Cómo llego a Sendero Verde?'],
    other: ['¿Qué hago primero en {game}?', '¿Qué es fácil pasar por alto al empezar {game}?'],
    erDemo: ['¿Qué recojo antes de ir a ese castillo?', 'Para en las Ruinas de la puerta. Baja al sótano y abre el cofre para conseguir el cuchillo de afilar y la ceniza de guerra Pisotón tormentoso. Equípala en un lugar de gracia.'],
    bgDemo: ['¿Tengo que luchar contra las águilas por el martillo?', 'No. En el monasterio de Albarrosa puedes colocar un martillo de guerra normal en el pedestal de Seed. Revisa tu inventario antes de subir al nido.'],
  },
  pt: {
    title: 'O que quer saber?', hint: 'Escolha uma pergunta e edite antes de enviar.', changed: "O jogo mudou. Abra a pergunta novamente.",
    noGame: "Abra um jogo e eu saberei o que você está jogando. Ou pergunte sobre qualquer jogo: é só dizer o nome na pergunta.",
    anyGame: "Perguntar sobre qualquer jogo",
    demo: 'Como usar capturas de tela', free: 'Exemplo ilustrado · Não gasta perguntas', back: 'Voltar às perguntas',
    elden: ['O que pegar em Limgrave antes de enfrentar Margit?', 'Onde encontro a faca de amolar e como uso?'],
    baldur: ['Como entrar nas ruínas sem lutar contra todos?', 'Quem posso recrutar perto da praia?'],
    cyberpunk: ['Quais melhorias iniciais ajudam na furtividade?', 'Como consigo um cyberdeck melhor em Watson?'],
    hollow: ['Onde compro o mapa da Encruzilhada Esquecida?', 'Como chego ao Caminho Verde?'],
    other: ['O que fazer primeiro em {game}?', 'O que posso deixar passar no início de {game}?'],
    erDemo: ['O que pegar antes de ir àquele castelo?', 'Pare nas ruínas junto ao portão. Desça ao porão e abra o baú para conseguir a faca de amolar e a cinza de guerra Storm Stomp. Equipe a habilidade em um local de graça.'],
    bgDemo: ['Preciso lutar com as águias pelo martelo?', 'Não. No mosteiro de Rosymorn, um martelo de guerra comum serve no pedestal de Seed. Confira o inventário antes de subir ao ninho.'],
  },
  fr: {
    title: 'Que voulez-vous savoir ?', hint: 'Choisissez une question à modifier avant l’envoi.', changed: "Le jeu a changé. Rouvrez la question.",
    noGame: "Lancez un jeu et je saurai à quoi vous jouez. Ou posez une question sur n’importe quel jeu : citez simplement son nom.",
    anyGame: "Poser une question sur n’importe quel jeu",
    demo: 'Utiliser les captures d’écran', free: 'Exemple illustré · Aucune question déduite', back: 'Retour aux questions',
    elden: ['Quels objets récupérer en Nécrolimbe avant Margit ?', 'Où trouver le couteau à aiguiser et comment l’utiliser ?'],
    baldur: ['Comment entrer dans les ruines sans affronter tout le monde ?', 'Qui puis-je recruter près de la plage ?'],
    cyberpunk: ['Quelles améliorations choisir pour la discrétion au début ?', 'Où trouver un meilleur cyberdeck à Watson ?'],
    hollow: ['Où acheter la carte des Routes oubliées ?', 'Comment atteindre Vertchemin ?'],
    other: ['Par où commencer dans {game} ?', 'Que risque-t-on de rater au début de {game} ?'],
    erDemo: ['Que récupérer avant de rejoindre ce château ?', 'Arrêtez-vous aux ruines devant la porte. Descendez à la cave et ouvrez le coffre pour obtenir le couteau à aiguiser et la cendre de guerre Storm Stomp. Équipez-la à un site de grâce.'],
    bgDemo: ['Faut-il affronter les aigles pour le marteau ?', 'Non. Au monastère de Rosymorn, un simple marteau de guerre suffit pour le piédestal de Seed. Vérifiez votre inventaire avant de monter au nid.'],
  },
  de: {
    title: 'Was möchtest du wissen?', hint: 'Wähle eine Frage und passe sie vor dem Senden an.', changed: "Das Spiel hat gewechselt. Öffne die Frage erneut.",
    noGame: "Starte ein Spiel, dann weiß ich, was du spielst. Oder frag zu einem beliebigen Spiel: Nenn es einfach in deiner Frage.",
    anyGame: "Zu einem beliebigen Spiel fragen",
    demo: 'So funktionieren Screenshots', free: 'Illustriertes Beispiel · Keine Frage verbraucht', back: 'Zurück zu den Fragen',
    elden: ['Was sollte ich vor Margit in Limgrave einsammeln?', 'Wo finde ich das Schleifmesser und wie benutze ich es?'],
    baldur: ['Wie komme ich ohne großen Kampf in die Ruinen?', 'Wen kann ich in Strandnähe rekrutieren?'],
    cyberpunk: ['Welche frühen Upgrades helfen beim Schleichen?', 'Wie bekomme ich in Watson ein besseres Cyberdeck?'],
    hollow: ['Wo kaufe ich eine Karte der Vergessenen Kreuzung?', 'Wie komme ich zum Grünen Pfad?'],
    other: ['Was sollte ich in {game} zuerst tun?', 'Was übersieht man am Anfang von {game} leicht?'],
    erDemo: ['Was sollte ich vor dem Weg zur Burg holen?', 'Mach Halt bei den Ruinen vor dem Tor. In der Truhe im Keller findest du das Schleifmesser und die Kriegsasche Sturmstampfer. Raste an einem Ort der Gnade, um sie auszurüsten.'],
    bgDemo: ['Muss ich für den Hammer gegen die Adler kämpfen?', 'Nein. Im Kloster Rosenmorg reicht ein gewöhnlicher Kriegshammer für Seeds Sockel. Sieh in deinem Inventar nach, bevor du zum Nest kletterst.'],
  },
  ru: {
    title: 'Что хотите узнать?', hint: 'Выберите вопрос и отредактируйте его перед отправкой.', changed: "Игра сменилась. Откройте вопрос заново.",
    noGame: "Запустите игру, и я пойму, во что вы играете. Или спросите о любой игре: просто назовите её в вопросе.",
    anyGame: "Спросить о любой игре",
    demo: 'Как работают снимки экрана', free: 'Иллюстрация · Вопрос не тратится', back: 'К вопросам',
    elden: ['Что собрать в Замогилье до битвы с Маргитом?', 'Где найти точильный нож и как его использовать?'],
    baldur: ['Как попасть в руины без большой драки?', 'Кого можно взять в отряд рядом с пляжем?'],
    cyberpunk: ['Какие улучшения помогут играть скрытно в начале?', 'Где в Уотсоне найти кибердеку получше?'],
    hollow: ['Где купить карту Забытого перепутья?', 'Как попасть на Зелёную тропу?'],
    other: ['С чего начать в {game}?', 'Что легко пропустить в начале {game}?'],
    erDemo: ['Что взять по пути к этому замку?', 'Загляните в руины у ворот. В сундуке в подвале лежат точильный нож и Пепел Войны «Удар бури». Экипируйте навык у места благодати.'],
    bgDemo: ['Придётся драться с орлами ради молота?', 'Нет. В обители Розиморн для постамента Сида подойдёт обычный боевой молот. Проверьте инвентарь, прежде чем лезть к гнезду.'],
  },
  ja: {
    title: '何を知りたいですか？', hint: '質問を選び、送信前に編集できます。', changed: "ゲームが変わりました。質問をもう一度開いてください。",
    noGame: "ゲームを起動すると、プレイ中のゲームがわかります。質問にゲーム名を入れれば、どのゲームのことでも聞けます。",
    anyGame: "好きなゲームについて質問する",
    demo: 'スクリーンショットの使い方', free: 'イラストで見る例 · 質問回数は減りません', back: '質問に戻る',
    elden: ['マルギット戦の前にリムグレイブで何を集める？', '砥石の小刀の入手場所と使い方は？'],
    baldur: ['全員と戦わずに遺跡に入る方法は？', '浜辺の近くで仲間にできるのは誰？'],
    cyberpunk: ['序盤のステルスにおすすめの強化は？', 'ワトソンでより良いサイバーデッキを手に入れるには？'],
    hollow: ['忘れられた交叉路の地図はどこで買える？', '緑の道への行き方は？'],
    other: ['{game}で最初にするべきことは？', '{game}の序盤で見落としやすいものは？'],
    erDemo: ['あの城に向かう前に何を取っておくべき？', '関門前の廃墟に立ち寄りましょう。階段を下りて地下の宝箱を開けると、砥石の小刀と戦灰「嵐脚」が手に入ります。祝福で戦技を装着しましょう。'],
    bgDemo: ['ハンマーを取るにはワシと戦う必要がある？', 'いいえ。ロージーモーン修道院のシードの台座には普通のウォーハンマーも使えます。巣に登る前に持ち物を確認しましょう。'],
  },
  ko: {
    title: '무엇이 궁금하세요?', hint: '질문을 선택한 뒤 보내기 전에 수정할 수 있어요.', changed: "게임이 변경되었습니다. 질문을 다시 여세요.",
    noGame: "게임을 시작하면 어떤 게임을 하는지 알 수 있어요. 질문에 게임 이름을 넣으면 어떤 게임이든 물어볼 수 있어요.",
    anyGame: "원하는 게임에 대해 질문하기",
    demo: '스크린샷 사용 방법', free: '그림 예시 · 질문 횟수가 차감되지 않아요', back: '질문으로 돌아가기',
    elden: ['멀기트와 싸우기 전에 림그레이브에서 뭘 챙길까요?', '숫돌 소도는 어디서 얻고 어떻게 쓰나요?'],
    baldur: ['모두와 싸우지 않고 유적에 들어가려면 어떻게 하나요?', '해변 근처에서 누구를 동료로 영입할 수 있나요?'],
    cyberpunk: ['초반 잠입에 어떤 업그레이드가 좋나요?', '왓슨에서 더 좋은 사이버덱을 어떻게 구하나요?'],
    hollow: ['잊혀진 교차로 지도는 어디서 사나요?', '녹색 거리로 가는 길은 어디인가요?'],
    other: ['{game}에서 처음에 뭘 하면 좋을까요?', '{game} 초반에 놓치기 쉬운 건 뭔가요?'],
    erDemo: ['저 성에 가기 전에 뭘 챙길까요?', '관문 앞 폐허에 들르세요. 지하로 내려가 상자를 열면 숫돌 소도와 전회 「폭풍의 발길」을 얻습니다. 축복에서 장착하세요.'],
    bgDemo: ['망치를 얻으려면 독수리와 싸워야 하나요?', '아니요. 장밋빛 아침 수도원의 시드 받침대에는 일반 전쟁 망치도 사용할 수 있습니다. 둥지에 오르기 전에 소지품을 확인하세요.'],
  },
  zh: {
    title: '你想了解什么？', hint: '选择一个问题，编辑后再发送。', changed: "游戏已切换，请重新打开问题。",
    noGame: "启动游戏后，我就知道你在玩什么。也可以询问任何游戏：在问题中写上游戏名即可。",
    anyGame: "询问任意游戏",
    demo: '了解如何使用截图', free: '插画示例 · 不消耗提问次数', back: '返回问题',
    elden: ['挑战玛尔基特前，在宁姆格福应该收集什么？', '在哪里可以找到砥石小刀？怎么用？'],
    baldur: ['如何避免与所有人开战就进入废墟？', '海滩附近有哪些同伴可以招募？'],
    cyberpunk: ['前期潜行适合哪些升级？', '在沃森区怎么获得更好的网络接入仓？'],
    hollow: ['在哪里可以买到遗忘十字路的地图？', '怎么前往苍绿之径？'],
    other: ['刚开始玩{game}时应该先做什么？', '{game}前期有哪些容易错过的东西？'],
    erDemo: ['去那座城堡前该拿什么？', '先到关卡前废墟，沿楼梯进入地窖，打开宝箱拿到砥石小刀和战灰「风暴足」。在赐福处休息即可装备战技。'],
    bgDemo: ['为了拿到锤子，必须和巨鹰战斗吗？', '不用。在瑰晨修道院，普通战锤也能放上希德的基座。爬上鸟巢前先检查背包。'],
  },
};
