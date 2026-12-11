<?php

/**
 * 移植済みリクエストを ② VPS の Express へ転送する。
 *
 * ─────────────────────────────────────────────
 * なぜ ① から ② へ転送するのか（フロントを ② に向けないのか）
 *
 *   フロントを直接 ② に向けると、② が落ちた瞬間にダッシュボード全体が
 *   止まる。移植済みが1件で185件が転送という比率でも、通り道が ② なので
 *   全部が止まる。単一障害点が増える。
 *
 *   ① を入口のままにすれば
 *     ・切り戻しはこのファイルの許可リストを空にするだけ（数秒）
 *     ・CORS の設定変更が不要（ブラウザから見た通信先は今と同じ）
 *     ・② が落ちても、下のフォールバックで ① 自身の処理に切り替わる
 *
 *   移植が大半終わった段階で、フロントを ② に向ける方式へ移ればよい。
 *   その時点なら余分な1往復も解消できる。
 * ─────────────────────────────────────────────
 *
 * ⚠️ 転送に失敗したら ① 自身のPHPで処理する（自動フォールバック）。
 *   そのため「同じ処理が2回実行されうる」。
 *   **書き込みを行うリクエストを許可リストに入れてはならない。**
 *   ② が処理を完了した直後に応答が失われると、① でも実行されて
 *   二重登録・二重更新になる。
 */

// ---------------------------------------------------------------------------
// 転送先
//
// ⚠️ ② VPS のゲートウェイURL。① 自身のURLを書くと無限ループになる。
//   .htaccess の SetEnv で上書きできる（環境ごとに変えたい場合）。
// ---------------------------------------------------------------------------
const EXPRESS_API_URL_DEFAULT = 'https://api.khg-marketing.info/api/gateway';

/**
 * ② へ転送する許可リスト。
 *
 * 書き方は3通り。用途に応じて使い分ける。
 *
 *   'menu'                   … request だけで判定する（roll / category を問わない）
 *   'property:suumo'         … request と roll が一致したときだけ
 *   'database:gift:order'    … request / roll / category がすべて一致したときだけ
 *
 * ⚠️ **roll で分岐するハンドラは、移植した roll だけを書くこと。**
 *   request だけで書くと、未移植の roll も ② へ送られる。
 *   ② は未登録として 502 を返し、① が自動フォールバックするので動きはするが、
 *   **リクエストのたびに無駄な往復とエラーログが発生する**。
 *
 * ⚠️ **参照のみのリクエストだけを書くこと。** 上記の二重実行の理由による。
 *
 * ⚠️ ここを空配列にすれば全リクエストが ① 自身の処理に戻る。
 *   移植で問題が起きたときの切り戻しは、該当行をコメントアウトするだけ。
 *
 * @return string[]
 */
