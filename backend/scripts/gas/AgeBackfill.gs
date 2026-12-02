// ==========================================
// 年齢の取り込み（過去500日の通知メール。v2.2.331・1回だけ使う）
// ==========================================
// 「年齢：」があるメールから「年齢：」と「メールアドレス：」（行の終わりまで）を読み取り、② に送る。
// ② が、メールアドレスが一致する顧客台帳（注文）と反響一覧に「現在の年齢」（current_age）として入れる。
//   ⚠️ メールの年齢は反響したときの年齢。② はメールの日も一緒に入れ、画面が経過年数を足して今の年齢を出す
//   ⚠️ 生年月日がある顧客には入れない。すでに入っている年齢のほうが新しい日のものなら上書きしない（② が決める）
//
// ⚠️ 送り先: ② https://api.khg-marketing.info/api/gateway （request: age_backfill_import。⚠️ 一時的な受け口）
// ⚠️ スクリプト プロパティ MEMBER_ENTRY_KEY（合い言葉）が要る。⚠️ 会員登録の GAS と同じ値。⚠️ ここに直書きしない。
// ⚠️ GmailApp.search は1回に最大500スレッド、GAS の実行は1回6分まで。
//    → 古い日から1週間ずつ区切って100スレッドずつ読む。5分を過ぎたら続きの位置を保存し、1分後に自動で再開する。
// ⚠️ ログにお客様のメールアドレス・名前は出さない（件数だけ）。
//
// 使い方:
//   1. runAgeBackfill を1回手で実行する（以後は自動で続く。終わると実行ログに「すべて終わりました」）
//   2. 最初からやり直すときは resetAgeBackfill を実行してから 1（何度送っても結果は同じ）
//   3. 途中で止めたいときは stopAgeBackfill を実行する
// ==========================================

const AGE_BACKFILL_URL = 'https://api.khg-marketing.info/api/gateway';
/** さかのぼる日数 */
const AGE_BACKFILL_DAYS = 500;
/** 1回に読む日数の幅 */
const AGE_BACKFILL_WINDOW_DAYS = 7;
/** 1回に読むスレッド数（⚠️ 500まで） */
const AGE_BACKFILL_PAGE = 100;
/** ② へ1回に送る件数（⚠️ ② は200件まで） */
const AGE_BACKFILL_BATCH = 200;
/** 1回の実行で使う時間（⚠️ GAS の上限は6分。余裕を残す） */
const AGE_BACKFILL_BUDGET_MS = 5 * 60 * 1000;
/** 続きを保存するキー（スクリプト プロパティ） */
const AGE_BACKFILL_STATE = 'AGE_BACKFILL_STATE';

