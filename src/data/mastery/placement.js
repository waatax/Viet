// Two items per stage, one heard and one read. Texts are not reused from the lessons.
const q = (stage, kind, prompt, vi, options, why) => ({ stage, kind, prompt, vi, options, why });
// The first option is correct. The studio rotates the display order.
export const PLACEMENT = [
  q('p0', 'listen', '你聽到哪一個字？', 'bạn', ['bạn（朋友）', 'bàn（桌子）', 'bán（賣）'], '重聲短而低，收得很緊。'),
  q('p0', 'read', '「15」怎麼說？', '', ['mười lăm', 'mười năm', 'năm mười'], '十位後的 5 讀 lăm。'),
  q('a1', 'listen', '他幾點要去？', 'Tôi đi chợ lúc bảy giờ rưỡi sáng.', ['早上七點半', '早上八點半', '晚上七點'], 'bảy giờ rưỡi 是七點半。'),
  q('a1', 'read', '「這件衣服比那件貴」是哪一句？', '', ['Áo này đắt hơn áo kia.', 'Áo này hơn đắt áo kia.', 'Này áo là đắt hơn kia áo.'], '形容詞＋hơn，指示詞放在名詞後。'),
  q('a2', 'listen', '說話的人為什麼沒來？', 'Tôi định đến sớm, nhưng xe bị hỏng giữa đường nên phải gọi thợ sửa.', ['車子半路壞了', '他忘了時間', '路上塞車'], 'xe bị hỏng giữa đường。'),
  q('a2', 'read', '「我不能去（時間不允許）」最自然的是？', '', ['Tôi không đi được.', 'Tôi không được đi.', 'Tôi được không đi.'], '動詞＋được 表能否做到；không được＋動詞 是「不准」。'),
  q('b1', 'listen', '說話的人何時明白父親的話？', 'Mãi đến khi có con, tôi mới hiểu vì sao bố tôi ít khi nói ra nỗi lo của mình.', ['有了孩子之後', '小時候', '還沒有明白'], 'mãi đến khi … mới … 強調很晚才發生。'),
  q('b1', 'read', '“Không phải ai cũng thích sầu riêng.” 是什麼意思？', '', ['有些人不喜歡榴槤', '沒有人喜歡榴槤', '大家都喜歡榴槤'], '部分否定：不是每個人都喜歡。'),
  q('b2', 'listen', '說話者對提案的態度是？', 'Ý tưởng này hay đấy, có điều với ngân sách hiện nay thì chắc phải để sang năm.', ['委婉擱置', '立刻批准', '嚴厲批評'], '先稱讚，再用 có điều 提出限制，並延到明年。'),
  q('b2', 'read', '選出最適合的詞：Vấn đề không nằm ở giá cả ___ ở chất lượng dịch vụ.', '', ['mà', 'nhưng', 'còn'], 'không … mà … 是「不是……而是……」。'),
  q('c1', 'listen', '這段話的重點是？', 'Quả thật con số có tăng, song nếu loại trừ yếu tố mùa vụ thì mức tăng ấy không đáng kể.', ['扣除季節因素後，成長不明顯', '成長完全來自新策略', '數字其實下降'], 'song 後面才是主張：loại trừ yếu tố mùa vụ … không đáng kể。'),
  q('c1', 'read', '公告中最得體的句子是？', '', ['Đề nghị quý khách xuất trình giấy tờ tùy thân.', 'Bạn đưa giấy tờ ra nhé.', 'Quý khách phải cho xem giấy đi.'], '公文語域用 đề nghị quý khách 與 xuất trình。'),
  q('c2', 'listen', '說話者真正的意思是？', 'Anh ấy đúng giờ lắm, họp chín giờ thì mười giờ đã thấy có mặt rồi.', ['諷刺他遲到', '稱讚他準時', '說明會議改期'], '稱讚後接矛盾事實：九點的會十點才到。'),
  q('c2', 'read', '“Thôi, chuyện đó để gió cuốn đi.” 最接近哪個意思？', '', ['放下吧，別再計較', '風太大，改天再說', '請盡快處理那件事'], '「讓風捲走」是比喻：任它過去。'),
];