function expressProxyRequests(): array
{
    return [
        // 2026-09-02 移植。いずれも ② のコンテナ内で差分比較を行い、
        // バイト単位で一致することを確認済み
        'menu',
        'header',
        'update_log',
        'callStatusList',

        // 2026-09-28 追加。参照のみ。
        // ⚠️ 判定条件は menu と同じ母集団で、返す列だけが違う。
        //   ⚠️ **menu の条件を直したら daily_action も直すこと**（両方とも ①②）。
        //
        // ⚠️⚠️ **roll まで書いていることに意味がある。**
        //   ⚠️ 'daily_action' とだけ書くと roll = 'check'（UPDATE）も転送される。
        //   ⚠️ ⚠️ **自動フォールバックがあるため、書き込みは二重に走りうる。**
        //   ⚠️ 「確認しました」の記録は ① だけで処理すること。
        'daily_action:list',

        // 2026-09-02 移植。KPI分析の参照系のみ。
        //
        // ⚠️ kpi_analyze（Claude API呼び出し＋INSERT）と
        //   kpi_analysis_delete（DELETE）は**絶対に追加しないこと。**
        //   自動フォールバックにより二重課金・履歴の二重INSERTが起きる。
        //
        // ⚠️ これらは ② 側で auth: 'master' を宣言しているため、
        //   Token ヘッダの引き継ぎ（下の forwardToExpress）が必須。
        'kpi_filter_master',
        'kpi_analysis_list',
        'kpi_analysis_get',

        // 2026-09-03 移植。roll = 'suumo' のみ。
        // ⚠️ 'property' と書かないこと。list / detail は未移植。
        'property:suumo',

        // 2026-09-03 移植。K-SNAP の参照系のみ。
        //
        // ⚠️ 'k-snap' は公開ギャラリー向け（owner を暗号化）。
        //   ② に KSNAP_OWNER_KEY / KSNAP_OWNER_IV が設定されていないと
        //   owner が空文字になり、顧客側の絞り込みが壊れる。
        //   鍵を消す・変える場合はこの行も外すこと。
        //
        // ⚠️ 書き込み系はここに書かない（自動フォールバックで二重実行される）。
        //     k-snap_show・k-snap_customer_update … v2.2.206 から expressProxyExclusive() に入れた
        //     k-snap_update（画像アップロード）    … multipart は転送しない。① のまま
        'k-snap',
        'k-snap_edit',
        'k-snap_load',
        'k-snap_customer',
        'kSnap',
        // ⚠️ v2.2.206。公開ギャラリーのログイン（参照のみ）。⚠️ 認証を要求しない（顧客向け）
        'k-snap_login',
        // ⚠️⚠️ v2.2.209。会員登録の取り込み（GAS MEMBERtoDashboard）。**書き込みだが例外として入れる。**
        //   ⚠️ 同じ inquiry_id は ②・① どちらでも二度入らない（2回目は status: exists）ので、
        //     ② が保存した直後に応答が失われて ① の handlers/member_entry.php が動いても二重登録にならない。
        //   ⚠️ ② が落ちたときは ① の PHP が保存する（GAS も ② に直接送れなかったときここへ送り直す）。
        //   ⚠️ expressProxyExclusive() には入れないこと（入れると ① の予備が動かない）。
        'member_entry',
        // ⚠️ v2.2.210。ハウジングバザールの取り込み（GAS HousingBtoDashboard）。⚠️ member_entry と同じ理由で例外として入れる
        //   （同じ inquiry_id は二度入らない。⚠️ ① の予備は handlers/housing_bazar_entry.php）
        'housing_bazar_entry',
        // ⚠️ v2.2.211。カゴスマ・タテルヤの取り込み（GAS KagosumatoDashboard）。⚠️ member_entry と同じ理由で例外として入れる
        //   （同じ inquiry_id は二度入らない。⚠️ ① の予備は handlers/kagosuma_entry.php）
        'kagosuma_entry',
        // ⚠️ v2.2.212。土地新着ネットの取り込み（GAS TochishinchakuToDashboard）。⚠️ member_entry と同じ理由で例外として入れる
        //   （同じ inquiry_id は二度入らない。⚠️ ① の予備は handlers/tochishinchaku_entry.php）
        'tochishinchaku_entry',
        // ⚠️ v2.2.214。マイホームズの取り込み（GAS MyhomestoDashboard）。⚠️ member_entry と同じ理由で例外として入れる
        //   （同じ inquiry_id は二度入らない。⚠️ ① の予備は handlers/myhomes_entry.php）
        'myhomes_entry',
        // ⚠️ v2.2.216。簡単見積もり（2L・JH）・オーナーズハウスの見学予約。⚠️ member_entry と同じ理由で例外として入れる
        //   ⚠️ ① の予備は handlers/estimate_entry.php・owners_house_reservation.php。
        //   ⚠️ 見積もりは campaign_form と同じく、② が保存した直後に応答が失われて ① が動くと二重になりうる
        //     （① の campaign_form.php が「② が10分以内に保存した同じ人」を飛ばすので、見積もりは防げる）
        'estimate_entry',
        'owners_house_reservation',
        // ⚠️ v2.2.217。Claudeによる分析（Dashboard からの自由分析）。⚠️ ② のみ（① に PHP 版は無い）
        'ai_analysis_start',
        'ai_analysis_list',
        'ai_analysis_get',
        'ai_analysis_delete',
        // ⚠️ v2.2.268。レポートの共有（/report?k=…）。⚠️ ② のみ（① に PHP 版は無い）
        'shared_report_create',
        'shared_report_get',
        'shared_report_list',
        'shared_report_revoke',
        // ⚠️ v2.2.221。不動産企画係（realty）のデータ。② で本人と担当事業を確かめる
        //   ⚠️ 読み出しは ② に届かなければ ① の PHP が代わりに処理する（① でも同じ確認をする）
        'planner:lead',
        'planner:summary',
        'broker:list',
        'broker:report',
        'broker:customer',
        'broker:update',
        'activity:history',
        'activity:notice',
        'activity:read',
        // ⚠️ v2.2.223。設定・週次行動計画・コンプライアンス。⚠️ ① に PHP は無い（② だけ）。expressProxyExclusive() にも入れてある
        'planner:state',
        'planner:settings',
        'planner:weekly',
        'planner:compliance',
        // ⚠️ v2.2.224。以前のアプリのバックアップの取り込み（マスターだけ）。⚠️ ② だけ。expressProxyExclusive() にも入れてある
        'planner:import_check',
        'planner:import_records',
        'planner:import_finish',
        // ⚠️ v2.2.225。以前のアプリから移す画面の読み出し（② だけ）。expressProxyExclusive() にも入れてある
        'planner:records',
        // ⚠️ v2.2.226。今日の架電キュー・架電ナビ・通話記録（② だけ）。expressProxyExclusive() にも入れてある
        'planner:call_mark',
        'planner:call_undo',
        'planner:navi_save',
        'planner:call_logs',
        'planner:call_logs_import',
        'planner:practice_logs_import',
        // ⚠️ v2.2.248: 売り反響の媒介紐付（台帳の作成を1つのトランザクションで。② だけ）
        'planner:ledger_link',
        // ⚠️ v2.2.258: 媒介獲得台帳といえらぶの物件の候補・今すぐ突き合わせ（② だけ）
        'broker:ielove_candidates',
        'broker:ielove_match',
        // ⚠️ v2.2.260: いえらぶの物件一覧（CSV）の取り込み（② だけ）
        'planner:ielove_import',
        'planner:ielove_import_status',
        // ⚠️ v2.2.239。中古リノベの今日の架電キュー（② だけ）。expressProxyExclusive() にも入れてある
        'callq_used:list',
        'callq_used:mark',
        // ⚠️ v2.2.227。個人情報削除（元に戻せない・② だけ）。expressProxyExclusive() にも入れてある
        'privacy_erase:master:order',
        'privacy_erase:master:spec',
        'privacy_erase:master:used',
        'privacy_erase:inquiry:order',
        'privacy_erase:inquiry:spec',
        'privacy_erase:inquiry:used',
        // ⚠️ v2.2.257。面談アンケート（survey）のスタッフの画面（② だけ。旧 API の demand: survey_list・staff_list の置き換え）。
        //   expressProxyExclusive() にも入れてある。⚠️ ① の handlers/survey.php（request: 'survey'）とは別物
        //   ⚠️ お客様の画面（interview_survey_public）は ① を通らず ② へ直接送る（before_survey_entry と同じ）
        'interview_survey:customers',
        'interview_survey:staff',
        'interview_survey:link',

        // 2026-09-03 移植。旧API（dashboard/api/ の demand 形式）から
        // request 形式へ移したもの。
        //
        // ⚠️ 公開ギャラリー（顧客向け）も使っている。
        //   認証を要求すると顧客側が止まる。
        'shop_list',

        // -----------------------------------------------------------------
        // 2026-09-03 新規。Instagram 公式アンバサダー管理。
        //
        // ⚠️⚠️ **移植ではなく、最初から Express のみで実装した機能である。**
        //   PHPハンドラが存在しないため、上記の「書き込み系を入れてはいけない」
        //   という制約が**当てはまらない。**
        //
        //   ① が自動フォールバックしても実行するPHPが無く、404 になるだけで
        //   二重実行にならない。そのため insert / update / sync も含めて
        //   request 名だけで許可してよい。
        //
        // ⚠️ 逆に、この機能に**PHPハンドラを作ってはいけない。**
        //   作った瞬間に二重実行の危険が生まれる。
        //
        // ⚠️ ② が落ちるとこの画面だけ動かなくなる（フォールバック先が無い）。
        //   他の画面には影響しない。
        // -----------------------------------------------------------------
        'ambassador_list',
        'inquiry_ambassador',
        'ambassador_master',

        // ⚠️ 2026-10-01 追加（v2.2.159）。営業別の契約率（日報）。
        //   ⚠️⚠️ **① に PHP ハンドラは無い。** ⚠️ expressProxyExclusive() にも入れてある。
        'staff_contract',
        // ⚠️ v2.2.360 営業別契約率の GET（② だけ。db.php の GET_ALLOWED_REQUESTS にもある）
        'staff_contract_rate',

        // -----------------------------------------------------------------
        // 2026-10-05 移植（v2.2.163）。スタッフ管理（EditAuth / EditStaff）。
        //
        // ⚠️⚠️ **header_edit_auth.php は全スタッフの api_token と password を
        //   認証なしで返していた。** ⚠️ ② では列を明示し、権限も確認する。
        //   ⚠️ ① の PHP も同じ版で列を絞った（⚠️ フォールバック時に漏れないように）。
        //
        // ⚠️ 書き込み系（insert / auth_update）と②専用（access_time）は
        //   ⚠️⚠️ **expressProxyExclusive() にも入れてある。**
        //   ⚠️ 特に header_auth_update は ⚠️⚠️ **① へ流すと brand が空で上書きされ、
        //     その人の権限が消える**（① は `brand` しか扱えないため）。
        // -----------------------------------------------------------------
        'header_edit_auth',
        'header_auth_access_time',
        'header_auth_insert',
        'header_auth_update',
        'header_staff_edit',
        'header_staff_insert',
        'header_staff_update',

        // ⚠️ 2026-10-01 追加（v2.2.157）。台帳のKPI（歩留まり）。
        //
        // ⚠️⚠️ **入れ忘れていて、画面の歩留まりが出ていなかった。**
        //   ⚠️ ⚠️ **① は handlers/ambassador_kpi.php を探して 404 を返す。**
        //     ⚠️ 画面側は KPI の失敗で止まらない作りにしてあるため、
        //     ⚠️⚠️ **台帳は普通に表示され、数字だけが出ない**という症状になった。
        //   ⚠️ ⚠️ **②専用の request を足したら、ここと expressProxyExclusive() の
        //     両方に書くこと。**
        'ambassador_kpi',

        // ⚠️ ambassador_inquiry（公開フォームからの反響受付）は**入れない。**
        //   フォームは ② を直接叩くため、① を経由しない。
        //   ここに入れても使われず、① 経由で叩ける口を増やすだけになる。

        // -----------------------------------------------------------------
        // 2026-09-06 新規。お友達紹介キャンペーンの反響管理。
        //
        // 上のアンバサダーと同じ理由で、書き込み系（update / sync）を
        // 含めて許可してよい。PHPハンドラが存在しないため、
        // 自動フォールバックしても 404 になるだけで二重実行にならない。
        //
        // ⚠️⚠️ **`introductory`（GAS からの反響受付）は入れないこと。**
        //   こちらは ① に **PHPハンドラが実在する**
        //   （backend/src/handlers/introductory.php）。② 側に同名の実装は
        //   無いため、入れても転送されず意味が無い。
        //   仮に ② 側にも実装した場合は、自動フォールバックで二重実行の
        //   経路ができる（今は dedupKey の UNIQUE キーが効くので重複行には
        //   ならないが、その防御に頼る構成にしてはいけない）。
        //   名前が似ているだけの別物である。
        //     introductory         … ① の PHP が処理する（受付）  ← 入れない
        //     inquiry_introductory … ② の Express が処理する（画面）← 入れる
        // -----------------------------------------------------------------
        'inquiry_introductory',

        // -----------------------------------------------------------------
        // 2026-09-16 移植。キャンペーンフォームの設定（form_table）。
        //
        // ⚠️⚠️ **移植元は dashboard の PHP ではない。**
        //   `https://khg-marketing.info/api/` の index.php で、
        //   ルーティングに `Authorization` ヘッダを使う別APIである
        //   （form_list / form_edit / form_post / form_update / form_database）。
        //   ⚠️ dashboard 側に同名の PHP ハンドラは無いため、
        //     自動フォールバックしても 404 になるだけで二重実行にならない。
        //
        // ⚠️⚠️ **`public` と `entry` を入れてはいけない。**
        //   ⚠️ あの2つは**公開フォームが ② を直接叩く**ためのもので、
        //     ① を経由しない。ここに入れても使われず、
        //     **認証なしの口を ① 側にも増やすだけ**になる。
        //   ⚠️ 公開フォームの退避先は ① の `khg-marketing.info/api/`
        //     （こことは別のPHP）である。混同しないこと。
        // -----------------------------------------------------------------
        'campaign_form:list',
        'campaign_form:detail',
        'campaign_form:insert',
        'campaign_form:update',
        'campaign_form:master',

        // -----------------------------------------------------------------
        // 2026-09-16 移植。他社広告ライブラリ（meta_ads）。
        //
        // ⚠️⚠️ **request 名だけで書いてはいけない。**
        //   ⚠️ 移植元の PHP（backend/src/handlers/meta_ads.php）は
        //     **1つの request で読み書きを兼ねていた**（`id` があれば更新）。
        //   ⚠️ request だけで許可すると、書き込みも ② へ流れる。
        //
        // ⚠️ PHP ハンドラは**残してある**。この2行を消せば即座に ① へ戻る。
        //   ⚠️ そのため `bookmark` は expressProxyExclusive() にも入れている
        //     （転送失敗で ① にも流れると、二重に更新される経路ができる）。
        // -----------------------------------------------------------------
        'meta_ads:list',
        'meta_ads:bookmark',

        // -----------------------------------------------------------------
        // 2026-09-16 移植。失注一覧（参照のみ）。
        //
        // ⚠️ ① に PHP ハンドラが実在する（lostList.php）。この行を消せば即座に戻る。
        // ⚠️ 書き込みは無いので expressProxyExclusive() へは入れない。
        // -----------------------------------------------------------------
        'lostList',

        // -----------------------------------------------------------------
        // 2026-09-18 移植。競合サマリー（参照のみ）。
        //
        // ⚠️ ① に PHP ハンドラが実在する（competitor.php）。この行を消せば即座に戻る。
        // ⚠️ 書き込みは無いので expressProxyExclusive() へは入れない。
        // ⚠️⚠️ **master_data に勝因・敗因の5列が要る**（v2.2.136 の SQL）。
        // -----------------------------------------------------------------
        'competitor',

        // -----------------------------------------------------------------
        // 2026-09-19 移植。ブラックリスト名簿の編集。
        //
        // ⚠️⚠️ **insert / update は書き込みだが expressProxyExclusive() には入れない。**
        //   ⚠️ ① に PHP ハンドラが3本とも実在する（header_blacklist_*.php）。
        //   ⚠️ ② が落ちても ① へフォールバックして動く。
        //   ⚠️ 転送が成功した時点で ① 側は実行しないので二重書き込みにはならない。
        // -----------------------------------------------------------------
        'header_blacklist_edit',
        'header_blacklist_insert',
        'header_blacklist_update',

        // -----------------------------------------------------------------
        // 2026-09-30 移植。反響の付帯情報の更新（同期サービス sync が呼ぶ）。
        //
        // ⚠️⚠️ **書き込みだが expressProxyExclusive() には入れない。**
        //   ⚠️ ① に PHP ハンドラが実在する（inquiry_update.php）。
        //   ⚠️ ② が落ちても ① へフォールバックして動く。
        //   ⚠️ 転送が成功した時点で ① 側は実行しないので二重書き込みにはならない。
        //
        // ⚠️⚠️ **roll まで書くこと。** `'inquiry_update'` とだけ書くと、
        //   ⚠️ 今後 ① にだけ足した roll も ② へ送られ、毎回502で往復する。
        //
        // ⚠️ 呼び出し元がサーバーのため **Token ヘッダは付かない。**
        //   ⚠️ ② 側も `auth: 'none'` で登録してある。
        // -----------------------------------------------------------------
        'inquiry_update:robo',
        'inquiry_update:before_survey',
        'inquiry_update:sync',
        'inquiry_update:sync_error',
        'inquiry_update:note',
        'inquiry_update:duplicate',
        'inquiry_update:new_customer',

        // -----------------------------------------------------------------
        // 2026-09-21 移植。他社資料一覧（参照のみ）。
        //
        // ⚠️ ① に PHP ハンドラが実在する（competitor_pdf.php）。この行を消せば即座に戻る。
        // ⚠️⚠️ **アップロード（competitor_pdf_upload）は ① に残す。**
        //   ⚠️ ファイルの実体は ① の uploads/competitors/ にあり、
        //     ⚠️ **② から ① のファイルシステムへは書けない。**
        //   ⚠️ multipart は shouldProxyToExpress() が転送しないが、
        //     ⚠️ **ここに書かないこと自体が防御**である。
        // -----------------------------------------------------------------
        'competitor_pdf',

        // -----------------------------------------------------------------
        // 2026-09-21 追加。分析レポート（Claude が書いた HTML）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
        //   ⚠️ そのため ⚠️ **expressProxyExclusive() にも入れてある。**
        //   ⚠️ ⚠️ **片方だけだと、② が落ちたときに ① が404を返して画面が壊れる。**
        //     ⚠️ 両方に入れておけば、502 が返って「接続できません」と出る。
        // -----------------------------------------------------------------
        'analysis_report_list',
        'analysis_report_get',
        'analysis_report_upload',
        'analysis_report_delete',

        // -----------------------------------------------------------------
        // v2.2.215 新規。オーナーズハウス募集（owners_house_application）の一覧と過去メールの取り込み。
        //
        // ⚠️ ① に PHP ハンドラは無い（② だけ）。⚠️ 転送の許可リストと expressProxyExclusive() の両方に入れてある。
        // ⚠️⚠️ **フォームからの受付 `owners_house_application`（写真付き・multipart）はどちらにも入れない。**
        //   ⚠️ ① の handlers/owners_house_application.php が受ける（写真の置き場所が ① のため）。
        // -----------------------------------------------------------------
        'owners_house_application_list',
        'owners_house_application_import',
        // ⚠️ v2.2.355 会員登録の住所に建物名を足す（GAS MemberAddressBackfill。合い言葉。② だけ。features/memberEntry/addressBackfill.ts）
        'member_address_backfill',
        // v2.2.283 新規。オーナーズハウス・モデルハウスの物件（ownershouse）の一覧・1件。読み取り・認証なし。⚠️ ① に PHP ハンドラは無い（② だけ）
        'owners_house_list',
        'owners_house_detail',
        // v2.2.284 新規。オーナーズハウスの管理画面（一覧・保存）。⚠️ ① に PHP ハンドラは無い（② だけ）
        'owners_house_admin_list',
        // ⚠️ v2.2.324: 上の一覧を30件ずつ（GET。② だけ）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'owners_house_admin_page',
        // ⚠️ v2.2.326: 期間・月のぶんだけ読む（GET。② だけ。予備は今までの POST の customer・shop・calendar・update_log）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'customer_period',
        'shop_period',
        'calendar_month',
        'update_log_page',
        'owners_house_admin_save',
        // v2.2.285 新規。オーナーズハウスの画像1枠の登録・削除。⚠️ ① に PHP ハンドラは無い（② だけ）
        'owners_house_admin_image',

        // v2.2.236 新規。LIFULL HOME'S の査定依頼メール → 売り反響（brokerage_listings）。⚠️ ① に PHP ハンドラは無い（② だけ）
        //   ⚠️ GAS（HomesSaleAssessmentToDashboard）は ② に直接送る。① を通る経路は確認用
        'homes_sale_assessment_entry',
        // v2.2.318 新規。ALLGRIT の事前アンケートのメール → 反響の remarks に足す。⚠️ ① に PHP ハンドラは無い（② だけ）
        //   ⚠️ GAS（AllgritOrderSurveyMail）は ② に直接送る。① を通る経路は確認用
        'allgrit_order_survey',

        // -----------------------------------------------------------------
        // 2026-10-06 新規（v2.2.168）。住宅ローン金利（loan_product / loan_rate）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
        //   ⚠️ ⚠️ **expressProxyExclusive() にも入れてある。片方だけにしないこと。**
        // -----------------------------------------------------------------
        'loan_rate_latest',
        'loan_rate_upload',
        // ⚠️ v2.2.240。金利データ（プラン別金利）。⚠️ ② だけ（① に PHP は無い）。upload は書き込み（Master だけ）
        'loan_plan_rate_list',
        'loan_plan_rate_upload',
        // ⚠️ v2.2.242: セキュリティログの一覧（Master。features/securityLog.ts）
        'security_log_list',
        // ⚠️ v2.2.319: システム管理の6画面を30件ずつ（GET。② だけ。features/headerPages.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'header_staff_page',
        'header_auth_page',
        'header_shop_page',
        'security_log_page',
        'sync_log_page',
        'access_log_page',
        // ⚠️ v2.2.320: キャンペーンサマリーを期間の分だけ（GET。② だけ。features/campaignSummaryPage.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'campaign_summary',
        'campaign_summary_customers',
        // ⚠️ v2.2.330: 競合サマリーを30件ずつ・カードを20件ずつ（GET。② だけ。features/competitorSummary.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'competitor_summary',
        'competitor_cards',
        // ⚠️ v2.2.332: チームサマリー（GET。② だけ。features/teamSummary/）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'team_summary_options',
        'team_summary_medium',
        'team_summary_campaign',
        'team_summary_monthly',
        'team_summary_staff',
        'team_summary_persona',
        // ⚠️ v2.2.355: チームサマリーの Meta 広告（GET。② だけ。features/teamSummary/meta.ts）
        'team_summary_meta',
        // ⚠️ v2.2.356: チームサマリーの市況情報（GET。② だけ。features/teamSummary/market.ts）
        'team_summary_market',
        // ⚠️ v2.2.336: ISカレンダーの1週間分（GET。② だけ。features/inside.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'inside_week',
        // ⚠️ v2.2.337: 4半期サマリー（GET。② だけ。features/quarterSummary/）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'quarter_summary',
        // ⚠️ v2.2.344: マーケティング用（GET。② だけ。features/marketing/quadrant.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'marketing_quadrant',
        // ⚠️ v2.2.373: マーケティング用の消化予算（GET。② だけ。features/marketing/adBudget.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'marketing_ad_budget',
        // ⚠️ v2.2.347: カレンダーのイベント内容の候補（GET）・社内キャンペーンの保存（POST）。② だけ（features/calendarContents.ts）。⚠️ 候補は db.php の GET_ALLOWED_REQUESTS にも入れてある
        'calendar_contents_suggest',
        'internal_campaign_save',
        // ⚠️ v2.2.339: 左のメニュー（GET）・ユーザーごとの画面の状態（GET・保存は POST）。② だけ。⚠️ GET の2つは db.php の GET_ALLOWED_REQUESTS にも入れてある
        'menu_items',
        'user_state',
        'user_state_save',
        // ⚠️ v2.2.342: ブックマーク（GET・登録は POST。② だけ。staff.bookmarks）。⚠️ GET の bookmarks は db.php の GET_ALLOWED_REQUESTS にも入れてある
        'bookmarks',
        'bookmark_save',
        // ⚠️ v2.2.259: sync の実行結果（② だけ。Master）。⚠️ 書き込み（sync_log:write）は sync が ② へ直接送るので入れない
        'sync_log_list',
        // ⚠️ v2.2.266: 画面のアクセス記録（features/accessLog.ts）。access_log は書き込み（② だけ）、access_log_list は Master
        'access_log',
        'access_log_list',
        // ⚠️ v2.2.266: heartbeat を ② へ移した。⚠️ ① に heartbeat.php があるので expressProxyExclusive には入れない（② が止まったら ① が staff.heartbeat だけ更新する）
        'heartbeat',
        // ⚠️ v2.2.243: 予算テーブル（Master / BrandAdmin。features/budgetTable.ts）。upload は書き込み（budget へ INSERT）
        'budget_table_list',
        'budget_table_upload',

        // -----------------------------------------------------------------
        // 2026-09-22 新規。SatBaseサマリー（物件台帳）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
        //   ⚠️ ⚠️ **expressProxyExclusive() にも入れてある**（分析レポートと同じ理由）。
        // -----------------------------------------------------------------
        'satbase_list',
        'satbase_update',
        // ⚠️ v2.2.170 新規。物件更新（CSV 取り込み）。⚠️ Master だけ（② の auth: 'master'）
        'satbase_import',

        // -----------------------------------------------------------------
        // 2026-09-16 移植。キャンペーン別集計（参照のみ）。
        //
        // ⚠️ ① に PHP ハンドラが実在する（campaignSummary.php）。
        //   この行を消せば即座に ① へ戻る。
        // ⚠️ 書き込みは無いので expressProxyExclusive() へは入れない。
        // -----------------------------------------------------------------
        'campaignSummary',

        // -----------------------------------------------------------------
        // 2026-10-08 移植（v2.2.174）。月次日報（DailyReports.tsx。参照のみ）。
        //
        // ⚠️ ① に PHP ハンドラが実在する（daily_report.php）。
        //   この行を消せば即座に ① へ戻る。
        // ⚠️ 書き込みは無いので expressProxyExclusive() へは入れない。
        // -----------------------------------------------------------------
        'daily_report',

        // -----------------------------------------------------------------
        // 2026-09-07 移植。顧客詳細モーダルの初期データ（参照のみ）。
        //
        // ⚠️⚠️ **category を明示した3件だけを書くこと。**
        //   `'information'` と request だけで書いてはいけない。
        //   この request は roll で書き込み系に分岐するため、
        //   request だけで許可すると以下がすべて ② へ送られる。
        //
        //     customer_info        … master_data の upsert
        //     update_call_log      … call_sheet の upsert
        //     update_interview_log … interview_sheet の upsert
        //     log                  … master_data_log への INSERT
        //
        //   これらは ① にPHPハンドラが実在するため、② が処理を完了した
        //   直後に応答が失われると ① でも実行され**二重登録**になる。
        //
        // ⚠️ customer_info は multipart/form-data で送られてくるため、
        //   そもそも上の shouldProxyToExpress() が転送を拒否する。
        //   ただし「拒否されるから安全」に頼らず、許可リストにも入れない。
        //
        // 書き方は 'request:roll:category'。roll 無しは空にする
        'information::order',
        'information::spec',
        'information::used',

        // -----------------------------------------------------------------
        // 2026-09-07 移植。家族情報（FamilyInfo.tsx）。
        //
        // 旧API（dashboard/api/ の demand 形式）から request 形式へ移したもの。
        //
        // ⚠️⚠️ 現行 backend/ に **PHPハンドラが存在しない**（旧APIの実体は
        //   リポジトリ管理外。backup/back/20260625/ にバックアップのみ）。
        //   そのためアンバサダー／紹介キャンペーンと同じ扱いになり、
        //   書き込み（roll = 'update'）を含めて request 名だけで許可してよい。
        //   ① が自動フォールバックしても実行するPHPが無く、404 になるだけで
        //   二重実行にならない。
        //
        // ⚠️ 逆に、`backend/src/handlers/family_info.php` を
        //   **作ってはいけない。** 作った瞬間に二重実行の危険が生まれる。
        //
        // ⚠️ ② が落ちると家族情報モーダルだけが動かなくなる。
        //   顧客詳細の他の項目には影響しない。
        // -----------------------------------------------------------------
        'family_info',

        // -----------------------------------------------------------------
        // 2026-09-08 新規。AIデジタル資金計画書。
        //
        // 家族情報と同じく ① に **PHPハンドラが存在しない**ため、
        // 書き込み（roll = 'save'）を含めて request 名だけで許可してよい。
        //
        // ⚠️ `backend/src/handlers/funding_plan.php` を**作ってはいけない。**
        //
        // ⚠️⚠️ save は **master_data も更新する**（年収・自己資金・家賃・
        //   光熱費・月々支払・土地予算・希望坪数の7項目）。
        //   ② が処理を完了した直後に応答が失われても、① には実行するPHPが
        //   無いため二重実行にはならない。
        //   ⚠️ ただし将来 ① 側に同名のハンドラを作ると、
        //     **顧客台帳が二重に書き換わる**経路ができる。
        // -----------------------------------------------------------------
        'funding_plan',

        // -----------------------------------------------------------------
        // 2026-09-09 新規。集客サマリー（header/EventSummary.tsx）。
        //
        // ⚠️ 参照のみ（event_calendar / event_db / master_data / budget）。
        // ⚠️ ① に PHPハンドラが存在しないため、転送に失敗すると 404 になる。
        //   `backend/src/handlers/event_summary.php` を**作ってはいけない。**
        // -----------------------------------------------------------------
        'event_summary',

        // -----------------------------------------------------------------
        // 2026-09-09 移植。反響一覧の初期データ（ListOrder / ListKaeru / ListResale）。
        //
        // ⚠️ 参照のみ。転送に失敗したら ① で処理してよい。
        //
        // ⚠️ `list` は roll でも分岐する。**すべて ② に登録済み**
        //   （参照 / insert / black / tag / shop_change / staff_change / event）。
        //
        // ⚠️⚠️ **roll を1つでも登録し忘れると ② が「ループ検知」で 502 を返す。**
        //   2026-09-10 に `roll = 'event'` の登録漏れで実際に起きた。
        //   ① がフォールバックするので画面は動くが、
        //   往復が無駄になり ① と ② の両方のログが汚れる。
        //   ⚠️ 症状: ② のログに
        //     「ループ検知: ① から転送された "list" が ② に未登録です」
        //   ⚠️ roll を追加するときは ② の registry.ts への登録を先に済ませること。
        //
        // ⚠️ 書き込み系の roll は expressProxyExclusive() にも入れている。
        //   ⚠️ ただし `event` は入れていない（update が冪等なため）。
        //     理由は backend-express/src/features/list/event.ts のコメント参照。
        // -----------------------------------------------------------------
        'list',

        // -----------------------------------------------------------------
        // 2026-09-09 移植。店舗別動向（ShopTrendOrder / ShopTrendKaeru /
        // ShopTrendResale）。
        //
        // ⚠️ 参照のみ。roll で分岐しないので request 名だけで書いてよい。
        // -----------------------------------------------------------------
        'shopTrend',

        // -----------------------------------------------------------------
        // 2026-09-09 新規。集客イベントの広告費入力（header/EventBudget.tsx）。
        //
        // ⚠️ ① に PHP ハンドラが存在しない。書き込み（roll = 'save'）も
        //   request 名だけで許可してよい（転送失敗時は 404 になるだけ）。
        // ⚠️ `backend/src/handlers/event_budget.php` を**作ってはいけない。**
        //   budget には UNIQUE キーが無く、二重実行で同じ行が2組できる。
        // -----------------------------------------------------------------
        'event_budget',

        // -----------------------------------------------------------------
        // 2026-09-09 移植。ランク管理（RankOrder / RankKaeru / RankResale）と
        // 商談ステップ（InterviewLog）。
        //
        // ⚠️⚠️ いずれも ① に PHP ハンドラが**実在する**（消していない）。
        //   この配列から外せば即座に ① の処理へ戻る。
        //
        // ⚠️⚠️ `rank` は**1つの request で参照と書き込みを兼ねる**。
        //   書き込みのときだけフォールバックを禁止する仕組みを
        //   isExclusiveToExpress() に入れている（rankRequestIsWrite）。
        //   参照は ① にフォールバックしてよい。
        // -----------------------------------------------------------------
        'rank',
        'interviewLog',
        'interviewLog_update_interview',
        'contract_ex_update',

        // -----------------------------------------------------------------
        // 2026-09-10 移植。会社実績（company/Company.tsx）。
        //
        // ⚠️⚠️ どちらも ① に PHP ハンドラが**実在する**（消していない）。
        //   この配列から外せば即座に ① の処理へ戻る。
        //
        // ⚠️ `company` は参照のみ。転送に失敗したら ① で処理してよい。
        // ⚠️⚠️ `change_company_achievement` は**書き込み**なので、
        //   expressProxyExclusive() にも入れている。
        //   入れないと転送失敗時に ① でも実行され、
        //   company_achievement の upsert が二重に走る。
        //
        // ⚠️ `company` の SELECT は shop_list.parent_shop を参照する。
        //   backend/scripts/sql/2026-09-10_shop_list_parent_shop.sql を
        //   **先に実行しておくこと。** 列が無いと ② 側のクエリが落ち、
        //   フォールバックで ① に戻る（画面は動くが Express を経由しない）。
        // -----------------------------------------------------------------
        'company',
        'change_company_achievement',

        // -----------------------------------------------------------------
        // 2026-09-11 移植。販促媒体別動向（customerTrend/CustomerTrendOrder.tsx /
        // CustomerTrendKaeru.tsx）。
        //
        // ⚠️ 参照のみ。① に PHP ハンドラが実在するのでフォールバックしてよい。
        //
        // ⚠️⚠️ **`customerTrend` と request 名だけで書いてはいけない。**
        //   この request は category で分岐し、`used`（中古）が
        //   ② に**登録されていない**（① にも customerTrend_used.php が無く、
        //   そもそも動いていない経路のため意図的に登録していない）。
        //   request 名だけで書くと used も ② へ送られ、
        //   ② が「ループ検知」で 502 を返し、無駄な往復とログ汚れが起きる。
        //   ⚠️ 2026-09-10 に `list:event` の登録漏れで同じことが起きている。
        //
        // ⚠️ roll は使わないので中央は空にする（'request::category' の形）。
        // ⚠️ `customerTrend::` は category を送らない呼び出し用。
        //   ② 側は PHP と同じく既定値 'order' として扱う。
        // -----------------------------------------------------------------
        'customerTrend::',
        'customerTrend::order',
        'customerTrend::spec',

        // -----------------------------------------------------------------
        // 2026-09-11 移植。店舗ランキング（shop/ShopOrder.tsx / ShopKaeru.tsx）。
        //
        // ⚠️ 参照のみ。
        //
        // ⚠️⚠️ **order と spec で ① の状況が違う。**
        //     order … ① に shopAction/shop_order.php が実在する
        //             → 転送に失敗しても ① で処理できる
        //     spec  … ① に shopAction/shop_spec.php は**無い**
        //             → 転送に失敗すると 500（require 失敗）になる。
        //               ⚠️ ② が落ちると建売の店舗ランキングは見られない。
        //               利用者と相談のうえ ① には作らない方針（2026-09-11）。
        //
        // ⚠️⚠️ **request 名だけで書いてはいけない。** `used` が
        //   ② に登録されていない（画面も ① の PHP も無い）。
        //   request 名だけで書くと used も ② へ送られ、
        //   ② が「ループ検知」で 502 を返して無駄な往復が起きる。
        // -----------------------------------------------------------------
        'shop::',
        'shop::order',
        'shop::spec',

        // -----------------------------------------------------------------
        // 2026-09-11 移植。インサイドセールスの架電一覧
        // （insideSales/InsideSales.tsx）。
        //
        // ⚠️ 参照のみ。① に inside.php / insideAction/inside_list.php が
        //   実在するのでフォールバックしてよい。
        //
        // ⚠️ roll は 'list' だけ。① の inside.php も 'list' しか許可していない。
        //   ⚠️ 将来 roll を増やすときは ② の registry.ts への登録を先に済ませること。
        //     登録漏れがあると ② が「ループ検知」で 502 を返す。
        // -----------------------------------------------------------------
        'inside:list',

        // -----------------------------------------------------------------
        // 2026-09-14 移植。広告費シミュレーター（header/BudgetSimulator.tsx）。
        //
        // ⚠️ 参照のみ。① に budget_simulator.php が実在するのでフォールバックしてよい。
        //
        // ⚠️⚠️ **注文と建売をまとめて返すため応答が大きい。**
        //   転送に時間がかかる場合は forwardToExpress の CURLOPT_TIMEOUT（120秒）
        //   に近づく。2026-09-11 に別の request が 17MB・120秒で切れている。
        //   ⚠️ 列を足すときは転送量を意識すること。
        // -----------------------------------------------------------------
        'budget_simulator',

        // -----------------------------------------------------------------
        // 2026-09-14 移植。顧客一覧（database/DatabaseOrder.tsx / DatabaseKaeru.tsx）。
        //
        // ⚠️ 参照のみ。① に database.php が実在するのでフォールバックしてよい。
        //
        // ⚠️⚠️ **category を必ず書くこと。** request 名だけで書くと、
        //   ② に登録していない 'used' / 'common' まで ② へ送られ、
        //   「ループ検知」で 502 になる。
        //
        // ⚠️⚠️ **roll 付き（trash / copy）は登録しない。** 書き込みを伴う別経路で、
        //   ② には移植していない。`database::order` の空の roll がその意味である。
        //
        // ⚠️⚠️ **応答が大きい。** 顧客は注文で約24,000件・建売で約10,000件。
        //   転送に時間がかかる場合は forwardToExpress の CURLOPT_TIMEOUT（120秒）
        //   に近づく。⚠️ 列を足すときは転送量を意識すること。
        // -----------------------------------------------------------------
        'database::order',
        'database::spec',

        // -----------------------------------------------------------------
        // 2026-09-14 移植。販促媒体別ランキング
        // （customer/CustomerOrder.tsx / CustomerKaeru.tsx）。
        //
        // ⚠️ 参照のみ。① に customer.php が実在するのでフォールバックしてよい。
        //
        // ⚠️⚠️ **category を必ず書くこと。** request 名だけで書くと、
        //   ② に登録していない 'used' まで ② へ送られ「ループ検知」で 502 になる。
        //   ⚠️ CustomerRouter.tsx は order / spec しか描画しないが、
        //     ① の customer.php は used も許可している。
        // -----------------------------------------------------------------
        'customer::order',
        'customer::spec',

        // -----------------------------------------------------------------
        // 2026-09-22 移植。地図
        // （map/MapOrder.tsx / MapKaeru.tsx / MapResale.tsx）。
        //
        // ⚠️ 参照のみ。① に map.php が実在するのでフォールバックしてよい。
        //
        // ⚠️⚠️ **3事業とも ② に登録済み**（order / spec / used）。
        //   ⚠️ それでも category まで書いておく。
        //   ⚠️ ⚠️ **将来 ① の map.php に category を足したときに、
        //     ② へ送られて「ループ検知」になるのを防ぐため。**
        // -----------------------------------------------------------------
        'map::order',
        'map::spec',
        'map::used',

        // -----------------------------------------------------------------
        // 2026-09-15 新規。Google クチコミの取得（projects/sync から呼ばれる）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。** 以前の post_review.php /
        //   shop_review.php は現行の handlers/ から消えており、
        //   backup/back/20260625/api/actions/ にだけ残っている。
        //   ⚠️ そのため `save` は expressProxyExclusive() にも入れている。
        //     転送に失敗したら 502 で終わる（① には処理が無いので当然だが、
        //     明示しておかないと将来 PHP を作ったときに二重実行になる）。
        //
        // ⚠️ roll ごとに登録すること。`google_review` だけで書くと、
        //   未登録の roll が ② へ送られて「ループ検知」で 502 になる。
        // -----------------------------------------------------------------
        'google_review:list',
        'google_review:save',
        // ⚠️ 2026-09-15 追加。口コミ集計画面（header/GoogleReview.tsx）用。
        //   ⚠️ `list` とは別物。あちらは sync 専用で本文を返さない。
        'google_review:summary',

        // -----------------------------------------------------------------
        // 2026-10-15 新規（v2.2.192）。紹介キャンペーンサマリー（header/IntroductorySummary.tsx）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある**（features/introductory/summary.ts）。
        //   ⚠️ ⚠️ **入れないと ① が404を返す**（2026-10-15 に開発環境で発覚）。
        //   ⚠️ expressProxyExclusive() にも入れてある。
        // ⚠️ `inquiry_introductory`（反響一覧）・`introductory`（GAS の受付）とは別物。
        // -----------------------------------------------------------------
        'introductory_summary',
        // ⚠️ v2.2.349 紹介キャンペーンの反響一覧（1ページ分。GET。② だけ）。⚠️ db.php の GET_ALLOWED_REQUESTS・expressProxyExclusive() にも入れてある
        'inquiry_introductory_page',
        // ⚠️ v2.2.350 集客イベントの反響一覧（1ページ分。GET。② だけ）。⚠️ db.php の GET_ALLOWED_REQUESTS・expressProxyExclusive() にも入れてある
        'event_list_page',
        // ⚠️ v2.2.351 左のメニューの「よく使う画面」（GET。② だけ）。⚠️ db.php の GET_ALLOWED_REQUESTS・expressProxyExclusive() にも入れてある
        'frequent_screens',
        // ⚠️ v2.2.352 反響MAP（GET。② だけ）。⚠️ db.php の GET_ALLOWED_REQUESTS・expressProxyExclusive() にも入れてある
        'map_points',
        'map_options',

        // -----------------------------------------------------------------
        // 2026-10-16 新規（v2.2.193）。重複反響サマリー（header/DuplicateInquirySummary.tsx）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある**（features/duplicateSummary.ts）。
        //   ⚠️ ⚠️ **入れないと ① が404を返す。** ⚠️ expressProxyExclusive() にも入れてある。
        // -----------------------------------------------------------------
        'duplicate_summary',

        // -----------------------------------------------------------------
        // 2026-10-16 新規（v2.2.194）。業務ガイド（guide/Guide.tsx。別ウインドウの `/guide`）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある**（features/guide.ts）。
        //   ⚠️ ⚠️ **入れないと ① が404を返す。** ⚠️ expressProxyExclusive() にも入れてある。
        //   ⚠️ guide_save は書き込み。⚠️ 編集できる人（Master / BrandAdmin）の判定は ② が行う。
        // -----------------------------------------------------------------
        'guide_list',
        'guide_article',
        'guide_save',

        // -----------------------------------------------------------------
        // 2026-10-20 新規（v2.2.199）。広告流入トラッキング（header/TrackingSettings.tsx・list/TrackingTouches.tsx）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある**（features/tracking/）。
        //   ⚠️ ⚠️ **入れないと ① が404を返す。** ⚠️ expressProxyExclusive() にも入れてある。
        //   ⚠️ tracking_site_save は書き込み。⚠️ Master / BrandAdmin の判定は ② が行う。
        //   ⚠️ 各サイトの tracker.js・着地の記録（/t/v1/tracker.js・/api/track/touch）は ① を通らない（② へ直接）。
        //   ⚠️ tracking_site_summary は v2.2.202 で追加（サイト名を押すと開くサマリー）。
        //   ⚠️ tracking_detail・meta_ads_import は v2.2.203 で追加（アクセス解析のモーダル・Meta 広告の取り込み。meta_ads_import は書き込み）。
        //   ⚠️ tracking_vendor_funnel は v2.2.232 で追加（業者別の歩留まり）。
        // -----------------------------------------------------------------
        'tracking_site_list',
        'tracking_site_save',
        'tracking_site_summary',
        'tracking_detail',
        'tracking_vendor_funnel',
        'meta_ads_import',
        'tracking_touches',
        'customer_pageviews',

        // ⚠️ 2026-11-23（v2.2.289）。顧客DB（建売）を1ページずつ（database/DatabaseKaeru.tsx。画面は GET）。⚠️ ① に PHP ハンドラは無い（② だけ）。
        //   ⚠️ 両方のリストに入れてある。② に届かないときは、画面が今までの database（POST・① の予備あり）に切り替える。
        'database_list',

        // ⚠️ 2026-11-23（v2.2.293）。架電ステータス・アクションの選択肢（call_status）とインサイドセールスの管理店舗。⚠️ ① に PHP ハンドラは無い（② だけ）。
        //   ⚠️ 両方のリストに入れてある。call_status_options は ② に届かないとき画面が今までの固定の選択肢を使う。
        //   ⚠️ call_status_admin・call_status_save・inside_staff_save は Master / insideSales だけ（② が確かめる）。
        'call_status_options',
        'call_status_admin',
        'call_status_save',
        'inside_staff_save',

        // ⚠️ 2026-11-23（v2.2.294）。架電状況を期間で読む（header/callStatus/CallStatusList.tsx。画面は GET）。⚠️ ① に PHP ハンドラは無い（② だけ）。
        //   ⚠️ 両方のリストに入れてある。② に届かないときは、画面が今までの callStatusList（POST・① の予備あり）に切り替える。
        'call_status_summary',

        // ⚠️ 2026-11-17（v2.2.276）。反響一覧の重複の詳細（list/DuplicateBadge.tsx）。⚠️ ① に PHP ハンドラは無い（② だけ）。
        //   ⚠️ expressProxyExclusive() にも入れてある（② に届かないときは 502。画面のモーダルに失敗と出る）。
        'inquiryDup',

        // ⚠️ 2026-11-25（v2.2.298）。集客イベント → フォーム作成（header/event/EventFormBuilder.tsx）。⚠️ ① に PHP ハンドラは無い（② だけ）。
        //   ⚠️ 両方のリストに入れてある。save は書き込みだが ① では代われないので、② に届かないときは 502（画面に失敗と出る）。
        //   ⚠️ 公開フォームの event_form_public / event_form_entry は ② へ直接届くので、ここには入れない。
        'event_form:list',
        'event_form:save',

        // ⚠️ 2026-11-25（v2.2.300）。全社報告用フォーマットを年度で読む（company/Company.tsx。画面は GET）。⚠️ ① に PHP ハンドラは無い（② だけ）。
        //   ⚠️ 両方のリストに入れてある。② に届かないときは、画面が今までの company（POST・① の予備あり）に切り替える。
        'company_year',

        // ⚠️ 2026-11-25（v2.2.301）。物件DB・詳細・SUUMO物件サマリーを GET で読む（database/DatabaseProperty.tsx ほか）。⚠️ ① に PHP ハンドラは無い（② だけ）。
        //   ⚠️ 両方のリストに入れてある。② に届かないときは、画面が今までの property（POST・① の予備）に切り替える。
        'property_list',
        'property_detail',
        'property_suumo_latest',

        // ⚠️ 2026-11-26（v2.2.301）。テーブル定義書（header/TableDefinition.tsx。Master だけ・閲覧のみ）。⚠️ ① に PHP ハンドラは無い（② だけ）。両方のリストに入れてある。
        'table_definition',
        // ⚠️ 2026-11-26（v2.2.305）。ランクの月ごとの読み込み（rank/RankOrder.tsx ほか。GET）。⚠️ ① に PHP ハンドラは無い（② だけ。画面は落ちたら POST の rank に切り替える）。両方のリストに入れてある。
        'rank_list',
        // ⚠️ 2026-11-27（v2.2.308）。媒介獲得台帳を30件ずつ（database/DatabaseBroker.tsx。GET）。⚠️ ① に PHP ハンドラは無い（② だけ。画面は落ちたら POST の broker:list に切り替える）。両方のリストに入れてある。
        'broker_ledger_list',
        // ⚠️ 2026-11-27（v2.2.309）。SatBaseサマリーを30件ずつ（header/system/SatBaseDatabase.tsx。GET・Master）。⚠️ ① に PHP ハンドラは無い（② だけ。画面は落ちたら POST の satbase_list に切り替える）。両方のリストに入れてある。
        'satbase_page',
        // ⚠️ 2026-11-27（v2.2.311）。土地仕入（landAcquisition/。建売営業のメニュー）。⚠️ ① に PHP ハンドラは無い（② だけ）。両方のリストに入れてある。
        //   読み込みは GET（落ちたら同じ request を POST）、書き込みは land:<roll>。
        'land_master', 'land_summary', 'land_deal_list', 'land_deal_get', 'land_vendor_list', 'land_vendor_get',
        'land_approach_list', 'land_daily', 'land_staff_candidates',
        'land:deal_save', 'land:deal_delete', 'land:vendor_save', 'land:vendor_delete', 'land:approach_save', 'land:approach_delete',
        'land:daily_save', 'land:report_save', 'land:member_save', 'land:import',
        'land_analysis', 'land_targets', 'land_review', 'land_settings_data',
        'land:target_save', 'land:manual_save', 'land:review_save', 'land:setting_save', 'land:stock_save',
        'land:option_save', 'land:source_save', 'land:kpi_save',
        // ⚠️ 2026-12-09（v2.2.363）。土地情報DB の取り込み（拡張機能 estate-collector/ から。POST）。⚠️ ① に PHP ハンドラは無い（② だけ）。両方のリストに入れてある。
        'estate_import',
        // ⚠️ 2026-12-09（v2.2.364）。土地情報DB の読み取りエラーの報告（POST）と取り込みの状況（GET・Master。header/system/EstateImportStatus.tsx）。⚠️ ② だけ。両方のリストに入れてある。
        'estate_report_error', 'estate_import_status',
        // ⚠️ 2026-12-09（v2.2.365）。土地情報DB の画面（GET。components/estateDb/EstateDb.tsx）。⚠️ ② だけ
        'estate_list', 'estate_map_points', 'estate_price_history',
        // ⚠️ 2026-12-09（v2.2.366）。土地情報DB の巡回リスト（GET・ログインした人／POST・Master）。⚠️ ② だけ
        'estate_patrol_list', 'estate_patrol_save',
        // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
        'school_district_lookup', 'school_district_shape', 'school_district_search',
        // v2.2.377 エリア別LPの契約数（認証なし。LP は ② へ直接送る）
        'area_lp_stats',
        // ⚠️ 2026-12-10（v2.2.376）。土地情報DB の巡回の状況（GET・ログインした人）。⚠️ ② だけ
        'estate_crawl_status',
    ];
}

