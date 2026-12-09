// ID | daily model | reusable pattern | situation/register | authored extensions (vi~zh)
export const coreSource = `
001|001|Chào + 人／時段|一般熟人可以直接用 Chào，見客戶時依年齡或職稱選稱謂。|Chào em~你好（對晚輩）/ Chào cô~您好（對阿姨或老師）/ Chào chú~您好（對叔叔）/ Chào cả nhà~大家好／一家人好 / Chào mọi người~大家好
002|002|Cảm ơn + 對象 + 理由／程度|南部口語應答常先加 Dạ；給實際理由時可接 đã 加上對方做的事。|Cảm ơn em đã ghé~謝謝你過來 / Cảm ơn cô đã chỉ đường~謝謝您指路 / Cảm ơn anh đã nhắc~謝謝您提醒 / Cảm ơn mọi người đã tới~謝謝大家來 / Cảm ơn bạn đã giải thích~謝謝你解釋
003|021|本人 + tên là + 名字|對長輩用 em、con 等要看關係；平輩可用 mình，較正式或對陌生群體可用 tôi。|Tôi tên là Minh~我叫 Minh（較正式）/ Mình tên là Mai~我叫 Mai（同輩）/ Con tên là An~我叫 An（晚輩對長輩）/ Cháu tên là Vy~我叫 Vy（晚輩對長輩，可見於北部）/ Em tên là Hạnh~我叫 Hạnh
004|022|人 + ở + 地點／đâu|問目前位置可加 đang；打聽住處要看彼此熟悉程度，未必適合第一次見面。|Chị đang ở đâu~您現在在哪裡 / Em ở gần chợ~我住市場附近 / Anh ấy ở Đà Nẵng~他住峴港 / Em ở với gia đình~我和家人同住 / Chị ở khu nào~您住哪一區
005|041|詞／表達 + nghĩa là gì|可以直接指著字問；若想問使用場合，改用 dùng khi nào。|Chữ này nghĩa là gì~這個字是什麼意思 / Cụm này nghĩa là gì~這個詞組是什麼意思 / Chữ đó nghĩa là gì~那個字是什麼意思 / Tiếng lóng này nghĩa là gì~這個俚語是什麼意思 / Chữ này có nghĩa khác không~這個字有其他意思嗎
006|042|人 + 動作 + lại (+ giúp em) + được không|前面可加 Dạ，或加 câu đó 指明哪句。用於補聽、看或讀同一內容。|Chị đọc lại câu đó được không~您可以再讀一次那句嗎 / Anh nói lại tên đường được không~您能再說一次路名嗎 / Chị viết lại địa chỉ giúp em được không~能麻煩您再寫一次地址嗎 / Anh phát lại đoạn đó được không~您可以重播那一段嗎 / Chị giải thích lại chỗ đó được không~您能再解釋那個地方嗎
007|061|Đây／Đó + là + 名詞／gì|đây 指近處，đó 指較遠或剛提過的事；問人換成 ai。|Đó là gì~那是什麼 / Đây là ai~這位是誰 / Đây là bản đồ~這是地圖 / Đó là tên quán~那是店名 / Đây là quà cho chị~這是送給您的禮物
008|062|人 + không + 動詞／狀態|動作或狀態前加 không；要說「還沒」改用 chưa。|Em không hiểu câu đó~我不懂那句話 / Em không ăn cay~我不吃辣 / Em không nhớ tên~我不記得名字 / Em không mang tiền mặt~我沒帶現金 / Em không rảnh hôm đó~我那天沒空
009|081|人 + thích + 名詞／活動|對比兩件喜歡做的事可用 thích A hơn B。|Em thích đọc sách~我喜歡看書 / Em thích trồng cây~我喜歡種植物 / Em thích nhạc Việt~我喜歡越南音樂 / Mình thích đi dạo~我喜歡散步 / Em thích món chay~我喜歡素食
010|082|人 + biết + 技能|知道資訊可用 biết ＋名詞；會做的技能用 biết ＋動詞。|Em biết lái xe~我會開車 / Em biết đánh máy~我會打字 / Em biết chơi cờ~我會下棋 / Em biết nói tiếng Hoa~我會說中文 / Em biết đi xe đạp~我會騎腳踏車
011|101|Bây giờ + mấy giờ (+ rồi)|問時刻用 mấy giờ；幾分鐘用 mấy phút，幾號用 ngày mấy。|Bây giờ là mấy giờ~現在是幾點 / Bên chị bây giờ mấy giờ~您那邊現在幾點 / Gần mấy giờ rồi~快幾點了 / Mấy giờ rồi chị~現在幾點了（請教年長女性）/ Bên đó đã mười giờ chưa~那邊已經十點了嗎
012|102|人 + 日常活動 + lúc + 時點|時間也可放句首；mấy giờ 可放在時間位置詢問。|Em ăn trưa lúc mười hai giờ~我十二點吃午餐 / Em đi học lúc bảy giờ~我七點去上學 / Em ngủ lúc mười một giờ~我十一點睡 / Em tập thể dục lúc sáu giờ~我六點運動 / Chị về nhà lúc mấy giờ~您幾點回家
013|121|Cho em + 數量 + 餐點|跟店員點餐可用 em、tôi 或自己的合適稱謂；同類量詞 ly、tô、phần 依餐點切換。|Cho em một ly trà đá~請給我一杯冰茶 / Cho em một phần cơm gà~請給我一份雞肉飯 / Cho em hai cái bánh mì~請給我兩個越式三明治 / Cho em một tô bún bò~請給我一碗牛肉米線 / Cho em một ly nước mía~請給我一杯甘蔗汁
014|122|Quán mình + có + 品項 + không|用 quán mình 親切地稱店家；要問還有無庫存可換成 còn。|Quán mình có trà nóng không~貴店有熱茶嗎 / Quán mình có sữa đậu nành không~店裡有豆漿嗎 / Quán mình có cơm tấm không~貴店有碎米飯嗎 / Quán mình có ghế cho trẻ em không~店裡有兒童椅嗎 / Quán mình có nước suối không~店裡有瓶裝水嗎
015|141|物件 + bao nhiêu tiền|看得到東西時可用 cái này；比較兩樣物品宜指明品名和單位。|Áo này bao nhiêu tiền~這件衣服多少錢 / Vé một chiều bao nhiêu tiền~單程票多少錢 / Một ký xoài bao nhiêu tiền~一公斤芒果多少錢 / Đôi dép này bao nhiêu tiền~這雙拖鞋多少錢 / Tiền gửi xe bao nhiêu~停車費多少
016|142|Em + lấy + 數量 + 量詞／物件|lấy 在選購時表示「我要這個」。在量詞後加品名可避免歧義。|Em lấy ba cái~我要三個 / Em lấy một đôi vớ~我要一雙襪子 / Em lấy hai chai nước~我要兩瓶水 / Em lấy nửa ký cam~我要半公斤橘子 / Em lấy một hộp bánh~我要一盒點心
017|161|地點 + ở đâu (+ vậy)|đâu 留在地點位置；若問離這裡遠近，改問 có xa đây không。|Ga tàu ở đâu~火車站在哪裡 / Quầy vé ở đâu~售票櫃台在哪裡 / Cổng chính ở đâu~正門在哪裡 / Trạm metro ở đâu~捷運站在哪裡 / Bãi giữ xe ở đâu~停車處在哪裡
018|162|Đi tới + 目的地 + bằng cách nào|可換 thành đi đường nào 問路線；bằng gì 則問乘坐什麼。|Đi tới sân bay bằng cách nào~要怎麼去機場 / Đi tới trung tâm bằng cách nào~要怎麼去市中心 / Tới chợ thì đi đường nào~去市場走哪條路 / Đi tới ga bằng xe gì~搭什麼車去車站 / Từ đây tới công viên đi sao~從這裡怎麼去公園
019|181|人 + muốn + 動作／物件|不帶時間時靠語境定位；想做與必須做分別用 muốn 和 phải。|Em muốn nghỉ một chút~我想休息一下 / Em muốn đi tham quan~我想去觀光 / Em muốn hỏi giá phòng~我想問房價 / Em muốn ở thêm một đêm~我想多住一晚 / Em muốn đặt bàn trước~我想先訂位
020|182|人 + đã + 動作 + rồi|đã 與 rồi 可以並用，口語有時保留其中之一；還沒做可換成 chưa。|Em đã trả phòng rồi~我已經退房了 / Em đã nhận chìa khóa rồi~我已經拿到鑰匙了 / Em đã thanh toán rồi~我已經付款了 / Em đã đặt vé rồi~我已經訂票了 / Em đã gửi giấy tờ rồi~我已經送出文件了
021|201|人 + giúp + 對象 + 任務 + được không|也可把任務放在 giúp ＋受助者前；南部也常用 giùm。|Chị giúp em mang cái túi được không~您能幫我拿袋子嗎 / Anh giúp em kiểm tra địa chỉ được không~您能幫我確認地址嗎 / Chị giúp em đóng cửa được không~您能幫我關門嗎 / Anh giúp em gọi một chiếc taxi được không~您能幫我叫一輛計程車嗎 / Chị giúp em tìm chìa khóa được không~您能幫我找鑰匙嗎
022|202|人 + cần + 物件／動作|cần 是需要，語氣比 muốn 更切實。|Em cần một cái ghế~我需要一張椅子 / Em cần một tờ giấy~我需要一張紙 / Em cần nghỉ ngơi~我需要休息 / Em cần một cái bản đồ~我需要一張地圖 / Em cần hỏi lại~我需要再問一次
023|221|人 + sẽ + 動作 + 未來時間|sẽ 強調計畫或預期；已經清楚是未來時常可省略。|Em sẽ gửi mẫu sáng mai~我明早會寄樣品 / Em sẽ gọi lại chiều mai~我明天下午會回電 / Em sẽ xem hợp đồng tối nay~我今晚會看合約 / Bên em sẽ giao hàng thứ Hai~我們會在週一交貨 / Chị ấy sẽ trả lời ngày mai~她明天會回覆
024|222|人 + xác nhận + 事項 + giúp em|正式郵件可將 giúp em 換成 vui lòng ＋動詞。|Chị xác nhận số lượng giúp em~麻煩您確認數量 / Anh xác nhận địa chỉ giao hàng giúp em~請幫我確認送貨地址 / Chị xác nhận giờ họp giúp em~麻煩您確認會議時間 / Anh xác nhận mã đơn hàng giúp em~麻煩您確認訂單號碼 / Anh vui lòng xác nhận thông tin thanh toán~請您確認付款資訊
025|241|人 + thấy (+ hơi) + 感受|hơi 表有點；lắm 放形容詞後，加強程度。|Em thấy hơi lạnh~我覺得有點冷 / Em thấy hơi đói~我有點餓 / Em thấy khỏe hơn~我感覺好多了 / Em thấy hồi hộp~我覺得緊張 / Em thấy yên tâm rồi~我現在放心了
026|242|人 + nghĩ là + 意見 (+ nên…) |把建議包在 nghĩ là 裡，語氣較緩和；比較正式可用 theo tôi。|Em nghĩ là mình nên đi sớm~我覺得我們應該早點去 / Em nghĩ là mình nên gọi trước~我覺得我們應該先打電話 / Em nghĩ là mình nên kiểm tra lại~我覺得我們應該重新確認 / Em nghĩ là mình nên hỏi ý kiến cả nhóm~我覺得我們該問問大家的意見 / Em nghĩ là cách này dễ làm hơn~我覺得這種方式比較好操作
027|261|人 + (bị) đau + 部位／ở + 位置|可用 đau ＋部位或指著身體說 đau ở đây。描述持續時間可補 từ。|Em bị đau đầu~我頭痛 / Em bị đau họng~我喉嚨痛 / Em bị đau lưng~我背痛 / Em bị đau răng~我牙痛 / Em bị đau ở vai trái~我左肩疼
028|262|Gọi + 對象 + giúp tôi／giùm em|需要立刻協助時先把對象或動作說清楚，不必把稱謂說得很完整。|Gọi bác sĩ giúp em~幫我叫醫生 / Gọi bảo vệ giùm em~幫我叫警衛 / Gọi xe cứu thương giúp tôi~請幫我叫救護車 / Gọi bạn em giùm em~幫我打給我朋友 / Gọi người nhà giúp em~幫我打給家人
029|281|時間 + 人 + có rảnh + không|邀約前先問時間；正式約工作會議可問 có tiện … không。|Chiều nay chị có rảnh không~您今天下午有空嗎 / Sáng mai anh có rảnh không~您明早有空嗎 / Tối thứ Bảy chị có rảnh không~您週六晚上有空嗎 / Trưa mai chị có rảnh không~您明天中午有空嗎 / Thứ Hai mình gặp nhau có tiện không~星期一見對您方便嗎
030|282|Mình + 活動 + nha|這裡 mình 是「咱們」。nha 常見於南部口語；nhé 也通用，尤其常見於北部。|Mình ăn trưa chung nha~我們一起吃午餐吧 / Mình đi dạo nha~我們去散步吧 / Mình gặp nhau ở quán cũ nha~我們在原來那家店見吧 / Mình đi coi phim nha~我們去看電影吧 / Mình gọi thêm món nha~我們再加點一道菜吧
`.trim();

