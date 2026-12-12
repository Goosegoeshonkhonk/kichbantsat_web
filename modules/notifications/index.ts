export { renderTemplate, sendWithFallback, type ChannelKey, type MessageChannel, type MessageRequest, type SendResult } from "./domain/channel";
export { createEsmsChannel } from "./integrations/esms";
export { processEsmsCallback } from "./service/esms-callback";
export { createTelegramChannel } from "./integrations/telegram";
export { getNotificationOutboxHandlers } from "./service/dispatch";
export { scheduleDueNotifications } from "./service/schedule";
export { getAdminNotifications, getNotificationChannelStatus, setAutomationEnabled, updateAutomationTemplate } from "./service/admin";
