-- Bounding box of the object in the source image (image uploads only).
ALTER TABLE "vocabularies" ADD COLUMN "box" JSONB;