/**
 * ⚠️⚠️ **フォールバック禁止リスト（書き込み専用の経路）**
 *
 * ここに書いた request は
 *
 *   ・② へ転送する（expressProxyRequests() と同じ扱い）
 *   ・**転送に失敗しても ① 自身の処理を実行しない。** 502 を返して終わる
 *
 * ─────────────────────────────────────────────
 * なぜ必要か
 *
 *   通常の許可リストは「転送に失敗したら ① で処理する」自動フォールバックを
 *   持つ。参照系なら2回実行されても害はないが、**書き込み系では
 *   二重登録・二重更新になる**（② が処理を完了した直後に応答が失われた場合）。
 *
 *   そのため今までは「書き込み系は許可リストに入れない」という運用で
 *   避けていた。しかしそれでは書き込みを Express へ移植できない。
 *   移植するには「失敗しても ① では実行しない」保証が要る。
 *
 * ⚠️ 代償: ② が落ちている間、これらの request は **502 で失敗する**。
 *   参照系は動き続けるので画面は開けるが、保存ができなくなる。
 *   ② の死活監視が前提の仕組みである。
 *
 * ⚠️ 障害時の切り戻しは、この配列から該当行を消すだけでよい。
 *   消せば ① 自身の PHP が処理する（PHPハンドラは削除していない）。
 *
 * ⚠️ 書き方は expressProxyRequests() と同じ 'request:roll:category'。
 *   **roll / category まで必ず指定すること。** request だけで書くと
 *   未移植の roll も 502 になり、その機能が丸ごと止まる。
 *
 * @return string[]
 */
