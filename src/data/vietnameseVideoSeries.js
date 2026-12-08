export const LIFE_PLAYLIST_ID = 'PLMq2Yn1_aMe8';
export const LIFE_PLAYLIST_URL = `https://www.youtube.com/playlist?list=${LIFE_PLAYLIST_ID}`;

// Public playlist metadata, ordered for study by episode number.
export const LIFE_EPISODES = [
  [1, 'iOuht4uJXwM', 702, '接機初見面：打招呼與自我介紹', 'travel', '跟對方打招呼，再說出你從哪裡來。', 'intro'],
  [2, '9qZ1CnckLTg', 682, '機場換錢與買 SIM 卡', 'travel', '詢問一張 SIM 卡的價格和可使用的天數。', 'market'],
  [3, 'wGlTGY--q7g', 710, '搭車去飯店：叫車與指路', 'travel', '告訴司機目的地，再確認在哪裡下車。', 'ride'],
  [4, 'PU-xi4pAC98', 704, '飯店入住與客房問題', 'travel', '跟櫃檯說你已經訂房，並報出訂房人姓名。', 'hotel'],
  [5, '84Yr79B7Yj8', 675, '河粉店吃早餐', 'daily', '用一句話點一碗河粉，再補充一個口味需求。', 'coffee'],
  [6, 'tCU8udfpo1M', 661, '咖啡館點咖啡：甜度、冰塊與外帶', 'daily', '點一杯飲料，再請店員把冰量改成少冰。', 'coffee'],
  [7, 'FhS_ftBorJI', 730, '傳統市場買水果與殺價', 'daily', '詢問每公斤多少錢，再說明你要買半公斤。', 'market'],
  [8, 'zVWk5DHZKGA', 645, '便利商店與付款方式', 'daily', '結帳前詢問能否刷卡。', null],
  [9, 'OtT-7iYhS4E', 658, '交朋友聊天：年紀、家庭與興趣', 'daily', '介紹自己，再問對方平常喜歡做什麼。', 'intro'],
  [10, 'fbK3Bgs7MXw', 686, '打電話訂位：日期、時間與人數', 'daily', '說清楚訂位日期、時間和人數，再重述一次。', 'meeting'],
  [11, 'FhxrBbH1O8E', 662, '餐廳點菜與結帳', 'daily', '點一道菜，並在用餐後請店員結帳。', 'coffee'],
  [12, '-GNvHWj52KM', 693, '到越南朋友家作客', 'daily', '向主人打招呼、道謝，再約下次見面。', 'invite'],
  [13, 'qC9aaeA_RYQ', 725, '下班喝一杯：越南的乾杯文化', 'daily', '邀請同事下班聚一下。若對方有事，試著改約一天。', 'invite'],
  [14, 'QCVgQkK-GOM', 680, '身體不舒服：藥局買藥', 'travel', '練習向藥師描述哪裡不舒服，請對方放慢說明。', 'clarify'],
  [15, 'T5XV3cHa-Ds', 715, '買火車票去中部旅行', 'travel', '說明目的地與出發日期，再確認班次。', 'directions'],
  [16, 'vM13ICX-GTY', 697, '會安訂做衣服：顏色、尺寸與修改', 'travel', '說出想要的顏色和尺寸，問什麼時候可以取件。', null],
  [17, 'irKibjgJzqM', 697, '錢包不見了：緊急求助', 'travel', '告訴對方遺失了什麼，並交代最後看到的地點。', 'clarify'],
  [18, 'Lo-YSBKRymM', 776, '商務拜會：初次見面與交換名片', 'work', '介紹自己和公司，再說明來訪目的。', 'intro'],
  [19, 'Qz5m7yA4V-k', 757, '開會談生意：報價與交期', 'work', '用一句話確認報價單的交付期限。', 'deadline'],
  [20, '8ZB5uJxDCUc', 737, '送別宴：感謝、祝福與保持聯絡', 'daily', '向對方道謝，並提議日後保持聯絡。', null],
].map(([number, videoId, seconds, title, topic, task, scene]) => ({ number, videoId, seconds, title, topic, task, scene }));

export const SCENE_EPISODES = {
  coffee: 6, market: 7, intro: 9, invite: 13,
  directions: 3, ride: 3, hotel: 4, clarify: 17,
  meeting: 19, deadline: 19, progress: 19, fallback: 19,
};

export function getLifeEpisode(number) {
  return LIFE_EPISODES.find(episode => String(episode.number) === String(number));
}

export function lifeEpisodeUrl(videoId) {
  return `https://www.youtube.com/watch?${new URLSearchParams({ v: videoId, list: LIFE_PLAYLIST_ID })}`;
}
