import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

/**
 * v2.2.367 古い URL（/estateDb。v2.2.365〜366 の「土地情報DB」）で開いたら、条件を付けたまま /estate へ移す（ブックマーク・共有したアドレスのため）。
 */
const EstateDbRedirect: React.FC = () => {
    const { search } = useLocation();
    return <Navigate to={`/estate${search}`} replace />;
};

export default EstateDbRedirect;