function expressProxyExclusive(): array
{
    return [
        // -----------------------------------------------------------------
        // 2026-09-16 移植。他社広告ライブラリのブックマーク。
        //
        // ⚠️ ① に PHP ハンドラが**実在する**（meta_ads.php）。
        //   ⚠️ 転送に失敗して ① にも流れると、同じ更新が2回走る。
        //   ⚠️ 冪等な更新（0/1 の上書き）なので実害は小さいが、
        //     **防御に頼る構成にしない**ため入れている。
        // -----------------------------------------------------------------
        'meta_ads:bookmark',

        // -----------------------------------------------------------------
        // 2026-09-21 追加。分析レポート（Claude が書いた HTML）。
        //
        // ⚠️⚠️ **① に PHP ハンドラが存在しない。** ⚠️ 落ちても ① では処理できない。
        //   ⚠️ ここに入れておくと ⚠️ **502 を返す**ので、利用者にエラーが見える。
        //   ⚠️ ⚠️ **入れないと ① が404を返し、「該当する処理がありません」になる。**
        // -----------------------------------------------------------------
        'analysis_report_list',
        'analysis_report_get',
        'analysis_report_upload',
        'analysis_report_delete',

        // v2.2.257 新規。面談アンケート（survey）のスタッフの画面。⚠️ ① に PHP ハンドラが無い
        'interview_survey:customers',
        'interview_survey:staff',
        'interview_survey:link',

        // v2.2.217 新規。Claudeによる分析。⚠️ 分析は ② の中で数分かけて続くため、① では代われない
        'ai_analysis_start',
        'ai_analysis_list',
        'ai_analysis_get',
        'ai_analysis_delete',

        // v2.2.268 新規。レポートの共有。⚠️ ① に PHP 版は無い
        'shared_report_create',
        'shared_report_get',
        'shared_report_list',
        'shared_report_revoke',

        // v2.2.221。不動産企画係の書き込み。⚠️ ② で済んだ直後に応答が失われて ① でも動くと二重に書き込むため
        'broker:update',
        'activity:read',
        // v2.2.223 新規。不動産企画係の設定・週次行動計画・コンプライアンス。⚠️ ① に PHP ハンドラは無い（② だけ）
        'planner:state',
        'planner:settings',
        'planner:weekly',
        'planner:compliance',
        // v2.2.224 新規。以前のアプリのバックアップの取り込み（マスターだけ）。⚠️ ① に PHP ハンドラは無い（② だけ）
        'planner:import_check',
        'planner:import_records',
        'planner:import_finish',
        // v2.2.225 新規。以前のアプリから移す画面の読み出し。⚠️ ① に PHP ハンドラは無い（② だけ）
        'planner:records',
        // v2.2.226 新規。今日の架電キュー・架電ナビ・通話記録。⚠️ ① に PHP ハンドラは無い（② だけ）
        'planner:call_mark',
        'planner:call_undo',
        'planner:navi_save',
        'planner:call_logs',
        'planner:call_logs_import',
        'planner:practice_logs_import',
        // ⚠️ v2.2.248: 売り反響の媒介紐付（台帳の作成を1つのトランザクションで。② だけ）
        'planner:ledger_link',
        // ⚠️ v2.2.258: 媒介獲得台帳といえらぶの物件の候補・今すぐ突き合わせ（② だけ）
        'broker:ielove_candidates',
        'broker:ielove_match',
        // ⚠️ v2.2.260: いえらぶの物件一覧（CSV）の取り込み（② だけ）
        'planner:ielove_import',
        'planner:ielove_import_status',
        // v2.2.239 新規。中古リノベの今日の架電キュー（mark は書き込み）。⚠️ ① に PHP ハンドラは無い（② だけ）
        'callq_used:list',
        'callq_used:mark',
        // v2.2.227 新規。個人情報削除（元に戻せない）。⚠️ ① に PHP ハンドラは無い（② だけ）
        'privacy_erase:master:order',
        'privacy_erase:master:spec',
        'privacy_erase:master:used',
        'privacy_erase:inquiry:order',
        'privacy_erase:inquiry:spec',
        'privacy_erase:inquiry:used',

        // -----------------------------------------------------------------
        // v2.2.215 新規。オーナーズハウス募集（owners_house_application）の一覧と過去メールの取り込み。
        //
        // ⚠️ ① に PHP ハンドラは無い（② だけ）。⚠️ 転送の許可リストと expressProxyExclusive() の両方に入れてある。
        // ⚠️⚠️ **フォームからの受付 `owners_house_application`（写真付き・multipart）はどちらにも入れない。**
        //   ⚠️ ① の handlers/owners_house_application.php が受ける（写真の置き場所が ① のため）。
        // -----------------------------------------------------------------
        'owners_house_application_list',
        'owners_house_application_import',
        // ⚠️ v2.2.355 会員登録の住所に建物名を足す（GAS MemberAddressBackfill。合い言葉。② だけ。features/memberEntry/addressBackfill.ts）
        'member_address_backfill',
        // v2.2.283 新規。オーナーズハウス・モデルハウスの物件（ownershouse）の一覧・1件。読み取り・認証なし。⚠️ ① に PHP ハンドラは無い（② だけ）
        'owners_house_list',
        'owners_house_detail',
        // v2.2.284 新規。オーナーズハウスの管理画面（一覧・保存）。⚠️ ① に PHP ハンドラは無い（② だけ）
        'owners_house_admin_list',
        // ⚠️ v2.2.324: 上の一覧を30件ずつ（GET。② だけ）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'owners_house_admin_page',
        // ⚠️ v2.2.326: 期間・月のぶんだけ読む（GET。② だけ。予備は今までの POST の customer・shop・calendar・update_log）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'customer_period',
        'shop_period',
        'calendar_month',
        'update_log_page',
        'owners_house_admin_save',
        // v2.2.285 新規。オーナーズハウスの画像1枠の登録・削除。⚠️ ① に PHP ハンドラは無い（② だけ）
        'owners_house_admin_image',

        // v2.2.236 新規。LIFULL HOME'S の査定依頼メール → 売り反響（brokerage_listings）。⚠️ ① に PHP ハンドラは無い（② だけ）
        //   ⚠️ GAS（HomesSaleAssessmentToDashboard）は ② に直接送る。① を通る経路は確認用
        'homes_sale_assessment_entry',
        // v2.2.318 新規。ALLGRIT の事前アンケートのメール → 反響の remarks に足す。⚠️ ① に PHP ハンドラは無い（② だけ）
        //   ⚠️ GAS（AllgritOrderSurveyMail）は ② に直接送る。① を通る経路は確認用
        'allgrit_order_survey',

        // -----------------------------------------------------------------
        // 2026-10-06 新規（v2.2.168）。住宅ローン金利（loan_product / loan_rate）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
        //   ⚠️ ここに入れておくと ② が落ちたとき 502 になる（入れないと ① が404を返す）。
        // -----------------------------------------------------------------
        'loan_rate_latest',
        'loan_rate_upload',
        // ⚠️ v2.2.240。金利データ（プラン別金利）。⚠️ ② だけ（① に PHP は無い）。upload は書き込み（Master だけ）
        'loan_plan_rate_list',
        'loan_plan_rate_upload',
        // ⚠️ v2.2.242: セキュリティログの一覧（Master。features/securityLog.ts）
        'security_log_list',
        // ⚠️ v2.2.319: システム管理の6画面を30件ずつ（GET。② だけ。features/headerPages.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'header_staff_page',
        'header_auth_page',
        'header_shop_page',
        'security_log_page',
        'sync_log_page',
        'access_log_page',
        // ⚠️ v2.2.320: キャンペーンサマリーを期間の分だけ（GET。② だけ。features/campaignSummaryPage.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'campaign_summary',
        'campaign_summary_customers',
        // ⚠️ v2.2.330: 競合サマリーを30件ずつ・カードを20件ずつ（GET。② だけ。features/competitorSummary.ts）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'competitor_summary',
        'competitor_cards',
        // ⚠️ v2.2.332: チームサマリー（GET。② だけ。features/teamSummary/）。⚠️ db.php の GET_ALLOWED_REQUESTS にも入れてある
        'team_summary_options',
        'team_summary_medium',
        'team_summary_campaign',
        'team_summary_monthly',
        'team_summary_staff',
        'team_summary_persona',
        // ⚠️ v2.2.355: チームサマリーの Meta 広告（GET。② だけ。features/teamSummary/meta.ts）
        'team_summary_meta',
        // ⚠️ v2.2.356: チームサマリーの市況情報（GET。② だけ）
        'team_summary_market',
        // ⚠️ v2.2.336: ISカレンダーの1週間分（GET。② だけ）
        'inside_week',
        // ⚠️ v2.2.337: 4半期サマリー（GET。② だけ）
        'quarter_summary',
        // ⚠️ v2.2.344: マーケティング用（② だけ）
        'marketing_quadrant',
        // ⚠️ v2.2.373: マーケティング用の消化予算（② だけ）
        'marketing_ad_budget',
        // ⚠️ v2.2.347: カレンダーのイベント内容の候補・社内キャンペーンの保存（② だけ）
        'calendar_contents_suggest',
        'internal_campaign_save',
        // ⚠️ v2.2.339: 左のメニュー・ユーザーごとの画面の状態（② だけ）
        'menu_items',
        'user_state',
        'user_state_save',
        // ⚠️ v2.2.342: ブックマーク（② だけ）
        'bookmarks',
        'bookmark_save',
        // ⚠️ v2.2.259: sync の実行結果（② だけ。Master）。⚠️ 書き込み（sync_log:write）は sync が ② へ直接送るので入れない
        'sync_log_list',
        // ⚠️ v2.2.266: 画面のアクセス記録（② だけ）。⚠️ heartbeat は ① に PHP があるので入れない
        'access_log',
        'access_log_list',
        // ⚠️ v2.2.243: 予算テーブル（Master / BrandAdmin。features/budgetTable.ts）。upload は書き込み（budget へ INSERT）
        'budget_table_list',
        'budget_table_upload',

        // -----------------------------------------------------------------
        // 2026-09-22 新規。SatBaseサマリー（物件台帳）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。最初から Express だけにある。**
        //   ⚠️ ⚠️ **expressProxyExclusive() にも入れてある**（分析レポートと同じ理由）。
        // -----------------------------------------------------------------
        'satbase_list',
        'satbase_update',
        // ⚠️ v2.2.170 新規。物件更新（CSV 取り込み）。⚠️ Master だけ（② の auth: 'master'）
        'satbase_import',

        // -----------------------------------------------------------------
        // 2026-10-01 新規。アンバサダー台帳のKPI（歩留まり）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。** ⚠️ 分析レポートと同じ理由でここにも入れる。
        //   ⚠️ ⚠️ **入れないと ① が404を返す。**
        //     ⚠️ 画面は KPI の失敗で止まらない作りなので、
        //     ⚠️⚠️ **数字だけが黙って出ないという気づきにくい症状になる。**
        // -----------------------------------------------------------------
        'ambassador_kpi',

        // -----------------------------------------------------------------
        // 2026-10-01 新規。営業別の契約率（日報）。
        //
        // ⚠️⚠️ **① に PHP ハンドラは無い。** ⚠️ 入れないと ① が404を返し、
        //   ⚠️ ⚠️ **画面に「集計できません」とだけ出て原因が分からなくなる。**
        // -----------------------------------------------------------------
        'staff_contract',
        'staff_contract_rate', // ⚠️ v2.2.360 GET

        // -----------------------------------------------------------------
        // 2026-10-05 移植（v2.2.163）。スタッフ管理。
        //
        // header_auth_access_time … ⚠️ **① に PHP ハンドラは無い**（②で新設）。
        // header_auth_insert / header_staff_insert … ⚠️ 二重登録を防ぐ。
        // header_auth_update … ⚠️⚠️ **① の PHP は `brand` しか扱えない。**
        //   ⚠️ 新しい画面は `{ id, field, value }` で送るため、① へ流れると
        //   ⚠️⚠️ **`brand = ''` で上書きされ、その人の権限が消える。**
        //
        // ⚠️ 一覧（header_edit_auth / header_staff_edit）と header_staff_update は入れない。
        //   ⚠️ ① でも同じ結果になるので、② が落ちても画面を動かす。
        // -----------------------------------------------------------------
        'header_auth_access_time',
        'header_auth_insert',
        'header_auth_update',
        'header_staff_insert',

        // -----------------------------------------------------------------
        // 2026-09-24 移植。SUUMO掲載順位の収集結果の保存。
        //
        // ⚠️⚠️ **呼び出し元は画面ではない。**
        //   extensions/meta_scraper/suumo_scraper.ts（playwright）を
        //   **オーナーが週1回ローカルで実行**する。
        //   ⚠️ スクレイパーの送信先は ① のままなので、再配布は不要。
        //
        // ⚠️⚠️ ① に PHP ハンドラが**実在する**（suumo_property.php。消していない）。
        //   ⚠️ **`suumo_property` には UNIQUE キーが無い。**
        //     転送に失敗したまま ① でも実行されると、
        //     **同じ物件が2行できる**。そのためフォールバックを禁止する。
        //
        // ⚠️ 代償: ② が落ちている間は 502 になり、そのエリアは保存されない。
        //   ⚠️ 週1の手動実行なので、掛け直せばよい。
        // ⚠️ 切り戻しはこの1行を消すだけ。① の PHP がそのまま処理を再開する。
        // -----------------------------------------------------------------
        'suumo_property',

        // -----------------------------------------------------------------
        // 2026-09-08 移植。顧客詳細モーダルの保存系。
        //
        // ⚠️ いずれも ① に PHP ハンドラが**実在する**（消していない）。
        //   この配列から外せば即座に ① の処理へ戻る。
        //
        // ⚠️ customer_info は multipart では来ない。
        //   競合PDFのアップロードだけ ① への別リクエストに分離したため、
        //   ここへ来るのは master_data の upsert（JSON）だけである。
        //   （multipart は shouldProxyToExpress() が転送自体を拒否する）
        // -----------------------------------------------------------------
        'information:customer_info:order',
        'information:customer_info:spec',
        'information:customer_info:used',
        'information:update_call_log:common',
        'information:update_interview_log:common',
        'information:log:common',

        // -----------------------------------------------------------------
        // 2026-09-09 移植。ランク管理と商談ステップの書き込み。
        //
        // ⚠️ いずれも ① に PHP ハンドラが**実在する**。
        //   転送に失敗したまま ① で実行されると
        //     interviewLog_update_interview … interview_sheet と
        //       master_data の KPI 列が二重に更新される
        //     contract_ex_update            … contract_expected に
        //       UNIQUE キーが無い場合、行が2つできる
        //   ため、フォールバックを禁止する。
        //
        // ⚠️ `rank` はここに書かない。参照と書き込みを兼ねているため、
        //   isExclusiveToExpress() の中で本文を見て判定している。
        // -----------------------------------------------------------------
        'interviewLog_update_interview',
        'contract_ex_update',

        // -----------------------------------------------------------------
        // 2026-09-15 新規。Google クチコミの保存（projects/sync から呼ばれる）。
        //
        // ⚠️⚠️ ① に PHP ハンドラは**無い**（post_review.php は現行の
        //   handlers/ から消えている）。転送に失敗すれば 502 で終わる。
        //   ⚠️ ここに書いておくのは、**将来 ① に PHP を作ったときに
        //     二重実行にならないようにするため**である。
        //   ⚠️ クチコミの追記は「持っていないものだけ足す」形なので
        //     二重に走っても増えはしないが、review_history には
        //     同じ日の点が2つ入りうる。
        // -----------------------------------------------------------------
        'google_review:save',

        // 2026-09-10 移植。会社実績の契約目標の書き込み。
        //
        // ⚠️⚠️ ① に PHP ハンドラが**実在する**（change_company_achievement.php）。
        //   転送に失敗したまま ① で実行されると、
        //   company_achievement の upsert が二重に走る。
        //   ⚠️ 一意キーがあるので値は壊れないが、
        //     ② が落ちていることに気づけなくなるため禁止しておく。
        //
        // ⚠️ この request は roll / category で分岐しないため、
        //   request 名だけで書いてよい。
        // -----------------------------------------------------------------
        'change_company_achievement',

        // -----------------------------------------------------------------
        // 2026-09-09 移植。反響一覧の書き込み。
        //
        // ⚠️ いずれも ① に PHP ハンドラが**実在する**。
        //   転送に失敗したまま ① で実行されると
        //     shop_change / staff_change / tag … 同じ値で2回 UPDATE（無害）
        //     black                            … ⚠️ **トグルなので2回で元に戻る**
        //     insert                           … ⚠️ **顧客台帳へ2回 upsert し、
        //                                          反響も2回 sync 済みにする**
        //   black と insert は実害があるため、まとめて禁止する。
        //
        // ⚠️ black も category ごとに書く。フロント（handleBlack）は
        //   category を送っており、① の list.php は roll で分岐する**前に**
        //   category を検証するため、category 無しでは 400 になる。
        // -----------------------------------------------------------------
        'list:shop_change:order',
        'list:shop_change:spec',
        'list:shop_change:used',
        'list:staff_change:order',
        'list:staff_change:spec',
        'list:staff_change:used',
        'list:tag:order',
        'list:tag:spec',
        'list:tag:used',
        'list:insert:order',
        'list:insert:spec',
        'list:insert:used',
        'list:black:order',
        'list:black:spec',
        'list:black:used',

        // ⚠️ 2026-10-15 新規（v2.2.192）。紹介キャンペーンサマリー。
        //   ⚠️ ① に PHP ハンドラが無いので、② が落ちたら 502 で止める（① の404より原因が分かる）。
        'introductory_summary',
        // ⚠️ v2.2.349 紹介キャンペーンの反響一覧（1ページ分。② だけ）
        'inquiry_introductory_page',
        // ⚠️ v2.2.350 集客イベントの反響一覧（1ページ分。② だけ）
        'event_list_page',
        // ⚠️ v2.2.351 左のメニューの「よく使う画面」（② だけ）
        'frequent_screens',
        // ⚠️ v2.2.352 反響MAP（② だけ）
        'map_points',
        'map_options',
        // ⚠️ 2026-10-16 新規（v2.2.193）。重複反響サマリー。⚠️ 理由は上と同じ
        'duplicate_summary',
        // ⚠️ 2026-10-16 新規（v2.2.194）。業務ガイド。⚠️ 理由は上と同じ
        'guide_list',
        'guide_article',
        'guide_save',
        // ⚠️ 2026-10-20 新規（v2.2.199）。広告流入トラッキング。⚠️ 理由は上と同じ（tracking_site_summary は v2.2.202、tracking_detail・meta_ads_import は v2.2.203、tracking_vendor_funnel は v2.2.232）
        'tracking_site_list',
        'tracking_site_save',
        'tracking_site_summary',
        'tracking_detail',
        'tracking_vendor_funnel',
        'meta_ads_import',
        'tracking_touches',
        'customer_pageviews',

        // ⚠️ 2026-11-23（v2.2.289）。顧客DB（建売）を1ページずつ（database/DatabaseKaeru.tsx。画面は GET）。⚠️ ① に PHP ハンドラは無い（② だけ）。
        //   ⚠️ 両方のリストに入れてある。② に届かないときは、画面が今までの database（POST・① の予備あり）に切り替える。
        'database_list',

        // ⚠️ 2026-10-21（v2.2.206）。K-SNAP の書き込み（① から外す段階0）。② の features/ksnap/index.ts は PHP と同じ動き。
        //   ⚠️ k-snap_show … 写真の公開／営業名の表示の切り替え（UPDATE）
        //   ⚠️ k-snap_customer_update … 公開ギャラリーの閲覧ログ・お気に入り（INSERT / UPDATE）。応答は空（PHP と同じ）
        //   ⚠️ ① の PHP ハンドラは残っている。障害時はこの2行を消せば ① に戻る。
        'k-snap_show',
        'k-snap_customer_update',

        // ⚠️ 2026-11-23（v2.2.293）。架電ステータスの選択肢と管理画面。⚠️ ① に PHP ハンドラが無いので、落ちたら ① では処理できない（502 を返す）。
        'call_status_options',
        'call_status_admin',
        'call_status_save',
        'inside_staff_save',

        // ⚠️ 2026-11-23（v2.2.294）。架電状況を期間で読む。⚠️ ① に PHP ハンドラが無いので、落ちたら ① では処理できない（502 を返す。画面は callStatusList に切り替える）。
        'call_status_summary',

        // ⚠️ 2026-11-17（v2.2.276）。反響一覧の重複の詳細。⚠️ ① に PHP ハンドラが無いので、落ちたら ① では処理できない（502 を返す）。
        'inquiryDup',

        // ⚠️ 2026-11-25（v2.2.298）。イベントの予約フォームの一覧・作成・更新。⚠️ ① に PHP ハンドラが無いので、落ちたら ① では処理できない（502 を返す）。
        'event_form:list',
        'event_form:save',

        // ⚠️ 2026-11-25（v2.2.300）。全社報告用フォーマットを年度で読む。⚠️ ① に PHP ハンドラが無いので、落ちたら ① では処理できない（502 を返す。画面は company に切り替える）。
        'company_year',

        // ⚠️ 2026-11-25（v2.2.301）。物件DB・詳細・SUUMO物件サマリー。⚠️ ① に PHP ハンドラが無いので、落ちたら ① では処理できない（502 を返す。画面は property の POST に切り替える）。
        'property_list',
        'property_detail',
        'property_suumo_latest',

        // ⚠️ 2026-11-26（v2.2.301）。テーブル定義書。⚠️ 落ちたら ① では処理できない（502。画面は「読み込めません」と出す）。
        'table_definition',
        // ⚠️ 2026-11-26（v2.2.305）。ランクの月ごとの読み込み。⚠️ 落ちたら 502（画面は POST の rank＝全件に切り替える）。
        'rank_list',
        // ⚠️ 2026-11-27（v2.2.308）。媒介獲得台帳を30件ずつ。⚠️ 落ちたら 502（画面は POST の broker:list＝全件に切り替える）。
        'broker_ledger_list',
        // ⚠️ 2026-11-27（v2.2.309）。SatBaseサマリーを30件ずつ。⚠️ 落ちたら 502（画面は POST の satbase_list＝全件に切り替える）。
        'satbase_page',
        // ⚠️ 2026-11-27（v2.2.311）。土地仕入。⚠️ ① に PHP ハンドラが無いので、落ちたら 502（画面は「読み込めません」と出す）。
        'land_master', 'land_summary', 'land_deal_list', 'land_deal_get', 'land_vendor_list', 'land_vendor_get',
        'land_approach_list', 'land_daily', 'land_staff_candidates',
        'land:deal_save', 'land:deal_delete', 'land:vendor_save', 'land:vendor_delete', 'land:approach_save', 'land:approach_delete',
        'land:daily_save', 'land:report_save', 'land:member_save', 'land:import',
        'land_analysis', 'land_targets', 'land_review', 'land_settings_data',
        'land:target_save', 'land:manual_save', 'land:review_save', 'land:setting_save', 'land:stock_save',
        'land:option_save', 'land:source_save', 'land:kpi_save',
        // ⚠️ 2026-12-09（v2.2.363）。土地情報DB の取り込み。⚠️ 落ちたら 502（拡張機能が貯めて、次に送れたときに送り直す）。
        'estate_import',
        // ⚠️ 2026-12-09（v2.2.364）。⚠️ 落ちたら 502（報告は拡張機能が次のエラーで送り直す。画面は「読み込めません」と出す）。
        'estate_report_error', 'estate_import_status',
        // ⚠️ 2026-12-09（v2.2.365）。土地情報DB の画面（GET。components/estateDb/EstateDb.tsx）。⚠️ ② だけ
        'estate_list', 'estate_map_points', 'estate_price_history',
        // ⚠️ 2026-12-09（v2.2.366）。土地情報DB の巡回リスト（GET・ログインした人／POST・Master）。⚠️ ② だけ
        'estate_patrol_list', 'estate_patrol_save',
        // ⚠️ 2026-12-10（v2.2.374）。学校区（GET・ログインした人。所在地・経緯度から学校区／1つの学校区の範囲）。⚠️ ② だけ
        'school_district_lookup', 'school_district_shape', 'school_district_search',
        // v2.2.377 エリア別LPの契約数（認証なし。LP は ② へ直接送る）
        'area_lp_stats',
        // ⚠️ 2026-12-10（v2.2.376）。土地情報DB の巡回の状況（GET・ログインした人）。⚠️ ② だけ
        'estate_crawl_status',
    ];
}

