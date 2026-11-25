-- Guided custom-request answers (optional; existing inquiries keep NULL)
ALTER TABLE "Inquiry" ADD COLUMN "details" JSONB;
