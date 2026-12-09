export function loginErrorMessage(error) {
  if (!error?.response) {
    return "Hindi makakonekta sa login server. Pakisubukan muli o kontakin ang support.";
  }
  // Only show known authentication errors, never arbitrary server diagnostics.
  const message = error.response.data?.message;
  const authMessages = [
    "Empty Google token.",
    "Invalid Google token.",
    "Access denied for this user. (Please Contact Engagia Team)",
    "Account is inactive. Please contact Engagia Team.",
  ];
  return authMessages.includes(message) ? message : "Google Sign-In failed. Please try again.";
}