// =====================================================================
// 会員登録のお客様の住所に建物名を足す（v2.2.355。1回きりの補完）
//
// ⚠️ 置き場所: MEMBERtoDashboard.gs と**同じ GAS のプロジェクト**に、別のファイルとして足す。
//   （MEMBER_BRANDS・memberParseBody・memberBuildAddress・memberIsTarget などをそのまま使う）
// ⚠️ 使い方:
//   1. MEMBERaddressBackfillDryRun を実行 → ログで「書き換える件数」と例を確かめる（何も書き換えない）
//   2. よければ MEMBERaddressBackfill を実行 → 書き換える
//   ⚠️ トリガーは付けない（1回だけ手で動かす）。何度動かしても、同じ住所になっていれば書き換えない。
//
// ⚠️ 何をするか:
//   Gmail に残っている会員登録の通知メールを**すべて**読み、メールアドレスごとに最新の住所（建物名まで）を作って、
//   ② の member_address_backfill へ送る（届かなければ ① のゲートウェイ経由で ② へ）。
//   受け側（features/memberEntry/addressBackfill.ts）が、メールが一致し hp_campaign に「会員登録」を含む
//   顧客台帳の住所①と反響の住所を書き換える。
//   ⚠️ 今の住所が新しい住所の先頭と同じとき（建物名を足すだけのとき）だけ書き換える。
//     営業が手で直した住所は書き換えない（ログの「見送り」に出る）。
// ⚠️ 合い言葉はスクリプト プロパティ MEMBER_ENTRY_KEY（MEMBERtoDashboard と同じ）。
// ⚠️ 退会の通知・氏名が読めないメール・連絡先が無いメールは使わない（MEMBERtoDashboard と同じ）。
// =====================================================================

/** 1回に送る件数（⚠️ 受け側の上限は 200） */
const MEMBER_BACKFILL_BATCH = 100;
/** Gmail を1回に読むスレッドの数 */
const MEMBER_BACKFILL_PAGE = 100;
/** 実行時間の上限（GAS は 6分）。超えそうなら途中でやめる（⚠️ もう一度動かせば最初から。書き換え済みは飛ばされる） */
const MEMBER_BACKFILL_LIMIT_MS = 5 * 60 * 1000;

/** 試し（書き換えない） */
function MEMBERaddressBackfillDryRun() {
  memberAddressBackfillRun(true);
}

/** 書き換える */
function MEMBERaddressBackfill() {
  memberAddressBackfillRun(false);
}

/** 会員登録の通知メールすべて（⚠️ newer_than を付けない） */
function memberBackfillQuery(config) {
  const subjects = config.subjects.map(function (s) { return '"' + s + '"'; }).join(' OR ');
  return 'from:' + config.from + ' subject:(' + subjects + ')';
}

/** メールアドレス → 最新の住所 */
function memberCollectAddresses(startedAt) {
  const latest = {};
  let read = 0;
  let stopped = false;
  MEMBER_BRANDS.forEach(function (config) {
    if (stopped) return;
    for (let start = 0; ; start += MEMBER_BACKFILL_PAGE) {
      if (Date.now() - startedAt > MEMBER_BACKFILL_LIMIT_MS) { stopped = true; return; }
      const threads = GmailApp.search(memberBackfillQuery(config), start, MEMBER_BACKFILL_PAGE);
      if (threads.length === 0) break;
      threads.forEach(function (thread) {
        thread.getMessages().forEach(function (message) {
          if (!memberIsTarget(config, message.getFrom(), message.getSubject())) return;
          read += 1;
          const payload = memberBuildPayload(config, message.getSubject(), message.getPlainBody(), message.getDate());
          if (payload.skip || !payload.mail || !payload.address) return;
          const at = message.getDate().getTime();
          // ⚠️ 同じ人のメールが何通もあるとき（登録情報の更新）は新しいほう
          if (!latest[payload.mail] || latest[payload.mail].at < at) {
            latest[payload.mail] = { at: at, address: payload.address };
          }
        });
      });
      if (threads.length < MEMBER_BACKFILL_PAGE) break;
    }
  });
  return { latest: latest, read: read, stopped: stopped };
}

/** 送る（② → 届かなければ ①）。応答の JSON を返す */
function memberBackfillPost(body) {
  const options = { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true };
  const targets = [['②', MEMBER_EXPRESS_URL], ['①', MEMBER_PHP_URL]];
  for (const target of targets) {
    try {
      const response = UrlFetchApp.fetch(target[1], options);
      const code = response.getResponseCode();
      if (code < 500) {
        if (code !== 200) Logger.log(target[0] + ' ' + code + ' : ' + response.getContentText());
        return code === 200 ? JSON.parse(response.getContentText()) : null;
      }
      Logger.log(target[0] + ' ' + code + '（送り直します）');
    } catch (e) {
      Logger.log(target[0] + ' 送信エラー : ' + e.toString());
    }
  }
  return null;
}

function memberAddressBackfillRun(dryRun) {
  const key = PropertiesService.getScriptProperties().getProperty('MEMBER_ENTRY_KEY');
  if (!key) {
    Logger.log('⚠️ スクリプト プロパティ MEMBER_ENTRY_KEY が未設定です。中止しました。');
    return;
  }
  const startedAt = Date.now();
  const collected = memberCollectAddresses(startedAt);
  const items = Object.keys(collected.latest).map(function (mail) { return { mail: mail, address: collected.latest[mail].address }; });
  Logger.log((dryRun ? '【試し】' : '') + '読んだメール ' + collected.read + ' 通・お客様 ' + items.length + ' 人'
    + (collected.stopped ? '（⚠️ 時間切れで途中まで。もう一度動かしてください）' : ''));

  const total = { received: 0, master: 0, masterSkipped: 0, inquiry: 0, inquirySkipped: 0, notFound: 0 };
  for (let i = 0; i < items.length; i += MEMBER_BACKFILL_BATCH) {
    const result = memberBackfillPost({
      request: 'member_address_backfill',
      key: key,
      dry_run: dryRun ? '1' : '0',
      // ⚠️ 文字列で送る（① を通ると {} が [] になるため）
      items: JSON.stringify(items.slice(i, i + MEMBER_BACKFILL_BATCH))
    });
    if (!result) {
      Logger.log('⚠️ ' + (i + 1) + ' 件目からの送信に失敗しました。中止します。');
      break;
    }
    Object.keys(total).forEach(function (k) { total[k] += Number(result.count[k] || 0); });
    (result.samples || []).forEach(function (s) { Logger.log('例 ' + s.id + ' : ' + s.before + ' → ' + s.after); });
    (result.skippedSamples || []).forEach(function (s) { Logger.log('見送り ' + s.id + ' : 今 ' + s.current + ' ／ メール ' + s.next); });
  }
  Logger.log((dryRun ? '【試し】書き換える件数' : '書き換えた件数')
    + ' 顧客台帳 ' + total.master + '（見送り ' + total.masterSkipped + '）'
    + '・反響 ' + total.inquiry + '（見送り ' + total.inquirySkipped + '）'
    + '・見つからない ' + total.notFound + ' 人');
}