function runAgeBackfill() {
  const startedAt = Date.now();
  const key = PropertiesService.getScriptProperties().getProperty('MEMBER_ENTRY_KEY');
  if (!key) {
    Logger.log('⚠️ スクリプト プロパティ MEMBER_ENTRY_KEY が未設定です。取り込みを中止しました。');
    return;
  }
  const props = PropertiesService.getScriptProperties();
  const today = ageBackfillDay(new Date());
  const state = JSON.parse(props.getProperty(AGE_BACKFILL_STATE) || 'null')
    || { from: ageBackfillDay(new Date(Date.now() - AGE_BACKFILL_DAYS * 86400000)), start: 0, mails: 0, sent: 0, skipped: 0, master: 0, inquiry: 0 };

  // 前回の自動再開のトリガーは消しておく（溜まらないように）
  deleteAgeBackfillTriggers();

  let items = [];
  const flush = function () {
    if (items.length === 0) return;
    const result = postAgeBackfill(key, items);
    state.sent += items.length;
    state.master += result.master || 0;
    state.inquiry += result.inquiry || 0;
    items = [];
  };

  while (state.from <= today) {
    const to = ageBackfillAddDays(state.from, AGE_BACKFILL_WINDOW_DAYS);
    const query = '"年齢：" after:' + state.from + ' before:' + to;
    const threads = GmailApp.search(query, state.start, AGE_BACKFILL_PAGE);

    for (const thread of threads) {
      for (const msg of thread.getMessages()) {
        state.mails++;
        const item = readAgeMail(msg);
        if (!item) { state.skipped++; continue; }
        items.push(item);
        if (items.length >= AGE_BACKFILL_BATCH) flush();
      }
    }
    Logger.log(state.from + '〜 ' + state.start + '〜' + (state.start + threads.length) + ' スレッド（累計 メール ' + state.mails
      + ' / 送信 ' + (state.sent + items.length) + ' / 読めない ' + state.skipped + '）');

    if (threads.length < AGE_BACKFILL_PAGE) {
      state.from = to;
      state.start = 0;
    } else {
      state.start += threads.length;
    }

    if (Date.now() - startedAt > AGE_BACKFILL_BUDGET_MS && state.from <= today) {
      flush();
      props.setProperty(AGE_BACKFILL_STATE, JSON.stringify(state));
      ScriptApp.newTrigger('runAgeBackfill').timeBased().after(60 * 1000).create();
      Logger.log('時間切れのため ' + state.from + ' の ' + state.start + ' 件目から1分後に再開します。');
      return;
    }
  }

  flush();
  props.deleteProperty(AGE_BACKFILL_STATE);
  Logger.log('すべて終わりました。メール ' + state.mails + ' 通 / 送信 ' + state.sent + ' 件 / 読めない ' + state.skipped
    + ' 件 / 顧客台帳に入れた ' + state.master + ' 件 / 反響一覧に入れた ' + state.inquiry + ' 件');
}

/** 最初からやり直す（保存した続きの位置を消す） */
function resetAgeBackfill() {
  PropertiesService.getScriptProperties().deleteProperty(AGE_BACKFILL_STATE);
  deleteAgeBackfillTriggers();
  Logger.log('続きの位置を消しました。runAgeBackfill で最初から始まります。');
}

/** 途中で止める（続きの位置は残すので、runAgeBackfill で再開できる） */
function stopAgeBackfill() {
  deleteAgeBackfillTriggers();
  Logger.log('自動再開を止めました。');
}

/**
 * メール1通から { mail, age, date } を読む。読めなければ null。
 * 「年齢：」「メールアドレス：」の後ろから行の終わりまで（前後の空白は除く）。年齢は数字だけ（「歳」は除く）
 */
function readAgeMail(msg) {
  const body = (msg.getPlainBody() || '').replace(/\r\n?/g, '\n');
  const valueOf = function (label) {
    const i = body.indexOf(label);
    if (i === -1) return '';
    const rest = body.slice(i + label.length);
    const end = rest.indexOf('\n');
    return (end === -1 ? rest : rest.slice(0, end)).trim();
  };
  const mail = valueOf('メールアドレス：').replace(/[\s　]/g, '');
  const age = valueOf('年齢：').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[\s歳]/g, '');
  if (mail.indexOf('@') === -1 || !/^\d{1,3}$/.test(age)) return null;
  return { mail: mail, age: age, date: ageBackfillDay(msg.getDate()) };
}

/** ② へ送る。応答の { master, inquiry }（入れた件数）を返す */
function postAgeBackfill(key, items) {
  try {
    const response = UrlFetchApp.fetch(AGE_BACKFILL_URL, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ request: 'age_backfill_import', key: key, items: items }),
      muteHttpExceptions: true
    });
    const code = response.getResponseCode();
    const text = response.getContentText();
    Logger.log(code + ' ' + items.length + ' 件 : ' + text);
    return code === 200 ? JSON.parse(text) : {};
  } catch (e) {
    Logger.log('送信エラー（' + items.length + ' 件）: ' + e.toString());
    return {};
  }
}

/** Date → 'YYYY/MM/DD'（日本時間） */
function ageBackfillDay(date) {
  return Utilities.formatDate(date, 'Asia/Tokyo', 'yyyy/MM/dd');
}

/** 'YYYY/MM/DD' に days 日足す */
function ageBackfillAddDays(day, days) {
  const parts = day.split('/').map(Number);
  return ageBackfillDay(new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days, 3)));
}

function deleteAgeBackfillTriggers() {
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'runAgeBackfill'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
}
