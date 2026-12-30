// Original graded texts, stages P0–A2. Format is documented in docs/mastery.md.
export const foundationSource = String.raw`
# p0-tones|第一次打招呼|Lời chào đầu tiên|d
=* A: Chào anh. | 你好。（對年紀稍長的男性）
= B: Chào em. Em khỏe không? | 你好。妳好嗎？
=* A: Dạ, em khỏe. Còn anh? | 我很好。你呢？
= B: Anh cũng khỏe. Cảm ơn em. | 我也很好。謝謝妳。
=* A: Hẹn gặp lại anh. | 再見，下次見。
+ chào | 打招呼、你好 | 玄聲：低而緩降
+ khỏe | 健康、好 | 問聲：先降，北部會再微升
+ cảm ơn | 謝謝 | cảm 是問聲，ơn 是平聲
+ hẹn gặp lại | 下次見 | 三個字都是重聲：短、低、收緊
! 六個聲調就是六個不同的字
- 平聲 ma、玄聲 mà、銳聲 má、問聲 mả、跌聲 mã、重聲 mạ。符號標在母音上，少標一個就換了意思。
- 先練高低走向，再求速度。平聲要平而偏高，不要像華語句尾那樣往下掉。
- 越語用稱謂代替「你、我」：對哥哥輩叫 anh，自稱 em。
? 「Còn anh?」在這段對話裡的作用是什麼？ | 把同樣的問題反問對方 | 說自己還沒好 | 向對方道別 | còn 在這裡是「那……呢？」，把問題還給對方。
? 女生為什麼自稱 em？ | 對方年紀比她大一些 | 她的名字叫 Em | 對方是她的學生 | 稱謂看相對年齡。對方是 anh（哥哥輩），自己就是 em。
> 對著鏡子演完兩個角色，不看字。 | Chào… / khỏe không / còn… / cảm ơn / hẹn gặp lại
< 用鍵盤打出三句招呼：問好、反問、道別。Telex：s 銳聲、f 玄聲、r 問聲、x 跌聲、j 重聲。 | 8 | Chào chị. Em khỏe, còn chị? Hẹn gặp lại chị. | 姐姐好。我很好，妳呢？下次見。
~ 有打招呼 | chào
~ 有反問對方 | còn
~ 有道別 | hẹn gặp lại|tạm biệt|chào .* nhé
x Em là khỏe. | Em khỏe. | 形容詞直接當謂語，不加 là。
x Cam on anh. | Cảm ơn anh. | 沒有聲調符號就不是完整的越南文，cam 是「柳橙」。

# p0-vowels|名字與國籍|Tên và quê quán|f
=* Xin chào, tôi tên là Minh. | 你好，我叫小明。
=* Tôi là người Đài Loan. | 我是台灣人。
= Tôi ở Đài Bắc. | 我住在台北。
=* Tôi đang học tiếng Việt. | 我正在學越南語。
= Rất vui được gặp bạn. | 很高興認識你。
+ tên là | 名字叫 | tên 的 ê 嘴角拉開，舌位比 e 高
+ người Đài Loan | 台灣人 | 「人」在前、地名在後
+ đang học | 正在學 | đang 放動詞前表進行
+ rất vui | 很高興 | rất 放形容詞前
! 帶帽子的母音：ă â ê ô ơ ư đ
- Telex 打法：aa→â、aw→ă、ee→ê、oo→ô、ow→ơ、uw→ư、dd→đ。例如 người 打 nguwowif。
- ô 圓唇、ơ 不圓唇；u 圓唇、ư 嘴角拉開。用鏡子檢查嘴形最快。
- d 與 đ 是兩個字母：北部 d 近似 [z]，đ 才接近「ㄉ」的位置。
? 「台灣人」的正確語序是哪一個？ | người Đài Loan | Đài Loan người | là Đài Loan người | 越語的修飾語放在名詞後面。
? đang 告訴我們什麼？ | 學習這件事正在進行 | 已經學完 | 打算以後才學 | đang 放在動詞前，表示動作進行中。
> 用 20 秒自我介紹，錄音後檢查 ư、ơ、đ。 | tên là… / người… / ở… / đang học…
< 打出你的四句自我介紹：名字、國籍、住處、正在學什麼。 | 14 | Xin chào, tôi tên là An. Tôi là người Đài Loan. Tôi ở Cao Hùng. Tôi đang học tiếng Việt. | 你好，我叫小安。我是台灣人。我住高雄。我正在學越南語。
~ 說出名字 | tên (là|tôi)|tôi là
~ 國籍語序正確 | người đài loan|người \p{L}+
~ 用 đang 表示正在 | đang
x Tôi là Đài Loan người. | Tôi là người Đài Loan. | 中心語 người 在前，修飾語在後。
x Tôi tên Minh là. | Tôi tên là Minh. | là 放在名字前面。

# p0-numbers|留電話號碼|Số điện thoại|d
=* A: Số điện thoại của anh là gì? | 你的電話號碼是什麼？
= B: Không chín một hai, ba bốn năm, sáu bảy tám. | 是 0912-345-678。
=* A: Anh nói chậm lại được không? | 你可以說慢一點嗎？
= B: Được. Không chín một hai… | 可以。0912……
=* A: Em ghi rồi. Cảm ơn anh. | 我記下來了。謝謝你。
+ số điện thoại | 電話號碼 | số 銳聲往上
+ nói chậm lại | 說慢一點 | 聽不懂時最重要的一句
+ được không | 可以嗎 | 放句尾，把陳述變請求
+ ghi rồi | 記下來了 | rồi 表示已完成
! 0–10 與會變音的數字
- không 0、một 1、hai 2、ba 3、bốn 4、năm 5、sáu 6、bảy 7、tám 8、chín 9、mười 10。
- 十位數後會變：15 是 mười lăm，21 是 hai mươi mốt，20 的「十」讀平聲 mươi。
- một、tám 要閉得乾淨：t 舌尖抵住不送氣，m 雙唇閉起。
? 對方沒聽清楚時用了哪個策略？ | 請對方放慢速度 | 換一個話題 | 請對方寫下來 | nói chậm lại 就是「說慢一點」。
? 25 的說法是哪一個？ | hai mươi lăm | hai mười năm | hai năm mươi | 十位以上的「十」變 mươi，個位的 5 變 lăm。
> 一口氣念出自己的電話，再放慢念一次。 | số điện thoại của tôi là… / nói chậm lại / ghi rồi
< 寫出你的電話（用字母拼出數字）和一句請對方說慢一點的話。 | 14 | Số điện thoại của tôi là không chín hai tám, một ba năm, bảy sáu bốn. Bạn nói chậm lại được không? | 我的電話是 0928-135-764。你可以說慢一點嗎？
~ 有「電話號碼」 | số điện thoại
~ 至少用到一個拼寫數字 | không|một|hai|ba|bốn|năm|sáu|bảy|tám|chín
~ 有禮貌請求 | được không
x hai mươi một | hai mươi mốt | 21、31、41……的 1 讀 mốt。
x mười năm (15) | mười lăm | 15 的 5 讀 lăm。mười năm 會被聽成「十年」。

# p0-time|幾點與星期幾|Mấy giờ và thứ mấy|d
=* A: Xin lỗi, bây giờ mấy giờ rồi ạ? | 不好意思，現在幾點了？
= B: Bây giờ là tám giờ rưỡi sáng. | 現在是早上八點半。
=* A: Hôm nay là thứ mấy ạ? | 今天星期幾？
= B: Hôm nay là thứ tư. Ngày mai là thứ năm. | 今天是星期三。明天是星期四。
=* A: Chiều thứ sáu em có lớp tiếng Việt lúc hai giờ. | 星期五下午兩點我有越語課。
= B: Vậy anh hẹn em sáng thứ bảy nhé. | 那我們約星期六早上喔。
+ mấy giờ rồi | 幾點了 | giờ 的 ơ 不圓唇，玄聲低降
+ thứ tư | 星期三 | 越語星期「加一」：thứ hai 星期一、thứ tư 星期三
+ chiều thứ sáu | 星期五下午 | 時段在前、星期在後（由小到大）
+ hẹn em | 約妳 | 搭配時間點使用
! 越南語的星期與時間順序（由小到大）
- 星期一到星期六是 thứ hai 到 thứ bảy（數字比中文多 1），星期日是 chủ nhật。星期三常說 thứ tư，星期五說 thứ sáu。
- 越語時間永遠由「小」排到「大」：tám giờ rưỡi sáng（八點半→早上）、chiều thứ sáu（下午→星期五），和中文完全相反。
- 注意母音與聲調：thứ（ư 銳聲）、tư（ư 平聲）、giờ（ơ 玄聲）、bảy（問聲）、rưỡi（ươ 跌聲），一口氣練準最關鍵的五個音。
? 「thứ tư」是星期幾？ | 星期三 | 星期四 | 星期二 | 越語星期從 thứ hai（星期一）開始算，所以 thứ tư 是星期三。
? 他們最後約在什麼時候？ | 星期六早上 | 星期五下午 | 星期四早上 | sáng thứ bảy 是星期六早上。
? 哪一個時間詞順序最自然？ | sáng thứ bảy | thứ bảy sáng | bảy thứ sáng | 越語由小到大：先說時段（sáng），再說星期（thứ bảy）。
> 看手錶說出現在幾點、今天星期幾、明天星期幾，並約一個見面時間。 | bây giờ… giờ / hôm nay là thứ… / ngày mai là thứ… / hẹn… lúc…
< 寫出三句話：現在幾點、今天與明天星期幾，以及你這週有課或約見面的時間。 | 16 | Bây giờ là chín giờ sáng. Hôm nay là thứ ba, ngày mai là thứ tư. Tối thứ năm tôi học tiếng Việt lúc bảy giờ. | 現在是早上九點。今天星期二，明天星期三。星期四晚上七點我學越南語。
~ 有問或說幾點 | giờ
~ 有說到星期 | thứ (hai|ba|tư|năm|sáu|bảy)|chủ nhật
~ 有今天或明天 | hôm nay|ngày mai
x Hôm nay buổi sáng tôi đi học. | Sáng hôm nay tôi đi học. | 時間由小到大：先說 sáng（早上），再說 hôm nay（今天）。
x Thứ tư là ngày thứ tư trong tuần (星期四). | Thứ năm là thứ năm. | 越語星期四是 thứ năm；thứ tư 是星期三。

# p0-finals|點一杯飲料|Ở quán nước|d
= A: Dạ, anh uống gì ạ? | 請問您要喝什麼？
=* B: Cho anh một ly nước cam. | 給我一杯柳橙汁。
= A: Anh có uống lạnh không? | 您要喝冰的嗎？
=* B: Có, nhưng ít đá thôi. | 要，不過少冰就好。
=* B: Hết bao nhiêu tiền? | 總共多少錢？
= A: Dạ, ba mươi nghìn ạ. | 三萬盾。
+ cho anh một ly | 給我一杯 | 北部也說 một cốc
+ nước cam | 柳橙汁 | nước 液體，cam 柳橙
+ ít đá thôi | 少冰就好 | thôi 表示「就這樣」
+ bao nhiêu tiền | 多少錢 | 南部口語常說 nhiêu tiền
! 韻尾決定聽不聽得懂
- -p、-t、-c 只做出閉合動作，不放氣：hết 舌尖抵住就停。台語的入聲字（十、一、六）是很好的參照。
- -n 舌尖抵上齒齦，-ng 舌根靠軟顎：cam、can、cang 三個不同。
- ạ 放句尾，讓服務人員或晚輩的話更有禮貌。
? 客人對冰塊的要求是什麼？ | 要冰，但少一點 | 完全不要冰 | 冰塊多一點 | ít 是「少」，thôi 是「就好」。
? 飲料多少錢？ | 三萬盾 | 一萬三千盾 | 三千盾 | ba mươi 是 30，nghìn 是千，合起來 30,000。
> 扮演客人點兩種飲料，並問價錢。 | cho… một ly / ít đá / không đường / bao nhiêu tiền
< 寫下你平常點飲料會說的三句話：點什麼、冰量或甜度、問價錢。 | 12 | Cho tôi một ly cà phê sữa. Ít đường thôi ạ. Hết bao nhiêu tiền? | 給我一杯奶咖啡。少糖就好。總共多少錢？
~ 用 cho 開口點單 | cho (tôi|anh|chị|em|mình)
~ 說明冰量或甜度 | đá|đường
~ 有問價錢 | bao nhiêu
x Cho tôi cam nước một ly. | Cho tôi một ly nước cam. | 順序是數量＋單位＋名詞＋修飾語。
x Tôi muốn ít đá thôi nước cam. | Tôi muốn nước cam, ít đá thôi. | 先說飲料，再補充條件。

# a1-family|我的家人|Gia đình tôi|f
= Gia đình tôi có bốn người. | 我家有四個人。
=* Bố tôi là giáo viên, còn mẹ tôi là y tá. | 我爸爸是老師，媽媽是護理師。
= Tôi có một em gái. Em ấy tên là Lan. | 我有一個妹妹。她叫阿蘭。
=* Năm nay em ấy mười chín tuổi. | 她今年十九歲。
= Em ấy cao hơn tôi một chút. | 她比我高一點。
=* Cuối tuần, cả nhà thường ăn tối cùng nhau. | 週末全家通常一起吃晚餐。
= Tôi rất yêu gia đình của mình. | 我很愛我的家人。
+ em gái | 妹妹 | 弟弟是 em trai
+ cao hơn tôi | 比我高 | 形容詞＋hơn＋比較對象
+ cả nhà | 全家 | cả 表示整個
+ cùng nhau | 一起 | 放在動詞後
! 介紹人：là、có 與稱謂第三人稱
- là 接名詞（身分），có 表示「有」。形容詞不加 là。
- 第三人稱在稱謂後加 ấy：anh ấy、chị ấy、em ấy。南部口語常變成 ảnh、chỉ。
- 年齡直接說「數字＋tuổi」，不用 là。
? 誰比較高？ | 妹妹 | 說話的人 | 兩人一樣高 | Em ấy cao hơn tôi，主語 em ấy 是比較高的那一位。
? 這家人週末通常做什麼？ | 一起吃晚餐 | 去看奶奶 | 各自出門 | ăn tối cùng nhau 是一起吃晚餐。
? 媽媽的職業是什麼？ | 護理師 | 老師 | 學生 | mẹ tôi là y tá。
> 用一分鐘介紹兩位家人，各說職業、年齡和一個特點。 | gia đình tôi có… / là… / … tuổi / … hơn tôi / cuối tuần
< 介紹你的家人，至少五句，並用一次比較句。 | 30 | Gia đình tôi có năm người. Bố tôi là kỹ sư, mẹ tôi bán hoa. Tôi có hai anh trai. Anh cả ba mươi tuổi, cao hơn tôi nhiều. Buổi tối, cả nhà thường xem phim cùng nhau. | 我家有五個人。爸爸是工程師，媽媽賣花。我有兩個哥哥。大哥三十歲，比我高很多。晚上全家常一起看電影。
~ 說出家庭人數 | có \p{L}+ người
~ 有職業或身分（là） | là
~ 有年齡 | tuổi
~ 有比較句（hơn） | hơn
x Em gái tôi là mười chín tuổi. | Em gái tôi mười chín tuổi. | 年齡當謂語時不加 là。
x Em ấy hơn tôi cao. | Em ấy cao hơn tôi. | 先說形容詞，再接 hơn。

# a1-day|我的一天|Một ngày của tôi|m
=* Tôi thường dậy lúc sáu giờ rưỡi. | 我通常六點半起床。
= Tôi uống một ly cà phê rồi đi làm. | 我喝一杯咖啡，然後去上班。
=* Tôi đi làm bằng xe máy, mất khoảng hai mươi phút. | 我騎機車上班，大約花二十分鐘。
= Buổi trưa, tôi ăn cơm với đồng nghiệp. | 中午我和同事吃飯。
= Năm giờ chiều, tôi về nhà. | 下午五點我回家。
=* Trước khi ngủ, tôi học tiếng Việt nửa tiếng. | 睡覺前，我學半小時越南語。
= Tôi ngủ lúc mười một giờ. | 我十一點睡覺。
+ sáu giờ rưỡi | 六點半 | rưỡi 是「半」，放最後
+ bằng xe máy | 騎機車（方式） | bằng 引出交通工具或工具
+ mất khoảng | 大約花 | 後面接時間
+ trước khi ngủ | 睡覺前 | trước khi＋動詞
! 時間放在哪裡
- 時間點可放句首或句尾：Năm giờ chiều, tôi về nhà.／Tôi về nhà lúc năm giờ chiều.
- 時點用 giờ（幾點），時長用 tiếng（幾小時）：hai giờ 兩點，hai tiếng 兩小時。
- 連續動作用 rồi 串起來：uống cà phê rồi đi làm。
? 他怎麼上班？ | 騎機車 | 搭公車 | 走路 | bằng xe máy 說明交通方式。
? 他什麼時候學越南語？ | 睡覺前 | 起床後 | 午休時 | trước khi ngủ 是睡前。
? 「學兩小時」要用哪個詞？ | tiếng | giờ rưỡi | lúc | tiếng 算時長；giờ 主要說幾點。
> 用一分鐘說你昨晚到今早的作息，至少說三個時間。 | thường / lúc… giờ / rồi / bằng… / mất khoảng…
< 寫出你的一天，至少六句，包含三個時間點和一種交通方式。 | 40 | Tôi thường dậy lúc bảy giờ. Tôi ăn sáng rồi đi làm bằng tàu điện, mất khoảng nửa tiếng. Mười hai giờ, tôi ăn trưa với bạn. Sáu giờ chiều, tôi về nhà và nấu cơm. Buổi tối, tôi đọc sách một tiếng. Trước khi ngủ, tôi nghe nhạc. | 我通常七點起床。吃完早餐搭捷運上班，大約半小時。十二點和朋友吃午餐。傍晚六點回家煮飯。晚上看書一小時。睡前聽音樂。
~ 至少一個幾點 | giờ
~ 有交通方式（bằng） | bằng
~ 有時長 | tiếng|phút
~ 用 rồi 或 sau đó 串動作 | rồi|sau đó
x Tôi học tiếng Việt hai giờ rưỡi tiếng. | Tôi học tiếng Việt hai tiếng rưỡi. | 時長用 tiếng，rưỡi 放最後。
x Tôi với xe máy đi làm. | Tôi đi làm bằng xe máy. | 交通方式用 bằng，放在動詞後。

# a1-restaurant|在餐廳點餐與結帳|Gọi món và tính tiền|e
=* A: Em ơi, cho anh gọi món nhé. | 店員，請幫我點餐。
= B: Dạ, anh muốn dùng món gì ạ? | 您好，請問想點什麼菜？
=* A: Cho anh một tô phở bò tái và một dĩa gỏi cuốn. | 給我一碗半熟牛肉河粉和一盤生春捲。
= B: Anh có ăn hành và rau mùi không ạ? | 請問您吃蔥和香菜嗎？
= A: Phở không hành, ít cay thôi em nhé. | 河粉不要蔥，微辣就好喔。
= B: Dạ em nhớ rồi. Anh đợi khoảng năm phút ạ. | 好的我記住了。請您稍等約五分鐘。
=* A: Em ơi, tính tiền giúp anh. Ở đây có chuyển khoản được không? | 店員，麻煩結帳。這裡可以轉帳嗎？
= B: Dạ hết một trăm hai mươi nghìn. Quán em có mã QR chuyển khoản ạ. | 總共十二萬盾。我們店有 QR 轉帳碼。
+ gọi món | 點餐、點菜 | 進餐廳最先說的一句
+ không hành / ít cay | 不要蔥／微辣 | 客製口味放主體名詞後
+ tính tiền giúp anh | 麻煩幫我結帳 | 南部也常說 thanh toán
+ chuyển khoản | 銀行轉帳／QR 掃碼付款 | 越南餐廳與街邊攤極普及
+ tô phở / dĩa gỏi cuốn | 一碗河粉／一盤生春捲 | 北部多說 bát / đĩa，南部多說 tô / dĩa
! 點餐客製與付款必備語序
- 客製條件永遠接在餐點後面：phở bò không hành（不要蔥的牛肉河粉）、cơm rang ít dầu（少油炒飯）。
- 湯麵、粥、湯在越語用 ăn（吃）或 dùng（享用，較禮貌），不用 uống（喝）：ăn phở、ăn canh。
- 結帳時說 tính tiền giúp em / anh 比單喊 tiền 禮貌許多；越南掃 QR 轉帳（chuyển khoản）非常普遍，問一句 có chuyển khoản được không 很實用。
? 客人對河粉有什麼特別要求？ | 不要蔥、微辣 | 多加香菜、大辣 | 不要牛肉 | Phở không hành, ít cay thôi。
? 這一餐總共多少錢？ | 十二萬盾 | 二十萬盾 | 十萬兩千盾 | một trăm hai mươi nghìn 是 120,000 盾。
? 客人最後詢問哪種付款方式？ | 轉帳付款 | 刷信用卡 | 付美金 | có chuyển khoản được không 問能否轉帳。
> 扮演客人從叫服務生、點兩道菜、交代不要香菜或少辣，一路演到結帳。 | em ơi / cho… gọi món / không… / ít cay / tính tiền giúp / chuyển khoản
< 寫一段六句以上的點餐與結帳對話：點兩道菜、提一個口味要求、問能否轉帳並確認金額。 | 40 | – Em ơi, cho chị gọi món ạ. – Dạ, chị dùng gì ạ? – Cho chị một tô bún chả và một ly trà đá. Bún không cay và ít rau mùi nhé. – Dạ vâng, chị đợi một chút ạ. – Em ơi, tính tiền giúp chị. Chuyển khoản được không em? – Dạ hết tám mươi nghìn, chị quét mã ở đây ạ. | 「店員，我要點餐。」「請問點什麼？」「給我一份烤肉米線和一杯冰茶。米線不要辣、少香菜喔。」「好的請稍等。」「麻煩結帳，可以轉帳嗎？」「總共八萬，請掃這裡的碼。」
~ 有點餐動作 | gọi món|cho (anh|chị|em|tôi)
~ 有口味客製要求 | không hành|không cay|ít cay|rau mùi|ít đường|ít đá
~ 有結帳請求 | tính tiền|thanh toán
~ 有付款方式或金額 | chuyển khoản|tiền mặt|nghìn
x Em uống một tô phở bò. | Em ăn một tô phở bò. | 吃河粉、喝湯、喝粥在越語都用 ăn，不用 uống。
x Cho em không hành một tô phở. | Cho em một tô phở không hành. | 先說數量、單位與菜名，最後才補口味條件。

# a1-market|在市場買水果|Đi chợ mua trái cây|e
=* A: Cô ơi, xoài này bao nhiêu một ký? | 阿姨，這芒果一公斤多少？
= B: Bốn mươi nghìn con ạ. Xoài ngọt lắm! | 四萬喔。芒果很甜！
=* A: Đắt quá. Cô bớt cho con được không? | 好貴。可以算我便宜一點嗎？
= B: Con mua hai ký thì cô lấy bảy mươi nghìn. | 你買兩公斤的話，算你七萬。
=* A: Dạ, vậy con lấy hai ký. | 好，那我拿兩公斤。
= B: Con còn mua gì nữa không? | 還要買什麼嗎？
= A: Dạ thôi, con cảm ơn cô. | 不用了，謝謝阿姨。
+ cô ơi | 阿姨！（招呼） | 稱謂＋ơi 用來叫人
+ đắt quá | 太貴了 | 南部也說 mắc quá
+ bớt cho con | 算我便宜 | bớt 是減一些
+ vậy con lấy | 那我要…… | lấy 在購物時是「要、拿」
! 指示詞與程度詞的位置
- này、kia、đó 放名詞後面：xoài này（這芒果）。
- 程度詞位置不同：rất ngọt、ngọt lắm、ngọt quá。rất 在前，lắm 與 quá 在後，擇一使用。
- 對比父母年輕或同輩的女性攤主稱 cô，自稱 con 或 cháu，聽起來親切。
? 最後付了多少錢？ | 七萬盾 | 八萬盾 | 四萬盾 | 買兩公斤，攤主算 bảy mươi nghìn。
? 買一公斤原本多少？ | 四萬盾 | 三萬五千盾 | 七萬盾 | bốn mươi nghìn một ký。
? 「Dạ thôi」在這裡是什麼意思？ | 不用了 | 好，再給我一點 | 請等一下 | thôi 在這裡婉拒，前面加 dạ 較有禮貌。
> 演一次買水果：問價、殺價、決定數量、結束。 | … ơi / bao nhiêu một ký / bớt / lấy / thôi
< 寫一段六句以上的買賣對話，要問價、殺價並成交。 | 35 | – Cô ơi, cam này bao nhiêu một ký? – Ba mươi nghìn con ạ. – Cô bớt cho con được không? – Con mua ba ký thì cô lấy tám mươi nghìn. – Dạ, vậy con lấy ba ký. – Cảm ơn con nhé! | 「阿姨，這柳橙一公斤多少？」「三萬。」「可以便宜一點嗎？」「買三公斤算你八萬。」「好，那我拿三公斤。」「謝謝你喔！」
~ 有叫人（ơi） | ơi
~ 有問價 | bao nhiêu
~ 有殺價（bớt／giảm） | bớt|giảm
~ 有成交（lấy／mua） | lấy|mua
x Này xoài rất ngọt lắm. | Xoài này rất ngọt. | 指示詞在名詞後；rất 與 lắm 不同時用。
x Tôi muốn mua hai xoài ký. | Tôi muốn mua hai ký xoài. | 數量＋單位＋名詞。

# a1-directions|問路|Hỏi đường|d
=* A: Xin lỗi, chợ Bến Thành ở đâu ạ? | 不好意思，檳城市場在哪裡？
= B: Chị đi thẳng, đến ngã tư thì rẽ trái. | 妳直走，到十字路口左轉。
= A: Rẽ trái rồi đi bao xa nữa ạ? | 左轉後還要走多遠？
=* B: Khoảng hai trăm mét. Chợ ở bên phải. | 大約兩百公尺。市場在右手邊。
= A: Đi bộ mất bao lâu ạ? | 走路要多久？
= B: Chỉ mất năm phút thôi. | 只要五分鐘。
=* A: Vậy tôi đi thẳng, rẽ trái, chợ ở bên phải, đúng không? | 所以我直走、左轉，市場在右邊，對嗎？
= B: Đúng rồi. | 沒錯。
+ đi thẳng | 直走 | 
+ rẽ trái | 左轉 | 南部多說 quẹo trái
+ bao xa / bao lâu | 多遠／多久 | bao＋形容詞，問程度
+ đúng không | 對嗎 | 用來確認自己聽懂
! 重述確認，是真實對話的安全網
- 聽完重要資訊就用自己的話重述，再加 đúng không。這比一直說「懂了」可靠。
- ở đâu 問位置，đi đâu 問去向，不要混用。
- đến … thì … 把「到了那裡就……」連成一句。
? 市場在哪一邊？ | 左轉後的右手邊 | 直走的左手邊 | 十字路口正中央 | 先 rẽ trái，再看 bên phải。
? 問路的人用什麼方法確認？ | 重述整條路線 | 請對方帶路 | 看手機地圖 | 她把三個步驟再說一次並問 đúng không。
? 走路要多久？ | 五分鐘 | 十五分鐘 | 二十分鐘 | chỉ mất năm phút thôi。
> 說明從你家到最近超商的路線，再替對方重述確認。 | đi thẳng / đến… thì / rẽ… / bên… / mất… phút
< 傳訊息告訴朋友怎麼從車站走到你家，至少五句。 | 35 | Từ ga, bạn đi thẳng khoảng ba trăm mét. Đến ngã tư thì rẽ phải. Bạn đi qua một hiệu thuốc, rồi rẽ trái. Nhà mình ở bên trái, số mười hai. Đi bộ chỉ mất bảy phút thôi. | 從車站直走約三百公尺。到十字路口右轉。經過一間藥局後左轉。我家在左邊，12 號。走路只要七分鐘。
~ 有直走或轉彎 | thẳng|rẽ|quẹo
~ 有左或右 | trái|phải
~ 有距離或時間 | mét|phút
~ 用 đến… thì 或 rồi 連接 | thì|rồi
x Bạn đi ở đâu? (你去哪裡) | Bạn đi đâu? | 問去向用 đi đâu；ở đâu 問位置。
x Chợ là ở bên phải. | Chợ ở bên phải. | 說位置時 ở 本身就是謂語，不加 là。

# a2-weekend|說說上週末|Cuối tuần vừa rồi|f
= Cuối tuần vừa rồi, tôi đã đi Vũng Tàu với hai người bạn. | 上週末我和兩個朋友去了頭頓。
=* Chúng tôi định đi từ sáng sớm, nhưng trời mưa to nên phải đợi. | 我們本來打算一大早出發，但下大雨，只好等。
= Đến mười giờ thì trời tạnh. | 到十點雨停了。
= Khi đến nơi, chúng tôi đói bụng nên đi ăn hải sản trước. | 到了以後肚子餓，所以先去吃海鮮。
=* Tôi chưa bao giờ ăn ốc ngon như vậy. | 我從來沒吃過這麼好吃的螺。
= Buổi chiều, chúng tôi tắm biển rồi chụp rất nhiều ảnh. | 下午我們去海邊玩水，拍了很多照片。
= Tối hôm đó, ai cũng mệt nhưng rất vui. | 那天晚上每個人都累了，但很開心。
=* Lần sau, tôi muốn ở lại thêm một ngày. | 下次我想多待一天。
+ định đi | 打算去 | định 常暗示計畫後來有變
+ trời tạnh | 雨停了 | 固定搭配，不說 mưa dừng
+ chưa bao giờ | 從來沒有 | 放動詞前
+ ai cũng | 每個人都 | 疑問詞＋cũng 表「全部」
! 說故事的骨架：先後、原因、轉折
- 開頭給時間，後面不必每句都加 đã。時間清楚時越語常省略。
- nên 接結果，nhưng 接轉折，khi 引出「……的時候」。
- 結尾加一句感受或下次的打算，故事才完整。
? 他們為什麼沒有一大早出發？ | 因為下大雨 | 因為朋友遲到 | 因為沒有車 | trời mưa to nên phải đợi。
? 「định」透露了什麼？ | 原本的計畫有改變 | 事情已經完成 | 這是命令 | định đi 接 nhưng，表示原定計畫沒照走。
? 敘事者下次想怎麼做？ | 多住一天 | 換一個地方 | 自己一個人去 | ở lại thêm một ngày 是多待一天。
> 用 90 秒說一次旅行，包含一件意外。 | cuối tuần… / định… nhưng / nên / khi đến nơi / lần sau
< 寫你上週末做的事，至少八句，要有一個原定計畫改變的情節。 | 60 | Thứ bảy vừa rồi, tôi định đi leo núi với bạn. Nhưng sáng hôm đó bạn tôi bị ốm nên chúng tôi không đi nữa. Tôi mua cháo mang đến nhà bạn. Chúng tôi vừa ăn vừa xem phim. Buổi chiều, bạn tôi đỡ hơn nhiều. Tôi về nhà lúc năm giờ. Hôm đó tôi không leo núi nhưng vẫn rất vui. Tuần sau, chúng tôi sẽ đi lại. | 上週六我本來要和朋友爬山。但那天早上朋友生病，所以沒去成。我買粥帶去他家。我們邊吃邊看電影。下午他好多了。我五點回家。那天沒爬山，還是很開心。下週我們會再去。
~ 有過去時間 | vừa rồi|hôm|tuần trước|qua
~ 有 định 說原定計畫 | định
~ 有轉折 nhưng | nhưng
~ 有因果 nên／vì | nên|vì
x Tôi không bao giờ đã ăn ốc. | Tôi chưa bao giờ ăn ốc. | 「到目前為止沒有過」用 chưa bao giờ，不加 đã。
x Tôi có đi Vũng Tàu rồi chưa? | Bạn đã đi Vũng Tàu chưa? | 問對方是否做過，用 đã … chưa。

# a2-clinic|去看醫生|Đi khám bệnh|d
= B: Chị bị làm sao? | 妳怎麼了？
=* A: Dạ, tôi bị ho và đau họng ba ngày rồi. | 我咳嗽、喉嚨痛三天了。
= B: Chị có bị sốt không? | 有發燒嗎？
= A: Tối qua tôi hơi sốt, nhưng sáng nay hết rồi. | 昨晚有點發燒，今早退了。
= B: Chị có dị ứng với thuốc nào không? | 妳對什麼藥過敏嗎？
=* A: Có, tôi bị dị ứng với penicillin. | 有，我對盤尼西林過敏。
=* B: Tôi kê thuốc khác. Chị uống sau khi ăn, ngày hai lần. | 我開別的藥。飯後吃，一天兩次。
= A: Nếu ba ngày nữa không đỡ thì sao ạ? | 如果三天後沒好轉怎麼辦？
= B: Thì chị quay lại đây khám nhé. | 那就回來複診。
+ bị ho / bị sốt | 咳嗽／發燒 | bị 引出不好的遭遇
+ dị ứng với | 對……過敏 | với 不可省略成「給」
+ kê thuốc | 開藥 | 
+ không đỡ | 沒有好轉 | đỡ 是減輕，khỏi 才是痊癒
! bị 與 được：越語會標出好壞
- bị 用在不利的事（bị ốm、bị mất），được 用在有利的事（được khen、được nghỉ）。
- 說病程：症狀＋時間＋rồi，如 đau họng ba ngày rồi。
- nếu … thì … 說條件。醫囑常見 trước khi ăn（飯前）、sau khi ăn（飯後）。
? 病人現在還發燒嗎？ | 今早已經退了 | 還在燒 | 從來沒燒過 | sáng nay hết rồi 是今早就沒了。
? 藥要怎麼吃？ | 飯後，一天兩次 | 飯前，一天三次 | 睡前一次 | sau khi ăn, ngày hai lần。
? 什麼情況要回診？ | 三天後沒好轉 | 吃完藥一小時 | 不再咳嗽時 | nếu ba ngày nữa không đỡ。
> 扮演病人，說清楚症狀、多久、過敏，再重述醫囑。 | bị… / … ngày rồi / dị ứng với / sau khi ăn / nếu… thì
< 傳訊息給主管請病假：說症狀、多久、看了醫生、何時回來上班。 | 45 | Chào chị, hôm nay em xin nghỉ một ngày ạ. Em bị sốt và đau đầu từ tối qua. Sáng nay em đã đi khám, bác sĩ nói em phải nghỉ ngơi. Nếu đỡ thì ngày mai em sẽ đi làm lại. Em đã gửi báo cáo cho anh Nam rồi ạ. Em cảm ơn chị. | 主管您好，今天想請一天假。我從昨晚開始發燒頭痛。今早看過醫生，醫生說要休息。好轉的話明天就回去上班。報告已經寄給阿南。謝謝您。
~ 用 bị 說症狀 | bị
~ 有持續時間 | từ|rồi|ngày
~ 有請假 | nghỉ
~ 有條件或預計（nếu／sẽ） | nếu|sẽ
x Tôi được ốm. | Tôi bị ốm. | 不利的遭遇用 bị。
x Tôi dị ứng cho tôm. | Tôi bị dị ứng với tôm. | 過敏對象用 với 引出。

# a2-delivery|叫車與接外送電話|Gọi xe và nhận hàng|d
= B: Alo, anh là tài xế giao hàng. Chị có ở nhà không ạ? | 喂，我是外送員。小姐您在家嗎？
=* A: Dạ có ạ. Anh đang ở đâu rồi? | 在喔。您現在到哪裡了？
= B: Anh đang đứng trước cổng tòa nhà B, gần tiệm thuốc tây. | 我正站在 B 棟大門前，靠近西藥房。
=* A: Em đang bận họp khoảng năm phút. Anh gửi ở quầy lễ tân giúp em được không? | 我正在開會大概五分鐘。您可以幫我放在一樓櫃檯嗎？
= B: Được chị. Đơn này thanh toán tiền mặt hay chuyển khoản rồi ạ? | 可以。這筆訂單是付現金還是已經轉帳了？
=* A: Em đã chuyển khoản qua ứng dụng rồi anh nhé. | 我已經透過 App 轉帳了喔。
= B: Để anh chụp ảnh rồi gửi tin nhắn cho chị xác nhận. | 我拍張照再傳訊息給您確認。
= A: Dạ, em cảm ơn anh nhiều ạ. | 好的，非常謝謝您。
+ tài xế giao hàng | 外送員／送貨司機 | 口語也常直接說 shipper
+ trước cổng | 在大門前面 | 告訴司機位置的高頻地標詞
+ gửi ở quầy lễ tân | 寄放在櫃檯 | gửi＋地點＋giúp em
+ tiền mặt hay chuyển khoản | 付現金還是轉帳 | 接外送或叫車最常被問的問題
+ chụp ảnh xác nhận | 拍照確認 | 確保無接觸取件不出錯
! 聽懂沒有畫面的越南電話：抓地點、動作與付款
- 接電話先說 Alo，確認聽清楚再立刻給具體地標（trước cổng、đối diện、bên cạnh、gần tiệm thuốc）。
- 無法立刻下樓時，先說原因＋預估時間，再給替代交接方式（gửi ở quầy lễ tân giúp em / đợi em hai phút）。
- 句中 đang 表示進行中，rồi 表示已完成：Em đã chuyển khoản rồi（已經轉帳了）讓外送員立刻安心放貨。
? 外送員現在站在哪裡？ | B 棟大門前、西藥房附近 | 一樓櫃檯裡面 | 轉角咖啡店旁邊 | đứng trước cổng tòa nhà B, gần tiệm thuốc tây。
? 收件人為什麼請對方把東西放櫃檯？ | 正在開會，約需五分鐘 | 人不在這個城市 | 找不到門禁卡 | Em đang bận họp khoảng năm phút。
? 這筆外送的付款狀態是？ | 已經在 App 上轉帳完成 | 下樓後付現金 | 請櫃檯代墊 | Em đã chuyển khoản qua ứng dụng rồi。
> 扮演正在忙碌的收件人，接一通外送電話：問位置、請對方放管理室、確認已付款並請對方拍照。 | alo / đang ở đâu / bận… / gửi ở… giúp em / đã chuyển khoản rồi / chụp ảnh
< 傳訊息給叫車司機或外送員：說明你的精準地標、衣服或建築特徵、請對方等兩分鐘，並確認付款方式。 | 50 | Chào anh, em đang đứng trước cổng số hai, bên cạnh quán cà phê góc đường. Em mặc áo sơ mi trắng. Anh chạy thẳng qua ngã tư rồi dừng ở bên phải giúp em nhé. Nếu anh tới trước thì đợi em hai phút, em xuống ngay. Chuyến này em thanh toán bằng thẻ trên ứng dụng rồi ạ. Cảm ơn anh nhiều! | 司機您好，我正站在 2 號門前、轉角咖啡店旁邊，穿白色襯衫。請直走過十字路口後停在右邊。若您先到請等我兩分鐘，我馬上就下來。這趟我已經在 App 上刷卡付款了。非常感謝您！
~ 說明精準位置或地標 | trước|bên cạnh|đối diện|gần|góc
~ 請求協助（giúp） | giúp
~ 說明等候時間或馬上到 | đợi|phút|ngay
~ 說明付款狀態 | chuyển khoản|tiền mặt|thẻ|ứng dụng
x Anh là ở đâu đang? | Anh đang ở đâu? | đang 放動詞 ở 前面，不加 là。
x Anh gửi giúp em ở quầy lễ tân tiền mặt rồi. | Anh gửi ở quầy lễ tân giúp em, em thanh toán rồi. | 先講清動作與地點，付款狀態獨立成句才不會混淆。

# a2-rent|租房子|Thuê nhà|d
=* A: Chào anh, em thấy anh đăng tin cho thuê phòng. Phòng còn trống không ạ? | 你好，我看到你刊登出租房間。還空著嗎？
= B: Còn em. Phòng hai mươi lăm mét vuông, có ban công. | 還有。房間 25 平方公尺，有陽台。
= A: Tiền thuê một tháng là bao nhiêu ạ? | 一個月租金多少？
=* B: Năm triệu, chưa bao gồm điện nước. | 五百萬，不含水電。
= A: Em có phải đặt cọc không? | 要付押金嗎？
= B: Có, đặt cọc một tháng, hợp đồng ít nhất sáu tháng. | 要，押一個月，合約至少六個月。
= A: Khu này buổi tối có ồn không anh? | 這一帶晚上吵嗎？
= B: Hơi ồn đến khoảng chín giờ, sau đó yên tĩnh. | 大概到九點有點吵，之後很安靜。
=* A: Chiều mai em qua xem phòng được không? | 明天下午我可以過去看房嗎？
+ còn trống | 還空著 | còn 表示「仍然有」
+ chưa bao gồm | 尚未包含 | 談價錢一定要問這個
+ đặt cọc | 付押金、付訂金 | 
+ ít nhất | 至少 | 相對是 nhiều nhất
! 把條件問完整
- 問有無義務：có phải … không（需不需要……）。
- chưa 不只是「還沒」，在費用裡是「不含」：chưa bao gồm điện nước。
- cho thuê 是出租，thuê 是承租。看廣告時方向不要弄反。
? 五百萬包含水電嗎？ | 不包含 | 包含 | 只包含水費 | chưa bao gồm điện nước。
? 合約最短多久？ | 六個月 | 一個月 | 一年 | hợp đồng ít nhất sáu tháng。
? 房東對噪音的說法是什麼？ | 九點前有點吵 | 整晚都吵 | 完全不吵 | hơi ồn đến khoảng chín giờ。
> 打電話問一間房，至少問五個條件，最後約看房。 | còn trống / tiền thuê / bao gồm / đặt cọc / qua xem phòng
< 寫訊息給房東詢問房子：面積或設備、租金、水電、押金、看房時間。 | 50 | Chào chị, em thấy tin chị cho thuê phòng ở quận Ba. Phòng còn trống không ạ? Tiền thuê đã bao gồm điện nước chưa chị? Em có phải đặt cọc không, và hợp đồng ít nhất mấy tháng ạ? Phòng có máy lạnh và máy giặt không? Nếu tiện, sáng thứ bảy em qua xem phòng được không ạ? Em cảm ơn chị. | 您好，我看到您在第三郡出租房間。還空著嗎？租金包含水電了嗎？需要押金嗎？合約至少幾個月？有冷氣和洗衣機嗎？方便的話，週六早上可以過去看房嗎？謝謝您。
~ 問是否還空著 | còn
~ 問水電是否包含 | bao gồm
~ 問押金或合約 | cọc|hợp đồng
~ 約看房 | xem phòng|xem nhà
x Tôi muốn cho thuê một phòng để ở. | Tôi muốn thuê một phòng để ở. | 自己要租用 thuê；cho thuê 是租給別人。
x Tiền thuê bao nhiêu là một tháng? | Tiền thuê một tháng là bao nhiêu? | 疑問詞放在答案會出現的位置。

# a2-reschedule|改約時間|Dời lịch hẹn|f
= Chị Hà ơi, em là Vy đây ạ. | 荷姐，我是小薇。
=* Chiều nay em có việc đột xuất nên không đến gặp chị được. | 今天下午我臨時有事，沒辦法去見您。
= Em xin lỗi vì báo hơi muộn. | 抱歉這麼晚才通知。
=* Mình dời sang sáng thứ năm được không chị? | 我們改到星期四早上可以嗎？
= Nếu chị bận thì thứ sáu em cũng rảnh cả ngày. | 如果您忙，星期五我也整天有空。
= Tài liệu em đã gửi qua email rồi ạ. | 資料我已經用 email 寄了。
= Chị xem trước giúp em, có gì cần sửa thì chị nhắn em nhé. | 麻煩您先看，有要改的再傳訊息給我。
=* Em cảm ơn chị nhiều ạ. | 非常謝謝您。
+ việc đột xuất | 臨時有事 | 說明理由又不必講細節
+ dời sang | 改到 | 也可說 chuyển sang
+ rảnh cả ngày | 整天有空 | rảnh 的反面是 bận
+ xem trước giúp em | 麻煩先幫我看 | giúp em 讓請求更客氣
! 婉轉請求的四個零件
- 理由＋道歉＋替代方案＋感謝。先給替代方案，對方才好回答。
- 結果補語 được 放句尾：không đến gặp chị được（沒辦法去見您）。
- ạ 表尊敬，nhé 表親切提醒。對長輩或主管以 ạ 為主。
? Vy 為什麼傳這則訊息？ | 想改約見面時間 | 要取消整個合作 | 催對方寄資料 | dời sang sáng thứ năm。
? 她提供了幾個替代時間？ | 兩個 | 一個 | 沒有 | 星期四早上，以及星期五整天。
? 資料現在的狀態是？ | 已經寄出 | 還在修改 | 準備當面給 | đã gửi qua email rồi。
> 錄一段 40 秒語音留言，改約朋友並給兩個時間。 | có việc đột xuất / xin lỗi vì / dời sang / nếu bận thì / cảm ơn
< 寫訊息給老師改上課時間：理由、道歉、兩個替代時間、感謝。 | 45 | Cô Mai ơi, em là Tuấn đây ạ. Tối nay em phải tăng ca nên không học được. Em xin lỗi cô vì báo muộn. Mình dời sang tối thứ tư được không cô? Nếu cô bận thì chiều chủ nhật em cũng rảnh ạ. Bài tập em đã làm xong rồi. Em cảm ơn cô ạ. | 梅老師，我是阿俊。今晚要加班，沒辦法上課。抱歉這麼晚說。可以改到星期三晚上嗎？您忙的話，星期天下午我也有空。作業已經寫完了。謝謝老師。
~ 有理由（nên／vì） | nên|vì
~ 有道歉 | xin lỗi
~ 有提出改期 | dời|chuyển|đổi
~ 有第二個選項 | nếu|hoặc|cũng rảnh
~ 有感謝 | cảm ơn
x Tôi không được đến gặp chị vì tôi bận. (我沒空去) | Tôi không đến gặp chị được vì tôi bận. | không được＋動詞是「不准」；能力或條件不允許用動詞＋được。
x Em xin lỗi báo muộn vì. | Em xin lỗi vì báo muộn. | vì 放在原因前面。
`;
