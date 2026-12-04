ALTER TABLE public.chats ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
CREATE INDEX IF NOT EXISTS chats_user_trash_updated_idx ON public.chats (user_id, deleted_at, updated_at DESC);