/* global jest */
// Stands in for the phone's notifications, which only exist on a phone. Tests
// look at and change them with phoneNotifications() in `phone-notifications.ts`.
jest.mock("expo-notifications", () => {
  const phone = {
    allowed: true,
    // What the phone answers when the app asks to show notifications.
    answer: true,
    onTime: true,
    /** The notifications waiting to be shown, by their ids. */
    waiting: new Map(),
    /** The notification last tapped. */
    tapped: undefined,
  };
  const permission = (granted) => ({ granted });
  return {
    phone,
    AndroidImportance: { DEFAULT: 5 },
    SchedulableTriggerInputTypes: { DATE: "date" },
    setNotificationHandler: () => {},
    setNotificationChannelAsync: async () => null,
    getPermissionsAsync: async () => permission(phone.allowed),
    requestPermissionsAsync: async () => {
      phone.allowed ||= phone.answer;
      return permission(phone.allowed);
    },
    getExactAlarmPermissionsAsync: async () => permission(phone.onTime),
    requestExactAlarmPermissionsAsync: jest.fn(async () => {}),
    getAllScheduledNotificationsAsync: async () => [...phone.waiting.values()],
    cancelScheduledNotificationAsync: async (id) => {
      phone.waiting.delete(id);
    },
    scheduleNotificationAsync: async (request) => {
      phone.waiting.set(request.identifier, request);
      return request.identifier;
    },
    useLastNotificationResponse: () =>
      phone.tapped && {
        notification: { request: { identifier: phone.tapped } },
      },
    clearLastNotificationResponse: () => {
      phone.tapped = undefined;
    },
  };
});
