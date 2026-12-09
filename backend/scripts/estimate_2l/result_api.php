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

session_start();

// ⚠️ 送り先。⚠️ 環境変数はテスト用（本番では設定しない）
define('ESTIMATE_EXPRESS_URL', getenv('ESTIMATE_EXPRESS_URL') ?: 'https://api.khg-marketing.info/api/gateway');
define('ESTIMATE_PHP_URL', getenv('ESTIMATE_PHP_URL') ?: 'https://khg-marketing.info/dashboard/api/gateway/');
const ESTIMATE_RESULT_URL = 'https://2lhome.net/mitsumori_result/';

// 1. 受信データをまとめる（以前のまま）
$input = [
    'wall'        => $_POST['wall']               ?? '',
    'sash'        => $_POST['sash']               ?? '',
    'roof'        => $_POST['roof']               ?? '',
    'entrance'    => $_POST['entrance']           ?? '',
    'eave'        => $_POST['eave']               ?? '',
    'interior'    => $_POST['interior_value']     ?? '',
    'madori'      => $_POST['madori']             ?? '',
    'option1'     => $_POST['option1']            ?? '',
    'option2'     => $_POST['option2']            ?? '',
    'option3'     => $_POST['option3']            ?? '',
    'option4'     => $_POST['option4']            ?? '',
    'option5'     => $_POST['option5']            ?? '',
    'option6'     => $_POST['option6']            ?? '',
    'option7'     => $_POST['option7']            ?? '',
    'option8'     => $_POST['option8']            ?? '',
    'option9'     => $_POST['option9']            ?? '',
    'name'        => $_POST['f_item_name']        ?? '',
    'name_kana'   => $_POST['f_item_name_kana']   ?? '',
    'mail'        => $_POST['f_item_mail']        ?? '',
    'tel'         => $_POST['f_item_tel']         ?? '',
    'zip'         => $_POST['f_item_zip']         ?? '',
    'pref'        => $_POST['f_item_pref']        ?? '',
    'city'        => $_POST['f_item_city']        ?? '',
    'street'      => $_POST['f_item_address_street']   ?? '',
    'building'    => $_POST['f_item_address_building'] ?? '',
    'media'       => 'SNS広告',
];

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

// 2. セッションにも保存（以前のまま。結果ページが使う）
$_SESSION = array_merge($_SESSION, $input);

// 3. question文字列を組み立てる（以前のまま）
$modelMap = [
    1 => "No.64 S-21 3LDK 平屋 … 1158.3万円",
    2 => "No.65 S-22 2LDK 平屋 … 1207.8万円",
];
$optionsMap = [
    'option1' => [1 => '太陽光発電システム'],
    'option2' => [2 => '浴室乾燥機'],
];

$question = $modelMap[intval($input['madori'])] ?? '';
foreach ($optionsMap as $key => $map) {
    $val = intval($input[$key]);
    if (isset($map[$val])) {
        $question .= ' ' . $map[$val];
    }
}

/** URL パラメータ（? 以降）。⚠️ 長すぎる値は切る */
function estimateParam(string $key): string
{
    $value = $_POST[$key] ?? '';
    return is_string($value) ? mb_substr(ltrim($value, '?'), 0, 2000, 'UTF-8') : '';
}

// 4. 送る内容
$apiData = [
    'request'        => 'estimate_entry',
    'sei'            => $input['name'],
    'mei'            => '',
    'seiKana'        => $input['name_kana'],
    'meiKana'        => '',
    'medium'         => 'SNS広告',
    'date'           => '',
    'time'           => '',
    'age'            => '',
    'mail'           => $input['mail'],
    'phone'          => $input['tel'],
    'zip'            => $input['zip'],
    'pref'           => $input['pref'],
    'city'           => $input['city'],
    'town'           => $input['street'],
    'street'         => $input['building'],
    'question'       => trim($question),
    'campaign'       => '20250000【2L鹿児島】簡単見積もり',
    'campaign_id'    => '20250000_2l_mitsumori',
    'brand'          => '2l',
    'shop'           => '鹿児島店',
    'url'            => 'https://2lhome.net/mitsumori/',
    'source'         => 'mitsumori',
    'url_params'     => estimateParam('url_params'),
    'landing_params' => estimateParam('landing_params'),
];

if (!($apiData['sei'] && $apiData['seiKana'] && $apiData['mail'] && $apiData['phone'] && $apiData['zip'] && $apiData['pref'] && $apiData['city'] && $apiData['town'])) {
    echo '<script>alert("未入力の項目があります。"); history.back();</script>';
    exit;
}

/**
 * 送る。② → だめなら ①。⚠️ ① に送り直すのは「② に届かなかった」とき（通信エラー・5xx）だけ。
 * ⚠️ 戻り値は [HTTP の番号, 応答の本文（配列）]
 */
function estimatePost(array $data): array
{
    foreach ([ESTIMATE_EXPRESS_URL, ESTIMATE_PHP_URL] as $url) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => json_encode($data, JSON_UNESCAPED_UNICODE),
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json; charset=utf-8'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT        => 20,
        ]);
        $response = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);
        if ($response === false || $code === 0) {
            error_log("mitsumori/result_api.php: 送信エラー {$url}: {$error}");
            continue;
        }
        if ($code >= 500) {
            error_log("mitsumori/result_api.php: {$url} が {$code} を返しました");
            continue;
        }
        $body = json_decode($response, true);
        return [$code, is_array($body) ? $body : []];
    }
    return [0, []];
}

[$code, $data] = estimatePost($apiData);

if ($code === 200 && ($data['status'] ?? '') === 'success') {
    header('Location: ' . ESTIMATE_RESULT_URL);
    exit;
}

$errorMsg = $code === 0
    ? '通信エラーが発生しました。再度お試しください。'
    : ($data['message'] ?? '登録に失敗しました。再度トライしてください。');
echo '<script>alert(' . json_encode($errorMsg, JSON_UNESCAPED_UNICODE) . '); history.back();</script>';
exit;
