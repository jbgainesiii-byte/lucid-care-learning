-- Lucid Care Learning Platform — initial schema
-- Spec source: docs/01-master-spec.md section 7.2
-- Apply via the Supabase SQL editor in one shot.

-- ────────────────────────────────────────────────────────────────────
-- Reference / domain tables
-- ────────────────────────────────────────────────────────────────────

CREATE TABLE topics (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        text UNIQUE NOT NULL,
  name        text NOT NULL,
  description text NOT NULL,
  sort_order  integer NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TYPE difficulty AS ENUM ('foundation', 'standard', 'advanced');

CREATE TABLE questions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id      text UNIQUE NOT NULL,
  topic_id        uuid NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
  question_text   text NOT NULL,
  options         jsonb NOT NULL,
  correct_index   smallint NOT NULL CHECK (correct_index >= 0 AND correct_index <= 3),
  explanation     text NOT NULL,
  difficulty      difficulty NOT NULL DEFAULT 'standard',
  scenario_context text,
  skill_paths     text[] NOT NULL DEFAULT '{}',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_questions_topic_id ON questions(topic_id);

CREATE TABLE scenarios (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_id      text UNIQUE NOT NULL,
  topic_id        uuid NOT NULL REFERENCES topics(id) ON DELETE RESTRICT,
  title           text NOT NULL,
  opening_setup   text NOT NULL,
  difficulty      difficulty NOT NULL DEFAULT 'standard',
  body            jsonb NOT NULL,                       -- nodes + outcomes for the engine
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_scenarios_topic_id ON scenarios(topic_id);

-- ────────────────────────────────────────────────────────────────────
-- Agents
-- ────────────────────────────────────────────────────────────────────

CREATE TYPE agent_role AS ENUM ('agent', 'manager');

CREATE TYPE onboarding_status AS ENUM (
  'pending_first_login',
  'diagnostic',
  'foundation',
  'scenarios',
  'graduating',
  'graduated'
);

CREATE TABLE agents (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id       uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  email              text UNIQUE NOT NULL,
  full_name          text NOT NULL,
  role               agent_role NOT NULL DEFAULT 'agent',
  shift_team         text,
  hire_date          date,
  manager_id         uuid REFERENCES agents(id) ON DELETE SET NULL,
  onboarding_status  onboarding_status NOT NULL DEFAULT 'pending_first_login',
  graduated_at       timestamptz,
  deactivated_at     timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_agents_manager_id ON agents(manager_id);
CREATE INDEX idx_agents_auth_user_id ON agents(auth_user_id);

-- ────────────────────────────────────────────────────────────────────
-- Per-agent learning state
-- ────────────────────────────────────────────────────────────────────

CREATE TABLE responses (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id          uuid NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  question_id       uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_index    smallint NOT NULL,
  is_correct        boolean NOT NULL,
  response_time_ms  integer NOT NULL,
  ease_factor       numeric(3,2) NOT NULL DEFAULT 2.50,
  interval_days     integer NOT NULL DEFAULT 0,
  repetitions       integer NOT NULL DEFAULT 0,
  next_review_at    timestamptz NOT NULL,
  answered_at       timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_responses_agent_id ON responses(agent_id);
CREATE INDEX idx_responses_question_id ON responses(question_id);
CREATE INDEX idx_responses_next_review ON responses(agent_id, next_review_at);

CREATE TYPE scenario_outcome AS ENUM ('resolution', 'escalation', 'churn');

CREATE TABLE scenario_completions (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id             uuid NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  scenario_id          uuid NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
  path_taken           jsonb NOT NULL,
  final_outcome        scenario_outcome NOT NULL,
  score                numeric(3,2),                       -- 0.00–1.00, computed from path quality
  completed_at         timestamptz NOT NULL DEFAULT now(),
  manager_reviewed_at  timestamptz,
  manager_notes        text,
  is_exemplar          boolean NOT NULL DEFAULT false,
  is_supervised        boolean NOT NULL DEFAULT false       -- onboarding scenarios
);

CREATE INDEX idx_scenario_completions_agent_id ON scenario_completions(agent_id);
CREATE INDEX idx_scenario_completions_scenario_id ON scenario_completions(scenario_id);

CREATE TABLE mastery (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id            uuid NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  topic_id            uuid NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  mastery_band        smallint NOT NULL DEFAULT 0 CHECK (mastery_band BETWEEN 0 AND 5),
  accuracy_30d        numeric(4,3),                          -- 0.000–1.000
  last_practiced_at   timestamptz,
  items_seen          integer NOT NULL DEFAULT 0,
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (agent_id, topic_id)
);

CREATE INDEX idx_mastery_agent_id ON mastery(agent_id);

CREATE TYPE session_type AS ENUM ('daily_mission', 'practice', 'onboarding', 'scenario');

CREATE TABLE sessions (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id           uuid NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  session_type       session_type NOT NULL,
  started_at         timestamptz NOT NULL DEFAULT now(),
  ended_at           timestamptz,
  questions_answered integer NOT NULL DEFAULT 0,
  score              numeric(4,3)
);

CREATE INDEX idx_sessions_agent_id ON sessions(agent_id);

CREATE TABLE manager_notes (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id               uuid NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  agent_id                 uuid NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  scenario_completion_id   uuid REFERENCES scenario_completions(id) ON DELETE SET NULL,
  session_id               uuid REFERENCES sessions(id) ON DELETE SET NULL,
  note_text                text NOT NULL,
  created_at               timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_manager_notes_agent_id ON manager_notes(agent_id);

-- ────────────────────────────────────────────────────────────────────
-- updated_at maintenance
-- ────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_agents_updated_at    BEFORE UPDATE ON agents    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_questions_updated_at BEFORE UPDATE ON questions FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_scenarios_updated_at BEFORE UPDATE ON scenarios FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_mastery_updated_at   BEFORE UPDATE ON mastery   FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ────────────────────────────────────────────────────────────────────
-- Auth-to-agent linking (Phase 3.4)
-- First magic-link login creates an auth.users row; this trigger links
-- it to the pre-provisioned agents row by email.
-- ────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION link_auth_to_agent()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE agents
  SET auth_user_id = NEW.id
  WHERE email = NEW.email
    AND auth_user_id IS NULL;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION link_auth_to_agent();

-- ────────────────────────────────────────────────────────────────────
-- Row Level Security
-- topics, questions, scenarios stay open to all authenticated users (read).
-- Writes go through the service-role key in the content sync script.
-- ────────────────────────────────────────────────────────────────────

ALTER TABLE agents               ENABLE ROW LEVEL SECURITY;
ALTER TABLE responses            ENABLE ROW LEVEL SECURITY;
ALTER TABLE scenario_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mastery              ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions             ENABLE ROW LEVEL SECURITY;
ALTER TABLE manager_notes        ENABLE ROW LEVEL SECURITY;

-- A small helper: the calling auth.uid()'s agent row
CREATE OR REPLACE FUNCTION current_agent_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT id FROM agents WHERE auth_user_id = auth.uid()
$$;

-- agents: read self or anyone you manage
CREATE POLICY agents_self_read ON agents
  FOR SELECT TO authenticated
  USING (
    auth_user_id = auth.uid()
    OR manager_id = current_agent_id()
  );

-- responses: agent reads own; manager reads team's
CREATE POLICY responses_self_read ON responses
  FOR SELECT TO authenticated
  USING (
    agent_id = current_agent_id()
    OR agent_id IN (SELECT id FROM agents WHERE manager_id = current_agent_id())
  );

CREATE POLICY responses_self_insert ON responses
  FOR INSERT TO authenticated
  WITH CHECK (agent_id = current_agent_id());

-- scenario_completions: same shape as responses; managers can update review fields
CREATE POLICY sc_self_read ON scenario_completions
  FOR SELECT TO authenticated
  USING (
    agent_id = current_agent_id()
    OR agent_id IN (SELECT id FROM agents WHERE manager_id = current_agent_id())
  );

CREATE POLICY sc_self_insert ON scenario_completions
  FOR INSERT TO authenticated
  WITH CHECK (agent_id = current_agent_id());

CREATE POLICY sc_manager_update ON scenario_completions
  FOR UPDATE TO authenticated
  USING (agent_id IN (SELECT id FROM agents WHERE manager_id = current_agent_id()))
  WITH CHECK (agent_id IN (SELECT id FROM agents WHERE manager_id = current_agent_id()));

-- mastery: agent reads own; manager reads team
CREATE POLICY mastery_self_read ON mastery
  FOR SELECT TO authenticated
  USING (
    agent_id = current_agent_id()
    OR agent_id IN (SELECT id FROM agents WHERE manager_id = current_agent_id())
  );

CREATE POLICY mastery_self_upsert ON mastery
  FOR INSERT TO authenticated
  WITH CHECK (agent_id = current_agent_id());

CREATE POLICY mastery_self_update ON mastery
  FOR UPDATE TO authenticated
  USING (agent_id = current_agent_id())
  WITH CHECK (agent_id = current_agent_id());

-- sessions: agent reads/writes own; manager reads team
CREATE POLICY sessions_self_read ON sessions
  FOR SELECT TO authenticated
  USING (
    agent_id = current_agent_id()
    OR agent_id IN (SELECT id FROM agents WHERE manager_id = current_agent_id())
  );

CREATE POLICY sessions_self_insert ON sessions
  FOR INSERT TO authenticated
  WITH CHECK (agent_id = current_agent_id());

CREATE POLICY sessions_self_update ON sessions
  FOR UPDATE TO authenticated
  USING (agent_id = current_agent_id())
  WITH CHECK (agent_id = current_agent_id());

-- manager_notes: managers write; addressed agent or manager themselves can read
CREATE POLICY mn_read ON manager_notes
  FOR SELECT TO authenticated
  USING (agent_id = current_agent_id() OR manager_id = current_agent_id());

CREATE POLICY mn_manager_insert ON manager_notes
  FOR INSERT TO authenticated
  WITH CHECK (manager_id = current_agent_id());
