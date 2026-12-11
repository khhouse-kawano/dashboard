<?php
/**
 * 右上のパネル（アクティブユーザー）の一覧。
 * ⚠️ v2.2.381: 全員分を返していたのを、直近に動きのあった人（いちばん新しい heartbeat から 120 秒以内）だけにした。
 *   ⚠️ 基準は DB の中のいちばん新しい heartbeat（PHP と DB の時計・時間帯の違いに左右されない）。
 *   ⚠️ 画面（ActiveUser.tsx）は 60 秒を超えた人を出さないので、120 秒あれば足りる。
 */
try {
    $stmt = $pdo->prepare("SELECT name, heartbeat FROM staff WHERE heartbeat IS NOT NULL AND heartbeat <> ''");
    $stmt->execute();
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    $times = array_map(fn($r) => strtotime(str_replace('/', '-', $r['heartbeat'])), $rows);
    $latest = $times ? max($times) : false;
    $result = [];
    foreach ($rows as $i => $r) {
        if ($latest !== false && $times[$i] !== false && $times[$i] >= $latest - 120) $result[] = $r;
    }
    echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
} catch (PDOException $e) {
    echo json_encode(["message" => "error", "details" => "データベースエラーが発生しました: " . $e->getMessage()]);
}
