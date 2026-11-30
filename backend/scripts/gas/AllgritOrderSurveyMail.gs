// =====================================================================
// ALLGRIT（注文事業）の「ご来店前の事前アンケート」のメール → 反響一覧の反響内容（inquiry_customer.remarks）に足す（v2.2.318）
//
// ⚠️ 取り込むメール: 件名「【ALL GRIT】ご来店前の事前アンケートに新規のお問合せをいただきました。」（差出人 contact@auka.jp）
//   ⚠️ メーリングリストを通ると差出人や件名の頭が変わることがあるので、件名だけで探し、1通ずつ件名を確かめる。
// ⚠️ トリガー: AllgritOrderSurveyMail を 5分おき。⚠️ 毎回 newer_than:1d（直近1日）を読む。
//   ⚠️ ALLGRIT の反響の取り込みは30分おきなので、アンケートが先に届くことがある。そのとき ② は何もしない（status: not_found）。
//     次の実行で読み直すので、反響が入ったあとに足される（1日を過ぎたメールは読まない）。
// ⚠️ 送り先: ② https://api.khg-marketing.info/api/gateway （request: allgrit_order_survey）
//   ⚠️ ① に予備は無い（② が直れば、次の実行で直近1日分を送り直す）。
//   ⚠️ 同じメールは ② が二度足さない（status: exists）。何度送っても二重にならない。
// ⚠️⚠️ スクリプト プロパティ MEMBER_ENTRY_KEY（合い言葉）が要る。⚠️ 会員登録の GAS と同じ値。⚠️ ここに直書きしない。
// =====================================================================

const ALLGRIT_SURVEY_URL = 'https://api.khg-marketing.info/api/gateway';
const ALLGRIT_SURVEY_SUBJECT = '【ALL GRIT】ご来店前の事前アンケートに新規のお問合せをいただきました';
const ALLGRIT_SURVEY_QUERY = 'subject:"ご来店前の事前アンケートに新規のお問合せをいただきました" newer_than:1d';
/** この行より下が「質問: 回答」 */
const ALLGRIT_SURVEY_START = 'お問合せ内容';

/**
 * 1通のメールから送る内容を作る。⚠️ 送らないメールは { skip: 理由 }
 * ⚠️ 質問と回答は半角のコロン（「年齢: 35」）。⚠️ 最初のコロンで分ける（回答の中のコロンは残す）。
 * ⚠️ コロンの無い行は、前の回答の続き（空白でつなぐ）。
 * ⚠️ 回答が空の質問も送る（「その他」の記入欄が、どの質問の続きかを ② が知るため。空の回答は ② が入れない）。
 */
function allgritSurveyBuildPayload(subject, body, date) {
  const s = String(subject || '');
  if (s.indexOf(ALLGRIT_SURVEY_SUBJECT) === -1) return { skip: '件名が違う' };
  if (/^\s*(re|fw|fwd)\s*[:：]/i.test(s)) return { skip: '返信・転送' };

  const text = String(body || '').replace(/\r\n?/g, '\n');
  const url = /\/customers\/(\d+)/.exec(text);
  const lines = text.split('\n');
  const start = lines.findIndex(function (line) { return line.trim().indexOf(ALLGRIT_SURVEY_START) === 0; });
  if (start === -1) return { skip: '「お問合せ内容」が無い' };

  const answers = [];
  lines.slice(start + 1).forEach(function (line) {
    const trimmed = line.trim();
    if (trimmed === '') return;
    const m = /^(.+?)[:：]\s*(.*)$/.exec(trimmed);
    if (m) {
      answers.push({ label: m[1].trim(), value: m[2].trim() });
    } else if (answers.length > 0) {
      const last = answers[answers.length - 1];
      last.value = last.value === '' ? trimmed : last.value + ' ' + trimmed;
    }
  });
  const find = function (label) {
    const hit = answers.find(function (a) { return a.label === label; });
    return hit ? hit.value : '';
  };
  if (answers.length === 0) return { skip: '質問が読めない' };

  return {
    request: 'allgrit_order_survey',
    customer_no: url ? url[1] : '',
    sei: find('姓'),
    mei: find('名'),
    phone: find('電話番号'),
    answers: answers,
    received_at: Utilities.formatDate(date, 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss')
  };
}

// =====================================================================
// ⚠️ メインの実行関数。⚠️ **トリガーはこれを指定する**（5分おき）
// =====================================================================
function AllgritOrderSurveyMail() {
  const key = PropertiesService.getScriptProperties().getProperty('MEMBER_ENTRY_KEY');
  if (!key) {
    Logger.log('⚠️ スクリプト プロパティ MEMBER_ENTRY_KEY が未設定です。取り込みを中止しました。');
    return;
  }
  const count = { success: 0, exists: 0, notFound: 0, skip: 0, error: 0 };
  // ⚠️ search はスレッド単位で返すので、返信などが混ざる。1通ずつ確かめる
  GmailApp.search(ALLGRIT_SURVEY_QUERY).forEach(function (thread) {
    thread.getMessages().forEach(function (message) {
      const payload = allgritSurveyBuildPayload(message.getSubject(), message.getPlainBody(), message.getDate());
      if (payload.skip) {
        count.skip++;
        Logger.log('送らない（' + payload.skip + '）: ' + message.getSubject());
        return;
      }
      payload.key = key;
      try {
        const response = UrlFetchApp.fetch(ALLGRIT_SURVEY_URL, {
          method: 'post',
          contentType: 'application/json',
          payload: JSON.stringify(payload),
          muteHttpExceptions: true
        });
        const code = response.getResponseCode();
        const text = response.getContentText();
        // ⚠️ ログにお客様の名前・連絡先は出さない（ALLGRIT のお客様IDだけ）
        Logger.log(code + ' お客様ID ' + payload.customer_no + ' : ' + text);
        if (code === 200 && text.indexOf('"exists"') !== -1) count.exists++;
        else if (code === 200 && text.indexOf('"not_found"') !== -1) count.notFound++;
        else if (code === 200) count.success++;
        else count.error++;
      } catch (e) {
        count.error++;
        Logger.log('送信エラー お客様ID ' + payload.customer_no + ' : ' + e.toString());
      }
    });
  });
  Logger.log('おわり: 追加 ' + count.success + ' 件 / 追加済み ' + count.exists + ' 件 / 反響がまだ無い ' + count.notFound
    + ' 件 / 送らない ' + count.skip + ' 件 / エラー ' + count.error + ' 件');
}
