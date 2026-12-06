-- furnuture: the mortgage's deposits (bouwdepot, verduurzamingsdepot) per house, as
-- {"bouwdepot": 40000, "verduurzaming": 8000}. What is paid from which deposit is
-- stored with each product and job (their "data" column), so nothing else changes.
alter table public.houses add column if not exists funds jsonb;
