-- Initial topic seed. Run once after applying migrations/0001_initial_schema.sql.
-- The content sync script idempotently re-asserts these on each deploy, so
-- this file is mainly for the very first manual setup.

INSERT INTO topics (slug, name, description, sort_order) VALUES
  ('charging',    'Charging',                    'Connector standards, charging speeds, Tesla Supercharger access, home charging, public networks',                  1),
  ('models',      'Models and Trims',            'Air and Gravity lineups, specs, prices, trim differences, model-year changes',                                       2),
  ('dreamdrive',  'DreamDrive and ADAS',         'Base vs Pro, Hands-Free Drive Assist, legal-language sensitivities',                                                  3),
  ('software',    'Software and App',            'Lucid UX versions, app capabilities, mobile key vs app, troubleshooting',                                            4),
  ('service',     'Service and Ownership',       'Warranty terms, service network, mobile service capabilities, recalls',                                              5),
  ('soft-skills', 'Soft Skills and De-escalation', 'Validation, fact-gathering, documentation, handling emotionally-charged calls',                                    6)
ON CONFLICT (slug) DO NOTHING;
