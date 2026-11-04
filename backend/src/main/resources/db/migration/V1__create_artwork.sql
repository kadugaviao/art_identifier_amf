CREATE TABLE artwork (
  id           BIGSERIAL PRIMARY KEY,
  target_index SMALLINT     NOT NULL UNIQUE CHECK (target_index >= 0),
  slug         VARCHAR(80)  NOT NULL UNIQUE,
  title        VARCHAR(200) NOT NULL,
  artist       VARCHAR(200) NOT NULL,
  story        TEXT         NOT NULL,
  audio_file   VARCHAR(255)
);
