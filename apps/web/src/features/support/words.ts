/** What the browser sends to this site in place of the real app ID, which stays on the server. */
export const publicChatId = "wa_onusbits_preview";

/** An email or UPI address, a phone, card, bank or ID number, or an account's recovery code. */
export const hasPrivateDetails = (text: string) =>
  /\S@\S/.test(text) || /(?:[0-9\u0BE6-\u0BEF][\s().-]*){10}/.test(text) || /\b(?:[a-f0-9]{4}-){4}[a-f0-9]{4}\b/i.test(text);

export const notSent = {
  en: "Not sent. Remove email addresses, long numbers (phone, card, bank) and recovery codes.",
  ta: "அனுப்பப்படவில்லை. மின்னஞ்சல், நீண்ட எண்கள் (தொலைபேசி, அட்டை, வங்கி) மற்றும் மீட்புக் குறியீடுகளை நீக்கவும்.",
};
