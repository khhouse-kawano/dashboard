import React from 'react';
import { RankingStyle } from '../../components/rankingUi';
import { DBK_CSS } from '../../components/database/databaseListStyle';
import { SAAS_CONTROL_CSS } from '../../components/saasControlStyle';

/**
 * 画面の上のタイトルと操作カード（v2.2.336 新規）。顧客DB（database/DatabaseOrder.tsx）と同じ見た目。
 *
 * ─────────────────────────────────────────────
 * ⚠️ 見た目は顧客DB と同じクラスを使うだけ（rankingUi の rk_head・rk_title・rk_bar、databaseListStyle の dbk_bar、saasControlStyle の sc_*）。
 *   ⚠️ 色や大きさをここで写さない（顧客DB を直せば全部の画面がそろう）。
 * ⚠️ 中の部品は顧客DB と同じ書き方にする：選択は <div className="m-1"><select className="target">、ボタンは rk_btn（rk_btn_ghost）＋ m-1、
 *   右の説明は <span className="sc_note">、「〜」は <span className="sc_tilde">。
 * ⚠️ 使っている画面：ISカレンダー・4半期サマリー
 *
 * @example
 *   <ControlCard title="架電履歴カレンダー" icon="fa-headset" extra={<DataLoading variant="inline" />}>
 *     <div className="m-1"><select className="target">…</select></div>
 *     <span className="sc_note">2026-11-30 〜 2026-12-06</span>
 *   </ControlCard>
 * ─────────────────────────────────────────────
 */
type Props = {
    title: React.ReactNode;
    /** Font Awesome のアイコン名（例 fa-headset）。⚠️ 無ければ出さない */
    icon?: string;
    /** タイトルの右に出すもの（読み込み中の印など） */
    extra?: React.ReactNode;
    children: React.ReactNode;
};

/** ⚠️ 1画面に1回だけ置く（ControlCard が置く。別の場所で同じ見た目を使うときだけ単独で使う） */
export const ControlCardStyle: React.FC = () => (
    <>
        <RankingStyle />
        <style>{DBK_CSS}</style>
        <style>{SAAS_CONTROL_CSS}</style>
    </>
);

const ControlCard: React.FC<Props> = ({ title, icon, extra, children }) => (
    <>
        <ControlCardStyle />
        <div className="rk_head">
            <span className="rk_title">{icon && <i className={`fa-solid ${icon} me-2`} aria-hidden="true"></i>}{title}</span>
            {extra}
        </div>
        <div className="rk_bar dbk_bar">{children}</div>
    </>
);

export default ControlCard;
