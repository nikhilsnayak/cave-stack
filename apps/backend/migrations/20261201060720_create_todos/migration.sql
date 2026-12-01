CREATE TABLE `todos` (
	`id` text PRIMARY KEY,
	`title` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	CONSTRAINT "todos_title_valid" CHECK(length("title") BETWEEN 1 AND 200 AND "title" = trim("title")),
	CONSTRAINT "todos_status_valid" CHECK("status" IN ('open', 'done'))
);
--> statement-breakpoint
CREATE INDEX `todos_created_at` ON `todos` ("created_at" desc);