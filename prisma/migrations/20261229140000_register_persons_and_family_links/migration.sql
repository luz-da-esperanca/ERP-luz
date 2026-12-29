BEGIN;

-- UUID equality in the GiST exclusion constraint requires btree_gist.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE persons (
  id uuid PRIMARY KEY,
  name varchar(150) NOT NULL CHECK (btrim(name) <> ''),
  cpf varchar(11) NOT NULL UNIQUE CHECK (cpf ~ '^[0-9]{11}$'),
  birth_date date,
  sex text,
  document_id text,
  occupation text,
  education_level text,
  phone varchar(20),
  created_at timestamptz(3) NOT NULL
);

CREATE TABLE family_links (
  id uuid PRIMARY KEY,
  person_id uuid NOT NULL REFERENCES persons(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  family_id uuid NOT NULL REFERENCES families(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  kinship text,
  start_date date NOT NULL,
  end_date date,
  CHECK (end_date IS NULL OR end_date > start_date),
  CONSTRAINT family_links_no_overlap EXCLUDE USING gist (
    person_id WITH =, family_id WITH =, daterange(start_date, end_date, '[)') WITH &&
  )
);

CREATE INDEX family_links_family_person_idx ON family_links (family_id, person_id);
COMMIT;
