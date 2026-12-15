// The new-device code: which message to show for the server's answer, and whether
// the sign-in must start again (an expired or used-up code can't be fixed by typing).
export const RESEND_SECONDS = 60;

export const deviceCodeMessage = (error) => {
  const code = error?.response?.data?.code;
  if (!error?.response) return { key: "login.genericError", restart: false };
  switch (code) {
    case "DEVICE_CODE_WRONG":
      return { key: "deviceCode.wrong", restart: false };
    case "DEVICE_CODE_TOO_MANY_ATTEMPTS":
      return { key: "deviceCode.tooMany", restart: true };
    case "DEVICE_CODE_EXPIRED":
      return { key: "deviceCode.expired", restart: true };
    case "DEVICE_CODE_TOO_SOON":
      return { key: "deviceCode.tooSoon", restart: false };
    case "RATE_LIMITED":
      return { key: "deviceCode.tooMany", restart: true };
    default:
      return { key: "login.genericError", restart: false };
  }
};