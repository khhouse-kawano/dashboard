import React, { useState, useEffect, useContext, useMemo, useRef } from 'react';
import AuthContext from '../context/AuthContext';
import { useLocation } from "react-router-dom";
import apiClient from '../utils/apiClient';
import { openDailyAction, DAILY_CATEGORIES, NO_DAILY_ACTION } from './DailyAction';
import { logout } from '../utils/logout';

type User = { id?: string | number, name: string, heartbeat: string };

/**
 * 「要確認」ボタンの見た目。
 *
 * ⚠️ ⚠️ **この枠は position: fixed で常に浮いている。** ⚠️ 幅が狭いので**1行に収める。**
 * ⚠️ 色は DailyAction.tsx の見出しと合わせてある（⚠️ 放置＝赤）。
 */
const alertButtonStyle: React.CSSProperties = {
    width: '100%',
    background: '#fef2f2',
    border: '1px solid #fecaca',
    color: '#b91c1c',
    borderRadius: 8,
    padding: '5px 10px',
    fontSize: 12,
    fontWeight: 700,
    cursor: 'pointer',
    marginBottom: 8,
    whiteSpace: 'nowrap',
};


/**
 * パネルを右端に隠しているか（v2.2.193）。⚠️⚠️ **ページを移っても・再読み込みしても保つ**（2026-10-16 の指示）。
 *   ⚠️ localStorage はブラウザの設定で使えないことがあるので、⚠️ 読み書きは必ず try で包む（使えなければ表示のまま）。
 */
const HIDDEN_KEY = 'activeUserHidden';
const readHidden = (): boolean => {
    try { return localStorage.getItem(HIDDEN_KEY) === '1'; } catch { return false; }
};

/** 右端のつまみ。⚠️ ヘッダーの下に出す（⚠️ --header-h は Header.tsx が実測して入れている） */
const hiddenTabStyle: React.CSSProperties = {
    position: 'fixed',
    right: 0,
    top: 'calc(var(--header-h, 30px) + 12px)',
    zIndex: 11000,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRight: 'none',
    borderRadius: '10px 0 0 10px',
    boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
    padding: '6px 8px 6px 10px',
    fontSize: 12,
    fontWeight: 700,
    color: '#333',
    cursor: 'pointer',
};

