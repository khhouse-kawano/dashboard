# 2L 簡単見積もり（2lhome.net/mitsumori/）クローラー対策（2026-12-09）

版のブランチとは別の急ぎの改修。2lhome.net のサーバーに置くファイルを直した（Dashboard の ①②・DB・画面は変わらない）。

## 何が起きていたか
脆弱性スキャナー（Acunetix など）が見積もりフォームの送り先 `result_api.php` へ直接 POST していた。PHP は「空でないこと」しか確かめておらず、電話番号に SQL を差し込もうとした値（`-1 OR 5*5=25 --`）・米国の郵便番号・ローマ字の名前のまま ② の estimate_entry に届き、通知メールが出ていた。入力欄の required・type="tel" はブラウザの中だけの決まりなので、直接の POST には効かない。

## 直したファイル
| ディレクトリ | ファイル | 何か |
|---|---|---|
| ダウンロード/mitsumori/ | **result_api.php** | ② に送る前に入力の形を確かめる。関数 estimateDigits・estimateSafeText・estimateInvalidField・estimateClientIp、定数 ESTIMATE_HONEYPOT・ESTIMATE_PREFS・ESTIMATE_ATTACK |
| 〃 | **index.html** | おとり欄 f_item_website（人には見えない）を「ビル名・建物名・番号」の下に足した |
| ダウンロード/mitsumori/2l/mitsumori_result/ | **index.php** | 結果ページで入力をそのまま出していたのを、関数 h()（htmlspecialchars）を通すようにした（XSS の穴） |
| backend/scripts/estimate_2l/ | **result_api.php** | リポジトリの写しを上と同じにした（⚠️ 未コミット。v2.2.364 は報告済みなので、次の版で入れる） |

元のファイルは `bk/mitsumori_orig/` に控えた。

## 置き方（2lhome.net のサーバー）
1. `result_api.php` → `https://2lhome.net/mitsumori/result_api.php`（上書き）
2. `index.html` → `https://2lhome.net/mitsumori/index.html`（上書き）
3. `2l/mitsumori_result/index.php` → `https://2lhome.net/mitsumori_result/index.php`（上書き）
- 置いたあと、ふつうに見積もりを1件送って結果ページまで進み、通知メールが来ることと、Dashboard に反響が入ることを確かめる。

## 決まり
- 形が合わないもの → ② に送らない・メールも出ない。お客様には「（項目）をご確認ください。」を出して入力画面に戻す。
  - お名前：50文字まで・空でない・攻撃の並びが無い（ローマ字の名前は通す）
  - お名前（ひらがな）：ひらがな・カタカナ（全角・半角）・長音・空白だけ
  - メール：PHP の FILTER_VALIDATE_EMAIL・254文字まで
  - 電話：全角を半角にし、ハイフン・空白・括弧を除いて 0 から始まる10桁・11桁
  - 郵便番号：同じく7桁
  - 都道府県：47都道府県の一覧にあるもの
  - 市・区／町村・番地（必須）／ビル名・建物名・番号：100文字まで・攻撃の並びが無い
  - 攻撃の並び：記号 < > " ` \ ; { }、`--`、`/*`、`../`、`http:`、「or／and … =」、select・union・insert・update・delete・drop・sleep・benchmark・waitfor・script・alert・onerror
  - 文字列でない値（配列で送られたもの）→「入力内容をご確認ください。」
- おとり欄に値 → 送らずに結果ページへ（成功と同じ見た目。機械に弾かれたと気づかせない）。
- 弾いたときは error_log に「項目名と IP」だけ残す（入力の値は書かない）。
- 送る本文は今までと同じ（全角の電話番号なども書き換えずにそのまま送る）。

## 確かめたこと（ローカルの PHP コンテナ。② へは送らず、送り先を環境変数で仮の受け口に向けた）
- 正しい入力（半角／全角数字・カタカナ・ハイフン無し）→ 送る・結果ページへ。
- 今回のクローラーの値・ふりがなが英字・電話が SQL／桁不足・郵便番号5桁・メールの形・都道府県が一覧外・名前にスクリプト・住所に union select／`--`・電話が配列 → すべて送らず、項目名つきの案内。
- おとり欄に値 → 送らずに結果ページへ。空 → 送る。
- 結果ページにタグ入りの値をセッションに入れて開くと、すべて文字として出る（生のタグ 0）。
- index.html をブラウザで開いて、おとり欄が画面の外（x = -9999）にあり見えないこと。
- php -l（3ファイルとも文法エラーなし）。

