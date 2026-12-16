/*
 * ============================================================================
 * SMART PANDAL — SAFETY & CROWD MONITORING SYSTEM (ESP32 FIRMWARE)
 * ============================================================================
 * Features:
 *  - 4-IR bidirectional crowd counting (Gate 1 & Gate 2: A->B Entry, B->A Exit)
 *  - Local safety & emergency logic (runs WITHOUT Wi-Fi or Firebase!)
 *      1) Emergency Evacuation (Flame or Critical Gas/Temp): Forces ALL gates OPEN
 *      2) Crowd Danger (>85%): Closes Entry Gate 1, keeps Exit Gate 2 OPEN
 *  - MQ-2 & MQ-135 indicative analog sensing (scaled 0..1023)
 *  - Flame sensor + DHT11 temperature/humidity + LDR automatic night lighting
 *  - Dual SG90 servos, WS2812B LED strip, MOSFET light driver, buzzer, OLED
 *  - Non-blocking Firebase Realtime Database sync over Wi-Fi
 *
 * Required Arduino Libraries (install via Library Manager):
 *  - ESP32Servo
 *  - DHT sensor library (Adafruit) + Adafruit Unified Sensor
 *  - Adafruit NeoPixel
 *  - Adafruit SSD1306 + Adafruit GFX Library
 *  - Firebase Arduino Client Library for ESP8266 and ESP32 (Mobizt)
 * ============================================================================
 */

#include <WiFi.h>
#include <Wire.h>
#include <ESP32Servo.h>
#include <DHT.h>
#include <Adafruit_NeoPixel.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <Firebase_ESP_Client.h>
#include "addons/TokenHelper.h"
#include "addons/RTDBHelper.h"

#include "config.h"
#include "GateCounter.h"

// --- Firebase Objects ---
FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig fbConfig;

bool signupOK = false;
bool firebaseReady = false;
DHT dht(DHT_DATA_PIN, DHT_TYPE);
Servo gate1Servo;
Servo gate2Servo;
Adafruit_NeoPixel strip(LED_STRIP_COUNT, LED_STRIP_PIN, NEO_GRB + NEO_KHZ800);
Adafruit_SSD1306 display(OLED_WIDTH, OLED_HEIGHT, &Wire, -1);

// --- Firebase Objects ---

void connectWiFiAndFirebase() {

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  Serial.print("[WIFI] Connecting");

  unsigned long start = millis();

  while (WiFi.status() != WL_CONNECTED &&
         millis() - start < 5000) {
    delay(250);
    Serial.print(".");
  }

  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("[WIFI] Connected!");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("[WIFI] Not connected. Will retry later.");
  }

  // Firebase configuration
  fbConfig.api_key = FIREBASE_API_KEY;
  fbConfig.database_url = FIREBASE_DATABASE_URL;

  fbConfig.token_status_callback = tokenStatusCallback;

  // Reconnect WiFi automatically
  Firebase.reconnectWiFi(true);

  // Buffer configuration
  fbdo.setBSSLBufferSize(4096, 1024);

  // Anonymous authentication
  Serial.println("[FIREBASE] Creating anonymous account...");

  if (Firebase.signUp(&fbConfig, &auth, "", "")) {

    Serial.println("[FIREBASE] Anonymous authentication successful!");

    signupOK = true;

  } else {

    Serial.println("[FIREBASE] Anonymous authentication failed!");

    Serial.println(
      fbConfig.signer.signupError.message.c_str()
    );

    signupOK = false;
  }

  // Initialize Firebase
  Firebase.begin(&fbConfig, &auth);

  firebaseReady = signupOK;
}


// --- IR Direction State Machine ---

GateCounter gate1Ir = {IR_G1_OUTSIDE_A_PIN, IR_G1_INSIDE_B_PIN, IR_IDLE, 0, 0, false, false};
GateCounter gate2Ir = {IR_G2_OUTSIDE_A_PIN, IR_G2_INSIDE_B_PIN, IR_IDLE, 0, 0, false, false};