const ActiveUser: React.FC = () => {
    const { token, userName, category } = useContext(AuthContext);
    const location = useLocation();
    const [activeUsers, setActiveUsers] = useState<User[]>([]);
    const [isInactive, setIsInactive] = useState(false);
    const [collapsed, setCollapsed] = useState(true);
    /** ⚠️ × で右端に隠す。⚠️ 消すのではない（つまみから戻せる） */
    const [hidden, setHidden] = useState<boolean>(readHidden);

    useEffect(() => {
        try { localStorage.setItem(HIDDEN_KEY, hidden ? '1' : '0'); } catch { /* ⚠️ 保存できなくても表示は切り替わる */ }
    }, [hidden]);

    // --- ドラッグ用 refs / state ---
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const draggingRef = useRef(false);
    const startRef = useRef({ x: 0, y: 0 }); // pointer start
    const posRef = useRef({ x: 0, y: 0 }); // 初期は (0,0) にしておく

    const [width, setWidth] = useState(window.innerWidth);

    useEffect(() => {
        const onResize = () => setWidth(window.innerWidth);
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);



    useEffect(() => {
        if (typeof window !== 'undefined' && window.innerWidth < 600) {
            setCollapsed(true);
        }
    }, []);

    /**
     * ⚠️ v2.2.266: 今開いている画面の記録（staff_access_log）の id。heartbeat に付けて送り、その行の最後の日時を更新する。
     *   ⚠️ 画面を移ったら null に戻し、access_log:open の返事で入れ直す（返事より前の heartbeat は id なしで送る）。
     */
    const accessIdRef = useRef<number | null>(null);

    useEffect(() => {
        if (!token) return;
        if (location.pathname === '/login') return;

        let timer: ReturnType<typeof setTimeout>;
        let alive = true;

        const resetTimer = () => {
            setIsInactive(false);
            clearTimeout(timer);
            timer = setTimeout(() => setIsInactive(true), 20000);
        };

        /**
         * ⚠️ v2.2.266 から ② が受ける（① の heartbeat.php は予備）。⚠️ staff.log には書かなくなった（features/accessLog.ts）。
         * ⚠️ 失敗しても画面は止めない。
         */
        const sendHeartbeat = () => {
            apiClient.post("", { request: 'heartbeat', token, url: location.pathname, access_id: accessIdRef.current ?? undefined }).catch(() => { }); resetTimer();
        };

        // ⚠️ v2.2.266: 画面を開いた記録。⚠️ ? 以降は送らない（pathname だけ）。⚠️ 失敗しても画面は止めない
        accessIdRef.current = null;
        apiClient.post("", { request: 'access_log', roll: 'open', path: location.pathname })
            .then((res) => { if (alive && typeof res.data?.id === 'number') accessIdRef.current = res.data.id; })
            .catch(() => { });

        sendHeartbeat();
        const hbInterval = setInterval(sendHeartbeat, 20000);

        return () => {
            alive = false;
            clearInterval(hbInterval);
            clearTimeout(timer);
        };
    }, [location.pathname, token]);

    useEffect(() => {
        if (!token) return;

        /**
         * ⚠️ v2.2.381: 10秒 → 30秒ごと。⚠️ タブが裏にあるあいだは読まない（表に戻ったらすぐ読む）。
         * ⚠️ 中身が前回と同じなら state を変えない（描き直しで画面が止まるのを防ぐ）。
         */
        let last = '';
        const fetchData = async () => {
            if (document.hidden) return;
            try {
                const res = await apiClient.post("", { request: 'login_log' });
                const list = Array.isArray(res.data) ? res.data : [];
                const text = JSON.stringify(list);
                if (text === last) return;
                last = text;
                setActiveUsers(list);
            } catch (e) {
                console.error('active users fetch error', e);
            }
        };
        const onVisible = () => { if (!document.hidden) void fetchData(); };

        void fetchData();
        const interval = setInterval(() => void fetchData(), 30000);
        document.addEventListener('visibilitychange', onVisible);

        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [token]);

    const getStatus = (heartbeat: string) => {
        const now = Date.now();
        const t = new Date(heartbeat).getTime();
        const diff = now - t;
        if (diff <= 10_000) return 'online';
        if (diff <= 35_000) return 'idle';
        if (diff <= 60_000) return 'away';
        return 'offline';
    };

    const opacityByStatus = (status: string) => status === 'online' ? 1 : status === 'idle' ? 0.85 : 0.6;

    const activeList = useMemo(() => {
        return activeUsers
            .filter(u => u.name !== userName)
            .filter(u => getStatus(u.heartbeat) !== 'offline')
            .sort((a, b) => new Date(b.heartbeat).getTime() - new Date(a.heartbeat).getTime());
    }, [activeUsers, userName]);

    const activeCount = activeList.length;

    const fixedWrapperBase: React.CSSProperties = {
        position: 'fixed',
        top: 20, // ここは初期表示の目安。実際の left/top は initPos で上書きします
        right: 20, // 初期スタイルとして右上に見せるため
        zIndex: 11000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        pointerEvents: 'auto',
        touchAction: 'none'
    };

    const containerStyle: React.CSSProperties = {
        background: '#fff',
        padding: '8px 12px',
        borderRadius: 10,
        boxShadow: '0 6px 18px rgba(0,0,0,0.12)',
        fontSize: 13,
        minWidth: 130,
        maxWidth: 220,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        alignItems: 'flex-start',
        cursor: 'grab',
        userSelect: 'none'
    };

    const headerStyle: React.CSSProperties = {
        display: 'flex',
        alignItems: 'center',
        width: '100%',
        justifyContent: 'space-between',
        gap: 8
    };

    const dotStyle = (status: string): React.CSSProperties => {
        switch (status) {
            case 'online': return { color: '#0d6efd' };
            case 'idle': return { color: '#ffc107' };
            case 'away': return { color: '#6c757d' };
            default: return { color: '#6c757d' };
        }
    };

    useEffect(() => {
        const wrapper = wrapperRef.current;
        if (!wrapper) return;

        const initPos = () => {
            const rect = wrapper.getBoundingClientRect();

            // posRef がまだ初期値のままなら右上に配置する
            // （ユーザーが既に移動して posRef に値が入っていればそれを優先）
            if (posRef.current.x === 0 && posRef.current.y === 0) {
                const left = Math.max(0, window.innerWidth - rect.width - 20); // right:20 相当
                const top = 0; // 上から20px
                posRef.current.x = left;
                posRef.current.y = top;
                wrapper.style.left = `${left}px`;
                wrapper.style.top = `${top}px`;
                wrapper.style.right = 'auto';
                wrapper.style.bottom = 'auto';
            } else {
                wrapper.style.left = `${posRef.current.x}px`;
                wrapper.style.top = `${posRef.current.y}px`;
                wrapper.style.right = 'auto';
                wrapper.style.bottom = 'auto';
            }
        };


        initPos();

        /**
         * ⚠️ v2.2.381: ドラッグで画面が止まる・つかんだまま戻らない不具合の直し。
         *   ⚠️ ボタン・リンク・入力欄の上からはドラッグを始めない（押したボタンがマウスを捕まえたまま残っていた）。
         *   ⚠️ マウスを捕まえるのはパネル（wrapper）。離した・捕まえが外れた・窓を離れたときは必ず終える。
         *   ⚠️ 位置の書き換えは描き直し1コマに1回（requestAnimationFrame）。
         */
        let frame = 0;
        let next = { x: 0, y: 0 };

        const onPointerDown = (e: PointerEvent) => {
            if (e.button !== 0) return;
            if ((e.target as Element).closest('button, a, input, textarea, select')) return;
            draggingRef.current = true;
            try { wrapper.setPointerCapture(e.pointerId); } catch { /* ⚠️ 捕まえられなくても window の pointerup で終わる */ }
            startRef.current = { x: e.clientX - posRef.current.x, y: e.clientY - posRef.current.y };
            wrapper.style.cursor = 'grabbing';
        };

        const onPointerMove = (e: PointerEvent) => {
            if (!draggingRef.current) return;
            e.preventDefault();
            next = {
                x: Math.max(0, Math.min(window.innerWidth - wrapper.offsetWidth, e.clientX - startRef.current.x)),
                y: Math.max(0, Math.min(window.innerHeight - wrapper.offsetHeight, e.clientY - startRef.current.y)),
            };
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                posRef.current.x = next.x;
                posRef.current.y = next.y;
                wrapper.style.left = `${next.x}px`;
                wrapper.style.top = `${next.y}px`;
            });
        };

        const endDrag = () => {
            if (!draggingRef.current) return;
            draggingRef.current = false;
            wrapper.style.cursor = '';
        };

        wrapper.addEventListener('pointerdown', onPointerDown);
        wrapper.addEventListener('lostpointercapture', endDrag);
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', endDrag);
        window.addEventListener('pointercancel', endDrag);
        window.addEventListener('blur', endDrag);

        // ウィンドウリサイズ時に位置を補正
        const onResize = () => {
            const w = wrapper.offsetWidth;
            const h = wrapper.offsetHeight;
            if (posRef.current.x !== undefined) {
                posRef.current.x = Math.min(posRef.current.x, window.innerWidth - w);
                posRef.current.y = Math.min(posRef.current.y, window.innerHeight - h);
                wrapper.style.left = `${posRef.current.x}px`;
                wrapper.style.top = `${posRef.current.y}px`;
            }
        };
        window.addEventListener('resize', onResize);

        return () => {
            if (frame) cancelAnimationFrame(frame);
            wrapper.removeEventListener('pointerdown', onPointerDown);
            wrapper.removeEventListener('lostpointercapture', endDrag);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', endDrag);
            window.removeEventListener('pointercancel', endDrag);
            window.removeEventListener('blur', endDrag);
            window.removeEventListener('resize', onResize);
        };
    }, []);

    return (
        <> {location.pathname !== '/login' && width >= 768 &&
            <div
                ref={wrapperRef}
                style={{
                    ...fixedWrapperBase,
                    left: undefined as any,
                    top: undefined as any,
                    // ⚠️⚠️ **隠すときも外さずに display で消す。**
                    //   ⚠️ 外すとドラッグの設定（上の useEffect は最初の1回だけ）が新しい要素に付かず、動かせなくなる
                    display: hidden ? 'none' : fixedWrapperBase.display,
                }}
                aria-label="Active users fixed"
            >
                <div style={containerStyle} aria-label="Active users">
                    {/*
                      ⚠️⚠️ **「要確認」ボタン（2026-09-28 の指示）。**
                        ⚠️ ⚠️ **注文・建売・中古のとき・常に出す**（⚠️ 今日もう確認していても出す）。
                          ⚠️ v2.2.175 修正: 注文だけ → ⚠️ DailyAction.tsx の DAILY_CATEGORIES（order / spec / used）。
                          ⚠️ 事業を選ぶ画面（`/`・`/home`）では出さない（⚠️ DailyAction の対象外）。
                        ⚠️ 押すと `App.tsx` に1つだけ置いた `DailyAction` が開く。
                        ⚠️ ⚠️ **確認済みなら中のボタンは「閉じる」**になり、記録はしない。
                        ⚠️ この枠自体が `width >= 768` のときしか出ないので、
                          ⚠️ **スマホでは出ない**（DailyAction 側の条件とも一致する）。
                    */}
                    {DAILY_CATEGORIES.includes(category) && !NO_DAILY_ACTION.includes(location.pathname) && (
                        <button
                            type="button"
                            style={alertButtonStyle}
                            onClick={openDailyAction}
                            aria-label="要確認の顧客を表示"
                        >
                            要確認
                        </button>
                    )}
                    <div style={headerStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ color: '#0d6efd' }}>●</span>
                            <strong style={{ fontSize: 13 }}>{userName}</strong>
                            {isInactive && <span style={{ color: '#dc3545', marginLeft: 8, fontWeight: 500 }}>離席</span>}
                        </div>

                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            {/* ⚠️ v2.2.242: ログアウト（⚠️ 名前の行・指示「右上に固定」。utils/logout.ts）。⚠️ 押し間違いを防ぐため確かめる */}
                            <button
                                type="button"
                                onClick={() => { if (window.confirm('ログアウトしますか？')) void logout(); }}
                                aria-label="ログアウト"
                                title="ログアウト"
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: 4,
                                    fontSize: 13,
                                    lineHeight: 1,
                                    color: '#6c757d'
                                }}
                            >
                                <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
                            </button>
                            <button
                                onClick={() => setCollapsed(prev => !prev)}
                                aria-label={collapsed ? "Show active users" : "Hide active users"}
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: 4,
                                    fontSize: 14,
                                    color: '#333'
                                }}
                            >
                                {collapsed ? '▾' : '▴'}
                            </button>
                            {/* ⚠️ v2.2.193: 右端に隠す（⚠️ 右端のつまみから戻せる） */}
                            <button
                                type="button"
                                onClick={() => setHidden(true)}
                                aria-label="右端に隠す"
                                title="右端に隠す"
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: 4,
                                    fontSize: 14,
                                    lineHeight: 1,
                                    color: '#6c757d'
                                }}
                            >
                                ×
                            </button>
                        </div>
                    </div>

                    {collapsed && (
                        <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ color: '#6c757d', fontSize: 13 }}>
                                アクティブ: <strong style={{ color: '#333' }}>{activeCount}</strong>人
                            </div>
                        </div>
                    )}

                    {!collapsed && (
                        <div style={{ width: '100%' }}>
                            {activeList.length === 0 ? (
                                <div style={{ color: '#6c757d', fontSize: 13 }}>アクティブなユーザーはいません</div>
                            ) : (
                                activeList.slice(0, 20).map(u => {
                                    const status = getStatus(u.heartbeat);
                                    return (
                                        <div
                                            key={u.id ?? u.name}
                                            style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: opacityByStatus(status), marginBottom: 6 }}
                                            aria-label={`${u.name} is ${status}`}
                                        >
                                            <span style={{ ...dotStyle(status) }}>●</span>
                                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.name}</span>
                                        </div>
                                    );
                                })
                            )}
                            {activeList.length > 20 && <div>その他{activeList.length - 20}人がアクティブ</div>}
                        </div>
                    )}
                </div>
            </div>}
            {/* 隠しているときの右端のつまみ。⚠️ 出す条件はパネルと同じ（ログイン画面・狭い画面では出さない） */}
            {location.pathname !== '/login' && width >= 768 && hidden && (
                <button
                    type="button"
                    style={hiddenTabStyle}
                    onClick={() => setHidden(false)}
                    aria-label="アクティブユーザーを表示"
                    title="アクティブユーザーを表示"
                >
                    <span style={{ color: '#6c757d' }}>‹</span>
                    <span style={{ color: '#0d6efd' }}>●</span>
                    {activeCount}
                </button>
            )}
        </>
    );
};

export default ActiveUser;
