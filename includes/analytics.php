<?php
/**
 * Helper query analitik & grafik untuk BengkelPro.
 */

function analytics_period_options(): array {
    return [
        '1m'  => 'Bulan ini',
        '3m'  => '3 bulan terakhir',
        '6m'  => '6 bulan terakhir',
        '1y'  => '12 bulan terakhir',
        'all' => 'Semua waktu',
    ];
}

function analytics_period_start(string $period): ?string {
    return match ($period) {
        '1m'  => date('Y-m-01'),
        '3m'  => date('Y-m-01', strtotime('-2 months')),
        '6m'  => date('Y-m-01', strtotime('-5 months')),
        '1y'  => date('Y-m-01', strtotime('-11 months')),
        default => null,
    };
}

function analytics_month_label(string $ym): string {
    $months = [
        '01' => 'Jan', '02' => 'Feb', '03' => 'Mar', '04' => 'Apr',
        '05' => 'Mei', '06' => 'Jun', '07' => 'Jul', '08' => 'Agu',
        '09' => 'Sep', '10' => 'Okt', '11' => 'Nov', '12' => 'Des',
    ];
    [$year, $month] = explode('-', $ym . '-01');
    return ($months[$month] ?? $month) . ' ' . $year;
}

function analytics_service_trend(PDO $pdo, ?string $startDate): array {
    $where = $startDate ? 'WHERE booking_date >= ?' : '';
    $params = $startDate ? [$startDate] : [];
    $sql = "SELECT DATE_FORMAT(booking_date, '%Y-%m') AS ym,
                   COUNT(*) AS total_bookings,
                   SUM(CASE WHEN status = 'Selesai' THEN 1 ELSE 0 END) AS completed_bookings,
                   SUM(CASE WHEN status IN ('Baru','Dikonfirmasi','Diproses') THEN 1 ELSE 0 END) AS active_bookings
            FROM bookings
            {$where}
            GROUP BY ym
            ORDER BY ym ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['label'] = analytics_month_label($row['ym']);
        $row['total_bookings'] = (int)$row['total_bookings'];
        $row['completed_bookings'] = (int)$row['completed_bookings'];
        $row['active_bookings'] = (int)$row['active_bookings'];
    }
    return $rows;
}

function analytics_top_services(PDO $pdo, ?string $startDate, int $limit = 6): array {
    $where = "WHERE b.status != 'Dibatalkan'";
    $params = [];
    if ($startDate) {
        $where .= ' AND b.booking_date >= ?';
        $params[] = $startDate;
    }
    $sql = "SELECT s.id, s.name,
                   COUNT(b.id) AS total_count,
                   SUM(CASE WHEN b.status = 'Selesai' THEN 1 ELSE 0 END) AS completed_count,
                   COALESCE(SUM(s.price), 0) AS est_revenue
            FROM bookings b
            INNER JOIN services s ON s.id = b.service_id
            {$where}
            GROUP BY s.id, s.name
            ORDER BY total_count DESC, est_revenue DESC
            LIMIT " . (int)$limit;
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['total_count'] = (int)$row['total_count'];
        $row['completed_count'] = (int)$row['completed_count'];
        $row['est_revenue'] = (float)$row['est_revenue'];
    }
    return $rows;
}

function analytics_service_status(PDO $pdo, ?string $startDate): array {
    $where = $startDate ? 'WHERE booking_date >= ?' : '';
    $params = $startDate ? [$startDate] : [];
    $sql = "SELECT status, COUNT(*) AS total
            FROM bookings
            {$where}
            GROUP BY status";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $map = [];
    foreach ($stmt->fetchAll() as $row) {
        $map[$row['status']] = (int)$row['total'];
    }
    $order = ['Baru', 'Dikonfirmasi', 'Diproses', 'Selesai', 'Dibatalkan'];
    $result = [];
    foreach ($order as $status) {
        if (!empty($map[$status])) {
            $result[] = ['status' => $status, 'total' => $map[$status]];
        }
    }
    return $result;
}

function analytics_top_spare_parts(PDO $pdo, ?string $startDate, int $limit = 8): array {
    $where = $startDate ? 'WHERE sps.sold_at >= ?' : '';
    $params = $startDate ? [$startDate] : [];
    $sql = "SELECT sp.id, sp.sku, sp.name, COALESCE(sp.category, 'Umum') AS category,
                   sp.stock_qty, sp.min_stock,
                   COALESCE(SUM(sps.qty), 0) AS total_qty,
                   COALESCE(SUM(sps.total_price), 0) AS total_revenue,
                   COUNT(sps.id) AS tx_count
            FROM spare_part_sales sps
            INNER JOIN spare_parts sp ON sp.id = sps.spare_part_id
            {$where}
            GROUP BY sp.id, sp.sku, sp.name, sp.category, sp.stock_qty, sp.min_stock
            ORDER BY total_qty DESC, total_revenue DESC
            LIMIT " . (int)$limit;
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['stock_qty'] = (int)$row['stock_qty'];
        $row['min_stock'] = (int)$row['min_stock'];
        $row['total_qty'] = (int)$row['total_qty'];
        $row['total_revenue'] = (float)$row['total_revenue'];
        $row['tx_count'] = (int)$row['tx_count'];
    }
    return $rows;
}

function analytics_spare_part_trend(PDO $pdo, ?string $startDate): array {
    $where = $startDate ? 'WHERE sold_at >= ?' : '';
    $params = $startDate ? [$startDate] : [];
    $sql = "SELECT DATE_FORMAT(sold_at, '%Y-%m') AS ym,
                   COALESCE(SUM(qty), 0) AS total_qty,
                   COALESCE(SUM(total_price), 0) AS total_revenue,
                   COUNT(*) AS tx_count
            FROM spare_part_sales
            {$where}
            GROUP BY ym
            ORDER BY ym ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['label'] = analytics_month_label($row['ym']);
        $row['total_qty'] = (int)$row['total_qty'];
        $row['total_revenue'] = (float)$row['total_revenue'];
        $row['tx_count'] = (int)$row['tx_count'];
    }
    return $rows;
}

function analytics_summary_kpis(PDO $pdo, ?string $startDate): array {
    $bWhere = $startDate ? 'WHERE booking_date >= ?' : '';
    $bParams = $startDate ? [$startDate] : [];
    $bStmt = $pdo->prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='Selesai' THEN 1 ELSE 0 END) AS completed FROM bookings {$bWhere}");
    $bStmt->execute($bParams);
    $bRow = $bStmt->fetch() ?: ['total' => 0, 'completed' => 0];

    $sWhere = $startDate ? 'WHERE sold_at >= ?' : '';
    $sParams = $startDate ? [$startDate] : [];
    $sStmt = $pdo->prepare("SELECT COALESCE(SUM(qty),0) AS total_qty, COALESCE(SUM(total_price),0) AS total_rev FROM spare_part_sales {$sWhere}");
    $sStmt->execute($sParams);
    $sRow = $sStmt->fetch() ?: ['total_qty' => 0, 'total_rev' => 0];

    $topServices = analytics_top_services($pdo, $startDate, 1);
    $topParts = analytics_top_spare_parts($pdo, $startDate, 1);

    return [
        'total_services'     => (int)$bRow['total'],
        'completed_services' => (int)$bRow['completed'],
        'total_parts_out'    => (int)$sRow['total_qty'],
        'parts_revenue'      => (float)$sRow['total_rev'],
        'top_service'        => $topServices[0] ?? null,
        'top_part'           => $topParts[0] ?? null,
    ];
}