// --- Runtime State & Settings ---
int maxCapacity = DEFAULT_MAX_CAPACITY;
float cautionThreshold = DEFAULT_CAUTION_PCT;
float dangerThreshold = DEFAULT_DANGER_PCT;
float tempWarnThreshold = DEFAULT_TEMP_WARN_C;
float tempCritThreshold = DEFAULT_TEMP_CRIT_C;
int mq2WarnThreshold = DEFAULT_MQ2_WARN;
int mq2DangerThreshold = DEFAULT_MQ2_DANGER;
bool buzzerEnabled = true;

long totalEntries = 0;
long totalExits = 0;
long rejectedEntries = 0;
long occupancy = 0;
String lastDirection = "Waiting...";

float temperatureC = 28.0f;
float humidityPct = 60.0f;
int mq2Value = 0;
int mq135Value = 0;
int ldrValue = 500;
bool flameDetected = false;
bool isDark = false;
bool lightsOn = false;

bool gate1Open = true;
bool gate2Open = true;
bool emergencyEvacuation = false;
bool crowdDanger = false;
bool buzzerActive = false;

unsigned long lastSensorReadMs = 0;
unsigned long lastFirebaseSyncMs = 0;
unsigned long lastBuzzerToggleMs = 0;
bool buzzerPinState = false;

// ============================================================================
// Setup
// ============================================================================
void setup() {
  Serial.begin(115200);
  delay(200);
  Serial.println("\n[SMART PANDAL] Booting local safety controller...");

  // IR sensor pins (use INPUT_PULLUP if open-collector; standard modules drive HIGH/LOW)
  pinMode(IR_G1_OUTSIDE_A_PIN, INPUT);
  pinMode(IR_G1_INSIDE_B_PIN, INPUT);
  pinMode(IR_G2_OUTSIDE_A_PIN, INPUT);
  pinMode(IR_G2_INSIDE_B_PIN, INPUT);

  pinMode(FLAME_DIGITAL_PIN, INPUT);
  pinMode(MOSFET_LIGHT_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(MOSFET_LIGHT_PIN, LOW);
  digitalWrite(BUZZER_PIN, LOW);

  // ADC configuration (12-bit 0..4095, 11dB attenuation up to ~3.3V)
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);

  // Sensors & Actuators
  dht.begin();
  gate1Servo.attach(SERVO_GATE1_PIN);
  gate2Servo.attach(SERVO_GATE2_PIN);
  setGatePositions(true, true);

  strip.begin();
  strip.show();

  if (display.begin(SSD1306_SWITCHCAPVCC, OLED_I2C_ADDR)) {
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 10);
    display.println("SMART PANDAL");
    display.println("Safety Controller");
    display.println("Initializing...");
    display.display();
  }

  // Start non-blocking Wi-Fi + Firebase initialization
  connectWiFiAndFirebase();
}

// ============================================================================
// Main Loop (Local Safety ALWAYS Runs First)
// ============================================================================
void loop() {
  unsigned long now = millis();

  // 1. Fast polling for 4 IR sensors (directional A->B / B->A)
  processIrGate(gate1Ir, "Gate 1");
  processIrGate(gate2Ir, "Gate 2");

  // 2. Periodic sensor polling & local safety evaluation
  if (now - lastSensorReadMs >= SENSOR_READ_INTERVAL_MS) {
    lastSensorReadMs = now;
    readEnvironmentalSensors();
    evaluateLocalSafetyAndActuators();
    updateOledDisplay();
  }

  // 3. Non-blocking buzzer & emergency strobe pattern
  handleBuzzerPattern(now);

  // 4. Wi-Fi & Firebase sync (never blocks local gate/emergency safety!)
  if (now - lastFirebaseSyncMs >= FIREBASE_SYNC_INTERVAL_MS) {
    lastFirebaseSyncMs = now;
    syncWithFirebase();
  }
}

