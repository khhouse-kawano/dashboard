import type { MouseEvent } from 'react';

export const baseStyle = { border: '1px solid #D3D3D3', borderRadius: '4px', height: '35px', width: '150px', paddingLeft: '10px', color: '#303030' };
export const labelStyle = { color: '#303030', fontSize: '11px', marginBottom: '4px', letterSpacing: '.6px', verticalAlign: 'middle' };
export const buttonStyle = {
    color: '#495057',                  // 入力欄の文字色(#303030)より少しだけ柔らかい色に
    backgroundColor: '#f8f9fa',        // 真っ白ではなく、ごく薄いグレーにして入力欄と区別
    border: '1px solid #d2d6da',       // 枠線も少しだけトーンを変える
    borderRadius: '6px',               // 入力欄(4px)より少しだけ丸くする
    padding: '0 16px',                 // 左右の余白を少し広めに
    fontSize: '11px',
    fontWeight: '600',                 // ほんの少し太字にしてボタンらしさを強調
    letterSpacing: '0.6px',
    marginBottom: '4px',
    cursor: 'pointer',
    height: '35px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)', // 影をほんの少しだけ濃くして立体感を出す
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',          // 文字を左右中央に
    width: 'fit-content'
};
export const valueStyle = { fontSize: '12px', letterSpacing: '.6px', verticalAlign: 'middle' };
export const inputStyle = { ...baseStyle, margin: '5px', color: '#303030' };
export const selectStyle = { ...baseStyle };
export const requiredStyle = { border: '1px solid #f87171b4', borderRadius: '4px', color: '#f87171', padding: '3px 5px', marginLeft: '5px', fontSize: '7px' };
export const actionButton = { backgroundColor: '#D3D3D3', padding: '6px', marginLeft: '5px', borderRadius: '3px', cursor: 'pointer', boxShadow: '0 1px 2px rgba(0, 0, 0, 0.39)' };
export const safeFormate = (value: string) => {
    return value ?? '';
};
/**
 * 物件の候補に入れてよい物件名か（v2.2.314）。
 * ⚠️ 物件DB には物件名が NULL の行がある（v2.2.301 から sync がポータルの物件を足すため）。
 *   候補の配列に null が混ざると、絞り込みの includes で編集画面が落ちる。
 */
export const isPropertyName = (name: unknown): name is string => typeof name === 'string' && name !== '';
export const toHalfWidth = (str: string) => {
    return str.replace(/[！-～]/g, (s) =>
        String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
    ).replace(/　/g, ' ');
};
/**
 * 顧客情報の閉じている欄（「編集」「閲覧」の欄）の見せ方（v2.2.204。注文・建売・中古の3画面で共通）。
 * 高さ80pxで切り、下へ向かって背景に溶けるように消す。上の行は読めるので、開く前から中身が想像できる。
 * ⚠️ 以前は欄の全体を半透明（opacity .3）にしていた。
 */
export const collapsedMask = {
    maskImage: 'linear-gradient(to bottom, #000 30%, transparent 100%)',
    WebkitMaskImage: 'linear-gradient(to bottom, #000 30%, transparent 100%)',
    cursor: 'pointer'
};

/**
 * 閉じている欄を押したら開く（v2.2.204）。⚠️ 閉じているあいだは中のボタン・リンクに押した操作を渡さない
 * （capture で止める。開くつもりで押したのに、中の「追加」などが動かないように）。
 */
export const openOnClickCapture = (isOpen: boolean, open: () => void) => (e: MouseEvent) => {
    if (isOpen) return;
    e.preventDefault();
    e.stopPropagation();
    open();
};

export const expandButton = {
    ...buttonStyle,
    height: '28px',
    padding: '2px 10px'
};
export const competitorsStyle = {
    border: 'transparent',
    minWidth: '60px',
    maxWidth: '100%',
    flex: '1',
    outline: 'none',
    boxShadow: 'none'
};

export const dateFormate = (value: string) => {
    return value ? value.replace(/\//g, '-') : '';
};

export const calculateAge = (birthDateString: string) => {
    if (!birthDateString) return "";

    const today = new Date();
    const birthDate = new Date(birthDateString);

    let age = today.getFullYear() - birthDate.getFullYear();

    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }

    return age;
};

