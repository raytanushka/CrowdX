
#ifndef CONFIG_H
#define CONFIG_H

// ==========================================
// WIFI CONFIGURATION
// ==========================================

#define WIFI_SSID       "JioFiber-4"
#define WIFI_PASSWORD   "12345678"

// ==========================================
// FIREBASE CONFIGURATION
// ==========================================

#define FIREBASE_API_KEY \
"AIzaSyCIjfmoYsEcj3BX7qZ_di_LribLM9hvpLM"

#define FIREBASE_DATABASE_URL \
"https://crowdx-55738-default-rtdb.asia-southeast1.firebasedatabase.app/"


// ==========================================
// IR SENSORS - CROWD COUNTING
// ==========================================

#define IR_G1_OUTSIDE_A_PIN  16
#define IR_G1_INSIDE_B_PIN   17
#define IR_G2_OUTSIDE_A_PIN  18
#define IR_G2_INSIDE_B_PIN   19

#define IR_ACTIVE_STATE LOW

// ==========================================
// ENVIRONMENTAL SENSORS
// ==========================================

#define MQ2_ANALOG_PIN       34
#define MQ135_ANALOG_PIN     35
#define LDR_ANALOG_PIN       32

#define FLAME_DIGITAL_PIN    33
#define FLAME_ACTIVE_STATE   LOW

#define DHT_DATA_PIN         4
#define DHT_TYPE             DHT11

// ==========================================
// SERVO MOTORS
// ==========================================

#define SERVO_GATE1_PIN      25
#define SERVO_GATE2_PIN      26

#define GATE_OPEN_ANGLE      90
#define GATE_CLOSED_ANGLE    0

// ==========================================
// LIGHTING
// ==========================================

#define LED_STRIP_PIN        27
#define LED_STRIP_COUNT      16

#define MOSFET_LIGHT_PIN     14

// ==========================================
// BUZZER
// ==========================================

#define BUZZER_PIN           13

// ==========================================
// OLED DISPLAY
// ==========================================

#define OLED_WIDTH           128
#define OLED_HEIGHT          64
#define OLED_I2C_ADDR        0x3C

// ==========================================
// CROWD CAPACITY
// ==========================================

#define DEFAULT_MAX_CAPACITY       600

#define DEFAULT_CAUTION_PCT        60.0f
#define DEFAULT_DANGER_PCT         85.0f

// ==========================================
// TEMPERATURE THRESHOLDS
// ==========================================

#define DEFAULT_TEMP_WARN_C        38.0f
#define DEFAULT_TEMP_CRIT_C        45.0f

// ==========================================
// GAS SENSOR THRESHOLDS
// ==========================================

#define DEFAULT_MQ2_WARN           450
#define DEFAULT_MQ2_DANGER         750

#define DEFAULT_MQ135_WARN         420
#define DEFAULT_MQ135_DANGER       720

// ==========================================
// LDR
// ==========================================

#define LDR_DARK_THRESHOLD         320

// ==========================================
// TIMING
// ==========================================

#define IR_SEQUENCE_TIMEOUT_MS     1500
#define IR_DEBOUNCE_MS             120

#define SENSOR_READ_INTERVAL_MS    1000

#define FIREBASE_SYNC_INTERVAL_MS  3000

#endif
