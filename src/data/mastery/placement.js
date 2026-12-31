// Four items per stage: 1 listening, 1 reading, 1 usage/structure, 1 pragmatics/culture (28 items total).
// Texts are original and not reused from the lessons.
const q = (stage, kind, prompt, vi, options, why) => ({ stage, kind, prompt, vi, options, why });
// The first option is correct. The studio rotates the display order.
export const PLACEMENT = [
  q('p0', 'listen', '你聽到哪一個字？', 'bạn', ['bạn（朋友）', 'bàn（桌子）', 'bán（賣）'], '重聲短而低，收得很緊。'),
  q('p0', 'read', '「15」怎麼說？', '', ['mười lăm', 'mười năm', 'năm mười'], '十位後的 5 讀 lăm。'),
  q('p0', 'usage', '想有禮貌地請對方說慢一點，最自然的是？', '', ['Anh nói chậm lại được không ạ?', 'Anh là chậm nói.', 'Chậm nói anh nhé.'], '動詞＋chậm lại＋được không 是禮貌請求句型。'),
  q('p0', 'pragmatics', '超商店員問你要不要塑膠袋，想有禮貌地回「不用喔」，哪一句最自然？', '', ['Không cần đâu em, anh có túi rồi.', 'Không, đi đi.', 'Anh là không cần túi.'], '句尾加上 đâu 加上親切稱謂 em，能柔和拒絕而不顯生硬。'),

  q('a1', 'listen', '他幾點要去？', 'Tôi đi chợ lúc bảy giờ rưỡi sáng.', ['早上七點半', '早上八點半', '晚上七點'], 'bảy giờ rưỡi 是七點半。'),
  q('a1', 'read', '「這件衣服比那件貴」是哪一句？', '', ['Áo này đắt hơn áo kia.', 'Áo này hơn đắt áo kia.', 'Này áo là đắt hơn kia áo.'], '形容詞＋hơn，指示詞放在名詞後。'),
  q('a1', 'usage', '在餐廳想說「我的河粉不要加蔥」，該怎麼說？', '', ['Cho em một tô phở không hành ạ.', 'Cho em một hành không phở ạ.', 'Em uống một tô phở không hành.'], '主體名詞 phở 在前，條件 không hành 在後；吃湯麵也不用 uống。'),
  q('a1', 'pragmatics', '在胡志明市餐廳想向年輕店員多要一支湯匙，哪一種說法最貼近當地口語？', '', ['Em ơi, cho anh thêm một cái muỗng nha.', 'Bạn ơi, cho tôi một cái thìa đi.', 'Cho tôi thêm muỗng cái nhé.'], '南部「湯匙」多說 muỗng，句尾用親切的 nha，叫年輕店員用 em ơi 最自然。'),

  q('a2', 'listen', '說話的人為什麼沒來？', 'Tôi định đến sớm, nhưng xe bị hỏng giữa đường nên phải gọi thợ sửa.', ['車子半路壞了', '他忘了時間', '路上塞車'], 'xe bị hỏng giữa đường。'),
  q('a2', 'read', '「我不能去（時間不允許）」最自然的是？', '', ['Tôi không đi được.', 'Tôi không được đi.', 'Tôi được không đi.'], '動詞＋được 表能否做到；không được＋動詞 是「不准」。'),
  q('a2', 'usage', '外送員來電說快到了，你要請他放在櫃檯，最自然的是？', '', ['Anh gửi ở quầy lễ tân giúp em nhé.', 'Anh là ở quầy lễ tân gửi.', 'Quầy lễ tân anh để đi.'], '動作（gửi）＋地點（ở quầy lễ tân）＋giúp em nhé 是禮貌請託語序。'),
  q('a2', 'pragmatics', '辦完 SIM 卡想「順便」問店員附近哪裡換匯，最自然的開頭過渡語是？', '', ['Tiện thể anh cho em hỏi gần đây chỗ nào đổi tiền ạ?', 'Phương tiện anh cho em hỏi chỗ đổi tiền.', 'Khốn nạn quá, chỗ nào đổi tiền ạ?'], 'tiện thể 是道地的「順便」；phương tiện（工具）與 khốn nạn（罵人詞）都是漢越假朋友。'),

  q('b1', 'listen', '說話的人何時明白父親的話？', 'Mãi đến khi có con, tôi mới hiểu vì sao bố tôi ít khi nói ra nỗi lo của mình.', ['有了孩子之後', '小時候', '還沒有明白'], 'mãi đến khi … mới … 強調很晚才發生。'),
  q('b1', 'read', '“Không phải ai cũng thích sầu riêng.” 是什麼意思？', '', ['有些人不喜歡榴槤', '沒有人喜歡榴槤', '大家都喜歡榴槤'], '部分否定：不是每個人都喜歡。'),
  q('b1', 'usage', '想寫「我負責與客戶協調進度」，最恰當的動詞是？', '', ['Tôi phụ trách phối hợp tiến độ với khách hàng.', 'Tôi phương tiện tiến độ với khách hàng.', 'Tôi tử tế tiến độ khách hàng.'], 'phụ trách 是「負責」，phối hợp 是「協調配合」；phương tiện（工具）與 tử tế（厚道）皆為假朋友。'),
  q('b1', 'pragmatics', '想溫和建議常熬夜的朋友改善作息，哪一句語氣最成熟且道地？', '', ['Thay vì lướt điện thoại khuya, cậu thử đặt giờ ngủ sớm hơn xem sao.', 'Cậu phải đi ngủ ngay, không được thức khuya đâu nhé!', 'Hậu quả của việc ngủ sớm là sức khỏe rất tốt.'], 'thay vì … thử … xem sao 既具體又保留空間；hậu quả 專指負面後果，不能拿來接正面成果。'),

  q('b2', 'listen', '說話者對提案的態度是？', 'Ý tưởng này hay đấy, có điều với ngân sách hiện nay thì chắc phải để sang năm.', ['委婉擱置', '立刻批准', '嚴厲批評'], '先稱讚，再用 có điều 提出限制，並延到明年。'),
  q('b2', 'read', '選出最適合的詞：Vấn đề không nằm ở giá cả ___ ở chất lượng dịch vụ.', '', ['mà', 'nhưng', 'còn'], 'không … mà … 是「不是……而是……」。'),
  q('b2', 'usage', '專案出錯時，想檢討流程而不針對個人，最得體的是？', '', ['Đây không phải lỗi của riêng ai, mà quy trình kiểm tra cần chặt chẽ hơn.', 'Anh làm sai hết rồi, anh phải sửa ngay nha.', 'Quy trình này rất khốn nạn, chúng ta bỏ đi.'], '對事不對人用 không phải lỗi của riêng ai, mà …；且避開失禮口語與假朋友 khốn nạn。'),
  q('b2', 'pragmatics', '公司出貨誤貼標籤造成客戶產線延誤，正式致歉信裡最專業的寫法是？', '', ['Chúng tôi xin nhận hoàn toàn trách nhiệm và cam kết giao lô thay thế trước 14 giờ hôm nay.', 'Em xin lỗi cho anh nhé, tại nhân viên kho không cẩn thận thôi ạ.', 'Hôm qua có chút việc đột xuất, anh thông cảm cho bên em nha.'], '正式商務危機處理須主動扛責（nhận hoàn toàn trách nhiệm）並給明確補救時限，不對外推給單一員工，也不加輕率語氣詞。'),

  q('c1', 'listen', '這段話的重點是？', 'Quả thật con số có tăng, song nếu loại trừ yếu tố mùa vụ thì mức tăng ấy không đáng kể.', ['扣除季節因素後，成長不明顯', '成長完全來自新策略', '數字其實下降'], 'song 後面才是主張：loại trừ yếu tố mùa vụ … không đáng kể。'),
  q('c1', 'read', '公告中最得體的句子是？', '', ['Đề nghị quý khách xuất trình giấy tờ tùy thân.', 'Bạn đưa giấy tờ ra nhé.', 'Quý khách phải cho xem giấy đi.'], '公文語域用 đề nghị quý khách 與 xuất trình。'),
  q('c1', 'usage', '合約條款中「若因不可抗力導致延遲，雙方互不承擔賠償責任」的關鍵詞組合是？', '', ['bất khả kháng … miễn trách nhiệm bồi thường', 'việc đột xuất … không sao đâu nhé', 'khó khăn nhiều … bỏ qua hết'], '商業法律語域固定用 bất khả kháng（不可抗力）與 miễn trách nhiệm bồi thường（免除賠償責任）。'),
  q('c1', 'pragmatics', '聽懂越南同事說「Sếp hôm nay có vẻ hơi thái độ đấy」時，說話者在提醒你什麼？', '', ['主管今天似乎在擺臉色、態度不太好', '主管今天情緒非常開朗且有禮貌', '主管今天打算提出加薪方案'], '口語裡說某人「có thái độ / hơi thái độ」常帶貶義，指態度差、擺臉色或帶著不滿。'),

  q('c2', 'listen', '說話者真正的意思是？', 'Anh ấy đúng giờ lắm, họp chín giờ thì mười giờ đã thấy có mặt rồi.', ['諷刺他遲到', '稱讚他準時', '說明會議改期'], '稱讚後接矛盾事實：九點的會十點才到。'),
  q('c2', 'read', '“Thôi, chuyện đó để gió cuốn đi.” 最接近哪個意思？', '', ['放下吧，別再計較', '風太大，改天再說', '請盡快處理那件事'], '「讓風捲走」是比喻：任它過去。'),
  q('c2', 'usage', '深度對談中對方誤解你的立場，最精準優雅的修補句是？', '', ['Có lẽ tôi diễn đạt chưa rõ; ý tôi không phải là phủ nhận truyền thống, mà là cần phân biệt hai chuyện.', 'Anh hiểu sai bét rồi, tôi chẳng nói thế bao giờ.', 'Thôi kệ anh nghĩ sao cũng được nghen.'], '先承接表達責任（có lẽ tôi diễn đạt chưa rõ），再用 không phải là … mà là … 精準釐清核心差異。'),
  q('c2', 'pragmatics', '在越南演說或專欄裡提到一個開頭聲勢浩大、結尾卻草率收場的計畫，最自然貼切的成語是？', '', ['đầu voi đuôi chuột', 'nhập gia tùy tục', 'ăn quả nhớ kẻ trồng cây'], 'đầu voi đuôi chuột（象頭鼠尾＝虎頭蛇尾）；nhập gia tùy tục 是入境隨俗，ăn quả nhớ kẻ trồng cây 是飲水思源。'),
];