// ---------------------------------------------------------------------------
// v2.2.331 年齢（現在の年齢・反響時の年齢）
//   current_age      … 現在の年齢（歳）。⚠️ current_age_date の時点の値（フォーム・pgcloud・通知メールの年齢は反響したときの年齢）
//   current_age_date … current_age がその年齢だった日
//   ⚠️ 生年月日があれば生年月日から計算する（いちばん正しい）。無ければ current_age に current_age_date からの経過年数を足す
// ---------------------------------------------------------------------------

/** 反響日の列（顧客台帳の3テーブル共通） */
const REACTION_DATE_KEY = 'step_migration_item_01J82Z5F13B6QVM6X0TCWZHW99';

/** 'YYYY-MM-DD' / 'YYYY/MM/DD'（後ろに時刻があってもよい）→ [年, 月, 日]。読めなければ null */
const ymdOf = (value: unknown): [number, number, number] | null => {
    const m = String(value ?? '').trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (!m) return null;
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    return y >= 1900 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? [y, mo, d] : null;
};

/** from から to までの満年数（to が前なら負の数） */
const fullYears = (from: [number, number, number], to: [number, number, number]): number => {
    const sign = (to[0] - from[0]) * 10000 + (to[1] - from[1]) * 100 + (to[2] - from[2]) >= 0 ? 1 : -1;
    const [a, b] = sign > 0 ? [from, to] : [to, from];
    let years = b[0] - a[0];
    if (b[1] < a[1] || (b[1] === a[1] && b[2] < a[2])) years--;
    return years * sign;
};

const todayYmd = (now: Date): [number, number, number] => [now.getFullYear(), now.getMonth() + 1, now.getDate()];

/**
 * その日の年齢（生年月日 → current_age の順で使う）。分からなければ null。
 * ⚠️ 生年月日から数えて 0〜129歳にならない（1081年・2081年などの入力ミス）ときは、生年月日が無いものとして current_age を使う
 *   （一度だけ流す SQL（2026-12-02_customer_current_age_backfill.sql）と同じ扱い）
 */
const ageOn = (information: Record<string, unknown>, on: [number, number, number]): number | null => {
    const birth = ymdOf(information.customer_contacts_birth_date);
    if (birth) {
        const age = fullYears(birth, on);
        if (age >= 0 && age < 130) return age;
    }
    const raw = information.current_age;
    if (raw === null || raw === undefined || String(raw).trim() === '' || !Number.isFinite(Number(raw))) return null;
    const base = Number(raw);
    const at = ymdOf(information.current_age_date);
    const age = at ? base + fullYears(at, on) : base;
    return age >= 0 && age < 130 ? age : null;
};

/**
 * 関数①：画面に出す年齢。「34歳(反響時32歳)」。反響日が無ければ「34歳」、年齢が分からなければ ''。
 * ⚠️ 生年月日があれば生年月日から、無ければ current_age（＋ current_age_date からの経過年数）から出す
 */
export const ageLabel = (information: Record<string, unknown>, now: Date = new Date()): string => {
    const current = ageOn(information, todayYmd(now));
    if (current === null) return '';
    const reaction = ymdOf(information[REACTION_DATE_KEY]);
    const atReaction = reaction ? ageOn(information, reaction) : null;
    return atReaction === null ? `${current}歳` : `${current}歳(反響時${atReaction}歳)`;
};

/**
 * 関数②：保存するときの現在の年齢。生年月日があれば { current_age, current_age_date（今日） }、無ければ null（⚠️ 入っている値を消さない）
 */
export const currentAgeForSave = (information: Record<string, unknown>, now: Date = new Date()): { current_age: number; current_age_date: string } | null => {
    const birth = ymdOf(information.customer_contacts_birth_date);
    if (!birth) return null;
    const today = todayYmd(now);
    const age = fullYears(birth, today);
    if (age < 0 || age >= 130) return null;
    return { current_age: age, current_age_date: today.map((n, i) => String(n).padStart(i === 0 ? 4 : 2, '0')).join('-') };
};