## 気をつけること
- ブラウザの自動入力がおとり欄に値を入れると、本物のお客様が結果ページへ進むのに反響が入らない。autocomplete="off"・tabindex="-1" にしてあるが、置いたあとしばらくは反響の件数が急に減っていないかを見る。
- 外国籍の方などでふりがながローマ字だと弾かれる（欄の案内は「ひらがな」）。
- 2L の見積もりだけの対策。② の estimate_entry・campaign_form（公開フォーム全体）での確かめは次の版の候補。

## 変更したコード（レビュー用）
### result_api.php（先頭の説明に足した部分）
```php
<?php

/**
 * 2L 簡単見積もりの送信先（2lhome.net/mitsumori/result_api.php）。（v2.2.216 で送り先を付け替えた）
 *
 * ─────────────────────────────────────────────
 * ⚠️ 以前は Heroku の中継（polar-journey…/update）→ ① khg-marketing.info/api/ へ送っていた。
 *   ⚠️ その php が誤って消え、2026-09 上旬から反響が入っていなかった。
 * ⚠️ 新しい送り先:
 *   1. ② https://api.khg-marketing.info/api/gateway （request: estimate_entry）
 *   2. ② に届かない（通信エラー・5xx）ときだけ ① https://khg-marketing.info/dashboard/api/gateway/ へ送り直す
 *      （サーバーからの送信なので ① へ直接送ってよい。① の handlers/estimate_entry.php が同じ処理をする）
 * ⚠️ 通知先・お礼メールを送るかどうかは受け側が form_table（2l / 20250000_2l_mitsumori）から引く。⚠️ ここで決めない。
 * ⚠️ url_params / landing_params は index.html に足す params.js がフォームに入れて送ってくる。
 * ⚠️ 入力の受け取り方・見積もりの中身の組み立ては以前のまま（⚠️ 画面は今後相談して作り直す）。
 * ⚠️ 2026-12-09 クローラー（脆弱性スキャナー）の送信が大量に届いたため、② に送る前に入力の形を確かめる（estimateInvalidField）。
 *   ⚠️ 形が合わないものは送らず、入力画面へ戻す（本物のお客様の打ち間違いはここで直してもらう）。
 *   ⚠️ index.html のおとり欄（f_item_website。人には見えない）に値があれば機械とみなし、送らずに結果ページへ進める。
 *   ⚠️ 弾いた理由は error_log に残す（入力の値は書かない）。
 * ─────────────────────────────────────────────
 */
```

### result_api.php（足した確かめの処理。この下の「2. セッションにも保存」から先は前のまま）
```php
// 1-2. 入力の形を確かめる（2026-12-09）。⚠️ ② に送る前・セッションに入れる前に止める

/** おとり欄。⚠️ index.html の f_item_website と同じ名前。人には見えないので、値があれば機械 */
const ESTIMATE_HONEYPOT = 'f_item_website';

const ESTIMATE_PREFS = [
    '北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県', '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県',
    '東京都', '神奈川県', '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県', '三重県',
    '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県', '鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県',
    '香川県', '愛媛県', '高知県', '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県',
];

/**
 * 攻撃に使われる文字の並び（SQL・スクリプトの差し込み・ディレクトリをさかのぼる・URL）。
 * ⚠️ 住所の「1-2-3」の単独のハイフン・名前のアポストロフィは通す
 */
const ESTIMATE_ATTACK = '/[<>"`\\\\;{}]|--|\/\*|\.\.\/|https?:|\b(or|and)\b[^=]{0,20}=|\b(select|union|insert|update|delete|drop|sleep|benchmark|waitfor|script|alert|onerror)\b/i';

/** 全角の数字・ハイフンを半角にし、数字以外（ハイフン・空白・括弧）を除く */
function estimateDigits(string $value): string
{
    $value = mb_convert_kana($value, 'n', 'UTF-8');
    $value = str_replace(['－', 'ー', '―', '‐', '−'], '-', $value);
    return preg_match('/^[0-9\s\-()]+$/u', $value) ? preg_replace('/[^0-9]/', '', $value) : '';
}

/** 文字列で、長さが上限以内で、制御文字と攻撃の並びを含まないか */
function estimateSafeText(string $value, int $max): bool
{
    return mb_strlen($value, 'UTF-8') <= $max
        && !preg_match('/[\x00-\x1F\x7F]/u', $value)
        && !preg_match(ESTIMATE_ATTACK, $value);
}

/**
 * 形が合わない項目の名前を返す（合っていれば ''）。⚠️ 名前はお客様に見せる文言
 * @param array<string, mixed> $input
 */
