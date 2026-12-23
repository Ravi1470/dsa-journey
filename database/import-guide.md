# Striver A2Z Dataset Import & Maintenance Guide

## Dataset Files
- `database/seed-data/striver_a2z_dataset.json`: Primary canonical JSON seed file containing all 20 modules and 495 items extracted from TakeUForward's official Striver A2Z DSA Sheet (`https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet`).
- `database/seed-data/striver_a2z_dataset.csv`: Tabular CSV equivalent for spreadsheet inspection or CSV re-import.

## Automatic Seeding
When the Spring Boot backend starts (`app.dataset.auto-seed=true`), `DatasetImportService` checks if the `questions` table is empty. If empty, it automatically imports `database/seed-data/striver_a2z_dataset.json` into MySQL inside a transaction, preserving exact topic/subtopic order and question numbering.

## Updating the Dataset Without Losing Progress
Each topic, subtopic, and question is keyed by a deterministic `externalKey` (for example `step1-tuf-17136`).
When importing an updated JSON or CSV file via `POST /api/dataset/import` (or the **Import Dataset** button in **Settings**):
1. Existing questions matching `externalKey` are updated in place (retaining their database `id`, so `user_progress` and `revision` foreign keys remain intact).
2. New questions are inserted without affecting any existing user's progress.
3. Duplicate `externalKey` rows inside the import file are skipped and counted in the import summary.
4. Problem URLs are validated; missing or invalid URLs are marked `UNAVAILABLE`.