export const safeParse = (data: any) => {
    if (typeof data !== 'string' || data.trim() === '') return data ?? [];
    try {
        return JSON.parse(data);
    } catch (e) {
        console.error("JSONの解析に失敗しました。不正なデータです:", data);
        return [];
    }
};

/**
 * 失注先が分からないときに入れる値。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **空文字や `null` にしないための値である。**
 *   ⚠️ 失注先が空のままだと「要回答」に数えられ続け、
 *     ⚠️ **答えようがないのに件数が減らない**。
 *
 * ⚠️ 判定は `!competitor_name || competitor_name === 'null'` なので
 *   ⚠️ **空文字と 'null' 以外なら何でも外れる**が、
 *     ⚠️ 既存データに `不明` が62件あるので**それに揃える**。
 *     ⚠️ 表記を増やすと集計で分かれてしまう。
 *
 * ⚠️ 同じ判定が次の3か所にある。**片方だけ直さないこと。**
 *     frontend/src/components/database/DatabaseOrder.tsx
 *     frontend/src/components/LostStatusList.tsx
 *     backend-express/src/features/menu.ts
 * ─────────────────────────────────────────────
 */
export const UNKNOWN_COMPETITOR = '不明';

/**
 * 勝因・敗因の入力欄（TableStatus.tsx）で使う列。
 *
 * ⚠️⚠️ **列は master_data にしか無い**（2026-09-17 の SQL）。
 *   ⚠️ 入力欄も `category === 'order'` のときだけ出すこと。
 *     ⚠️ 建売・中古から送ると `Unknown column` で**保存がまるごと失敗する**
 *       （列の許可リストは3テーブル共通のため）。
 *
 * ⚠️ 「敗因」は**新しい列ではない。** 既存の
 *   `customized_input_01JSE7H4MQES619NBWX6PQDFRH` をそのまま使う（指示）。
 *   ⚠️ ラベルが変わるだけなので過去の入力も活きる。
 * ⚠️ 「競合を選択」も既存の `competitor_name`（失注先と同じ列）。
 */
export const LOSE_REASON_KEY = 'customized_input_01JSE7H4MQES619NBWX6PQDFRH';
export const WIN_REASON_KEY = 'competitor_win_reason';
export const PRICE_GAP_KEY = 'competitor_price_gap';
export const SALES_PERSON_KEY = 'competitor_sales_person';
export const COUNTERMEASURE_KEY = 'competitor_countermeasure';
export const RIVAL_CAMPAIGN_KEY = 'competitor_campaign';

/** 詳細な他決・失注理由（複数選択）の列 */
export const LOST_DETAIL_KEY = 'customized_input_01JRF9CZSW65A151WR30NA4PB3';

/** 失注理由の列 */
export const LOST_REASON_KEY = 'competitor_lost_contract_reason';

/** 競合他社（失注先）の列。⚠️ 契約済みの「競合を選択」も同じ列 */
export const COMPETITOR_KEY = 'competitor_name';

/**
 * 失注理由の選択肢。
 *
 * ⚠️⚠️ **入力側（TableStatus.tsx）と絞り込み側（LostStatusList.tsx）で共有する。**
 *   ⚠️ 以前は別々に書かれており、絞り込み側だけ **`音信普通`** という
 *     ⚠️ **誤字**になっていた（正しくは `音信不通`。実データ117件）。
 *   ⚠️ そのため**「音信普通」で絞ると必ず0件**だった（2026-09-17 に解消）。
 *
 * ⚠️ 並びは入力側に合わせてある。⚠️ **値を変えると既存データと突き合わなくなる。**
 */
export const LOST_REASON_OPTIONS = [
    '競合負け', '計画中止', '身内の反対', '音信不通', '建築エリア外', 'その他',
] as const;

/** ⚠️ 競合の情報を尋ねる失注理由。⚠️ これ以外では失注先も敗因も聞かない */
export const LOST_TO_COMPETITOR = '競合負け';

