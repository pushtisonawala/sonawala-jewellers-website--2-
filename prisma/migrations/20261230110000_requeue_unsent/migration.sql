-- Emails created before a provider was connected had used up their attempts without ever being tried.
UPDATE "Notification" SET "attempts" = 0 WHERE "status" = 'QUEUED' AND "error" IS NULL;
