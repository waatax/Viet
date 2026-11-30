import { conversationCapsules } from './conversationCapsules.js';

// Each capsule is taught as a standalone lesson.
// Each capsule adds a contrast, a production task, a diagnostic check and bilingual audio.
const lesson = (id, kind, title, icon, rule, trap, task, lines, check) => ({
  id, kind, title, icon, rule, trap, task,
  lines: lines.map(([viet, zh, note]) => ({ viet, zh, note })),
  check: { prompt: check[0], options: check[1], answer: check[2], why: check[3] }
});
export const LISTENING_LESSONS = [
  lesson('word-needs', 'vocab', '說出需要，不只說想要', '🌱', 'muốn 是想要，cần 是需要；先選意圖，再接動作或物品。', 'đói 是餓，不能用 ăn（吃）代替身體狀態。', '不看字幕，說出「我需要水」與「我想吃飯」。', [
    ['muốn', '想要', '意願'], ['cần', '需要', '需求'], ['ăn', '吃', '動作'], ['uống', '喝', '動作']
  ], ['想表達「需要」，選哪個詞？', ['muốn', 'cần', 'uống'], 1, 'cần 表達需要；muốn 表達想要；uống 是喝。']),
  lesson('word-where', 'vocab', '到、去、回：移動有方向', '🧭', 'đi 表離開或去，đến 著重抵達，về 常指回到熟悉的地方。', '不要把三個動詞都記成「去」，到站和回家是不同觀點。', '用 đi、đến、về 各說一個目的地。', [
    ['đi', '去', '出發'], ['đến', '到', '抵達'], ['về', '回去', '返回'], ['ở', '在', '位置']
  ], ['「回家」最適合用哪個動詞？', ['đến', 'ở', 'về'], 2, 'về nhà 是回家；ở nhà 是在家，đến nhà 著重到某個家。']),
  lesson('word-time', 'vocab', '先聽時間，再猜事件', '🗓️', 'hôm qua、hôm nay、ngày mai 分別定位昨天、今天、明天。', 'ngày 是日，不能只聽到 ngày 就認定是明天；要聽完整語塊。', '依序說昨天、今天、明天，再倒序回想。', [
    ['hôm qua', '昨天', '過去'], ['hôm nay', '今天', '現在'], ['ngày mai', '明天', '未來'], ['bây giờ', '現在', '此刻']
  ], ['ngày mai 指什麼時候？', ['明天', '昨天', '今天'], 0, 'mai 在這個時間語塊中指明天；昨天是 hôm qua。']),
  lesson('word-tastes', 'vocab', '味道不是溫度', '🍋', 'ngọt、mặn、chua、cay 是甜、鹹、酸、辣；點餐先選要調整的味道。', 'cay 是辣，nóng 才是溫度熱；辣湯與熱湯不相同。', '想像一碗湯，用兩個詞描述味道。', [
    ['ngọt', '甜', '甜度'], ['mặn', '鹹', '鹹度'], ['chua', '酸', '酸味'], ['cay', '辣', '辣度']
  ], ['吃起來「辣」是哪個詞？', ['chua', 'cay', 'mặn'], 1, 'cay 指辣；chua 指酸；mặn 指鹹。溫度熱另用 nóng。']),
  lesson('word-quantity', 'vocab', '多、少、夠：分清數量', '🧺', 'nhiều 與 ít 比較數量，đủ 判斷是否足夠，hết 表用完或沒有剩餘。', 'ít 不等於沒有；少糖仍可能有糖。', '用 ít đường 說少糖，再回想多與夠。', [
    ['nhiều', '多', '數量多'], ['ít', '少', '數量少'], ['đủ', '足夠', '達到需求'], ['hết', '用完', '沒有剩餘']
  ], ['少糖的 ít 表達什麼？', ['完全沒有', '數量多', '數量少'], 2, 'ít 是少；要完全不加糖，需表達 không đường 或 không cho đường。']),
  lesson('word-positions', 'vocab', '方向要有參照物', '↔️', 'trái／phải 表左右，trước／sau 表前後；問路先確認是誰的方向。', 'phải 也可表「必須」或「正確」，需靠句子判讀。', '用手指出左右，再把手機放到一本書的前面或後面。', [
    ['trái', '左', '左側'], ['phải', '右', '右側'], ['trước', '前面', '在前'], ['sau', '後面', '在後']
  ], ['問路時 rẽ phải 是？', ['右轉', '左轉', '直走'], 0, 'rẽ 是轉彎，這裡 phải 指右邊；左轉是 rẽ trái。']),
  lesson('word-understand', 'vocab', '聽見，不等於聽懂', '👂', 'nghe 是聽，hiểu 是理解，biết 是知道，nhớ 是記得。', '能重複聲音不等於理解；練習時先選意思，再跟讀。', '說出「我還沒懂」：Tôi chưa hiểu。', [
    ['nghe', '聽', '接收聲音'], ['hiểu', '理解', '掌握語意'], ['biết', '知道', '有資訊'], ['nhớ', '記得', '能回想']
  ], ['表達「理解」的詞是？', ['nghe', 'hiểu', 'nhớ'], 1, 'hiểu 表理解；nghe 是聽到或聆聽，nhớ 是記得。']),
  lesson('word-shopping', 'vocab', '買賣與價格分開記', '🛍️', 'mua／bán 是買／賣，đắt／rẻ 是貴／便宜；先分動作與性質。', 'bán（賣）與 bạn（朋友）聲調不同，不能省略符號。', '看一件物品，用 đắt 或 rẻ 描述，再說想不想 mua。', [
    ['mua', '買', '買方動作'], ['bán', '賣', '賣方動作'], ['đắt', '貴', '價格高'], ['rẻ', '便宜', '價格低']
  ], ['店員在「賣」東西，用哪個詞？', ['mua', 'rẻ', 'bán'], 2, 'bán 是賣；mua 是買，rẻ 是便宜。']),
  lesson('talk-repair', 'conversation', '聽不懂，也能接住對話', '💬', '先表達尚未理解，再請對方慢說；確認理解後致謝。', 'chưa hiểu 是還沒懂；不要點頭假裝聽懂。', '扮演聽者：請對方再說一次，接著用自己的話確認。', [
    ['Xin lỗi, tôi chưa hiểu.', '抱歉，我還沒聽懂。', 'A・說明困難'], ['Bạn nói chậm lại được không?', '你可以說慢一點嗎？', 'A・提出請求'], ['Được, tôi sẽ nói chậm hơn.', '可以，我會說慢一點。', 'B・配合'], ['Cảm ơn bạn. Bây giờ tôi hiểu rồi.', '謝謝你。現在我懂了。', 'A・確認']
  ], ['chưa hiểu 和 hiểu rồi 的差別是？', ['還沒懂／已經懂了', '不想懂／正在說', '都代表聽不見'], 0, 'chưa 表尚未；rồi 在這裡標示已經達成理解。']),
  lesson('talk-drink', 'conversation', '點飲料：客製再確認', '☕', '點餐依「品項 → 客製 → 內用外帶」順序，店員才能確認需求。', 'ít đá 是少冰，不是無冰；無冰可說 không đá。', '把 cà phê 換成 trà，少糖改成無糖再演一次。', [
    ['Cho tôi một ly cà phê sữa đá.', '請給我一杯冰奶咖啡。', 'A・品項'], ['Ít đường, ít đá nhé.', '少糖、少冰，謝謝。', 'A・客製'], ['Bạn uống ở đây hay mang đi?', '你在這裡喝還是外帶？', 'B・確認'], ['Cho tôi mang đi.', '我要外帶。', 'A・選擇']
  ], ['mang đi 在點餐時是？', ['內用', '外帶', '再來一杯'], 1, 'mang đi 是帶走；uống ở đây 是在這裡喝。']),
  lesson('talk-price', 'conversation', '問價：聽出千位單位', '💵', '先問價格，再確認 nghìn（千）；數字與幣別一起核對。', 'năm mươi nghìn 是五萬，不是五千。', '把五萬換成三萬，重新演一輪問價。', [
    ['Cái này bao nhiêu tiền?', '這個多少錢？', 'A・問價'], ['Năm mươi nghìn đồng.', '五萬越南盾。', 'B・報價'], ['Năm mươi nghìn, đúng không?', '五萬，對嗎？', 'A・重述'], ['Đúng rồi.', '對，沒錯。', 'B・確認']
  ], ['năm mươi nghìn 是多少？', ['5,000', '500,000', '50,000'], 2, 'năm mươi＝50，nghìn＝1,000；50 × 1,000＝50,000。']),
  lesson('talk-route', 'conversation', '問路：左右轉回說一次', '🗺️', '聽路線先抓動作，再抓順序；đi thẳng、rẽ trái 是直走、左轉。', 'trái／phải 很容易混淆，重述比只說好的更可靠。', '把左轉換成右轉，請伙伴指出方向。', [
    ['Xin lỗi, nhà ga ở đâu?', '不好意思，車站在哪裡？', 'A・問位置'], ['Đi thẳng rồi rẽ trái.', '直走，然後左轉。', 'B・指路'], ['Rẽ trái, đúng không?', '左轉，對嗎？', 'A・確認'], ['Đúng rồi, nhà ga ở bên phải.', '對，車站在右邊。', 'B・補充']
  ], ['rồi 在這個指路句的作用是？', ['然後，連接步驟', '表示昨天', '表示不可以'], 0, 'Đi thẳng rồi rẽ trái 的 rồi 連接先直走、再左轉的順序。']),
  lesson('talk-meeting', 'conversation', '約時間：星期別照中文猜', '🕘', 'thứ hai 是星期一；thứ sáu 是星期五。時間和日期都要確認。', '不能看到 sáu（六）就把 thứ sáu 翻成星期六。', '將星期五九點改成星期一十點，說給伙伴聽。', [
    ['Thứ sáu bạn có rảnh không?', '你星期五有空嗎？', 'A・邀約'], ['Có, mấy giờ?', '有，幾點？', 'B・追問'], ['Chín giờ sáng nhé.', '早上九點，好嗎？', 'A・提議'], ['Được, hẹn gặp bạn.', '好，到時見。', 'B・答應']
  ], ['thứ sáu 是星期幾？', ['星期六', '星期五', '星期四'], 1, '越語 thứ hai 對應星期一，依此推算 thứ sáu 為星期五。']),
  lesson('talk-room', 'conversation', '訂房：房數、人數、晚數', '🛎️', 'phòng 是房間、người 是人、đêm 是夜；同樣的數字要聽後面的單位。', 'hai người 是兩人，不是兩間房。', '改成三個人、兩晚，保持一間房再說一遍。', [
    ['Tôi muốn đặt một phòng.', '我想訂一間房。', 'A・房數'], ['Cho mấy người?', '幾個人住？', 'B・問人數'], ['Cho hai người, một đêm.', '兩個人，一晚。', 'A・人數與晚數'], ['Vâng, một phòng cho hai người.', '好的，一間房，兩個人。', 'B・核對']
  ], ['一句中哪個詞表示「一晚」？', ['một phòng', 'hai người', 'một đêm'], 2, 'đêm 是夜晚；phòng 是房間，người 是人。']),
  lesson('talk-checkout', 'conversation', '結帳：先問付款方式', '💳', 'tiền mặt 是現金，thẻ 是卡片；用 được không 詢問是否可行。', '刷卡與轉帳不是同一方式；chuyển khoản 才是轉帳。', '把刷卡換成現金，再演一次詢問與答應。', [
    ['Cho tôi tính tiền.', '我要結帳。', 'A・請求'], ['Bạn trả bằng tiền mặt hay thẻ?', '你付現金還是刷卡？', 'B・詢問'], ['Tôi trả bằng thẻ được không?', '我可以刷卡嗎？', 'A・確認'], ['Được, cảm ơn bạn.', '可以，謝謝你。', 'B・回應']
  ], ['tiền mặt 是哪種付款方式？', ['現金', '信用轉帳', '折價券'], 0, 'tiền mặt 指現金；thẻ 是卡，chuyển khoản 是轉帳。']),
  lesson('talk-correct', 'conversation', '說錯了：直接修正關鍵字', '🔄', 'ý tôi là 用來澄清本意；不用重說全部，指出更正的資訊即可。', 'thứ bảy 是星期六，thứ sáu 是星期五。', '先故意說錯一個日期，再用 ý tôi là 自行修正。', [
    ['Chúng ta gặp thứ bảy nhé.', '我們星期六見，好嗎？', 'A・提議'], ['Xin lỗi, ý tôi là thứ sáu.', '抱歉，我的意思是星期五。', 'A・改口'], ['Vậy là thứ sáu, đúng không?', '所以是星期五，對嗎？', 'B・確認'], ['Đúng rồi, cảm ơn bạn.', '對，謝謝你。', 'A・結束修正']
  ], ['ý tôi là 用在什麼時候？', ['問價', '澄清自己的意思', '告別'], 1, 'ý tôi là＝我的意思是，適合修正剛才說錯或有歧義的資訊。']),
  lesson('han-study', 'hanviet', '學：從字根串起校園', '🎓', 'học 對應漢字「學」，可串聯學習、學費與留學相關詞。', 'học sinh 通常指中小學生；大專學生常用 sinh viên。', '遮住中文，找出哪個詞和付費有關。', [
    ['học sinh', '學生', '學＋生'], ['đại học', '大學', '大＋學'], ['học phí', '學費', '學＋費'], ['du học', '留學', '遊＋學：現代義是留學']
  ], ['học phí 是？', ['學校', '留學', '學費'], 2, 'phí 是費用；học phí 是學費，不能只看到 học 就猜學校。']),
  lesson('han-country', 'hanviet', '國：國籍與國際分開', '🌏', 'quốc 對應「國」，但要把整個複合詞聽完才決定意思。', 'quốc tịch 是國籍，quốc tế 是國際；後一音節不能略過。', '先回想 quốc tịch，再說自己的國籍。', [
    ['quốc gia', '國家', '國＋家'], ['quốc tế', '國際', '國＋際'], ['quốc tịch', '國籍', '國＋籍'], ['quốc hội', '國會', '國＋會']
  ], ['填表的「國籍」是哪個詞？', ['quốc tịch', 'quốc tế', 'quốc hội'], 0, 'tịch 對應籍，tế 對應際；國籍和國際不是同義詞。']),
  lesson('han-economy', 'hanviet', '經：相同字根，不同搭配', '📈', 'kinh tế、kinh nghiệm 可連結經濟、經驗；不要把 kinh 當成固定單一意思。', 'kinh doanh 是經營商業的詞，不是把漢字拆開就能推定所有用法。', '說出「經驗」與「經濟」，特別比較第二音節。', [
    ['kinh tế', '經濟', '經＋濟'], ['kinh nghiệm', '經驗', '經＋驗'], ['kinh doanh', '經營', '現代商業搭配'], ['kinh phí', '經費', '經＋費']
  ], ['談工作「經驗」用哪個詞？', ['kinh tế', 'kinh nghiệm', 'kinh phí'], 1, 'nghiệm 對應驗；kinh nghiệm 是經驗，不是經費或經濟。']),
  lesson('han-culture', 'hanviet', '文：文化、文學與文明', '📚', 'văn 可連結「文」，用第二音節辨別文化、文學、文明、文件。', 'văn phòng 是辦公室；不可依中文字面猜成文房用品。', '用四個詞分別聯想到文化活動、小說、文明與文件。', [
    ['văn hóa', '文化', '文＋化'], ['văn học', '文學', '文＋學'], ['văn minh', '文明', '文＋明'], ['văn bản', '文件', '文＋本：依語境也可指文本']
  ], ['văn học 對應哪個概念？', ['文化', '文件', '文學'], 2, 'học 對應學；văn học 是文學，văn hóa 才是文化。']),
  lesson('han-phone', 'hanviet', '電：電話、電影與電子', '📱', 'điện 對應「電」，可用熟悉漢字幫助記義，聲調仍按越文學。', 'điện thoại 是電話，不能把 thoại 當作 thoại 的中文注音來念。', '先辨認哪個是電話，再遮住字回想全部四詞。', [
    ['điện thoại', '電話', '電＋話'], ['điện ảnh', '電影', '電＋影'], ['điện tử', '電子', '電＋子'], ['điện lực', '電力', '電＋力']
  ], ['打電話要用哪個名詞？', ['điện thoại', 'điện ảnh', 'điện lực'], 0, 'thoại 對應話，điện thoại 是電話；ảnh 對應影。']),
  lesson('han-social', 'hanviet', '社會到公司：詞序要保留', '🏙️', 'xã hội、công ty、công nghiệp 都可借漢字建立記憶連結。', 'công ty 是公司，不是「公家」；漢越詞的字根聯想只是輔助。', '回想公司與工業兩詞，指出共同音節 công。', [
    ['xã hội', '社會', '社＋會'], ['công ty', '公司', '公＋司'], ['công nghiệp', '工業', '工＋業'], ['nông nghiệp', '農業', '農＋業']
  ], ['nông nghiệp 是哪個產業？', ['工業', '農業', '電影業'], 1, 'nông 對應農；công nghiệp 才是工業。']),
  lesson('han-doctor', 'hanviet', '假朋友：博士不是醫師', '🩺', 'bác sĩ 對應字面「博士」，但現代越語指醫師；博士學位用 tiến sĩ。', '漢字看似相同，現代詞義可能已分開；不能只靠中文字面猜。', '指一位醫師說 bác sĩ，再指博士學位說 tiến sĩ。', [
    ['bác sĩ', '醫師', '字源聯想≠現代中文義'], ['tiến sĩ', '博士', '學位'], ['thạc sĩ', '碩士', '學位'], ['y tá', '護理人員', '醫療職業']
  ], ['要稱呼「醫師」，應選？', ['tiến sĩ', 'thạc sĩ', 'bác sĩ'], 2, 'bác sĩ 是醫師；tiến sĩ 是博士，thạc sĩ 是碩士。']),
  lesson('han-family', 'hanviet', '家人稱謂：內外分父母系', '🏡', 'nội／ngoại 對應內／外，在親屬詞中常分父系與母系。', 'ông ngoại 是外祖父，不是外國老人；整詞語境比字面重要。', '畫一個兩支家族樹，將四個稱謂放到正確位置。', [
    ['ông nội', '祖父', '父系・男性'], ['bà nội', '祖母', '父系・女性'], ['ông ngoại', '外祖父', '母系・男性'], ['bà ngoại', '外祖母', '母系・女性']
  ], ['媽媽的媽媽應稱？', ['bà ngoại', 'bà nội', 'ông ngoại'], 0, 'bà 表祖母輩女性，ngoại 表母系；bà ngoại 是外祖母。']),
  ...conversationCapsules.map(([id, topic, title, icon, rule, trap, task, turns, check]) => ({
    ...lesson(id, 'conversation', title, icon, rule, trap, task,
      turns.map(([viet, zh], index) => [viet, zh, index % 2 ? 'B・對方' : 'A・你']), check),
    topic,
    roleTurns: [0, 2]
  }))
];

export const LISTENING_KINDS = [
  { id: 'vocab', title: '單字', subtitle: '先聽懂日常的關鍵詞', icon: '🌱', route: 'flashcards' },
  { id: 'conversation', title: '會話', subtitle: '把聽懂變成接得住', icon: '💬', route: 'conversation' },
  { id: 'hanviet', title: '中越近似詞', subtitle: '漢越字根與假朋友', icon: '🧩', route: 'hanviet' }
];
