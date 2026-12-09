// Each turn has an incoming line, a communicative goal, and one daily model.
export const SENTENCE_DIALOGUES = [
  { id: 'restaurant', title: '餐廳點餐', role: '店員', turns: [
    ['Dạ, anh chị dùng gì?', '您好，兩位要點什麼？', '點一碗粿條湯。', '125', 'tô hủ tiếu'],
    ['Anh chị có dặn gì thêm không?', '有沒有其他交代？', '請不要加蔥。', '127', 'đừng cho'],
    ['Anh chị dùng xong rồi ạ?', '兩位用完餐了嗎？', '請店員結帳。', '134', 'tính tiền'],
  ] },
  { id: 'cafe', title: '咖啡店', role: '店員', turns: [
    ['Dạ, em uống gì?', '您要喝什麼？', '點一杯冰奶咖啡。', '121', 'một ly'],
    ['Em uống đá như bình thường nha?', '冰量照一般的嗎？', '請店員做少冰。', '126', 'ít đá'],
    ['Em uống ở đây hay mang về?', '您要內用還是外帶？', '說你要外帶。', '132', 'mang về'],
  ] },
  { id: 'shop', title: '商店購物', role: '店員', turns: [
    ['Em muốn coi mẫu nào?', '您想看哪一款？', '詢問這件商品多少錢。', '141', 'bao nhiêu'],
    ['Dạ, một cái năm mươi ngàn.', '一個五萬越南盾。', '決定要買兩個。', '142', 'hai cái'],
    ['Em thanh toán sao ạ?', '您要怎麼付款？', '詢問能不能刷卡。', '145', 'bằng thẻ'],
  ] },
  { id: 'bus', title: '搭乘交通工具', role: '司機', turns: [
    ['Dạ, em muốn đi đâu?', '您好，您要去哪？', '問這班車有沒有到第一郡。', '163', 'có đi'],
    ['Có, xe đi ngang Bến Thành.', '有，這班車會經過濱城。', '問走這趟要花多久。', '165', 'mất bao lâu'],
    ['Sắp tới chỗ em cần xuống chưa?', '快到您要下車的地方了嗎？', '告知要在下一站下車。', '164', 'trạm sau'],
  ] },
  { id: 'hotel', title: '飯店入住', role: '櫃台', turns: [
    ['Dạ, em đặt phòng chưa?', '您好，您訂過房了嗎？', '說你已經訂房。', '182', 'đã … rồi'],
    ['Dạ, em đặt tên gì?', '請問訂房姓名是什麼？', '說訂房姓名是 Linh。', '187', 'tên đặt phòng'],
    ['Đây là thẻ phòng của em.', '這是您的房卡。', '詢問 Wi-Fi 密碼。', '190', 'mật khẩu'],
  ] },
  { id: 'friends', title: '朋友聊天', role: '朋友', turns: [
    ['Chào em, lâu rồi mới gặp!', '嗨，好久不見！', '回應好久不見。', '005', 'lâu quá'],
    ['Lúc rảnh em làm gì?', '你有空時做什麼？', '說你喜歡聽音樂。', '081', 'thích'],
    ['Bữa nào mình gặp nhau nữa nha?', '改天我們再碰面吧？', '提議一起喝咖啡。', '282', 'mình … nha'],
  ] },
  { id: 'business', title: '商務交流', role: '供應商', turns: [
    ['Khi nào bên em có báo giá?', '貴方什麼時候會有報價？', '說今天下午會寄報價。', '221', 'sẽ gửi'],
    ['Bên anh có thể giao vào tuần sau.', '我方下週可以交貨。', '請對方確認交貨日。', '222', 'xác nhận'],
    ['Dạ, anh sẽ kiểm tra và báo lại.', '我會查完再回覆。', '請對方提供付款資訊。', '236', 'thông tin thanh toán'],
  ] },
  { id: 'emergency', title: '緊急情況', role: '路人', turns: [
    ['Em bị sao vậy?', '您怎麼了？', '指出疼痛的位置。', '261', 'đau ở đây'],
    ['Em cần anh làm gì?', '需要我做什麼？', '請對方叫救護。', '262', 'gọi cấp cứu'],
    ['Anh đang gọi. Em nói chỗ mình đang đứng nha.', '我正在打電話。請說明我們現在站在哪裡。', '說自己在正門前。', '280', 'trước cổng chính'],
  ] },
].map(({ turns, ...scene }) => ({
  ...scene,
  turns: turns.map(([vi, zh, goal, dailyNumber, cue]) => ({ vi, zh, goal, dailyId: 'DAILY-' + dailyNumber, cue })),
}));

