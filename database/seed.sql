-- Seed data for local development
-- This creates a test user and some sample data
-- Run after schema.sql

-- Note: In local Supabase, you can create a user via the dashboard at http://localhost:54323
-- or via the Auth API. This seed assumes a user will be created manually.
-- Once you sign up in the app, the trigger creates the profile automatically.

-- After signing up, you can run these inserts replacing YOUR_USER_ID with your actual user UUID:

-- Example jobs (replace YOUR_USER_ID)
/*
INSERT INTO jobs (user_id, title, company, job_description, location, remote_type, source_platform) VALUES
('YOUR_USER_ID', 'Senior Full Stack Engineer', 'Stripe', 'We are looking for a Senior Full Stack Engineer to join our payments team. You will work on building and maintaining our core payment processing infrastructure. Requirements: 5+ years experience with TypeScript, React, Node.js. Experience with distributed systems. Strong understanding of API design. Nice to have: Experience with financial systems, PostgreSQL, Redis.', 'San Francisco, CA', 'hybrid', 'linkedin'),
('YOUR_USER_ID', 'Frontend Engineer', 'Vercel', 'Join Vercel to build the future of web development. We need a Frontend Engineer passionate about React, Next.js, and developer experience. Requirements: 3+ years React experience, TypeScript, CSS/Tailwind, testing. Nice to have: Open source contributions, Rust/WASM experience.', 'Remote', 'fully_remote', 'linkedin'),
('YOUR_USER_ID', 'Software Engineer II', 'Anthropic', 'Work on Claude and help build safe AI systems. Requirements: Strong Python or TypeScript skills, ML/AI experience, distributed systems knowledge. Interest in AI safety research.', 'San Francisco, CA', 'hybrid', 'manual');

INSERT INTO applications (user_id, job_title, company, status, applied_at, source_url) VALUES
('YOUR_USER_ID', 'Senior Full Stack Engineer', 'Stripe', 'interview', '2026-02-15', 'https://stripe.com/jobs/123'),
('YOUR_USER_ID', 'Frontend Engineer', 'Vercel', 'applied', '2026-02-28', 'https://vercel.com/careers/456'),
('YOUR_USER_ID', 'Software Engineer II', 'Anthropic', 'phone_screen', '2026-03-01', 'https://anthropic.com/careers/789'),
('YOUR_USER_ID', 'Backend Engineer', 'Supabase', 'rejected', '2026-01-20', null),
('YOUR_USER_ID', 'Staff Engineer', 'Linear', 'saved', null, 'https://linear.app/careers');
*/
