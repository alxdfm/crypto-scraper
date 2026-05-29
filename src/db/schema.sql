-- Run this script in your Supabase SQL editor to initialize the schema.

CREATE TABLE IF NOT EXISTS funding_rates (
  id        BIGSERIAL PRIMARY KEY,
  symbol    TEXT        NOT NULL,
  exchange  TEXT        NOT NULL,
  rate      NUMERIC     NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_funding_rates_symbol_ts
  ON funding_rates (symbol, timestamp DESC);

-- --------------------------------------------------------

CREATE TABLE IF NOT EXISTS open_interest (
  id        BIGSERIAL PRIMARY KEY,
  symbol    TEXT        NOT NULL,
  oi_usd    NUMERIC     NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_open_interest_symbol_ts
  ON open_interest (symbol, timestamp DESC);

-- --------------------------------------------------------

CREATE TABLE IF NOT EXISTS long_short_ratio (
  id        BIGSERIAL PRIMARY KEY,
  symbol    TEXT        NOT NULL,
  long_pct  NUMERIC     NOT NULL,
  short_pct NUMERIC     NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_long_short_ratio_symbol_ts
  ON long_short_ratio (symbol, timestamp DESC);

-- --------------------------------------------------------

CREATE TABLE IF NOT EXISTS liquidation_clusters (
  id          BIGSERIAL PRIMARY KEY,
  symbol      TEXT        NOT NULL,
  price_level NUMERIC     NOT NULL,
  side        TEXT        NOT NULL CHECK (side IN ('above', 'below')),
  strength    TEXT        NOT NULL CHECK (strength IN ('low', 'medium', 'high')),
  timestamp   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_liquidation_clusters_symbol_ts
  ON liquidation_clusters (symbol, timestamp DESC);

-- --------------------------------------------------------

CREATE TABLE IF NOT EXISTS price_candles (
  id     BIGSERIAL PRIMARY KEY,
  symbol TEXT    NOT NULL,
  open   NUMERIC NOT NULL,
  high   NUMERIC NOT NULL,
  low    NUMERIC NOT NULL,
  close  NUMERIC NOT NULL,
  volume NUMERIC NOT NULL,
  date   DATE    NOT NULL,
  UNIQUE (symbol, date)
);

CREATE INDEX IF NOT EXISTS idx_price_candles_symbol_date
  ON price_candles (symbol, date DESC);

-- --------------------------------------------------------

CREATE TABLE IF NOT EXISTS dominance (
  id              BIGSERIAL PRIMARY KEY,
  btc_dominance   NUMERIC     NOT NULL,
  eth_dominance   NUMERIC     NOT NULL,
  timestamp       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dominance_ts
  ON dominance (timestamp DESC);

-- --------------------------------------------------------

CREATE TABLE IF NOT EXISTS signals (
  id               BIGSERIAL PRIMARY KEY,
  symbol           TEXT        NOT NULL,
  score            INTEGER     NOT NULL,
  signal           TEXT        NOT NULL CHECK (signal IN ('BUY', 'SELL', 'NEUTRAL')),
  vote_funding     INTEGER     NOT NULL,
  vote_oi_vs_price INTEGER     NOT NULL,
  vote_long_short  INTEGER     NOT NULL,
  vote_liquidation INTEGER     NOT NULL,
  vote_dominance   INTEGER     NOT NULL,
  calculated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_signals_symbol_ts
  ON signals (symbol, calculated_at DESC);