// ============================================================================
// 4-IR Bidirectional Counting Logic
// ============================================================================
void processIrGate(GateCounter &g, const char *gateName) {
  unsigned long now = millis();
  bool curA = (digitalRead(g.pinA) == IR_ACTIVE_STATE);
  bool curB = (digitalRead(g.pinB) == IR_ACTIVE_STATE);

  // Timeout incomplete crossing
  if (g.state != IR_IDLE && (now - g.stateStartMs > IR_SEQUENCE_TIMEOUT_MS)) {
    g.state = IR_IDLE;
  }

  bool risingA = curA && !g.prevA;
  bool risingB = curB && !g.prevB;

  if (now - g.lastTriggerMs > IR_DEBOUNCE_MS) {
    if (g.state == IR_IDLE) {
      if (risingA) {
        g.state = IR_WAIT_B_FOR_ENTRY;
        g.stateStartMs = now;
      } else if (risingB) {
        g.state = IR_WAIT_A_FOR_EXIT;
        g.stateStartMs = now;
      }
    } else if (g.state == IR_WAIT_B_FOR_ENTRY && risingB) {
      // A followed by B = ENTRY
      g.state = IR_IDLE;
      g.lastTriggerMs = now;
      handleEntryEvent(gateName);
    } else if (g.state == IR_WAIT_A_FOR_EXIT && risingA) {
      // B followed by A = EXIT
      g.state = IR_IDLE;
      g.lastTriggerMs = now;
      handleExitEvent(gateName);
    }
  }

  g.prevA = curA;
  g.prevB = curB;
}

void handleEntryEvent(const char *gateName) {
  if (!gate1Open && !emergencyEvacuation) {
    // Entry stopped due to Crowd Danger
    rejectedEntries++;
    lastDirection = String(gateName) + ": ENTRY REJECTED (Crowd Danger)";
    return;
  }
  totalEntries++;
  occupancy = constrain(totalEntries - totalExits, 0L, (long)maxCapacity);
  lastDirection = String(gateName) + ": A -> B (ENTRY)";
  Serial.printf("[CROWD] %s ENTRY | Occ: %ld/%d\n", gateName, occupancy, maxCapacity);
}

void handleExitEvent(const char *gateName) {
  if (totalExits < totalEntries) {
    totalExits++;
  }
  occupancy = constrain(totalEntries - totalExits, 0L, (long)maxCapacity);
  lastDirection = String(gateName) + ": B -> A (EXIT)";
  Serial.printf("[CROWD] %s EXIT  | Occ: %ld/%d\n", gateName, occupancy, maxCapacity);
}

// ============================================================================
// Sensor Reading (Scaled 0..1023 for MQ-2, MQ-135, LDR)
// ============================================================================
void readEnvironmentalSensors() {
  // ESP32 ADC returns 0..4095; map to 0..1023 indicative prototype index
  mq2Value = map(analogRead(MQ2_ANALOG_PIN), 0, 4095, 0, 1023);
  mq135Value = map(analogRead(MQ135_ANALOG_PIN), 0, 4095, 0, 1023);
  ldrValue = map(analogRead(LDR_ANALOG_PIN), 0, 4095, 0, 1023);
  flameDetected = (digitalRead(FLAME_DIGITAL_PIN) == FLAME_ACTIVE_STATE);

  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (!isnan(t)) temperatureC = t;
  if (!isnan(h)) humidityPct = h;

  isDark = (ldrValue < LDR_DARK_THRESHOLD);
}

// ============================================================================
// Local Safety & Emergency Priority Rules (100% Autonomous)
// ============================================================================
void evaluateLocalSafetyAndActuators() {
  float densityPct = (maxCapacity > 0) ? ((float)occupancy / (float)maxCapacity) * 100.0f : 0.0f;

  bool criticalHazard = flameDetected || (mq2Value >= mq2DangerThreshold) || (temperatureC >= tempCritThreshold);
  emergencyEvacuation = criticalHazard;
  crowdDanger = (!emergencyEvacuation) && (densityPct > dangerThreshold);

  if (emergencyEvacuation) {
    // PRIORITY 1: Emergency Evacuation overrides ALL crowd rules — open ALL gates!
    setGatePositions(true, true);
    buzzerActive = buzzerEnabled;
    lightsOn = true;
    digitalWrite(MOSFET_LIGHT_PIN, HIGH);
    setLedStripEmergency();
  } else if (crowdDanger) {
    // PRIORITY 2: Crowd Danger — close Entry Gate 1, keep Exit Gate 2 OPEN!
    setGatePositions(false, true);
    buzzerActive = buzzerEnabled;
    applyNormalLighting();
  } else {
    // Normal or Caution — both gates open
    setGatePositions(true, true);
    buzzerActive = false;
    applyNormalLighting();
  }
}

