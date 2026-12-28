BEGIN;

CREATE TYPE "FamilyLocationType" AS ENUM ('URBAN', 'RURAL');

CREATE SEQUENCE family_number_seq
  AS bigint START 1 INCREMENT 1 MINVALUE 1 MAXVALUE 9223372036854775807 NO CYCLE CACHE 1;

CREATE FUNCTION format_family_number(allocated_value bigint)
RETURNS text LANGUAGE sql IMMUTABLE STRICT AS $$
  SELECT 'FAM-' || repeat('0', greatest(0, 6 - length(allocated_value::text))) || allocated_value::text
$$;

CREATE FUNCTION next_family_number()
RETURNS text LANGUAGE plpgsql VOLATILE SECURITY INVOKER AS $$
DECLARE
  allocated_value bigint;
BEGIN
  allocated_value := nextval('family_number_seq');
  RETURN format_family_number(allocated_value);
END;
$$;

CREATE FUNCTION is_valid_family_number(candidate text)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE STRICT AS $$
DECLARE
  suffix_value numeric;
BEGIN
  IF candidate !~ '^FAM-[0-9]{6,19}$' THEN
    RETURN false;
  END IF;
  suffix_value := substring(candidate FROM 5)::numeric;
  IF suffix_value < 1 OR suffix_value > 9223372036854775807 THEN
    RETURN false;
  END IF;
  RETURN candidate = format_family_number(suffix_value::bigint);
END;
$$;

CREATE FUNCTION prevent_family_number_change()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.number IS DISTINCT FROM OLD.number THEN
    RAISE EXCEPTION 'Family numbers are immutable.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TABLE families (
  id uuid NOT NULL,
  number varchar(23) NOT NULL DEFAULT next_family_number(),
  name varchar(150),
  address varchar(200),
  neighborhood varchar(100),
  postal_code varchar(9),
  location_type "FamilyLocationType",
  phone varchar(20),
  created_at timestamptz(3) NOT NULL,
  CONSTRAINT families_pkey PRIMARY KEY (id),
  CONSTRAINT families_number_key UNIQUE (number),
  CONSTRAINT families_number_canonical CHECK (is_valid_family_number(number))
);

CREATE INDEX families_name_id_idx ON families (name, id);

CREATE TRIGGER families_number_immutable
  BEFORE UPDATE OF number ON families
  FOR EACH ROW EXECUTE FUNCTION prevent_family_number_change();

ALTER SEQUENCE family_number_seq OWNED BY families.number;

COMMIT;
