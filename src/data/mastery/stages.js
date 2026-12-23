// Light metadata shared by the home page and router. Unit bodies load with the studio.
// Hours are this site's planning estimates, not an official or guaranteed figure.
const stage = (id, name, cefr, hours, words, speakSeconds, promise, can, support, exit, units) => ({
  id, name, cefr, hours, words, speakSeconds, promise,
  can: { listen: can[0], speak: can[1], read: can[2], write: can[3] },
  support: support.map(([strand, tab, label]) => ({ strand, tab, label })),
  exit, units: units.map(([unitId, title]) => ({ id: unitId, title, stage: id })),
});

export const STRANDS = {
  input: '大量理解', output: '真實表達', focus: '精準學形式', fluency: '練到流暢',
};
export const SKILL_NAMES = { listen: '聽', read: '讀', speak: '說', write: '寫' };

export const STAGES = [
  stage('p0', '聲音與拼寫', '入門前', 30, 100, 20, '聽得出聲調，看字能念，也打得出越南文。',
    ['分辨六個聲調與常見韻尾', '打招呼、報名字與電話', '看到拼音就能念出來', '用 Telex 打出帶聲調的短句'],
    [['focus', 'alphabet', '發音與字母'], ['focus', 'tonegame', '聲調聽辨'], ['input', 'dialogvideo', '生活會話影片'], ['fluency', 'sentences', '核心 30 句']],
    ['連續聽辨 20 組聲調，答對 18 組以上', '不看字，向一位越南人打招呼並報出電話', '念出一張沒看過的菜單，請對方指出聽不懂的字', '用手機鍵盤打五句話，沒有漏掉聲調'],
    [['p0-tones', '第一次打招呼'], ['p0-vowels', '名字與國籍'], ['p0-numbers', '留電話號碼'], ['p0-finals', '點一杯飲料']]),
  stage('a1', '生存溝通', 'A1・第 1 級', 120, 800, 60, '一個人也能點餐、買東西、問路。',
    ['對方放慢時，聽懂價格、時間與方向', '介紹家人與作息，問簡單問題', '讀懂招牌、菜單與短訊息', '寫五到六句自我介紹或路線說明'],
    [['input', 'listen', '隨身聽微課'], ['output', 'session', '情境開口練習'], ['focus', 'pronoun', '人稱代名詞'], ['fluency', 'flashcards', '前 1,000 詞']],
    ['完成一次真實購物，全程只用越語', '和語伴對話五分鐘，不切換成中文或英文', '讀懂一份菜單，點出三道適合自己的菜', '傳訊息約一位朋友見面，對方不需追問'],
    [['a1-family', '我的家人'], ['a1-day', '我的一天'], ['a1-market', '在市場買水果'], ['a1-directions', '問路']]),
  stage('a2', '日常自理', 'A2・第 2 級', 280, 1500, 90, '看醫生、租房子、改約，都能自己處理。',
    ['抓到日常對話的重點與轉折', '說完一段經歷，處理突發狀況', '讀懂出租廣告與通知訊息', '寫出理由、請求與替代方案'],
    [['input', 'songs', '雙語歌曲'], ['output', 'conversation', '情境對話'], ['focus', 'grammar', '核心語法'], ['fluency', 'shadowing', '影子跟讀']],
    ['打一通真實電話詢問或預約', '用兩分鐘說完上週發生的事', '讀完三則租屋廣告並比較條件', '用越語改約一次，寫出替代時間'],
    [['a2-weekend', '說說上週末'], ['a2-clinic', '去看醫生'], ['a2-rent', '租房子'], ['a2-reschedule', '改約時間']]),
  stage('b1', '獨立表達', 'B1・第 3 級', 550, 3000, 120, '說故事、表達意見，也能把問題解決。',
    ['聽懂熟悉主題的正常語速談話', '有條理地說意見，處理客訴', '讀懂個人文章，推論沒明說的意思', '寫百字短文與正式信件'],
    [['input', 'topics', '情境專題'], ['output', 'emergency', '緊急應變'], ['focus', 'hanviet', '漢越字根'], ['fluency', 'flashcards', '前 3,000 詞']],
    ['看一段 10 分鐘越語影片，不開字幕並說出大意', '和母語者聊 30 分鐘，卡住時用越語繞過去', '一週讀三篇新聞短文，各寫一句摘要', '寫一封客訴或申請信，請母語者看是否得體'],
    [['b1-pho', '一碗河粉的記憶'], ['b1-traffic', '該不該騎機車'], ['b1-complaint', '客訴與解決'], ['b1-tet', '向朋友介紹春節']]),
  stage('b2', '工作與討論', 'B2・第 4 級', 1000, 5000, 180, '開會、談條件、讀新聞，聽得出弦外之音。',
    ['跟上會議與新聞，分清事實和意見', '談判、反駁與婉拒', '讀懂報導與論說文的立場', '寫短論與會議確認信'],
    [['input', 'macropol', '政經閱讀'], ['output', 'business', '商務越語'], ['focus', 'accent', '南北口音'], ['fluency', 'flashcards', '前 5,000 詞']],
    ['全程用越語參加一場會議或讀書會，並發言三次', '聽一集 20 分鐘越語 podcast，寫出五個重點', '比較兩家媒體對同一事件的寫法', '寫一篇 250 字短論，修改兩次'],
    [['b2-remote', '遠距工作的利弊'], ['b2-news', '讀懂地方新聞'], ['b2-negotiation', '會議中的交期談判'], ['b2-refusal', '聽懂沒說出口的拒絕']]),
  stage('c1', '專業與精準', 'C1・第 5 級', 1700, 8000, 240, '在專業場合說得準、寫得得體。',
    ['聽懂長篇演講與隱含立場', '不靠稿做簡報並回答追問', '讀懂公文、合約與評論', '依對象切換語域，寫出嚴謹論述'],
    [['input', 'macropol', '政經專題'], ['output', 'business', '商務實務'], ['focus', 'hanviet', '漢越詞網'], ['fluency', 'flashcards', '前 10,000 詞']],
    ['做一場 10 分鐘越語簡報，並回答現場提問', '讀完一本越語非虛構書，每章寫摘要', '同一件事寫三個版本：訊息、公文、評論', '請專業人士審閱你寫的一份工作文件'],
    [['c1-social', '社群媒體與注意力'], ['c1-official', '看懂公文與通知'], ['c1-register', '漢越詞與純越詞'], ['c1-data', '用數據做簡報']]),
  stage('c2', '近母語運用', 'C2・第 6 級', 2800, 12000, 240, '讀得懂散文和反諷，用自己的聲音說話。',
    ['聽懂方言、玩笑與言外之意', '即席演說、辯論並修補誤會', '欣賞文學，說出詮釋依據', '寫出有個人風格的散文與講稿'],
    [['input', 'songs', '歌詞與修辭'], ['output', 'business', '高階商務'], ['focus', 'accent', '方言辨析'], ['fluency', 'shadowing', '原速跟讀']],
    ['和不同地區的母語者各聊一小時，記錄差異', '即席演說五分鐘，接受三個反方提問', '讀完一部越南小說並和母語者討論', '公開發表一篇越語文章，回應讀者留言'],
    [['c2-essay', '巷口的雨'], ['c2-southern', '聽懂南部口語'], ['c2-irony', '反諷與言外之意'], ['c2-voice', '為自己的觀點發聲']]),
];
export const STAGE_BY_ID = Object.fromEntries(STAGES.map(item => [item.id, item]));
export const UNIT_INDEX = STAGES.flatMap(item => item.units);
export const UNIT_META = Object.fromEntries(UNIT_INDEX.map(item => [item.id, item]));