/**
 * この request は「転送に失敗しても ① で実行してはいけない」ものか。
 */
/**
 * `rank` が書き込みの分岐に入るかどうか。
 *
 * ⚠️⚠️ **backend-express/src/features/rank/index.ts の rankIsWrite() と
 *   同じ条件にすること。** 片方だけ変えると
 *   ・② が書き込むのに ① がフォールバックを許す → **二重更新**
 *   ・② が参照なのに ① が 502 を返す → 画面が開かない
 *   のどちらかが起きる。
 *
 * ⚠️ `rank` は1つの request で3つの処理を兼ねている（rank.php の分岐）。
 *     memo あり          → 担当営業メモの保存   【書き込み】
 *     rank / rank_period → 顧客のランク更新     【書き込み】
 *     どちらも無し        → 画面の初期データ     【参照】
 *   参照はフォールバックしてよいので、request 名だけで
 *   フォールバック禁止にはできない。
 */
function rankRequestIsWrite(array $data): bool
{
    foreach (['memo', 'rank', 'rank_period'] as $key) {
        $value = $data[$key] ?? null;
        if (is_scalar($value) && (string)$value !== '') {
            return true;
        }
    }

    return false;
}

function isExclusiveToExpress(string $request, array $data): bool
{
    $roll = is_scalar($data['roll'] ?? null) ? (string)$data['roll'] : '';
    $category = is_scalar($data['category'] ?? null) ? (string)$data['category'] : '';

    // ⚠️ request 名だけでは判定できない特例（上のコメント参照）
    if ($request === 'rank') {
        return rankRequestIsWrite($data);
    }

    foreach (expressProxyExclusive() as $rule) {
        if (matchesProxyRule($rule, $request, $roll, $category)) {
            return true;
        }
    }

    return false;
}