/**
 * 失注（競合負け）で埋めてほしい項目。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **ここが唯一の定義である。**
 *   ⚠️ 「未入力箇所の一覧」（`missingLostFields`）と
 *     「保存時の必須」（`statusRequiredError`）の**両方をここから作る**。
 *   ⚠️ 項目を足すときは**この配列に1行足すだけ**にすること。
 *
 * ⚠️⚠️ **`blocksSave` が2種類あるのは意図的である。**
 *   ⚠️ `true`  … 未入力だと**保存を止める**（2026-09-17 の指示で必須になったもの）
 *   ⚠️ `false` … 一覧には出すが**保存は止めない**
 *     ⚠️ 失注先・他決理由は指示で「これまで同様」だったため、
 *       ⚠️ **急に保存できなくすると既存の運用が止まる。**
 *
 * ⚠️ `label` は**画面にそのまま出る**。
 *   ⚠️ 一覧では「〇〇未入力」、保存時は「必須項目が未入力です:〇〇」になる。
 *   ⚠️ ⚠️ **TableStatus.tsx の入力欄の見出しもこの label を使う。**
 *     ⚠️ ここだけ変えると、一覧・警告・入力欄で名前が食い違う。
 * ─────────────────────────────────────────────
 */
export type LostField = { key: string; blocksSave: boolean };

/**
 * 項目キー → 画面に出す名前。
 *
 * ⚠️⚠️ **入力欄の見出し・一覧の「〇〇未入力」・保存時の警告が、すべてここを見る。**
 *   ⚠️ 名前を変えるときは**ここだけ**直すこと。
 * ⚠️ `competitor_name` は契約済みの画面では「競合」と出すが、
 *   ⚠️ **一覧では常に「失注先」**なのでこちらを正とする
 *   （契約済みの見出しは `competitorPicker('競合')` で個別に渡している）。
 */
export const FIELD_LABEL: Record<string, string> = {
    [COMPETITOR_KEY]: '失注先',
    [LOST_DETAIL_KEY]: '他決理由',
    [LOSE_REASON_KEY]: '敗因',
    [WIN_REASON_KEY]: '勝因',
    [PRICE_GAP_KEY]: '価格差',
    [SALES_PERSON_KEY]: '他社営業',
    [COUNTERMEASURE_KEY]: '今後の対策',
    [RIVAL_CAMPAIGN_KEY]: '他社のキャンペーン',
};

/** ⚠️ 項目キーから画面の名前を引く。⚠️ 見つからなければキーをそのまま返す */
export const lostFieldLabel = (key: string): string => FIELD_LABEL[key] ?? key;

/**
 * 価格差の単位。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **入力値はそのまま保存する。単位の換算はしていない。**
 *   ⚠️ `competitor_price_gap` は TEXT で、⚠️ **画面に打った数字がそのまま入る。**
 *   ⚠️ そのため ⚠️ **この表示だけが「何の単位か」を決めている。**
 *
 * ⚠️⚠️ **ここを変えると、既に入力済みのデータの意味まで変わる。**
 *   ⚠️ 例）`500` は「500万円」から「500円」になってしまう。
 *   ⚠️ 変えるときは**既存データの換算を必ず併せて考えること。**
 *
 * ⚠️ 契約済み側と失注側の**両方**がこれを使う（同じ列に入るため）。
 * ⚠️ ⚠️ **プレースホルダには書かない。** 入力すると消えて分からなくなる。
 * ─────────────────────────────────────────────
 */
export const PRICE_GAP_UNIT = '万円';