function estimateInvalidField(array $input): string
{
    foreach (['name', 'name_kana', 'mail', 'tel', 'zip', 'pref', 'city', 'street', 'building'] as $key) {
        if (!is_string($input[$key])) return '入力内容';   // 配列などで送られたもの
    }
    $kana = trim($input['name_kana']);
    $tel = estimateDigits(trim($input['tel']));
    $zip = estimateDigits(trim($input['zip']));
    $mail = trim($input['mail']);

    if (!estimateSafeText($input['name'], 50) || trim($input['name']) === '') return 'お名前';
    // ⚠️ ふりがなは、ひらがな・カタカナ（全角・半角）・長音・空白だけ
    if ($kana === '' || mb_strlen($kana, 'UTF-8') > 50 || !preg_match('/^[\x{3041}-\x{3096}\x{30A1}-\x{30FA}\x{30FC}\x{FF66}-\x{FF9F}\x{3000}\x{30FB}\x{309B}\x{309C}\s]+$/u', $kana)) return 'お名前（ひらがな）';
    if (strlen($mail) > 254 || filter_var($mail, FILTER_VALIDATE_EMAIL) === false) return 'メールアドレス';
    // ⚠️ 電話は 0 から始まる10桁・11桁（固定・携帯・050）
    if (!preg_match('/^0[0-9]{9,10}$/', $tel)) return '電話番号';
    if (!preg_match('/^[0-9]{7}$/', $zip)) return '郵便番号';
    if (!in_array($input['pref'], ESTIMATE_PREFS, true)) return '都道府県';
    if (!estimateSafeText($input['city'], 100) || trim($input['city']) === '') return '市・区';
    if (!estimateSafeText($input['street'], 100) || trim($input['street']) === '') return '町村・番地';
    if (!estimateSafeText($input['building'], 100)) return 'ビル名・建物名・番号';
    return '';
}

/** 送信元の IP（ログ用）。⚠️ 入力の値はログに書かない */
function estimateClientIp(): string
{
    return (string)($_SERVER['REMOTE_ADDR'] ?? '');
}

$honeypot = $_POST[ESTIMATE_HONEYPOT] ?? '';
if (!is_string($honeypot) || $honeypot !== '') {
    error_log('mitsumori/result_api.php: おとり欄に値があるため送りませんでした ip=' . estimateClientIp());
    // ⚠️ 機械に「弾かれた」と気づかせないため、成功と同じく結果ページへ進める
    header('Location: ' . ESTIMATE_RESULT_URL);
    exit;
}

$invalidField = estimateInvalidField($input);
if ($invalidField !== '') {
    error_log("mitsumori/result_api.php: 入力の形が合わないため送りませんでした field={$invalidField} ip=" . estimateClientIp());
    $message = "{$invalidField}をご確認ください。";
    echo '<script>alert(' . json_encode($message, JSON_UNESCAPED_UNICODE) . '); history.back();</script>';
    exit;
}
```

### index.html（足したおとり欄）
```html
<!-- ⚠️ おとり欄（2026-12-09）。人には見えない。値があると result_api.php が機械とみなして送らない。消さない・名前を変えない -->
                <div aria-hidden="true" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;">
                    <label>ホームページ<input type="text" name="f_item_website" value="" tabindex="-1" autocomplete="off"></label>
                </div>
```

### 2l/mitsumori_result/index.php（先頭に足した h()）
```php
<?php
session_start();

/**
 * セッションの値を HTML に出すときは必ずこれを通す（2026-12-09。お客様の入力がそのまま出るとスクリプトを差し込まれる）
 * @param string $key $_SESSION のキー
 */
function h(string $key): string
{
    $value = $_SESSION[$key] ?? '';
    return htmlspecialchars(is_string($value) ? $value : '', ENT_QUOTES, 'UTF-8');
}
?>
<!DOCTYPE html>
```

### 2l/mitsumori_result/index.php（$_SESSION をそのまま出していた行を h() に置き換えた）
```php
<div class="result_name"><?php echo h('f_item_name') ?> 様</div>
<div class="result_address">〒<?php echo h('f_item_zip') ?><br><?php echo h('f_item_pref') ?><?php echo h('f_item_city') ?><?php echo h('f_item_address_street') ?><br><?php echo h('f_item_address_building') ?></div>
<div class="plan_box_img"><img src="https://day-just-house.com/css/img/madori_<?php echo h('madori'); ?>.png" class="zoom"></div>
```