void setGatePositions(bool g1Open, bool g2Open) {
  gate1Open = g1Open;
  gate2Open = g2Open;
  gate1Servo.write(g1Open ? GATE_OPEN_ANGLE : GATE_CLOSED_ANGLE);
  gate2Servo.write(g2Open ? GATE_OPEN_ANGLE : GATE_CLOSED_ANGLE);
}

void applyNormalLighting() {
  lightsOn = isDark;
  digitalWrite(MOSFET_LIGHT_PIN, lightsOn ? HIGH : LOW);
  uint32_t color = lightsOn ? strip.Color(255, 180, 60) : strip.Color(0, 0, 0);
  for (int i = 0; i < LED_STRIP_COUNT; i++) {
    strip.setPixelColor(i, color);
  }
  strip.show();
}

void setLedStripEmergency() {
  static bool toggle = false;
  toggle = !toggle;
  uint32_t color = toggle ? strip.Color(255, 0, 0) : strip.Color(0, 0, 0);
  for (int i = 0; i < LED_STRIP_COUNT; i++) {
    strip.setPixelColor(i, color);
  }
  strip.show();
}

void handleBuzzerPattern(unsigned long now) {
  if (!buzzerActive) {
    digitalWrite(BUZZER_PIN, LOW);
    return;
  }
  unsigned long interval = emergencyEvacuation ? 200 : 600;
  if (now - lastBuzzerToggleMs >= interval) {
    lastBuzzerToggleMs = now;
    buzzerPinState = !buzzerPinState;
    digitalWrite(BUZZER_PIN, buzzerPinState ? HIGH : LOW);
  }
}

// ============================================================================
// OLED Display Status
// ============================================================================
void updateOledDisplay() {
  float densityPct = (maxCapacity > 0) ? ((float)occupancy / (float)maxCapacity) * 100.0f : 0.0f;
  display.clearDisplay();
  display.setCursor(0, 0);

  if (emergencyEvacuation) {
    display.setTextSize(2);
    display.println("EVACUATE!");
    display.setTextSize(1);
    display.println("ALL GATES FORCED OPEN");
    display.printf("Flame:%s MQ2:%d\n", flameDetected ? "YES" : "NO", mq2Value);
  } else {
    display.setTextSize(1);
    display.printf("SMART PANDAL  WiFi:%s\n", WiFi.status() == WL_CONNECTED ? "OK" : "OFF");
    display.printf("Crowd: %ld/%d (%.0f%%)\n", occupancy, maxCapacity, densityPct);
    display.printf("In:%ld Out:%ld\n", totalEntries, totalExits);
    display.printf("T:%.1fC H:%.0f%% MQ2:%d\n", temperatureC, humidityPct, mq2Value);
    display.printf("G1:%s G2:%s %s\n",
                   gate1Open ? "OPEN" : "CLSD",
                   gate2Open ? "OPEN" : "CLSD",
                   lightsOn ? "LED:ON" : "DAY");
  }
  display.display();
}