/**
 * ⚠️⚠️ **一覧の「未入力箇所」に出す項目。並び順もこのとおりに出る。**
 *   ⚠️ **任意の項目（他社営業・他社のキャンペーン）は入れないこと。**
 *     ⚠️ 入れると**埋めようのない項目で要回答が減らなくなる。**
 *
 * ⚠️⚠️ **2026-09-18 に価格差・今後の対策をこの一覧から外した**（指示）。
 *   ⚠️ 必須は ⚠️ **他決理由と敗因の2つだけ**になった。
 *   ⚠️ ⚠️ **一覧（要回答）からも外している。**
 *     ⚠️ **残すと要回答が減らない。** 新しい列なので**既存が全件空**で、
 *       ⚠️ ローカルの実測では **328件中89件**が永久に要回答のままだった。
 *     ⚠️ ⚠️ **必須と要回答は必ず同じ顔ぶれにすること。**
 *       ⚠️ 片方だけ減らすと、⚠️ **一覧に出るのに直しようがない**
 *         （または**直したのに件数が減らない**）状態になる。
 *   ⚠️ 入力欄そのものは残してある（⚠️ **任意項目**として）。
 *
 * ⚠️ 失注先は ⚠️ **要回答に残す**（2026-09-18 に利用者が決定）。
 *   ⚠️ 2026-09-17 より前から要回答の対象で、⚠️ **「失注先不明」ボタンはそのためにある。**
 *   ⚠️ ただし ⚠️ **保存は止めない**（`blocksSave: false`）。従来どおり。
 *
 * ⚠️⚠️ **② の menu.ts と ① の menu.php の `LOST_REQUIRED_COLUMNS` と同じ顔ぶれにすること。**
 *   ⚠️ 食い違うと**メニューのバッジと失注一覧の件数が合わない。**
 */
export const LOST_FIELDS: LostField[] = [
    { key: COMPETITOR_KEY, blocksSave: false },
    { key: LOST_DETAIL_KEY, blocksSave: true },
    { key: LOSE_REASON_KEY, blocksSave: true },
];

/**
 * 失注（競合負け）で、保存のときだけ必須にする項目（v2.2.335）。
 *
 * ⚠️⚠️ **「要回答」（`missingLostFields`・失注一覧・メニューのバッジ）には入れない。**
 *   ⚠️ 入れると、今ある競合負けのお客様が全員「今後の対策 未入力」で要回答に積み上がる
 *     （2026-09-18 に一覧から外したのと同じ理由）。② の menu.ts・① の menu.php も直す必要が出る。
 *   ⚠️ そのため `LOST_FIELDS` には足さず、`statusRequiredError` だけが見る。
 * ⚠️ 今後の対策は「IS架電時に聞き取り」のチェックでも埋まる（`IS_HEARD_TEXT`。TableStatus.tsx）。
 */
export const LOST_SAVE_ONLY_FIELDS: LostField[] = [
    { key: COUNTERMEASURE_KEY, blocksSave: true },
];

/**
 * 「IS架電時に聞き取り」（v2.2.335）。インサイドセールスの架電で競合負けが分かり、商談をしていないとき。
 * ⚠️ チェックを入れると今後の対策（competitor_countermeasure）にこの文が入る。⚠️ 新しい列は作らない。
 *   チェックが付いているかは「今後の対策にこの文が入っているか」で決める（`hasIsHeard`）。
 */
export const IS_HEARD_TEXT = 'IS架電時に聞き取り';

/** 今後の対策に「IS架電時に聞き取り」が入っているか */
export const hasIsHeard = (countermeasure: unknown): boolean => String(countermeasure ?? '').includes(IS_HEARD_TEXT);

/**
 * チェックを付けた・外したときの今後の対策。
 * ⚠️ 付ける：空ならこの文だけ、書いてあれば次の行に足す。⚠️ 外す：この文の行（またはこの文）を消し、残りはそのまま。
 * ⚠️ 文字列の 'null' は空として扱う（isBlank）。
 */
export const toggleIsHeard = (countermeasure: unknown, checked: boolean): string => {
    const text = isBlank(countermeasure) ? '' : String(countermeasure);
    if (checked) {
        if (hasIsHeard(text)) return text;
        return text.trim() === '' ? IS_HEARD_TEXT : `${text.replace(/\s+$/, '')}\n${IS_HEARD_TEXT}`;
    }
    return text
        .split('\n')
        .filter((line) => line.trim() !== IS_HEARD_TEXT)
        .map((line) => line.split(IS_HEARD_TEXT).join(''))
        .join('\n')
        .trim();
};

/** ⚠️ 契約済みで埋めてほしい項目。⚠️ 勝因だけが必須（2026-09-17 の指示） */
export const WIN_FIELDS: LostField[] = [
    { key: WIN_REASON_KEY, blocksSave: true },
];