/**
 * 許可リストの1件が、今回のリクエストに一致するか。
 *
 * ⚠️ 部分一致にしないこと。'property' が 'property_db_update' に
 *   一致してしまうと、更新系が ② へ送られる。必ず区切りごとに比較する。
 */
function matchesProxyRule(string $rule, string $request, string $roll, string $category): bool
{
    $parts = explode(':', $rule);

    if (($parts[0] ?? '') !== $request) {
        return false;
    }
    // request だけの指定 → roll / category を問わない
    if (count($parts) === 1) {
        return true;
    }
    if (($parts[1] ?? '') !== $roll) {
        return false;
    }
    if (count($parts) === 2) {
        return true;
    }

    return ($parts[2] ?? '') === $category;
}

/**
 * この request を ② へ転送すべきか。
 *
 * @param array $data リクエストボディ。roll / category の判定に使う
 */
function shouldProxyToExpress(string $request, array $data): bool
{
    // 明示的に無効化できる逃げ道。障害時に .htaccess へ1行足せば全停止できる
    if (getenv('EXPRESS_PROXY_DISABLED') === '1') {
        return false;
    }

    // ⚠️ ファイルアップロード（multipart/form-data）は転送しない。
    //   $_POST 経由で受けたデータにファイル本体が含まれず、
    //   転送先で処理できないため。
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($contentType, 'multipart/form-data') !== false) {
        return false;
    }

    // ⚠️ ② から ① へ転送されてきたリクエストを、再び ② へ返さない。
    //   ② のゲートウェイは未実装のリクエストを ① へ転送する仕組みを持つため、
    //   この判定が無いと ① ⇄ ② で無限ループになる。
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    $forwardedBy = $headers['X-Forwarded-By'] ?? $headers['x-forwarded-by'] ?? '';
    if ($forwardedBy !== '') {
        return false;
    }

    // ⚠️ 数値や null が来ても落ちないよう文字列に寄せる。
    //   ② の gateway/index.ts の asString() と同じ考え方。
    $roll = is_scalar($data['roll'] ?? null) ? (string)$data['roll'] : '';
    $category = is_scalar($data['category'] ?? null) ? (string)$data['category'] : '';

    foreach (expressProxyRequests() as $rule) {
        if (matchesProxyRule($rule, $request, $roll, $category)) {
            return true;
        }
    }

    // ⚠️ フォールバック禁止リストのものも「転送する」対象である。
    //   違いは失敗したときの扱いだけ（index.php を参照）。
    foreach (expressProxyExclusive() as $rule) {
        if (matchesProxyRule($rule, $request, $roll, $category)) {
            return true;
        }
    }

    return false;
}

