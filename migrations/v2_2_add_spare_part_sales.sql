-- BengkelPro v2.2: Tabel pencatatan penjualan / pengeluaran suku cadang
-- Digunakan untuk mencatat riwayat suku cadang keluar dan grafik suku cadang terlaris.
USE bengkel_service;

CREATE TABLE IF NOT EXISTS spare_part_sales (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    spare_part_id BIGINT UNSIGNED NOT NULL,
    customer_id BIGINT UNSIGNED NULL,
    qty INT UNSIGNED NOT NULL DEFAULT 1,
    unit_price DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_price DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    sold_at DATE NOT NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_sps_sold_at (sold_at),
    KEY idx_sps_part (spare_part_id),
    CONSTRAINT fk_sps_part FOREIGN KEY (spare_part_id) REFERENCES spare_parts(id) ON DELETE RESTRICT,
    CONSTRAINT fk_sps_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
