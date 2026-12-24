CREATE TABLE IF NOT EXISTS users (
    id            BIGSERIAL PRIMARY KEY,
    surname       VARCHAR(100) NOT NULL,
    name          VARCHAR(100) NOT NULL,
    patronymic    VARCHAR(100),
    email         VARCHAR(255) NOT NULL UNIQUE,
    phone         VARCHAR(30)  NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'user'
                  CHECK (role IN ('user', 'admin')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);

CREATE TABLE IF NOT EXISTS services (
    id          SERIAL PRIMARY KEY,
    slug        VARCHAR(50)  NOT NULL UNIQUE,
    title       VARCHAR(200) NOT NULL,
    description TEXT
);

INSERT INTO services (slug, title) VALUES
    ('souvenir',    'Сувенирная продукция'),
    ('advertising', 'Стенды, вывески, банеры'),
    ('polygraphy',  'Полиграфическая продукция')
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS orders (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT REFERENCES users(id) ON DELETE SET NULL,
    service_slug     VARCHAR(50) NOT NULL,
    service_name     VARCHAR(200) NOT NULL,
    item_type        VARCHAR(200) NOT NULL,
    complexity       VARCHAR(20)  NOT NULL
                     CHECK (complexity IN ('low', 'medium', 'high')),
    quantity         INTEGER      NOT NULL DEFAULT 1 CHECK (quantity > 0),
    total_price      NUMERIC(10,2) NOT NULL DEFAULT 0,
    status           VARCHAR(20)  NOT NULL DEFAULT 'sent'
                     CHECK (status IN ('sent', 'progress', 'done')),
    customer_surname VARCHAR(100) NOT NULL,
    customer_phone   VARCHAR(30)  NOT NULL,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user   ON orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);

CREATE TABLE IF NOT EXISTS order_status_history (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    old_status  VARCHAR(20) CHECK (old_status IN ('sent', 'progress', 'done')),
    new_status  VARCHAR(20) NOT NULL CHECK (new_status IN ('sent', 'progress', 'done')),
    changed_by  BIGINT REFERENCES users(id) ON DELETE SET NULL,
    changed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_status_history_order ON order_status_history (order_id);

CREATE TABLE IF NOT EXISTS reviews (
    id         BIGSERIAL PRIMARY KEY,
    author     VARCHAR(200) NOT NULL,
    text       TEXT         NOT NULL,
    is_visible BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_orders_updated_at ON orders;
CREATE TRIGGER trg_orders_updated_at
    BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE OR REPLACE FUNCTION log_order_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status IS DISTINCT FROM OLD.status THEN
        INSERT INTO order_status_history (order_id, old_status, new_status)
        VALUES (NEW.id, OLD.status, NEW.status);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_orders_status_history ON orders;
CREATE TRIGGER trg_orders_status_history
    AFTER UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION log_order_status();

INSERT INTO reviews (author, text, is_visible) VALUES
('Олеся Томина', 'Работают по безналичному расчёту. Всегда на связи. Вежливый персонал. Большой выбор товаров и сувенирной продукции. Делают гравировку на товаре.', TRUE),
('Токарева Наталья', 'Давно работаем с этой фирмой. И хочется сказать слова благодарности! Работать с вами одно удовольствие! Сегодня забираем очередной крупный заказ, как всегда всё чётко, ясно, быстро! За сроки исполнения заказов отдельный респект!!! Огромное спасибо всей вашей команде!', TRUE);