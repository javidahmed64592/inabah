import type { NotificationRequestInput } from "expo-notifications";

type PhoneNotifications = {
  allowed: boolean;
  answer: boolean;
  onTime: boolean;
  waiting: Map<string, NotificationRequestInput>;
  tapped: string | undefined;
};

/** The stand-in for the phone's notifications (`setup-notifications.js`). */
export function phoneNotifications(): PhoneNotifications {
  return jest.requireMock("expo-notifications").phone;
}