/**
 * 未入力とみなす値。
 *
 * ⚠️⚠️ **文字列の `'null'` も未入力である。**
 *   ⚠️ 一覧系の SQL は `COALESCE(..., '')` を通すが、
 *     ⚠️ **DB に文字列として `null` が入っている行が実在する。**
 *   ⚠️ `!value` だけでは拾えない。
 * ⚠️ 空白だけの入力も未入力として扱う。
 */
export const isBlank = (value: unknown): boolean => {
    const text = String(value ?? '').trim();
    return text === '' || text === 'null';
};

/**
 * 失注の「未入力箇所」。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **失注の要回答判定は、以前この5か所に写されていた。**
 *     frontend/src/components/Menu.tsx（② が数えなかったときの予備）
 *     frontend/src/components/database/DatabaseOrder.tsx（loseLength）
 *     frontend/src/components/LostStatusList.tsx（一覧の絞り込み・表示で計3回）
 *   ⚠️ **2026-09-17 にここへ集約した。** ⚠️ 判定を足すときはここだけ直す。
 *
 * ⚠️⚠️ **② の menu.ts / ① の menu.php にも同じ判定が SQL である。**
 *   ⚠️ 言語が違うので共有できない。⚠️ **3つとも直すこと。**
 *
 * ⚠️⚠️ **`競合負け` 以外では、失注理由さえ入っていれば未入力なし。**
 *   ⚠️ 計画中止・音信不通などで競合の情報を求めない。
 *
 * ⚠️ 返すのは**画面に出すラベルの配列**。⚠️ **空配列なら未入力なし。**
 * ⚠️ 期間の絞り込み（2026-06-01 以降）は**ここではしない。** 呼び出し側の仕事である。
 * ─────────────────────────────────────────────
 */
export const missingLostFields = (item: Record<string, unknown>): string[] => {
    if (isBlank(item[LOST_REASON_KEY])) return ['失注理由'];

    if (item[LOST_REASON_KEY] !== LOST_TO_COMPETITOR) return [];

    return LOST_FIELDS.filter(f => isBlank(item[f.key])).map(f => lostFieldLabel(f.key));
};

/**
 * ステータスに応じた必須項目の検査。
 *
 * ─────────────────────────────────────────────
 * ⚠️⚠️ **`handleSave()` の `requiredList` では書けない。**
 *   ⚠️ あちらは「常に必須」の固定配列で、
 *     ⚠️ **ステータス次第で必須が変わる**ものは表現できない。
 *
 * ⚠️ 未入力の項目名を返す。⚠️ **すべて埋まっていれば null。**
 *   ⚠️ 例外を投げないこと。呼び出し側は alert を出して中断するだけである。
 *
 * ⚠️⚠️ **判定に使うのは `LOST_FIELDS` / `WIN_FIELDS` の `blocksSave` だけ。**
 *   ⚠️ ⚠️ **一覧に出る項目と、保存を止める項目はわざと違う。**
 *     ⚠️ 失注先・他決理由は一覧に出すが**保存は止めない**（従来の運用を壊さないため）。
 *
 * ⚠️⚠️ **注文事業（order）以外では必ず null を返す。**
 *   ⚠️ 建売・中古には入力欄そのものを出していないため、
 *     ⚠️ 検査すると**絶対に保存できなくなる。**
 * ─────────────────────────────────────────────
 */
export const statusRequiredError = (
    information: Record<string, string>,
    category: string,
    status: string
): string | null => {
    if (category !== 'order') return null;

    /** ⚠️ 並び順のまま最初の1つを返す。⚠️ 一度に1項目だけ知らせる */
    const firstMissing = (fields: LostField[]): string | null => {
        const found = fields.find(f => f.blocksSave && isBlank(information[f.key]));
        return found === undefined ? null : lostFieldLabel(found.key);
    };

    if (status === '契約済み') return firstMissing(WIN_FIELDS);

    if (status === '失注' && information[LOST_REASON_KEY] === LOST_TO_COMPETITOR) {
        // ⚠️ v2.2.335 今後の対策も保存のときは必須（要回答には入れない。LOST_SAVE_ONLY_FIELDS のコメント）
        return firstMissing([...LOST_FIELDS, ...LOST_SAVE_ONLY_FIELDS]);
    }

    return null;
};
