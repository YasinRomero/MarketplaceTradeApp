import { consoleTransport, logger as reactNativeLogger } from "react-native-logs";

// Logger especializado para Expo Web y React Native.
export const logger = reactNativeLogger.createLogger({
  severity: process.env.NODE_ENV === "production" ? "warn" : "debug",
  transport: consoleTransport,
  transportOptions: {
    colors: {
      debug: "grey",
      info: "blueBright",
      warn: "yellowBright",
      error: "redBright"
    }
  },
  async: true,
  dateFormat: "time",
  printLevel: true,
  printDate: true
});
