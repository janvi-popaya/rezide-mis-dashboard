// Session and activity events (Logged in, Time spent, the person Activity list) are only test events
// so far; they stay stored in MIS but the dashboard does not show them. When the web and app send
// real events, set SHOW_SESSION_DATA=true in the dashboard's environment to show them again.
export const showSessionData = (): boolean => process.env.SHOW_SESSION_DATA === "true";