void syncWithFirebase() {
  if (WiFi.status() != WL_CONNECTED) {
    // Reconnect silently in background without blocking safety loop
    WiFi.reconnect();
    return;
  }
if (!firebaseReady) {
  Serial.println("[FIREBASE] Sync skipped: firebaseReady is FALSE");
  return;
}

if (!Firebase.ready()) {
  Serial.println("[FIREBASE] Sync skipped: Firebase is NOT READY");
  return;
}
  if (!Firebase.ready()) {
    return;
  }

  float densityPct = (maxCapacity > 0) ? ((float)occupancy / (float)maxCapacity) * 100.0f : 0.0f;
  String sysStatus = emergencyEvacuation ? "EVACUATE" : (crowdDanger ? "DANGER" : (densityPct >= cautionThreshold ? "CAUTION" : "SAFE"));

  // Push /pandal/current
  FirebaseJson currentJson;
  currentJson.set("esp32Online", true);
  currentJson.set("systemStatus", sysStatus);
  currentJson.set("densityPercent", densityPct);
  currentJson.set("emergencyEvacuation", emergencyEvacuation);
  currentJson.set("buzzerActive", buzzerActive);
  currentJson.set("wifiRssi", WiFi.RSSI());
  currentJson.set("lastUpdated/.sv", "timestamp");
  Firebase.RTDB.setJSON(&fbdo, "/pandal/current", &currentJson);

  // Push /pandal/crowd
  FirebaseJson crowdJson;
  crowdJson.set("totalEntries", (int)totalEntries);
  crowdJson.set("totalExits", (int)totalExits);
  crowdJson.set("occupancy", (int)occupancy);
  crowdJson.set("rejectedEntries", (int)rejectedEntries);
  crowdJson.set("lastDirection", lastDirection);
  Firebase.RTDB.updateNode(&fbdo, "/pandal/crowd", &crowdJson);

  // Push /pandal/environment
  FirebaseJson envJson;
  envJson.set("temperature", temperatureC);
  envJson.set("humidity", humidityPct);
  envJson.set("mq2Value", mq2Value);
  envJson.set("mq135Value", mq135Value);
  envJson.set("flameDetected", flameDetected);
  Firebase.RTDB.updateNode(&fbdo, "/pandal/environment", &envJson);

  // Push /pandal/gates
  FirebaseJson gatesJson;
  gatesJson.set("gate1", gate1Open ? "OPEN" : "CLOSED");
  gatesJson.set("gate2", gate2Open ? "OPEN" : "CLOSED");
  gatesJson.set("controlMode", emergencyEvacuation ? "EMERGENCY_OVERRIDE" : "AUTO");
  Firebase.RTDB.updateNode(&fbdo, "/pandal/gates", &gatesJson);

  // Push /pandal/lighting
  FirebaseJson lightJson;
  lightJson.set("ldrValue", ldrValue);
  lightJson.set("isDark", isDark);
  lightJson.set("autoLighting", true);
  lightJson.set("lightsOn", lightsOn);
  lightJson.set("ledStripStatus", emergencyEvacuation ? "EMERGENCY STROBE (RED)" : (lightsOn ? "ON — Warm Festival Glow" : "STANDBY (Daylight)"));
  Firebase.RTDB.setJSON(&fbdo, "/pandal/lighting", &lightJson);

  // Pull updated operator thresholds from /pandal/settings
  if (Firebase.RTDB.getJSON(&fbdo, "/pandal/settings")) {
    FirebaseJson &settingsJson = fbdo.jsonObject();
    FirebaseJsonData result;
    if (settingsJson.get(result, "maxCapacity")) maxCapacity = result.intValue;
    if (settingsJson.get(result, "cautionThreshold")) cautionThreshold = result.floatValue;
    if (settingsJson.get(result, "dangerThreshold")) dangerThreshold = result.floatValue;
    if (settingsJson.get(result, "tempWarningThreshold")) tempWarnThreshold = result.floatValue;
    if (settingsJson.get(result, "tempCriticalThreshold")) tempCritThreshold = result.floatValue;
    if (settingsJson.get(result, "mq2WarningThreshold")) mq2WarnThreshold = result.intValue;
    if (settingsJson.get(result, "mq2DangerThreshold")) mq2DangerThreshold = result.intValue;
    if (settingsJson.get(result, "buzzerEnabled")) buzzerEnabled = result.boolValue;
  }
}

void logFirebaseResult(const char* operation, bool success) {
  Serial.print("[FIREBASE] ");
  Serial.print(operation);
  Serial.print(" : ");

  if (success) {
    Serial.println("SUCCESS");
  } else {
    Serial.print("FAILED | ");
    Serial.println(fbdo.errorReason());
  }
}