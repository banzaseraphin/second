CREATE TABLE `areas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`location` varchar(255),
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `areas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `controller_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`controllerId` int NOT NULL,
	`areaId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `controller_assignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `guard_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`guardId` int NOT NULL,
	`areaId` int NOT NULL,
	`controllerId` int NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `guard_assignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `patrol_hours` (
	`id` int AUTO_INCREMENT NOT NULL,
	`guardId` int NOT NULL,
	`areaId` int NOT NULL,
	`hour` datetime NOT NULL,
	`status` enum('green','red') NOT NULL DEFAULT 'red',
	`scannedCount` int NOT NULL DEFAULT 0,
	`totalRequired` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `patrol_hours_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `patrol_scans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`guardId` int NOT NULL,
	`qrCodeId` int NOT NULL,
	`areaId` int NOT NULL,
	`scannedAt` datetime NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `patrol_scans_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `qr_codes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`areaId` int NOT NULL,
	`code` varchar(255) NOT NULL,
	`checkpoint` varchar(255),
	`sequence` int DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `qr_codes_id` PRIMARY KEY(`id`),
	CONSTRAINT `qr_codes_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `worker_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`controllerId` int NOT NULL,
	`guardId` int NOT NULL,
	`areaId` int NOT NULL,
	`requestType` enum('add','remove') NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`reason` text,
	`approvedBy` int,
	`approvalReason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `worker_requests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('guard','controller','admin') NOT NULL DEFAULT 'guard';--> statement-breakpoint
ALTER TABLE `users` ADD `passwordHash` text;--> statement-breakpoint
ALTER TABLE `users` ADD `profilePictureUrl` text;--> statement-breakpoint
ALTER TABLE `users` ADD `isActive` boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD CONSTRAINT `users_email_unique` UNIQUE(`email`);