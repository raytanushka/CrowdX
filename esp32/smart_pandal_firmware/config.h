#ifndef CONFIG_H
#define CONFIG_H

// ============================================================================
// SMART PANDAL — ESP32 HARDWARE & FIREBASE CONFIGURATION
// Adjust GPIO pin numbers below to match your physical wiring.
// ============================================================================

// --- 1. Wi-Fi & Firebase Credentials (DO NOT COMMIT REAL SECRETS) ---
#define WIFI_SSID       "YOUR_WIFI_SSID"
#define WIFI_PASSWORD   "YOUR_WIFI_PASSWORD"

// Found in Firebase Console -> Project Settings & Realtime Database
#define FIREBASE_API_KEY       "YOUR_FIREBASE_WEB_API_KEY"
#define FIREBASE_DATABASE_URL  "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com/"

// Authenticated device account (recommended over public DB rules)
#define FIREBASE_USER_EMAIL    "esp32-device@your-domain.com"
#define FIREBASE_USER_PASSWORD "YOUR_DEVICE_AUTH_PASSWORD"

// --- 2. Configurable GPIO Pin Assignments (ESP32 DevKit v1) ---
// NOTE: Analog sensors MUST use ADC1 pins (GPIO 32-39) because ADC2 fails when Wi-Fi is ON!

// Crowd Counting: 4 IR Obstacle Sensors (Active LOW when beam/person detected)
#define IR_G1_OUTSIDE_A_PIN  16   // Gate 1 Sensor A (Outside)
#define IR_G1_INSIDE_B_PIN   17   // Gate 1 Sensor B (Inside)
#define IR_G2_OUTSIDE_A_PIN  18   // Gate 2 Sensor A (Outside)
#define IR_G2_INSIDE_B_PIN   19   // Gate 2 Sensor B (Inside)
#define IR_ACTIVE_STATE      LOW  // Change to HIGH if your IR module outputs HIGH on detection

// Environmental Sensors (Use voltage dividers for 5V sensor outputs -> 3.3V max!)
#define MQ2_ANALOG_PIN       34   // ADC1_CH6 (Input-only, Wi-Fi safe)
#define MQ135_ANALOG_PIN     35   // ADC1_CH7 (Input-only, Wi-Fi safe)
#define LDR_ANALOG_PIN       32   // ADC1_CH4 (Ambient light divider)
#define FLAME_DIGITAL_PIN    33   // Active LOW on standard IR flame module
#define FLAME_ACTIVE_STATE   LOW
#define DHT_DATA_PIN         4    // DHT11 temperature & humidity
#define DHT_TYPE             DHT11

// Actuators & Indicators
#define SERVO_GATE1_PIN      25   // SG90 Entry Gate 1
#define SERVO_GATE2_PIN      26   // SG90 Entry/Exit Gate 2
#define LED_STRIP_PIN        27   // WS2812B Data pin (via 330-ohm resistor)
#define LED_STRIP_COUNT      16   // Number of WS2812B LEDs
#define MOSFET_LIGHT_PIN     14   // Logic-level N-MOSFET gate for main pandal lighting
#define BUZZER_PIN           13   // Active buzzer or transistor driver

// OLED Display (I2C Hardware Defaults on ESP32: SDA=21, SCL=22)
#define OLED_WIDTH           128
#define OLED_HEIGHT          64
#define OLED_I2C_ADDR        0x3C

// --- 3. Servo Angles (Calibrate to your physical barrier arms) ---
#define GATE_OPEN_ANGLE      90
#define GATE_CLOSED_ANGLE    0

// --- 4. Default Safety & Calibration Thresholds ---
// (Can be dynamically updated from Firebase /pandal/settings)
#define DEFAULT_MAX_CAPACITY       600
#define DEFAULT_CAUTION_PCT        60.0f
#define DEFAULT_DANGER_PCT         85.0f
#define DEFAULT_TEMP_WARN_C        38.0f
#define DEFAULT_TEMP_CRIT_C        45.0f

// Indicative scaled readings (0 - 1023 scale mapped from ESP32 0 - 4095 ADC)
#define DEFAULT_MQ2_WARN           450
#define DEFAULT_MQ2_DANGER         750
#define DEFAULT_MQ135_WARN         420
#define DEFAULT_MQ135_DANGER       720

// LDR Darkness Threshold (0 - 1023; adjust depending on your resistor divider)
#define LDR_DARK_THRESHOLD         320

// Timing intervals (milliseconds)
#define IR_SEQUENCE_TIMEOUT_MS     1500
#define IR_DEBOUNCE_MS             120
#define SENSOR_READ_INTERVAL_MS    1000
#define FIREBASE_SYNC_INTERVAL_MS  3000

#endif // CONFIG_H
