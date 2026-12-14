import { knex } from "./database/knex/index.js";
import { deleteUnusedFiles } from "./database/repositories/Files/FileRepository.js";
import { notifyNewMaintenanceTicket } from "./integrations/slack/slack.js";
import { CoreActions } from "./database/models/api/ACSFormats.js";
import { ACSOrchestrator } from "./database/models/api/ACSOrchestrator.js";
import { createUnassocaitedAuditLog } from "./database/repositories/AuditLogs/AuditLogRepository.js";
import { generateDueChecklistRuns } from "./database/repositories/Checklists/ChecklistRepository.js";
import { advanceCalendarIntervalTickets, advanceUsageIntervalTickets  } from "./database/repositories/Equipment/MaintenanceTicketRepository.js";

/**
 * Deletes uploaded files that nothing references. If you store a file id somewhere new,
 * update deleteUnusedFiles so it knows those files are in use.
 */
export async function purge_images(): Promise<void> {
	try {
		const deleted = await deleteUnusedFiles();
		if (deleted > 0) {
			console.log(`Deleted ${deleted} unused uploaded files`);
		}
	} catch (e) {
		console.error("Could not purge images: ", e);
	}
}

export async function deletePastSpecialHours(): Promise<void> {
	try {
		await knex("SpecialHours").where("day", "<=", knex.raw("(DATE(NOW()) - INTERVAL '1 DAY')")).del();
	} catch (e) {
		console.error("Could not delete past special hours: ", e);
	}
}

export async function advanceTimeTickets(): Promise<void> {
	try {
		const calendarResult = await advanceCalendarIntervalTickets();
		const usageResult = await advanceUsageIntervalTickets();

		const result = [...calendarResult, ...usageResult]
		if (result.length > 0) {
			createUnassocaitedAuditLog(`Advanced ${calendarResult.length} calendar-time and ${usageResult.length} usage-time maintenance tickets`, "server");
		}

		result.forEach((ticket) => {
			notifyNewMaintenanceTicket(ticket);
		})

	} catch (e) {
		console.error("Could not advance time-based maintenance tickets: ", e);
	}
}

/** Creates opening / closing checklists whose appear-time (1 hour before opening / closing) has arrived */
export async function generateChecklistRuns(): Promise<void> {
	try {
		const created = await generateDueChecklistRuns();
		if (created.length > 0) {
			console.log(`Generated ${created.length} checklist(s)`);
		}
	} catch (e) {
		console.error("Could not generate checklists: ", e);
	}
}

export async function scheduledRestartAllCores(): Promise<void> {
	try {
		await ACSOrchestrator.commandAllCores({ action: CoreActions.SCHEDULED_RESTART });
	} catch (e) {
		console.error("Error while restarting all cores: ", e);
	}
}
