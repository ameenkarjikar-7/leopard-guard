
INSERT INTO storage.buckets (id, name, public)
VALUES ('detection-frames', 'detection-frames', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Detection frames are publicly viewable"
ON storage.objects FOR SELECT
USING (bucket_id = 'detection-frames');

CREATE POLICY "Anyone can upload detection frames"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'detection-frames');