/**
 * ② へ転送する。
 *
 * 成功したらレスポンスをそのまま出力して true を返す。
 * 失敗したら何も出力せず false を返す（呼び出し側が ① の処理を続行する）。
 *
 * ⚠️ レスポンスは素通しする。JSONをパースして組み直すと、
 *   数値の型や日付の形式が変わってフロントが壊れる。
 */
function forwardToExpress(array $data): bool
{
    $url = getenv('EXPRESS_API_URL');
    if ($url === false || $url === '') {
        $url = EXPRESS_API_URL_DEFAULT;
    }

    $headers = ['Content-Type: application/json'];

    // 認証情報を引き継ぐ。
    //
    // ⚠️ これを落とすと、② 側で auth: 'staff' / 'master' を宣言している
    //   エンドポイントが必ず 401 になる。転送する側の必須処理。
    $incoming = function_exists('getallheaders') ? getallheaders() : [];

    $token = $incoming['Token'] ?? $incoming['token'] ?? '';
    if ($token !== '') {
        $headers[] = 'Token: ' . $token;
    }

    // ⚠️ フロント（utils/apiClient.ts）が送る Authorization は '4081Kokubu' という
    //   固定文字列で、認証情報ではない（① でも検証していない）。
    //   ② 側は 'Bearer xxx' の形のときだけ認証情報として扱うため、
    //   そのまま引き継いでも誤認証は起きない。
    //   将来 Bearer を使う経路（MCP など）を通すための備えとして渡しておく。
    $authorization = $incoming['Authorization'] ?? $incoming['authorization'] ?? '';
    if ($authorization !== '') {
        $headers[] = 'Authorization: ' . $authorization;
    }

    // ② 側でループ検知に使う。これが付いていると ② は ① へ転送し返さない
    $headers[] = 'X-Forwarded-By: xserver-php';

    // ⚠️ v2.2.242: 接続元を ② のセキュリティログに渡す（② から見ると接続元は ① になるため）。
    //   ⚠️ ② は X-Forwarded-By が付いているときだけ使い、直接の相手（① の IP）も via_ip に残す。
    //   ⚠️ 改行などの制御文字は落とす（ヘッダーを壊さないため）
    foreach ([
        'X-Client-IP' => $_SERVER['REMOTE_ADDR'] ?? '',
        'X-Client-UA' => $_SERVER['HTTP_USER_AGENT'] ?? '',
        'X-Client-Referer' => $_SERVER['HTTP_REFERER'] ?? '',
    ] as $name => $value) {
        $value = substr(preg_replace('/[\x00-\x1F\x7F]+/', ' ', (string)$value) ?? '', 0, 500);
        if ($value !== '') {
            $headers[] = $name . ': ' . $value;
        }
    }

    $body = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($body === false) {
        error_log('express_proxy: リクエストのJSON化に失敗しました');
        return false;
    }

    $ch = curl_init($url);
    if ($ch === false) {
        error_log('express_proxy: curl_init に失敗しました');
        return false;
    }

    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
        // ⚠️ 接続タイムアウトは短く、全体は長く。
        //   ② が落ちている場合は接続段階で失敗するため、3秒で見切れば
        //   フォールバックまでの待ち時間が最小になる。
        //   一方、正常に繋がった後の重い集計は待つ必要がある。
        CURLOPT_CONNECTTIMEOUT => 3,
        CURLOPT_TIMEOUT => 120,
        // ⚠️⚠️ **転送を圧縮させる。空文字は「cURL が対応する全形式を要求する」意味。**
        //   ② は compression() を入れているが、`Accept-Encoding` を送らない限り
        //   **圧縮してくれない。** 2026-09-14 まで未設定で、①↔② は生のまま流れていた。
        //
        //   ⚠️ 実測（顧客一覧 database::order）で **20.50MB → 2.43MB（約8分の1）**。
        //     応答の半分以上が毎行くり返される列名で、圧縮が極端によく効く。
        //
        //   ⚠️ 受信時に cURL が**自動で展開する**ので、これ以降のコードは何も変わらない。
        //     $response には展開後の JSON がそのまま入る。
        //
        //   ⚠️ これは「① ↔ ②」の話。「① → ブラウザ」は別で、
        //     ① の .htaccess（mod_deflate）が担当する。**片方だけでは効果は半分。**
        CURLOPT_ENCODING => '',
        // ⚠️ 証明書の検証を無効化しないこと。中間者攻撃を検知できなくなる
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
    ]);

    $response = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);

    // 接続できなかった／タイムアウトした
    if ($response === false) {
        error_log("express_proxy: 転送に失敗しました（{$error}）。① の処理に切り替えます");
        return false;
    }

    // ⚠️ 5xx はフォールバックする。② 側の障害（DB接続不能など）であり、
    //   ① なら処理できる可能性がある。
    //   4xx はフォールバックしない。リクエスト内容の誤りは ① でも同じ結果になり、
    //   隠すとバグの発見が遅れる。
    if ($status >= 500) {
        error_log("express_proxy: 転送先が {$status} を返しました。① の処理に切り替えます");
        return false;
    }

    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Handled-By: express');
    echo $response;

    return true;
}
